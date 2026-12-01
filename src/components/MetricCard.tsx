import React from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  helperText: string;
  statusTag?: string;
  tone?: 'neutral' | 'pass' | 'warning' | 'critical';
  highContrast?: boolean;
}

/**
 * Single-elevation KPI card with tabular numerals and WCAG AA contrast.
 */
export const MetricCard: React.FC<MetricCardProps> = React.memo(
  ({ label, value, helperText, statusTag, tone = 'neutral', highContrast = false }) => {
    const toneClasses = highContrast
      ? 'text-yellow-300'
      : tone === 'pass'
        ? 'text-emerald-800'
        : tone === 'warning'
          ? 'text-amber-800'
          : tone === 'critical'
            ? 'text-red-800'
            : 'text-slate-700';

    return (
      <article
        className={`rounded-lg border p-4 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p
            className={`text-xs font-semibold ${highContrast ? 'text-yellow-200' : 'text-slate-600'}`}
          >
            {label}
          </p>
          {statusTag && (
            <span className={`text-xs font-semibold whitespace-nowrap ${toneClasses}`}>
              {statusTag}
            </span>
          )}
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className={`mt-1 text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
          {helperText}
        </p>
      </article>
    );
  }
);
MetricCard.displayName = 'MetricCard';
