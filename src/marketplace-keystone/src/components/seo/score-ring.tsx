"use client";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
}

function getScoreColor(score: number): string {
  if (score >= 80) return "var(--ks-success)";
  if (score >= 60) return "var(--ks-warning)";
  return "var(--ks-critical)";
}

function getStatusLabel(score: number): { text: string; color: string } {
  if (score >= 80) return { text: "Good Health", color: "var(--ks-success)" };
  if (score >= 60) return { text: "Needs Work", color: "var(--ks-warning)" };
  return { text: "Critical", color: "var(--ks-critical)" };
}

export function ScoreRing({
  score,
  size = 96,
  strokeWidth = 4,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = getScoreColor(score);
  const status = getStatusLabel(score);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ks-border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-bold text-[30px] tracking-[-1.5px] text-ks-text">
            {score}
          </span>
        </div>
      </div>
      <div
        className="flex items-center gap-2 rounded-full px-3 py-1"
        style={{
          backgroundColor: `color-mix(in srgb, ${status.color} 10%, transparent)`,
          border: `1px solid color-mix(in srgb, ${status.color} 20%, transparent)`,
        }}
      >
        <div
          className="size-1.5 rounded-full"
          style={{ backgroundColor: status.color }}
        />
        <span
          className="text-xs font-medium uppercase tracking-wide"
          style={{ color: status.color }}
        >
          {status.text}
        </span>
      </div>
    </div>
  );
}
