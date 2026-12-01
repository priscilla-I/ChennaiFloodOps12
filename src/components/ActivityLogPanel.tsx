import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { AgentActivityEntry } from '../types';
import { formatTimestampIst } from '../utils/formatters';

interface ActivityLogPanelProps {
  entries: AgentActivityEntry[];
  highContrast?: boolean;
}

const LOG_PAGE_SIZE = 5;

/**
 * Live ARIA region displaying agent reasoning steps and inter-agent task handoffs.
 */
export const ActivityLogPanel: React.FC<ActivityLogPanelProps> = React.memo(
  ({ entries, highContrast = false }) => {
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(entries.length / LOG_PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);

    const visibleEntries = useMemo(() => {
      const start = (currentPage - 1) * LOG_PAGE_SIZE;
      return entries.slice(start, start + LOG_PAGE_SIZE);
    }, [entries, currentPage]);

    return (
      <section
        aria-labelledby="activity-log-heading"
        className={`rounded-lg border p-4 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h2
              id="activity-log-heading"
              className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
            >
              Agent Reasoning &amp; Handoff Log
            </h2>
            <p className={`text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
              Live trace of multi-agent decisions, fallback events, and handoffs
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600">
            {entries.length} event{entries.length === 1 ? '' : 's'}
          </span>
        </div>

        <div aria-live="polite" aria-relevant="additions text" className="mt-3 space-y-2.5">
          {visibleEntries.length === 0 ? (
            <p className={`text-sm py-4 ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
              No agent activity recorded yet. Run the pipeline to observe live agent reasoning.
            </p>
          ) : (
            visibleEntries.map((entry) => {
              const levelLabel =
                entry.level === 'warning'
                  ? 'Fallback Notice'
                  : entry.level === 'success'
                    ? 'Verified'
                    : entry.level === 'handoff'
                      ? 'Handoff'
                      : 'Info';

              const levelClass = highContrast
                ? 'text-yellow-300'
                : entry.level === 'warning'
                  ? 'text-amber-800'
                  : entry.level === 'success'
                    ? 'text-emerald-800'
                    : 'text-sky-800';

              return (
                <article
                  key={entry.id}
                  className={`rounded-md border p-3 ${
                    highContrast ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{entry.agent}</span>
                      {entry.handoffTo && (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          <span>{entry.handoffTo}</span>
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${levelClass}`}>{levelLabel}</span>
                    </div>
                    <time
                      dateTime={entry.timestampIso}
                      className="font-mono tabular-nums text-slate-600"
                    >
                      {formatTimestampIst(entry.timestampIso)} IST
                    </time>
                  </div>
                  <p
                    className={`mt-1.5 text-sm leading-relaxed ${highContrast ? 'text-white' : 'text-slate-800'}`}
                  >
                    {entry.message}
                  </p>
                </article>
              );
            })
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 font-medium disabled:opacity-40 hover:bg-slate-100"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 font-medium disabled:opacity-40 hover:bg-slate-100"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }
);
ActivityLogPanel.displayName = 'ActivityLogPanel';
