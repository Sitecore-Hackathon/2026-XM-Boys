"use client";

import { Check } from "lucide-react";
import type { Issue } from "@/types";

interface ResolvedCardProps {
  issue: Issue;
  onUndo: (issueId: string) => void;
}

export function ResolvedCard({ issue, onUndo }: ResolvedCardProps) {
  return (
    <div className="flex items-center gap-3 rounded border border-green-100 bg-green-50/30 p-3 opacity-60">
      <Check className="size-[14px] shrink-0 text-ks-success" />
      <div className="flex flex-col">
        <span className="text-[12px] font-medium text-ks-text">
          {issue.title}
        </span>
        <span className="text-[11px] text-ks-muted">
          {issue.resolvedMethod || "Fixed"}
        </span>
      </div>
      <button
        onClick={() => onUndo(issue.id)}
        className="ml-auto text-[12px] text-ks-muted underline transition-colors hover:text-ks-text"
      >
        Undo
      </button>
    </div>
  );
}
