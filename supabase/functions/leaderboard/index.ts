import { createClient } from 'npm:@supabase/supabase-js@2';
import { jsonResponse, originAllowed, preflight } from '../_shared/cors.ts';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serverClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY');
  if (!url || !key) throw new Error('Backend configuration is missing.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function handleLeaderboard(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return preflight(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'method_not_allowed' }, 405);
  if (!originAllowed(request)) return jsonResponse(request, { error: 'origin_not_allowed' }, 403);

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 8192) return jsonResponse(request, { error: 'request_too_large' }, 413);
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return jsonResponse(request, { error: 'invalid_request' }, 400);
    const { action, puzzle_id: puzzleId } = body as { action?: unknown; puzzle_id?: unknown };
    const supabase = serverClient();

    if (action === 'list') {
      const { data, error } = await supabase.from('puzzles')
        .select('id,series_id,version,title,display_order,step_count,state')
        .in('state', ['published', 'retired'])
        .order('display_order', { ascending: true })
        .order('title', { ascending: true })
        .order('version', { ascending: false });
      if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
      return jsonResponse(request, { puzzles: data ?? [] });
    }

    if (action !== 'get' || typeof puzzleId !== 'string' || !uuidPattern.test(puzzleId)) {
      return jsonResponse(request, { error: 'invalid_request' }, 400);
    }
    const { data: puzzle, error: puzzleError } = await supabase.from('puzzles')
      .select('id,state')
      .eq('id', puzzleId)
      .in('state', ['published', 'retired'])
      .maybeSingle();
    if (puzzleError) return jsonResponse(request, { error: 'backend_failure' }, 500);
    if (!puzzle) return jsonResponse(request, { error: 'not_found' }, 404);

    const { data, error } = await supabase.rpc('get_public_leaderboard', { p_puzzle_id: puzzleId });
    if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
    return jsonResponse(request, { puzzle_id: puzzleId, entries: data ?? [] });
  } catch {
    return jsonResponse(request, { error: 'invalid_request' }, 400);
  }
}

Deno.serve(handleLeaderboard);
