import { createClient } from 'npm:@supabase/supabase-js@2';
import { jsonResponse, originAllowed, preflight } from '../_shared/cors.ts';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function backendConfig() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY');
  if (!url || !serviceKey) throw new Error('Backend configuration is missing.');
  return { url, serviceKey };
}

async function handlePuzzleAdmin(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return preflight(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'method_not_allowed' }, 405);
  if (!originAllowed(request)) return jsonResponse(request, { error: 'origin_not_allowed' }, 403);

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 128_000) return jsonResponse(request, { error: 'request_too_large' }, 413);
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return jsonResponse(request, { error: 'invalid_request' }, 400);
    const { url, serviceKey } = backendConfig();
    const bearer = /^Bearer\s+(.+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
    if (!bearer) return jsonResponse(request, { error: 'authentication_required' }, 401);

    const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await supabase.auth.getUser(bearer);
    if (authError || !authData.user) return jsonResponse(request, { error: 'authentication_required' }, 401);
    if (authData.user.app_metadata?.role !== 'puzzle_admin') return jsonResponse(request, { error: 'admin_required' }, 403);

    const { action, puzzle_id: puzzleId } = body as { action?: unknown; puzzle_id?: unknown };
    if (action === 'list') {
      const { data, error } = await supabase.from('puzzles')
        .select('id,series_id,version,title,start_word,display_order,step_count,state')
        .eq('state', 'published')
        .order('display_order', { ascending: true })
        .order('title', { ascending: true });
      if (error) return jsonResponse(request, { error: 'backend_failure' }, 500);
      return jsonResponse(request, { puzzles: data ?? [] });
    }

    if (typeof puzzleId !== 'string' || !uuidPattern.test(puzzleId)) {
      return jsonResponse(request, { error: 'invalid_request' }, 400);
    }

    if (action === 'get') {
      const { data: puzzle, error: puzzleError } = await supabase.from('puzzles')
        .select('id,series_id,version,title,start_word,display_order,step_count,state')
        .eq('id', puzzleId).eq('state', 'published').maybeSingle();
      if (puzzleError) return jsonResponse(request, { error: 'backend_failure' }, 500);
      if (!puzzle) return jsonResponse(request, { error: 'not_found' }, 404);
      const { data: steps, error: stepsError } = await supabase.from('puzzle_steps')
        .select('step_index,clue,answer').eq('puzzle_id', puzzleId).order('step_index');
      if (stepsError) return jsonResponse(request, { error: 'backend_failure' }, 500);
      return jsonResponse(request, { puzzle, steps: steps ?? [] });
    }

    if (action === 'revise') {
      const { title, start_word: startWord, steps } = body as {
        title?: unknown;
        start_word?: unknown;
        steps?: unknown;
      };
      if (typeof title !== 'string' || typeof startWord !== 'string' || !Array.isArray(steps) || steps.length < 1 ||
          steps.some((step) => !step || typeof step !== 'object' || typeof step.clue !== 'string' || typeof step.answer !== 'string')) {
        return jsonResponse(request, { error: 'invalid_request' }, 400);
      }
      const { data, error } = await supabase.rpc('publish_puzzle_revision', {
        p_source_id: puzzleId,
        p_title: title,
        p_start_word: startWord,
        p_steps: steps,
      });
      if (error) return jsonResponse(request, { error: error.message.includes('published_puzzle_not_found') ? 'not_found' : 'backend_failure' }, error.message.includes('published_puzzle_not_found') ? 404 : 500);
      return jsonResponse(request, { puzzle_id: data });
    }

    if (action === 'retire') {
      const { error } = await supabase.rpc('retire_published_puzzle', { p_puzzle_id: puzzleId });
      if (error) return jsonResponse(request, { error: error.message.includes('published_puzzle_not_found') ? 'not_found' : 'backend_failure' }, error.message.includes('published_puzzle_not_found') ? 404 : 500);
      return jsonResponse(request, { success: true });
    }

    return jsonResponse(request, { error: 'invalid_request' }, 400);
  } catch {
    return jsonResponse(request, { error: 'invalid_request' }, 400);
  }
}

Deno.serve(handlePuzzleAdmin);
