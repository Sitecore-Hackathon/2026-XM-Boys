"use client";

import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";

interface DiffViewProps {
  originalText: string;
  replacementText: string;
}

export function DiffView({ originalText, replacementText }: DiffViewProps) {
  return (
    <Card style="outline" padding="sm" className="flex-row items-center gap-2 mt-1">
      <span className="rounded-sm bg-danger-bg px-1 py-0.5 text-[13px] text-danger-fg line-through">
        {originalText}
      </span>
      <ArrowRight className="size-2 shrink-0 text-muted-foreground" />
      <span className="rounded-sm border border-success-200 bg-success-bg px-1 py-0.5 text-[13px] font-medium text-success-fg">
        {replacementText}
      </span>
    </Card>
  );
}
