import { getPublicSupabaseConfig, requireSupabaseClient } from '../supabase/client';
import type { ActiveRunIdentity, StartRunRequest, StartRunResponse, SubmissionResponse, SubmitAnswerRequest } from '../types/puzzle';

export class GameApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds: number | null;

  constructor(message: string, status: number, code = 'request_failed', retryAfterSeconds: number | null = null) {
    super(message);
    this.name = 'GameApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { url, publishableKey } = getPublicSupabaseConfig();
  const { data: { session } } = await requireSupabaseClient().auth.getSession();
  const headers = new Headers({ apikey: publishableKey, 'Content-Type': 'application/json' });
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`);
  const response = await fetch(`${url.replace(/\/$/, '')}/functions/v1/game`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  let payload: unknown;
  try { payload = await response.json(); }
  catch { payload = null; }
  if (!response.ok) {
    const errorBody = payload && typeof payload === 'object' ? payload as { error?: string; outcome?: string } : {};
    const code = errorBody.error ?? errorBody.outcome ?? 'request_failed';
    const retry = response.headers.get('Retry-After');
    throw new GameApiError(code, response.status, code, retry ? Number(retry) : null);
  }
  return payload as T;
}

export function createRunIdentity(): { startRequestId: string; capabilityToken: string } {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return { startRequestId: crypto.randomUUID(), capabilityToken: token };
}

export function startRun(puzzleId: string, startRequestId: string, capabilityToken: string): Promise<StartRunResponse> {
  const request: StartRunRequest = { puzzleId, startRequestId, capabilityToken };
  return invoke<StartRunResponse>({
    action: 'start',
    puzzle_id: request.puzzleId,
    start_request_id: request.startRequestId,
    capability_token: request.capabilityToken,
  });
}

export function submitAnswer(request: SubmitAnswerRequest): Promise<SubmissionResponse> {
  return invoke<SubmissionResponse>({
    action: 'submit',
    run_id: request.runId,
    capability_token: request.capabilityToken,
    expected_step: request.expectedStep,
    request_id: request.requestId,
    answer: request.answer,
  });
}

export function abandonRun(run: ActiveRunIdentity): Promise<SubmissionResponse> {
  return invoke<SubmissionResponse>({
    action: 'abandon',
    run_id: run.runId,
    capability_token: run.capabilityToken,
  });
}
