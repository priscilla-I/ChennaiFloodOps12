import { CHENNAI_FACILITIES, TARGET_GEOREF_ERROR_M } from '../config/constants';
import {
  AgentActivityEntry,
  AgentName,
  AgentWorkflowNode,
  PipelineResult,
  UploadedAssessmentInput,
} from '../types';
import { runDamageAssessmentAgent } from './damageAssessmentAgent';
import { runDataIngestionAgent } from './dataIngestionAgent';
import { runDispatchResponseAgent } from './dispatchResponseAgent';
import { runGeoreferencingAgent } from './georeferencingAgent';
import { runPrioritizationAgent } from './prioritizationAgent';

export interface OrchestratorCallbacks {
  onStageUpdate?: (workflow: AgentWorkflowNode[], log: AgentActivityEntry[]) => void;
}

function makeLogEntry(
  agent: AgentName,
  level: AgentActivityEntry['level'],
  message: string,
  handoffTo?: AgentName
): AgentActivityEntry {
  return {
    id: `${agent}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: new Date().toISOString(),
    agent,
    level,
    message,
    handoffTo,
  };
}

/**
 * Coordinates the 5-agent disaster assessment and emergency response pipeline,
 * streaming reasoning logs and stage statuses to the dashboard.
 */
export async function executeMultiAgentPipeline(
  customUploads: UploadedAssessmentInput[] = [],
  options: { useAi?: boolean; callbacks?: OrchestratorCallbacks } = {}
): Promise<PipelineResult> {
  const workflow: AgentWorkflowNode[] = [
    {
      agent: 'DataIngestionAgent',
      label: '1. Data Ingestion',
      role: 'Loads Sentinel/UAV imagery, rainfall, water depth & GCPs',
      status: 'idle',
      durationMs: 0,
      summary: 'Waiting to ingest feeds',
    },
    {
      agent: 'DamageAssessmentAgent',
      label: '2. Damage Assessment',
      role: 'Classifies severity (None/Minor/Major/Destroyed) via Gemini + fallback',
      status: 'idle',
      durationMs: 0,
      summary: 'Awaiting ingested records',
    },
    {
      agent: 'GeoreferencingAgent',
      label: '3. Georeferencing',
      role: 'Converts pixel centroids to WGS84 coordinates (target <=10 m)',
      status: 'idle',
      durationMs: 0,
      summary: 'Awaiting orthorectified centroids',
    },
    {
      agent: 'PrioritizationAgent',
      label: '4. Prioritization',
      role: 'Ranks zones by severity, density, and hospitals/schools',
      status: 'idle',
      durationMs: 0,
      summary: 'Awaiting classified & georeferenced zones',
    },
    {
      agent: 'DispatchResponseAgent',
      label: '5. Dispatch & Routing',
      role: 'Allocates boats, NDRF teams, medical units & evacuation corridors',
      status: 'idle',
      durationMs: 0,
      summary: 'Awaiting priority ranking',
    },
  ];

  const log: AgentActivityEntry[] = [];
  const notify = () => {
    options.callbacks?.onStageUpdate?.([...workflow], [...log]);
  };

  // Stage 1: Data Ingestion
  const t1 = performance.now();
  workflow[0].status = 'running';
  notify();
  const zones = runDataIngestionAgent(customUploads);
  workflow[0].durationMs = Math.max(1, Math.round(performance.now() - t1));
  workflow[0].status = 'completed';
  workflow[0].summary = `Ingested ${zones.length} Chennai zones (${customUploads.length} uploaded)`;
  log.push(
    makeLogEntry(
      'DataIngestionAgent',
      'handoff',
      `Loaded ${zones.length} multi-source feeds (Sentinel-2, Cartosat-3, UAV, ward gauges) across Adyar, Cooum & Buckingham basins.`,
      'DamageAssessmentAgent'
    )
  );
  notify();

  // Stage 2: Damage Assessment
  const t2 = performance.now();
  workflow[1].status = 'running';
  notify();
  const { assessments, fallbackReason } = await runDamageAssessmentAgent(zones, {
    useAi: options.useAi,
  });
  const usedFallbackForAnyZone = assessments.some((a) => a.engine === 'rule-based-fallback');
  workflow[1].durationMs = Math.max(1, Math.round(performance.now() - t2));
  workflow[1].status = usedFallbackForAnyZone ? 'fallback' : 'completed';
  const destroyedCount = assessments.filter((a) => a.severity === 'Destroyed').length;
  const majorCount = assessments.filter((a) => a.severity === 'Major').length;
  workflow[1].summary = usedFallbackForAnyZone
    ? `Rule-based fallback active (${destroyedCount} Destroyed, ${majorCount} Major)`
    : `Gemini classified ${assessments.length} zones (${destroyedCount} Destroyed, ${majorCount} Major)`;

  if (fallbackReason) {
    log.push(
      makeLogEntry(
        'DamageAssessmentAgent',
        'warning',
        `Gemini API unavailable (${fallbackReason}). Activated deterministic rule-based hydrological classifier fallback.`
      )
    );
  }
  log.push(
    makeLogEntry(
      'DamageAssessmentAgent',
      'handoff',
      `Classified ${assessments.length} zones: ${destroyedCount} Destroyed, ${majorCount} Major. Passing severity & confidence scores to Georeferencing Agent.`,
      'GeoreferencingAgent'
    )
  );
  notify();

  // Stage 3: Georeferencing
  const t3 = performance.now();
  workflow[2].status = 'running';
  notify();
  const georef = runGeoreferencingAgent(zones);
  workflow[2].durationMs = Math.max(1, Math.round(performance.now() - t3));
  workflow[2].status = 'completed';
  workflow[2].summary = `Mean error ${georef.meanErrorMetres.toFixed(2)} m (target <= ${TARGET_GEOREF_ERROR_M} m)`;
  log.push(
    makeLogEntry(
      'GeoreferencingAgent',
      georef.targetMet ? 'success' : 'warning',
      `Transformed pixel centroids via Ground Control Points. Mean positional error: ${georef.meanErrorMetres.toFixed(2)} m (${georef.targetMet ? 'within' : 'exceeds'} ${TARGET_GEOREF_ERROR_M} m target).`,
      'PrioritizationAgent'
    )
  );
  notify();

  // Stage 4: Prioritization
  const t4 = performance.now();
  workflow[3].status = 'running';
  notify();
  const prioritizedZones = runPrioritizationAgent(zones, assessments, georef.results);
  workflow[3].durationMs = Math.max(1, Math.round(performance.now() - t4));
  workflow[3].status = 'completed';
  const topZone = prioritizedZones[0];
  workflow[3].summary = topZone
    ? `Top priority: ${topZone.zoneName} (score ${topZone.priorityScore})`
    : 'No zones ranked';
  log.push(
    makeLogEntry(
      'PrioritizationAgent',
      'handoff',
      `Ranked ${prioritizedZones.length} zones by severity, population density & hospital/school exposure. Top urgency: ${topZone?.zoneName ?? 'N/A'} (${topZone?.priorityScore ?? 0}).`,
      'DispatchResponseAgent'
    )
  );
  notify();

  // Stage 5: Dispatch & Response
  const t5 = performance.now();
  workflow[4].status = 'running';
  notify();
  const dispatchPlans = runDispatchResponseAgent(prioritizedZones, CHENNAI_FACILITIES);
  const totalBoats = dispatchPlans.reduce((sum, p) => sum + p.boatsAssigned, 0);
  const totalTeams = dispatchPlans.reduce((sum, p) => sum + p.ndrfTeamsAssigned, 0);
  workflow[4].durationMs = Math.max(1, Math.round(performance.now() - t5));
  workflow[4].status = 'completed';
  workflow[4].summary = `Dispatched ${totalBoats} boats & ${totalTeams} NDRF teams`;
  log.push(
    makeLogEntry(
      'DispatchResponseAgent',
      'success',
      `Generated ${dispatchPlans.length} evacuation/supply routes: allocated ${totalBoats} rescue boats and ${totalTeams} NDRF teams to nearest shelters and hospitals.`
    )
  );
  notify();

  return {
    runId: `RUN-${Date.now().toString(36).toUpperCase()}`,
    completedAtIso: new Date().toISOString(),
    meanGeorefErrorMetres: georef.meanErrorMetres,
    georefTargetMetres: TARGET_GEOREF_ERROR_M,
    georefTargetPass: georef.targetMet,
    usedFallbackForAnyZone,
    fallbackReason,
    workflow,
    prioritizedZones,
    dispatchPlans,
    facilities: CHENNAI_FACILITIES,
    activityLog: log,
  };
}
