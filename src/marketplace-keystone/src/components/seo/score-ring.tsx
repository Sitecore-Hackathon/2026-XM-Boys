"use client";

import { CircularProgress } from "@/components/ui/circular-progress";
import { Badge } from "@/components/ui/badge";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
}

function getScoreColorClass(score: number): string {
  if (score >= 80) return "stroke-success";
  if (score >= 60) return "stroke-warning";
  return "stroke-danger";
}

function getStatusLabel(score: number): {
  text: string;
  colorScheme: "success" | "warning" | "danger";
} {
  if (score >= 80) return { text: "Good Health", colorScheme: "success" };
  if (score >= 60) return { text: "Needs Work", colorScheme: "warning" };
  return { text: "Critical", colorScheme: "danger" };
}

export function ScoreRing({
  score,
  size = 96,
  strokeWidth = 4,
}: ScoreRingProps) {
  const status = getStatusLabel(score);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <CircularProgress
          value={score}
          size={size}
          thickness={strokeWidth}
          capIsRound
          className={`[&_[data-slot=circular-progress-indicator]]:${getScoreColorClass(score)} [&_[data-slot=circular-progress-track]]:stroke-border`}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-bold text-[30px] tracking-[-1.5px] text-foreground">
            {score}
          </span>
        </div>
      </div>
      <Badge colorScheme={status.colorScheme} size="sm">
        {status.text}
      </Badge>
    </div>
  );
}
