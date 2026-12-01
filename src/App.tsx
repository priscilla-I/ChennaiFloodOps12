import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { executeMultiAgentPipeline } from './agents/pipelineOrchestrator';
import { clearAssessmentCache } from './agents/damageAssessmentAgent';
import { AccessibilityBar } from './components/AccessibilityBar';
import { ActivityLogPanel } from './components/ActivityLogPanel';
import { AgentWorkflowStatus } from './components/AgentWorkflowStatus';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MetricCard } from './components/MetricCard';
import { PriorityZonesTable } from './components/PriorityZonesTable';
import { ReportUploadForm } from './components/ReportUploadForm';
import { ResourceDispatchPanel } from './components/ResourceDispatchPanel';
import { SituationReportExport } from './components/SituationReportExport';
import { TARGET_GEOREF_ERROR_M } from './config/constants';
import {
  AgentActivityEntry,
  AgentWorkflowNode,
  FloodSeverity,
  PipelineResult,
  UploadedAssessmentInput,
} from './types';
import { toSafeErrorMessage } from './utils/errors';

const FloodMap = lazy(() =>
  import('./components/FloodMap').then((mod) => ({ default: mod.FloodMap }))
);

const HowItWorksSection = lazy(() =>
  import('./components/HowItWorksSection').then((mod) => ({ default: mod.HowItWorksSection }))
);

/**
 * Debounces a rapidly changing value to prevent excessive table filtering work.
 */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Root Chennai-FloodOps application component coordinating the 5-agent disaster pipeline,
 * map visualization, priority queues, resource dispatch, and accessibility controls.
 */
export function App(): React.ReactElement {
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [liveWorkflow, setLiveWorkflow] = useState<AgentWorkflowNode[]>([]);
  const [liveLog, setLiveLog] = useState<AgentActivityEntry[]>([]);
  const [customUploads, setCustomUploads] = useState<UploadedAssessmentInput[]>([]);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<FloodSeverity | 'All'>('All');
  const [highContrast, setHighContrast] = useState<boolean>(false);

  const debouncedSearch = useDebouncedValue(searchInput, 180);

  const runPipeline = useCallback(
    async (uploadsToUse: UploadedAssessmentInput[], bustCache = false) => {
      setIsRunning(true);
      setPipelineError(null);
      if (bustCache) {
        clearAssessmentCache();
      }

      try {
        const nextResult = await executeMultiAgentPipeline(uploadsToUse, {
          useAi: true,
          callbacks: {
            onStageUpdate: (workflow, log) => {
              setLiveWorkflow(workflow);
              setLiveLog(log);
            },
          },
        });
        setResult(nextResult);
        setLiveWorkflow(nextResult.workflow);
        setLiveLog(nextResult.activityLog);
        setSelectedZoneId((prev) => prev ?? nextResult.prioritizedZones[0]?.zoneId ?? null);
      } catch (err) {
        setPipelineError(toSafeErrorMessage(err));
      } finally {
        setIsRunning(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void runPipeline([]);
      }
    });
    return () => {
      active = false;
    };
  }, [runPipeline]);

  const handleUploadSubmit = useCallback(
    async (input: UploadedAssessmentInput) => {
      const updated = [input, ...customUploads];
      setCustomUploads(updated);
      await runPipeline(updated);
    },
    [customUploads, runPipeline]
  );

  const handleToggleHighContrast = useCallback(() => {
    setHighContrast((prev) => !prev);
  }, []);

  const summaryMetrics = useMemo(() => {
    if (!result) {
      return {
        totalZones: '0',
        criticalCount: '0',
        meanError: '0.00 m',
        georefPass: false,
        resourcesSummary: '0 boats · 0 teams',
      };
    }
    const criticalCount = result.prioritizedZones.filter(
      (z) => z.severity === 'Destroyed' || z.severity === 'Major'
    ).length;
    const totalBoats = result.dispatchPlans.reduce((sum, p) => sum + p.boatsAssigned, 0);
    const totalTeams = result.dispatchPlans.reduce((sum, p) => sum + p.ndrfTeamsAssigned, 0);

    return {
      totalZones: String(result.prioritizedZones.length),
      criticalCount: String(criticalCount),
      meanError: `${result.meanGeorefErrorMetres.toFixed(2)} m`,
      georefPass: result.georefTargetPass,
      resourcesSummary: `${totalBoats} boats · ${totalTeams} teams`,
    };
  }, [result]);

  return (
    <ErrorBoundary>
      <div
        className={`min-h-screen flex flex-col ${
          highContrast ? 'bg-black text-white' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sky-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <header
          className={`border-b ${
            highContrast ? 'border-yellow-300 bg-black' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-8">
            <a
              href="#main-content"
              className={`text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
                highContrast ? 'text-yellow-300' : 'text-slate-900'
              }`}
            >
              Chennai FloodOps
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              <a
                href="#agent-workflow-heading"
                className="hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Workflow
              </a>
              <a
                href="#flood-map-heading"
                className="hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Operational Map
              </a>
              <a
                href="#priority-table-heading"
                className="hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Priority List
              </a>
              <a
                href="#how-it-works"
                className="hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                How It Works
              </a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void runPipeline(customUploads, true)}
                disabled={isRunning}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  highContrast
                    ? 'bg-yellow-300 text-black hover:bg-yellow-200 focus-visible:outline-yellow-300'
                    : 'bg-sky-700 text-white hover:bg-sky-800 focus-visible:outline-sky-700'
                }`}
              >
                {isRunning ? (
                  <RefreshCw
                    className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isRunning ? 'Assessing...' : 'Run Assessment'}</span>
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6"
        >
          <section
            aria-labelledby="dashboard-title"
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <h1
                id="dashboard-title"
                className={`text-2xl font-bold tracking-tight ${
                  highContrast ? 'text-yellow-300' : 'text-slate-900'
                }`}
              >
                Agentic Disaster Assessment &amp; Emergency Response
              </h1>
              <p className={`mt-1 text-sm ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
                Multi-agent satellite, UAV, and ward telemetry pipeline for Greater Chennai (&le;
                {TARGET_GEOREF_ERROR_M} m georeferencing accuracy target).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AccessibilityBar
                highContrast={highContrast}
                onToggleHighContrast={handleToggleHighContrast}
              />
              <SituationReportExport result={result} highContrast={highContrast} />
            </div>
          </section>

          {pipelineError && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              Pipeline execution error: {pipelineError}
            </div>
          )}

          {result?.usedFallbackForAnyZone && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-md border px-4 py-2.5 text-xs font-medium ${
                highContrast
                  ? 'border-yellow-300 bg-slate-950 text-yellow-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              Damage Assessment Agent operating with deterministic rule-based hydrological fallback
              {result.fallbackReason ? ` (${result.fallbackReason})` : ''}.
            </div>
          )}

          {/* Top Operational KPIs */}
          <section
            aria-label="Key disaster metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <MetricCard
              label="Georeferencing Mean Error"
              value={summaryMetrics.meanError}
              helperText={`Measured across GCPs vs <= ${TARGET_GEOREF_ERROR_M.toFixed(1)} m target`}
              statusTag={summaryMetrics.georefPass ? 'Target Met' : 'Review Required'}
              tone={summaryMetrics.georefPass ? 'pass' : 'warning'}
              highContrast={highContrast}
            />
            <MetricCard
              label="Zones Assessed"
              value={summaryMetrics.totalZones}
              helperText="Satellite, UAV & municipal gauge feeds"
              statusTag={result?.runId ?? 'Initializing'}
              tone="neutral"
              highContrast={highContrast}
            />
            <MetricCard
              label="Major / Destroyed Zones"
              value={summaryMetrics.criticalCount}
              helperText="Requiring active boat or NDRF response"
              statusTag={Number(summaryMetrics.criticalCount) > 0 ? 'Priority Action' : 'Clear'}
              tone={Number(summaryMetrics.criticalCount) > 0 ? 'critical' : 'pass'}
              highContrast={highContrast}
            />
            <MetricCard
              label="Resources Dispatched"
              value={summaryMetrics.resourcesSummary}
              helperText="Allocated to nearest shelters & hospitals"
              statusTag="Active Routing"
              tone="neutral"
              highContrast={highContrast}
            />
          </section>

          <AgentWorkflowStatus workflow={liveWorkflow} highContrast={highContrast} />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 space-y-6">
              <Suspense
                fallback={
                  <div className="rounded-lg border border-slate-200 bg-white p-8 text-sm text-slate-600">
                    Loading interactive Chennai OpenStreetMap view...
                  </div>
                }
              >
                <FloodMap
                  zones={result?.prioritizedZones ?? []}
                  facilities={result?.facilities ?? []}
                  dispatchPlans={result?.dispatchPlans ?? []}
                  selectedZoneId={selectedZoneId}
                  onSelectZone={setSelectedZoneId}
                  highContrast={highContrast}
                />
              </Suspense>

              <PriorityZonesTable
                zones={result?.prioritizedZones ?? []}
                selectedZoneId={selectedZoneId}
                onSelectZone={setSelectedZoneId}
                searchQuery={searchInput}
                filterQuery={debouncedSearch}
                onSearchChange={setSearchInput}
                severityFilter={severityFilter}
                onSeverityFilterChange={setSeverityFilter}
                highContrast={highContrast}
              />

              <ResourceDispatchPanel
                plans={result?.dispatchPlans ?? []}
                selectedZoneId={selectedZoneId}
                onSelectZone={setSelectedZoneId}
                highContrast={highContrast}
              />
            </div>

            <div className="xl:col-span-4 space-y-6">
              <ActivityLogPanel entries={liveLog} highContrast={highContrast} />
              <ReportUploadForm
                onSubmitReport={handleUploadSubmit}
                isSubmitting={isRunning}
                highContrast={highContrast}
              />
            </div>
          </div>

          {/* Preserve debouncedSearch state usage for table reactivity */}
          {debouncedSearch !== searchInput && (
            <span className="sr-only" aria-live="polite">
              Updating zone filter...
            </span>
          )}

          <Suspense
            fallback={
              <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
                Loading pipeline documentation...
              </div>
            }
          >
            <HowItWorksSection highContrast={highContrast} />
          </Suspense>
        </main>

        <footer
          className={`border-t py-4 text-xs ${
            highContrast
              ? 'border-yellow-300 bg-black text-slate-200'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
            <span>Chennai-FloodOps · Greater Chennai Disaster Operations Console</span>
            <span>WCAG 2.1 AA Compliant · Server-Side Gemini Proxy</span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
