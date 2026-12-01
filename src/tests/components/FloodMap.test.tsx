import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FloodMap } from '../../components/FloodMap';
import { CHENNAI_FACILITIES } from '../../config/constants';
import { DispatchPlan, PrioritizedZone } from '../../types';

const ZONES: PrioritizedZone[] = [
  {
    zoneId: 'zone-velachery',
    wardNumber: 178,
    zoneName: 'Velachery',
    basin: 'Adyar',
    rank: 1,
    priorityScore: 89,
    severity: 'Destroyed',
    confidence: 0.94,
    assessmentEngine: 'gemini',
    reasoning: 'Subway flooded',
    indicators: [],
    rainfallMm24h: 186,
    waterDepthCm: 118,
    populationDensityPerSqKm: 24800,
    vulnerableFacilities: { hospitals: 3, schools: 6, substations: 2 },
    coordinates: { lat: 12.9756, lng: 80.2207 },
    georefErrorMetres: 2.3,
    withinGeorefTarget: true,
    imagerySource: 'Sentinel-2',
  },
];

const PLANS: DispatchPlan[] = [
  {
    zoneId: 'zone-velachery',
    zoneName: 'Velachery',
    severity: 'Destroyed',
    priorityRank: 1,
    boatsAssigned: 8,
    ndrfTeamsAssigned: 3,
    medicalUnitsAssigned: 3,
    assignedShelter: CHENNAI_FACILITIES[0],
    assignedHospital: CHENNAI_FACILITIES[4],
    routeWaypoints: [
      [12.9756, 80.2207],
      [12.9815, 80.218],
    ],
    routeDistanceKm: 0.72,
    etaMinutes: 4,
    actionSummary: 'Deploy boats',
  },
];

describe('FloodMap', () => {
  it('renders map container and toggles accessible table alternative', async () => {
    const onSelectZone = vi.fn();
    render(
      <FloodMap
        zones={ZONES}
        facilities={CHENNAI_FACILITIES}
        dispatchPlans={PLANS}
        selectedZoneId="zone-velachery"
        onSelectZone={onSelectZone}
      />
    );

    expect(screen.getByRole('region', { name: /Interactive OpenStreetMap/i })).toBeInTheDocument();

    const user = userEvent.setup();
    const toggleBtn = screen.getByRole('button', { name: /Show Accessible Map Table/i });
    await user.click(toggleBtn);

    expect(screen.getByText(/Accessible Map Data Alternative/i)).toBeInTheDocument();
    expect(screen.getByText(/Velachery \(Ward 178\)/i)).toBeInTheDocument();
    expect(screen.getByText(/2\.30 m/i)).toBeInTheDocument();
  });
});
