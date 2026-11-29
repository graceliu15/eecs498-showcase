interface PuzzleTimerProps {
  elapsed: string;
  visible: boolean;
  onToggle: () => void;
}

export function PuzzleTimer({ elapsed, visible, onToggle }: PuzzleTimerProps) {
  return (
    <div className="timer-control">
      {visible && <p className="timer" aria-label={`Elapsed time ${elapsed}`}>{elapsed}</p>}
      <button
        className="text-button"
        type="button"
        aria-label="Timer display"
        aria-pressed={visible}
        onClick={onToggle}
      >
        {visible ? 'Hide timer' : 'Show timer'}
      </button>
    </div>
  );
}
