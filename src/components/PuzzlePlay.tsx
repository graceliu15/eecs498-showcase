import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AuthForm } from './AuthForm';
import { abandonRun, createRunIdentity, GameApiError, startRun, submitAnswer } from '../data/gameApi';
import { uppercaseInput } from '../game/answer';
import { elapsedMilliseconds, formatElapsed } from '../game/timer';
import type { ActiveRunIdentity, PuzzleSummary, StartRunResponse, SubmitAnswerRequest } from '../types/puzzle';
import { PuzzleTimer } from './PuzzleTimer';

interface PuzzlePlayProps {
  puzzle: PuzzleSummary;
  onBack: () => void;
  onReplay: () => void;
  onRankedCompletion: () => void;
}

interface PendingSubmission {
  request: SubmitAnswerRequest;
  displayAnswer: string;
}

const retryDelays = [1000, 2000, 4000];

export function PuzzlePlay({ puzzle, onBack, onReplay, onRankedCompletion }: PuzzlePlayProps) {
  const startedAt = useRef(performance.now()).current;
  const [identity] = useState(createRunIdentity);
  const [now, setNow] = useState(startedAt);
  const [run, setRun] = useState<ActiveRunIdentity | null>(null);
  const [startResult, setStartResult] = useState<StartRunResponse | null>(null);
  const [startBusy, setStartBusy] = useState(true);
  const [startError, setStartError] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [currentClue, setCurrentClue] = useState('');
  const [solvedWords, setSolvedWords] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [timerVisible, setTimerVisible] = useState(true);
  const [finishTime, setFinishTime] = useState<string | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');
  const [liveMessageId, setLiveMessageId] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [runError, setRunError] = useState('');
  const [reauthenticate, setReauthenticate] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const completionHeadingRef = useRef<HTMLHeadingElement>(null);
  const submitLock = useRef(false);
  const pending = useRef<PendingSubmission | null>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);
  const completed = finishTime !== null;
  const elapsed = formatElapsed(elapsedMilliseconds(startedAt, now));

  const openRun = async () => {
    setStartBusy(true);
    setStartError('');
    try {
      const response = await startRun(puzzle.id, identity.startRequestId, identity.capabilityToken);
      setStartResult(response);
      setRun({ runId: response.run_id, capabilityToken: identity.capabilityToken });
      setCurrentStep(response.step_index);
      setCurrentClue(response.clue);
      setLiveMessage('Puzzle started.');
      setLiveMessageId((id) => id + 1);
    } catch {
      setStartError('We could not start this puzzle. Try again.');
    } finally {
      setStartBusy(false);
    }
  };

  useEffect(() => { void openRun(); }, []);

  useEffect(() => {
    const updateTime = () => setNow(performance.now());
    const updateWhenVisible = () => { if (document.visibilityState === 'visible') updateTime(); };
    const intervalId = window.setInterval(updateTime, 1000);
    document.addEventListener('visibilitychange', updateWhenVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateWhenVisible);
    };
  }, []);

  useEffect(() => {
    if (completed) completionHeadingRef.current?.focus();
    else if (run && !submitting && !reauthenticate) inputRef.current?.focus();
  }, [currentStep, completed, run, submitting, reauthenticate]);

  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    if (selection && inputRef.current) {
      inputRef.current.setSelectionRange(selection.start, selection.end);
      pendingSelection.current = null;
    }
  }, [input]);

  const announce = (message: string) => {
    setLiveMessage(message);
    setLiveMessageId((id) => id + 1);
  };

  const finishSubmission = (displayAnswer: string, result: Awaited<ReturnType<typeof submitAnswer>>) => {
    setSubmitting(false);
    setRetryAvailable(false);
    submitLock.current = false;
    pending.current = null;
    if (result.outcome === 'wrong') {
      setInput('');
      announce('Not quite—try again.');
      return;
    }
    if (result.outcome === 'advanced' && result.clue) {
      setSolvedWords((words) => [...words, displayAnswer]);
      setInput('');
      setCurrentStep(result.step_index ?? currentStep + 1);
      setCurrentClue(result.clue);
      announce(`${displayAnswer}. Next clue: ${result.clue}`);
      return;
    }
    if (result.outcome === 'completed') {
      setSolvedWords((words) => [...words, displayAnswer]);
      setInput('');
      const duration = formatElapsed(result.duration_ms ?? 0);
      setFinishTime(duration);
      setNewBest(Boolean(result.new_best));
      setNow(performance.now());
      onRankedCompletion();
      announce(`${displayAnswer}. Puzzle solved in ${duration}.`);
      return;
    }
    if (result.outcome === 'rate_limited') {
      setRetryAvailable(true);
      announce(`Too many guesses. Try again in ${result.retry_after ?? 1} seconds.`);
      return;
    }
    announce('This run can no longer accept that answer. Return to the puzzle list and start again.');
  };

  const transmit = async (submission: PendingSubmission) => {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    setRetryAvailable(false);
    setReauthenticate(false);
    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      try {
        const result = await submitAnswer(submission.request);
        finishSubmission(submission.displayAnswer, result);
        return;
      } catch (reason) {
        const apiError = reason instanceof GameApiError ? reason : null;
        if (apiError?.status === 401 || apiError?.code === 'unauthorized') {
          setSubmitting(false);
          setReauthenticate(true);
          submitLock.current = false;
          announce('Sign in again with the same account to continue this ranked run.');
          return;
        }
        if (apiError && apiError.status >= 400 && apiError.status < 500 && apiError.status !== 429) {
          const message = apiError.code === 'idempotency_conflict'
            ? 'This answer request conflicted with an earlier response. Return to the puzzle list and start again.'
            : apiError.code === 'expired' || apiError.code === 'abandoned'
              ? 'This run has ended. Return to the puzzle list to start again.'
              : apiError.code === 'stale_step'
                ? 'This run is out of sync. Return to the puzzle list to start again.'
                : 'The game could not accept this request. Return to the puzzle list and start again.';
          setRunError(message);
          setSubmitting(false);
          setRetryAvailable(false);
          submitLock.current = false;
          pending.current = null;
          announce(message);
          return;
        }
        const retryable = !apiError || apiError.status === 0 || apiError.status >= 500;
        if (retryable && attempt < retryDelays.length) {
          await new Promise((resolve) => window.setTimeout(resolve, retryDelays[attempt]));
          continue;
        }
        setSubmitting(false);
        setRetryAvailable(true);
        submitLock.current = false;
        announce(apiError?.code === 'rate_limited'
          ? `Too many guesses. Try again in ${apiError.retryAfterSeconds ?? 1} seconds.`
          : 'We could not confirm that answer. Retry it to continue.');
        return;
      }
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    const selection = uppercaseInput(field.value, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length);
    pendingSelection.current = { start: selection.selectionStart, end: selection.selectionEnd };
    setInput(selection.value);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!run || submitting || retryAvailable || input.trim() === '' || submitLock.current) return;
    const displayAnswer = input.trim().toUpperCase();
    const submission: PendingSubmission = {
      displayAnswer,
      request: {
        ...run,
        expectedStep: currentStep,
        requestId: crypto.randomUUID(),
        answer: input,
      },
    };
    pending.current = submission;
    void transmit(submission);
  };

  const backToPicker = () => {
    if (run && !completed) void abandonRun(run).catch(() => undefined);
    onBack();
  };

  const retrySubmission = () => {
    if (pending.current) void transmit(pending.current);
  };

  return (
    <main className="page-shell play-shell">
      <div className="play-topbar">
        <button className="text-button back-button" type="button" onClick={backToPicker}>← Puzzle list</button>
        {!completed && <PuzzleTimer elapsed={elapsed} visible={timerVisible} onToggle={() => setTimerVisible((visible) => !visible)} />}
      </div>

      <header className="puzzle-heading">
        <p className="eyebrow">{puzzle.title}</p>
        {!completed && startResult && <p className="step-count">Clue {currentStep} of {puzzle.stepCount}</p>}
      </header>

      <ol className="word-ladder" aria-label="Solved word ladder">
        <li className="ladder-rung start-rung"><span className="rung-label">Start</span><span className="ladder-word">{(startResult?.start_word ?? puzzle.startWord).toUpperCase()}</span></li>
        {solvedWords.map((word, index) => (
          <li className="ladder-rung" key={`${index}-${word}`}><span className="rung-label">Step {index + 1}</span><span className="ladder-word">{word}</span></li>
        ))}
      </ol>

      {startBusy && <p className="state-message" aria-live="polite">Starting puzzle…</p>}
      {startError && <div className="error-panel"><p role="alert">{startError}</p><button className="primary-button" type="button" onClick={() => void openRun()}>Retry start</button></div>}

      {runError && <p className="form-error run-error" role="alert">{runError}</p>}
      {run && !completed && !reauthenticate && !runError && (
        <section className="clue-panel" aria-labelledby="clue-heading">
          <p className="eyebrow" id="clue-heading">Your next word</p>
          <p className="clue-text" id="current-clue">{currentClue}</p>
          <form className="answer-form" onSubmit={submit}>
            <label htmlFor="answer-input">Your answer</label>
            <div className="answer-controls">
              <input ref={inputRef} id="answer-input" name="answer" type="text" maxLength={256} value={input} onChange={handleInputChange} disabled={submitting || retryAvailable} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} aria-describedby="current-clue" />
              <button className="primary-button" type="submit" disabled={input.trim() === '' || submitting || retryAvailable}>{submitting ? 'Checking…' : 'Check answer'}</button>
            </div>
          </form>
          {retryAvailable && <button className="secondary-button retry-answer" type="button" onClick={retrySubmission}>Retry answer</button>}
        </section>
      )}

      {reauthenticate && (
        <AuthForm recovery={false} onCancel={() => setReauthenticate(false)} onAuthenticated={() => { setReauthenticate(false); retrySubmission(); }} />
      )}

      <p key={liveMessageId} className={liveMessage ? 'live-feedback' : 'visually-hidden'} role="status" aria-live="polite" aria-atomic="true">{liveMessage}</p>

      {completed && (
        <section className="completion-panel" aria-labelledby="completion-heading">
          <p className="eyebrow">Ladder complete</p>
          <h1 id="completion-heading" ref={completionHeadingRef} tabIndex={-1}>Nicely solved!</h1>
          <p className="completion-time-label">Verified time</p>
          <p className="completion-time">{finishTime}</p>
          {newBest && <p className="new-best-badge" role="status">New Best</p>}
          <div className="completion-actions">
            <button className="primary-button" type="button" onClick={onReplay}>Play again</button>
            <button className="secondary-button" type="button" onClick={backToPicker}>Puzzle list</button>
          </div>
        </section>
      )}
    </main>
  );
}
