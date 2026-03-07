"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { ScoreRing } from "./score-ring";
import { CategoryRow } from "./category-row";
import { Button } from "@/components/ui/button";
import type { ScanResult, CategoryId } from "@/types";

interface AuditPanelProps {
  scanResult: ScanResult;
  onNavigateToDetail: (categoryId: CategoryId) => void;
  onRunScan: () => void;
  isScanning: boolean;
}

export function AuditPanel({
  scanResult,
  onNavigateToDetail,
  onRunScan,
  isScanning,
}: AuditPanelProps) {
  const [expandedCategory, setExpandedCategory] = useState<CategoryId | null>(
    "seo"
  );

  return (
    <div className="flex h-full w-full flex-col bg-background">
      {/* Header */}
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-sm bg-primary shadow-sm">
            <span className="text-[10px] font-bold text-inverse-text">K</span>
          </div>
          <span className="text-sm font-bold tracking-tight text-foreground">
            KEYSTONE
          </span>
        </div>
      </div>

      {/* Score Section */}
      <div className="flex flex-col items-center border-b border-border bg-linear-to-b from-background to-muted/30 px-6 pb-8 pt-8">
        <ScoreRing score={scanResult.score} />
      </div>

      {/* Categories */}
      <div className="flex-1 overflow-auto">
        {scanResult.categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            isExpanded={expandedCategory === category.id}
            onToggle={() =>
              setExpandedCategory(
                expandedCategory === category.id ? null : category.id
              )
            }
            onNavigate={onNavigateToDetail}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-muted/30 px-4 pb-4 pt-4 space-y-3">
        <Button
          variant="outline"
          colorScheme="neutral"
          className="w-full"
          onClick={onRunScan}
          disabled={isScanning}
        >
          <RefreshCw
            className={`size-[11px] ${isScanning ? "animate-spin" : ""}`}
          />
          {isScanning ? "Scanning..." : "Run Full Scan"}
        </Button>
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-muted-foreground">
            Last scan: {scanResult.lastScanAt}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {scanResult.totalIssues} issues found
          </span>
        </div>
      </div>
    </div>
  );
}
