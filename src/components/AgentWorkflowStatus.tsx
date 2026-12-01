import React from 'react';
import { CheckCircle2, Clock, Loader2, ShieldAlert, Wrench } from 'lucide-react';
import { AgentStatus, AgentWorkflowNode } from '../types';

interface AgentWorkflowStatusProps {
  workflow: AgentWorkflowNode[];
  highContrast?: boolean;
}

const STATUS_LABELS: Record<AgentStatus, string> = {
  idle: 'Queued',
  running: 'Running',
  completed: 'Completed',
  fallback: 'Fallback Active',
  error: 'Error',
};

/**
 * Displays the 5-stage multi-agent workflow status and execution latency per agent.
 */
export const AgentWorkflowStatus: React.FC<AgentWorkflowStatusProps> = React.memo(
  ({ workflow, highContrast = false }) => {
    return (
      <section aria-labelledby="agent-workflow-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2
            id="agent-workflow-heading"
            className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
          >
            Multi-Agent Pipeline Workflow Status
          </h2>
          <p className={`text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
            Sequential agent handoff from ingestion to emergency dispatch
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {workflow.map((node) => {
            const Icon =
              node.status === 'completed'
                ? CheckCircle2
                : node.status === 'fallback'
                  ? Wrench
                  : node.status === 'running'
                    ? Loader2
                    : node.status === 'error'
                      ? ShieldAlert
                      : Clock;

            const statusColor = highContrast
              ? 'text-yellow-300'
              : node.status === 'completed'
                ? 'text-emerald-800'
                : node.status === 'fallback'
                  ? 'text-amber-800'
                  : node.status === 'error'
                    ? 'text-red-800'
                    : node.status === 'running'
                      ? 'text-sky-800'
                      : 'text-slate-600';

            return (
              <li
                key={node.agent}
                className={`rounded-lg border p-3.5 flex flex-col justify-between ${
                  highContrast
                    ? 'border-yellow-300 bg-black text-white'
                    : 'border-slate-200 bg-white text-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{node.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${statusColor}`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          node.status === 'running' ? 'animate-spin motion-reduce:animate-none' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{STATUS_LABELS[node.status]}</span>
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}
                  >
                    {node.role}
                  </p>
                </div>

                <div
                  className={`mt-3 pt-2 border-t flex items-center justify-between gap-2 text-xs ${
                    highContrast
                      ? 'border-slate-700 text-slate-200'
                      : 'border-slate-100 text-slate-600'
                  }`}
                >
                  <span className="truncate" title={node.summary}>
                    {node.summary}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">{node.durationMs} ms</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }
);
AgentWorkflowStatus.displayName = 'AgentWorkflowStatus';
