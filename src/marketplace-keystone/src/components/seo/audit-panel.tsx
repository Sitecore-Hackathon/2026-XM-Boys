"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { ScoreRing } from "./score-ring";
import { CategoryRow } from "./category-row";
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
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="flex h-12 items-center justify-between border-b border-ks-border px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-sm bg-ks-primary shadow-sm">
            <span className="text-[10px] font-bold text-white">K</span>
          </div>
          <span className="text-sm font-bold tracking-tight text-ks-text">
            KEYSTONE
          </span>
        </div>
      </div>

      {/* Score Section */}
      <div className="flex flex-col items-center border-b border-ks-border bg-gradient-to-b from-white to-ks-surface/30 px-6 pb-8 pt-8">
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
      <div className="border-t border-ks-border bg-ks-surface/30 px-4 pb-4 pt-4 space-y-3">
        <button
          className="flex w-full items-center justify-center gap-2 rounded border border-ks-border bg-white px-4 py-2 text-ks-text shadow-sm transition-colors hover:bg-ks-surface disabled:opacity-50"
          onClick={onRunScan}
          disabled={isScanning}
        >
          <RefreshCw
            className={`size-[11px] ${isScanning ? "animate-spin" : ""}`}
          />
          <span className="text-[13px] font-medium">
            {isScanning ? "Scanning..." : "Run Full Scan"}
          </span>
        </button>
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-ks-muted">
            Last scan: {scanResult.lastScanAt}
          </span>
          <span className="text-[10px] text-ks-muted">
            {scanResult.totalIssues} issues found
          </span>
        </div>
      </div>
    </div>
  );
}
