"use client";

import { ArrowRight } from "lucide-react";

interface DiffViewProps {
  originalText: string;
  replacementText: string;
}

export function DiffView({ originalText, replacementText }: DiffViewProps) {
  return (
    <div className="flex items-center gap-2 rounded border border-ks-border bg-white px-2.5 py-2 mt-1">
      <span className="rounded-sm bg-red-50 px-1 py-0.5 text-[13px] text-red-700 line-through">
        {originalText}
      </span>
      <ArrowRight className="size-2 shrink-0 text-ks-muted" />
      <span className="rounded-sm border border-green-100 bg-green-50 px-1 py-0.5 text-[13px] font-medium text-green-700">
        {replacementText}
      </span>
    </div>
  );
}
