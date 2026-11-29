import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { jsonResponse, originAllowed, preflight } from '../_shared/cors.ts';

const textEncoder = new TextEncoder();
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const capabilityPattern = /^[A-Za-z0-9_-]{43}$/;
const MAX_BODY_BYTES = 8 * 1024;
const MAX_ANSWER_CODEPOINTS = 256;

type JsonObject = Record<string, unknown>;

function serverClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Backend configuration is missing.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function authClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!url || !key) throw new Error('Backend configuration is missing.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function verifiedUserId(request: Request): Promise<{ userId: string | null; error?: Response }> {
  const authorization = request.headers.get('Authorization');
  if (!authorization) return { userId: null };
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) return { userId: null, error: jsonResponse(request, { error: 'invalid_token' }, 401) };
  const { data, error } = await authClient().auth.getUser(match[1]);
  if (error || !data.user) return { userId: null, error: jsonResponse(request, { error: 'invalid_token' }, 401) };
  return { userId: data.user.id };
}

function canonicalIp(value: string | null): string | null {
  if (!value || value.includes(',') || value.includes('%') || value.trim() !== value) return null;
  const ipv4 = value.split('.');
  if (ipv4.length === 4 && ipv4.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) {
    return ipv4.map((part) => String(Number(part))).join('.');
  }

  const source = value.toLowerCase();
  if (!source.includes(':')) return null;
  let address = source;
  const lastColon = address.lastIndexOf(':');
  const dottedTail = address.slice(lastColon + 1);
  if (dottedTail.includes('.')) {
    const v4 = canonicalIp(dottedTail);
    if (!v4) return null;
    const [a, b, c, d] = v4.split('.').map(Number);
    address = `${address.slice(0, lastColon)}:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }

  if ((address.match(/::/g) ?? []).length > 1) return null;
  const compressed = address.includes('::');
  const [leftText, rightText = ''] = address.split('::');
  const left = leftText ? leftText.split(':') : [];
  const right = rightText ? rightText.split(':') : [];
  const groups = [...left, ...right];
  if (groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  if ((!compressed && groups.length !== 8) || (compressed && groups.length >= 8)) return null;
  const full = [...left.map((group) => Number.parseInt(group, 16)), ...Array(compressed ? 8 - groups.length : 0).fill(0), ...right.map((group) => Number.parseInt(group, 16))];
  if (full.slice(0, 5).every((group) => group === 0) && full[5] === 0xffff) {
    return `${full[6] >> 8}.${full[6] & 255}.${full[7] >> 8}.${full[7] & 255}`;
  }
  let bestStart = -1;
  let bestLength = 1;
  for (let index = 0; index < full.length;) {
    if (full[index] !== 0) { index += 1; continue; }
    let end = index;
    while (end < full.length && full[end] === 0) end += 1;
    if (end - index > bestLength) { bestStart = index; bestLength = end - index; }
    index = end;
  }
  const hex = full.map((group) => group.toString(16));
  if (bestStart < 0) return hex.join(':');
  const before = hex.slice(0, bestStart).join(':');
  const after = hex.slice(bestStart + bestLength).join(':');
  return `${before}::${after}`;
}

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', textEncoder.encode(value)));
}

async function hmacIp(request: Request, userId: string | null): Promise<Uint8Array> {
  const secret = Deno.env.get('RATE_LIMIT_HMAC_SECRET');
  if (!secret) throw new Error('Rate limit configuration is missing.');
  const backendUrl = Deno.env.get('SUPABASE_URL');
  const backendHost = backendUrl ? new URL(backendUrl).hostname : '';
  const isLocal = ['localhost', '127.0.0.1', 'kong'].includes(backendHost);
  const ip = isLocal ? '127.0.0.1' : canonicalIp(request.headers.get('cf-connecting-ip'));
  if (!ip && !userId) throw new Error('trusted_ip_missing');
  const material = ip ?? `authenticated-ip-unavailable:${userId}`;
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, textEncoder.encode(material)));
}

async function readJson(request: Request): Promise<JsonObject | Response> {
  const declaredLength = Number(request.headers.get('Content-Length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return jsonResponse(request, { error: 'request_too_large' }, 413);
  const bodyText = await request.text();
  if (textEncoder.encode(bodyText).byteLength > MAX_BODY_BYTES) return jsonResponse(request, { error: 'request_too_large' }, 413);
  try {
    const parsed: unknown = JSON.parse(bodyText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    return parsed as JsonObject;
  } catch {
    return jsonResponse(request, { error: 'invalid_json' }, 400);
  }
}

function isResponse(value: JsonObject | Response): value is Response {
  return value instanceof Response;
}

function uuid(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}

function capability(value: unknown): value is string {
  return typeof value === 'string' && capabilityPattern.test(value);
}

async function handleGame(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return preflight(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'method_not_allowed' }, 405);
  if (!originAllowed(request)) return jsonResponse(request, { error: 'origin_not_allowed' }, 403);

  const body = await readJson(request);
  if (isResponse(body)) return body;
  const action = body.action;
  if (action !== 'start' && action !== 'submit' && action !== 'abandon') return jsonResponse(request, { error: 'invalid_action' }, 400);

  try {
    const auth = await verifiedUserId(request);
    if (auth.error) return auth.error;
    const supabase = serverClient();

    if (action === 'start') {
      if (!uuid(body.puzzle_id) || !uuid(body.start_request_id) || !capability(body.capability_token)) {
        return jsonResponse(request, { error: 'invalid_request' }, 400);
      }
      const tokenHash = await sha256(body.capability_token);
      const payloadHash = await sha256(`${body.puzzle_id}:${Array.from(tokenHash).map((byte) => byte.toString(16).padStart(2, '0')).join('')}`);
      let ipHash: Uint8Array;
      try { ipHash = await hmacIp(request, auth.userId); }
      catch (error) {
        if (error instanceof Error && error.message === 'trusted_ip_missing') return jsonResponse(request, { error: 'trusted_ip_missing' }, 503);
        throw error;
      }
      const { data, error } = await supabase.rpc('create_run', {
        p_puzzle_id: body.puzzle_id,
        p_user_id: auth.userId,
        p_token_hash: `\\x${Array.from(tokenHash).map((byte) => byte.toString(16).padStart(2, '0')).join('')}`,
        p_client_key_hash: `\\x${Array.from(ipHash).map((byte) => byte.toString(16).padStart(2, '0')).join('')}`,
        p_start_request_id: body.start_request_id,
        p_start_payload_hash: `\\x${Array.from(payloadHash).map((byte) => byte.toString(16).padStart(2, '0')).join('')}`,
      });
      if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
      const result = data as JsonObject;
      if (result.outcome === 'not_found') return jsonResponse(request, { error: 'not_found' }, 404);
      if (result.outcome === 'idempotency_conflict') return jsonResponse(request, { error: 'idempotency_conflict' }, 409);
      if (result.outcome === 'rate_limited') return jsonResponse(request, result, 429, { 'Retry-After': String(result.retry_after ?? 1) });
      return jsonResponse(request, result);
    }

    if (!uuid(body.run_id) || !capability(body.capability_token)) return jsonResponse(request, { error: 'invalid_request' }, 400);
    const tokenHash = await sha256(body.capability_token);
    const tokenHashHex = Array.from(tokenHash).map((byte) => byte.toString(16).padStart(2, '0')).join('');

    if (action === 'abandon') {
      const { data, error } = await supabase.rpc('abandon_run', {
        p_run_id: body.run_id,
        p_user_id: auth.userId,
        p_token_hash: `\\x${tokenHashHex}`,
      });
      if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
      const result = data as JsonObject;
      return jsonResponse(request, result, result.outcome === 'unauthorized' ? 403 : 200);
    }

    if (!uuid(body.request_id) || !Number.isInteger(body.expected_step) || Number(body.expected_step) < 1 || typeof body.answer !== 'string') {
      return jsonResponse(request, { error: 'invalid_request' }, 400);
    }
    const trimmedAnswer = body.answer.trim();
    if (!trimmedAnswer) return jsonResponse(request, { error: 'blank_answer' }, 400);
    if (Array.from(trimmedAnswer).length > MAX_ANSWER_CODEPOINTS) return jsonResponse(request, { error: 'answer_too_long' }, 400);
    const answer = trimmedAnswer.toUpperCase();

    const { data, error } = await supabase.rpc('submit_answer', {
      p_run_id: body.run_id,
      p_user_id: auth.userId,
      p_token_hash: `\\x${tokenHashHex}`,
      p_expected_step: Number(body.expected_step),
      p_request_id: body.request_id,
      p_answer: answer,
    });
    if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
    const result = data as JsonObject;
    if (result.outcome === 'rate_limited') return jsonResponse(request, result, 429, { 'Retry-After': String(result.retry_after ?? 1) });
    if (result.outcome === 'unauthorized') return jsonResponse(request, { error: result.outcome }, 403);
    if (result.outcome === 'expired' || result.outcome === 'abandoned' || result.outcome === 'completed' || result.outcome === 'stale_step' || result.outcome === 'idempotency_conflict' || result.outcome === 'active') {
      if (result.outcome === 'completed' || result.outcome === 'active') return jsonResponse(request, result);
      return jsonResponse(request, { error: result.outcome, ...result }, 409);
    }
    if (result.outcome === 'invalid_puzzle') return jsonResponse(request, { error: 'invalid_puzzle' }, 500);
    return jsonResponse(request, result);
  } catch {
    return jsonResponse(request, { error: 'backend_failure' }, 500);
  }
}

Deno.serve(handleGame);
