import { createClient } from 'npm:@supabase/supabase-js@2';
import { jsonResponse, originAllowed, preflight } from '../_shared/cors.ts';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function backendConfig() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY');
  if (!url || !serviceKey) throw new Error('Backend configuration is missing.');
  return { url, serviceKey };
}

function verifiedSubject(request: Request, url: string): string | null {
  const token = /^Bearer\s+(.+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token) return null;
  const payloadPart = token.split('.')[1];
  if (!payloadPart) return null;
  try {
    const normalized = payloadPart.replaceAll('-', '+').replaceAll('_', '/');
    const payload = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as {
      sub?: unknown;
      role?: unknown;
      exp?: unknown;
      iss?: unknown;
    };
    if (typeof payload.sub !== 'string' || !uuidPattern.test(payload.sub)) return null;
    if (payload.role !== 'authenticated' || typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (payload.iss !== `${url}/auth/v1`) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

async function handleDelete(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return preflight(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'method_not_allowed' }, 405);
  if (!originAllowed(request)) return jsonResponse(request, { error: 'origin_not_allowed' }, 403);

  try {
    const { url, serviceKey } = backendConfig();
    // Supabase's function gateway verifies the JWT signature/expiry before this handler runs.
    const userId = verifiedSubject(request, url);
    if (!userId) return jsonResponse(request, { error: 'authentication_required' }, 401);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: found, error: lookupError } = await admin.auth.admin.getUserById(userId);
    if (lookupError && lookupError.status !== 404) return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
    if (!found.user) return jsonResponse(request, { success: true });

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) {
      const { data: afterFailure, error: lookupAfterFailure } = await admin.auth.admin.getUserById(userId);
      if (!lookupAfterFailure && afterFailure.user) return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
      if (lookupAfterFailure && lookupAfterFailure.status !== 404) return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
      return jsonResponse(request, { success: true });
    }

    const { data: afterDelete, error: confirmError } = await admin.auth.admin.getUserById(userId);
    if (!confirmError && afterDelete.user) return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
    if (confirmError && confirmError.status !== 404) return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
    return jsonResponse(request, { success: true });
  } catch {
    return jsonResponse(request, { error: 'deletion_unconfirmed' }, 503);
  }
}

Deno.serve(handleDelete);
