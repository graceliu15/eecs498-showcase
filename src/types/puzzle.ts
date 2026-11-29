export interface PuzzleClue {
  clue: string;
  runId: string;
  stepIndex: number;
}

export interface PuzzleSummary {
  id: string;
  seriesId: string;
  version: number;
  title: string;
  startWord: string;
  displayOrder: number;
  stepCount: number;
}

export interface StartRunResponse {
  run_id: string;
  start_word: string;
  step_index: number;
  clue: string;
}

export type SubmissionOutcome = 'wrong' | 'advanced' | 'completed' | 'stale_step' | 'expired' | 'abandoned' | 'unauthorized' | 'rate_limited' | 'idempotency_conflict';

export interface SubmissionResponse {
  outcome: SubmissionOutcome;
  step_index?: number;
  clue?: string;
  duration_ms?: number;
  new_best?: boolean;
  retry_after?: number;
  error?: string;
}

export interface ActiveRunIdentity {
  runId: string;
  capabilityToken: string;
}

export interface StartRunRequest {
  puzzleId: string;
  startRequestId: string;
  capabilityToken: string;
}

export interface SubmitAnswerRequest extends ActiveRunIdentity {
  expectedStep: number;
  requestId: string;
  answer: string;
}
