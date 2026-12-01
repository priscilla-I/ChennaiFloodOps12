import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import { FloodSeverity } from '../types';
import { SEVERITY_META } from '../utils/formatters';

interface SeverityBadgeProps {
  severity: FloodSeverity;
  highContrast?: boolean;
}

/**
 * Renders flood severity using icon + text label + bordered contrast (never color alone).
 */
export const SeverityBadge: React.FC<SeverityBadgeProps> = React.memo(
  ({ severity, highContrast = false }) => {
    const meta = SEVERITY_META[severity];
    const Icon =
      severity === 'Destroyed'
        ? ShieldAlert
        : severity === 'Major'
          ? AlertTriangle
          : severity === 'Minor'
            ? AlertCircle
            : CheckCircle2;

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
          highContrast ? meta.highContrastClass : meta.badgeClass
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
    );
  }
);
SeverityBadge.displayName = 'SeverityBadge';

interface AccessibilityBarProps {
  highContrast: boolean;
  onToggleHighContrast: () => void;
}

/**
 * Provides persistent WCAG 2.1 AA high-contrast mode toggle.
 */
export const AccessibilityBar: React.FC<AccessibilityBarProps> = React.memo(
  ({ highContrast, onToggleHighContrast }) => {
    return (
      <button
        type="button"
        onClick={onToggleHighContrast}
        aria-pressed={highContrast}
        className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
          highContrast
            ? 'border-yellow-300 bg-black text-yellow-300 focus-visible:outline-yellow-300'
            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus-visible:outline-sky-700'
        }`}
      >
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{highContrast ? 'High Contrast: On' : 'High Contrast'}</span>
      </button>
    );
  }
);
AccessibilityBar.displayName = 'AccessibilityBar';
