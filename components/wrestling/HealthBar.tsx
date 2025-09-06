// rmv-stories/components/wrestling/HealthBar.tsx
import React from "react";

interface Props {
  label: string;
  hp: number;
  max: number;
}

const HealthBar: React.FC<Props> = ({ label, hp, max }) => {
  const pct = Math.max(0, Math.min(100, (hp / (max || 1)) * 100));
  const danger = pct < 25;

  return (
    <div className="w-full">
      <div className="flex justify-between text-sm mb-1">
        <span className="font-semibold">{label}</span>
        <span>{Math.round(hp)}/{max}</span>
      </div>
      <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${danger ? "bg-red-500" : "bg-green-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export default HealthBar;
