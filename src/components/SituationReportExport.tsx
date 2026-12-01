import React from 'react';
import { Download } from 'lucide-react';
import { PipelineResult } from '../types';
import { exportSituationReportCsv, exportSituationReportJson } from '../utils/formatters';

interface SituationReportExportProps {
  result: PipelineResult | null;
  highContrast?: boolean;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Exports sanitized CSV or structured JSON situation reports.
 */
export const SituationReportExport: React.FC<SituationReportExportProps> = React.memo(
  ({ result, highContrast = false }) => {
    const handleExportCsv = () => {
      if (!result) return;
      const csv = exportSituationReportCsv(result);
      triggerFileDownload(
        csv,
        `chennai-floodops-${result.runId.toLowerCase()}.csv`,
        'text/csv;charset=utf-8'
      );
    };

    const handleExportJson = () => {
      if (!result) return;
      const json = exportSituationReportJson(result);
      triggerFileDownload(
        json,
        `chennai-floodops-${result.runId.toLowerCase()}.json`,
        'application/json;charset=utf-8'
      );
    };

    const btnClass = highContrast
      ? 'border-yellow-300 bg-black text-yellow-300 hover:bg-slate-900 focus-visible:outline-yellow-300'
      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus-visible:outline-sky-700';

    return (
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Export situation report"
      >
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!result}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 ${btnClass}`}
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
        <button
          type="button"
          onClick={handleExportJson}
          disabled={!result}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 ${btnClass}`}
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Export JSON</span>
        </button>
      </div>
    );
  }
);
SituationReportExport.displayName = 'SituationReportExport';
