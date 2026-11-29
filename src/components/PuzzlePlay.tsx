import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { answersMatch, uppercaseInput } from '../game/answer';
import { elapsedMilliseconds, formatElapsed } from '../game/timer';
import type { Puzzle } from '../types/puzzle';
import { PuzzleTimer } from './PuzzleTimer';

interface PuzzlePlayProps {
  puzzle: Puzzle;
  onBack: () => void;
  onReplay: () => void;
}

export function PuzzlePlay({ puzzle, onBack, onReplay }: PuzzlePlayProps) {
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [solvedWords, setSolvedWords] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [timerVisible, setTimerVisible] = useState(true);
  const [finishTime, setFinishTime] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [liveMessageId, setLiveMessageId] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const completionHeadingRef = useRef<HTMLHeadingElement>(null);
  const attemptLocked = useRef(false);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);
  const completed = finishTime !== null;
  const currentStep = puzzle.steps[currentIndex];
  const elapsed = formatElapsed(elapsedMilliseconds(startedAt, now));

  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    const updateWhenVisible = () => {
      if (document.visibilityState === 'visible') updateTime();
    };

    const intervalId = window.setInterval(updateTime, 1000);
    document.addEventListener('visibilitychange', updateWhenVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateWhenVisible);
    };
  }, []);

  useEffect(() => {
    attemptLocked.current = false;
    if (completed) {
      completionHeadingRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  }, [currentIndex, completed]);

  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    if (selection && inputRef.current) {
      inputRef.current.setSelectionRange(selection.start, selection.end);
      pendingSelection.current = null;
    }
  }, [input]);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    const selection = uppercaseInput(
      field.value,
      field.selectionStart ?? field.value.length,
      field.selectionEnd ?? field.value.length,
    );
    pendingSelection.current = { start: selection.selectionStart, end: selection.selectionEnd };
    setInput(selection.value);
  };

  const announce = (message: string) => {
    setLiveMessage(message);
    setLiveMessageId((id) => id + 1);
  };

  const submitAnswer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentStep || attemptLocked.current || input.trim() === '') return;

    attemptLocked.current = true;
    if (!answersMatch(input, currentStep.answer)) {
      setInput('');
      announce('Not quite—try again.');
      attemptLocked.current = false;
      inputRef.current?.focus();
      return;
    }

    const answer = currentStep.answer.trim().toUpperCase();
    const nextIndex = currentIndex + 1;
    setSolvedWords((words) => [...words, answer]);
    setInput('');

    if (nextIndex === puzzle.steps.length) {
      const duration = formatElapsed(elapsedMilliseconds(startedAt, Date.now()));
      setNow(Date.now());
      setFinishTime(duration);
      announce(`${answer}. Puzzle solved in ${duration}.`);
    } else {
      const nextClue = puzzle.steps[nextIndex].clue;
      setCurrentIndex(nextIndex);
      announce(`${answer}. Next clue: ${nextClue}`);
    }
  };

  return (
    <main className="page-shell play-shell">
      <div className="play-topbar">
        <button className="text-button back-button" type="button" onClick={onBack}>
          ← Puzzle list
        </button>
        {!completed && (
          <PuzzleTimer
            elapsed={elapsed}
            visible={timerVisible}
            onToggle={() => setTimerVisible((visible) => !visible)}
          />
        )}
      </div>

      <header className="puzzle-heading">
        <p className="eyebrow">{puzzle.title}</p>
        {!completed && <p className="step-count">Clue {currentIndex + 1} of {puzzle.steps.length}</p>}
      </header>

      <ol className="word-ladder" aria-label="Solved word ladder">
        <li className="ladder-rung start-rung">
          <span className="rung-label">Start</span>
          <span className="ladder-word">{puzzle.startWord.toUpperCase()}</span>
        </li>
        {solvedWords.map((word, index) => (
          <li className="ladder-rung" key={`${index}-${word}`}>
            <span className="rung-label">Step {index + 1}</span>
            <span className="ladder-word">{word}</span>
          </li>
        ))}
      </ol>

      {!completed && currentStep && (
        <section className="clue-panel" aria-labelledby="clue-heading">
          <p className="eyebrow" id="clue-heading">Your next word</p>
          <p className="clue-text" id="current-clue">{currentStep.clue}</p>
          <form className="answer-form" onSubmit={submitAnswer}>
            <label htmlFor="answer-input">Your answer</label>
            <div className="answer-controls">
              <input
                ref={inputRef}
                id="answer-input"
                name="answer"
                type="text"
                value={input}
                onChange={handleInputChange}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby="current-clue"
              />
              <button className="primary-button" type="submit" disabled={input.trim() === ''}>
                Check answer
              </button>
            </div>
          </form>
        </section>
      )}

      <p
        key={liveMessageId}
        className={liveMessage ? 'live-feedback' : 'visually-hidden'}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {liveMessage}
      </p>

      {completed && (
        <section className="completion-panel" aria-labelledby="completion-heading">
          <p className="eyebrow">Ladder complete</p>
          <h1 id="completion-heading" ref={completionHeadingRef} tabIndex={-1}>Nicely solved!</h1>
          <p className="completion-time-label">Your time</p>
          <p className="completion-time">{finishTime}</p>
          <div className="completion-actions">
            <button className="primary-button" type="button" onClick={onReplay}>Play again</button>
            <button className="secondary-button" type="button" onClick={onBack}>Puzzle list</button>
          </div>
        </section>
      )}
    </main>
  );
}
