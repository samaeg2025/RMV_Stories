// rmv-stories/components/wrestling/MatchControls.tsx
import React from "react";
import { MatchStatus } from "../../services/engine/matchEngine";

interface Props {
  status: MatchStatus;
  speed: number;
  onStart: () => void;
  onPause: () => void;
  onStep: () => void;
  onSpeed: (s: number) => void;
  onReset: () => void;
  disabled?: boolean;
}

const speeds = [0.5, 1, 2, 4];

const MatchControls: React.FC<Props> = ({
  status,
  speed,
  onStart,
  onPause,
  onStep,
  onSpeed,
  onReset,
  disabled,
}) => {
  const isFinished = status === "finished";
  const isDisabled = disabled || isFinished;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {(status === "ready" || status === "paused") && (
        <button
          className="px-3 py-1 rounded bg-indigo-600 text-white disabled:opacity-50"
          onClick={onStart}
          disabled={isDisabled}
        >
          ▶ Start
        </button>
      )}
      {status === "running" && (
        <button
          className="px-3 py-1 rounded bg-yellow-500 text-white disabled:opacity-50"
          onClick={onPause}
          disabled={isDisabled}
        >
          ⏸ Pause
        </button>
      )}
      <button
        className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
        onClick={onStep}
        disabled={isDisabled}
      >
        ⏭ Step
      </button>
      <button
        className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
        onClick={onReset}
        disabled={isDisabled}
      >
        ↺ Reset
      </button>

      <div className="ml-2 flex items-center gap-1">
        <span className="text-sm">Speed:</span>
        {speeds.map((s) => (
          <button
            key={s}
            className={`px-2 py-1 rounded border disabled:opacity-50 ${
              s === speed ? "bg-black text-white" : "bg-white"
            }`}
            onClick={() => onSpeed(s)}
            disabled={isDisabled}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
};

export default MatchControls;
