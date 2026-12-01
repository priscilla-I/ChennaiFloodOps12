import { EmergencyFacility, FloodSeverity, IngestedZoneRecord } from '../types';

/**
 * Target mean positional accuracy (in metres) required by the problem statement.
 */
export const TARGET_GEOREF_ERROR_M = 10.0;

/**
 * Upload & validation limits enforced client- and server-side.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

/**
 * Cache TTL in milliseconds for Gemini assessment responses.
 */
export const ASSESSMENT_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Default page size for paginated tables and logs to preserve UI responsiveness.
 */
export const DEFAULT_PAGE_SIZE = 5;

/**
 * Severity weights used by the Prioritization Agent.
 */
export const SEVERITY_WEIGHTS: Record<FloodSeverity, number> = {
  None: 0,
  Minor: 22,
  Major: 62,
  Destroyed: 100,
};

/**
 * Geographic bounding box for Greater Chennai map centering and validation.
 */
export const CHENNAI_MAP_CENTER: [number, number] = [12.9716, 80.181];
export const CHENNAI_MAP_DEFAULT_ZOOM = 11;

/**
 * Total available regional response inventory for dispatch allocation.
 */
export const REGIONAL_RESPONSE_INVENTORY = {
  boats: 32,
  ndrfTeams: 14,
  medicalUnits: 16,
} as const;

/**
 * Sample satellite, UAV, and sensor dataset for flood-prone Greater Chennai neighborhoods.
 */
export const SAMPLE_CHENNAI_ZONES: IngestedZoneRecord[] = [
  {
    id: 'zone-velachery',
    wardNumber: 178,
    zoneName: 'Velachery',
    basin: 'Adyar / Pallikaranai Marsh',
    imagerySource: 'Sentinel-2 MSI + DJI Matrice 300 UAV',
    capturedAtIso: '2026-11-30T17:15:00+05:30',
    rainfallMm24h: 186,
    waterDepthCm: 118,
    ndwiScore: 0.74,
    populationDensityPerSqKm: 24800,
    vulnerableFacilities: { hospitals: 3, schools: 6, substations: 2 },
    pixelCentroid: { x: 1024, y: 768 },
    referenceCenter: { lat: 12.9756, lng: 80.2207 },
    groundControlPoints: [
      {
        id: 'gcp-vel-1',
        label: 'Vijayanagar Junction Overpass',
        pixelX: 980,
        pixelY: 740,
        truthLat: 12.9769,
        truthLng: 80.2193,
      },
      {
        id: 'gcp-vel-2',
        label: 'Velachery MRTS Station Roof',
        pixelX: 1068,
        pixelY: 796,
        truthLat: 12.9743,
        truthLng: 80.2221,
      },
      {
        id: 'gcp-vel-3',
        label: 'Taramani Link Canal Weir',
        pixelX: 1090,
        pixelY: 722,
        truthLat: 12.9778,
        truthLng: 80.2229,
      },
    ],
    fieldObservation:
      'Subway submerged above 1.1 m; ground-floor residential blocks inundated along 100 Feet Bypass Road and Vijayanagar.',
  },
  {
    id: 'zone-mudichur',
    wardNumber: 166,
    zoneName: 'Mudichur',
    basin: 'Adyar Upper Catchment',
    imagerySource: 'Cartosat-3 Orthorectified + UAV Thermal',
    capturedAtIso: '2026-11-30T17:08:00+05:30',
    rainfallMm24h: 204,
    waterDepthCm: 146,
    ndwiScore: 0.82,
    populationDensityPerSqKm: 16400,
    vulnerableFacilities: { hospitals: 2, schools: 5, substations: 2 },
    pixelCentroid: { x: 640, y: 512 },
    referenceCenter: { lat: 12.9128, lng: 80.0715 },
    groundControlPoints: [
      {
        id: 'gcp-mud-1',
        label: 'Mudichur Outer Ring Culvert',
        pixelX: 600,
        pixelY: 488,
        truthLat: 12.9141,
        truthLng: 80.0701,
      },
      {
        id: 'gcp-mud-2',
        label: 'Varadarajapuram Causeway',
        pixelX: 684,
        pixelY: 536,
        truthLat: 12.9115,
        truthLng: 80.0729,
      },
      {
        id: 'gcp-mud-3',
        label: 'Mannivakkam Tank Bund',
        pixelX: 620,
        pixelY: 552,
        truthLat: 12.9107,
        truthLng: 80.0708,
      },
    ],
    fieldObservation:
      'Chembarambakkam surplus discharge breached low bunds; severe roof-level marooning in Varadarajapuram and Mudichur layouts.',
  },
  {
    id: 'zone-pallikaranai',
    wardNumber: 188,
    zoneName: 'Pallikaranai',
    basin: 'Buckingham Canal / Marshland',
    imagerySource: 'Sentinel-1 SAR + Fixed-Wing UAV',
    capturedAtIso: '2026-11-30T17:12:00+05:30',
    rainfallMm24h: 172,
    waterDepthCm: 92,
    ndwiScore: 0.68,
    populationDensityPerSqKm: 19200,
    vulnerableFacilities: { hospitals: 2, schools: 4, substations: 1 },
    pixelCentroid: { x: 820, y: 610 },
    referenceCenter: { lat: 12.9369, lng: 80.2094 },
    groundControlPoints: [
      {
        id: 'gcp-pal-1',
        label: 'Kamakoti Nagar Radial Bridge',
        pixelX: 786,
        pixelY: 582,
        truthLat: 12.9384,
        truthLng: 80.2082,
      },
      {
        id: 'gcp-pal-2',
        label: 'Narayanapuram Lake Sluice',
        pixelX: 856,
        pixelY: 638,
        truthLat: 12.9354,
        truthLng: 80.2106,
      },
      {
        id: 'gcp-pal-3',
        label: 'Velachery-Tambaram Rd Junction',
        pixelX: 804,
        pixelY: 650,
        truthLat: 12.9347,
        truthLng: 80.2088,
      },
    ],
    fieldObservation:
      'Marshland backflow obstructing radial storm drains; arterial approach lanes impassable for light vehicles.',
  },
  {
    id: 'zone-tambaram',
    wardNumber: 164,
    zoneName: 'Tambaram',
    basin: 'Adyar / Chembarambakkam Feeder',
    imagerySource: 'PlanetScope 3m + Quadcopter UAV',
    capturedAtIso: '2026-11-30T17:04:00+05:30',
    rainfallMm24h: 149,
    waterDepthCm: 64,
    ndwiScore: 0.54,
    populationDensityPerSqKm: 21500,
    vulnerableFacilities: { hospitals: 4, schools: 7, substations: 2 },
    pixelCentroid: { x: 512, y: 512 },
    referenceCenter: { lat: 12.9249, lng: 80.1 },
    groundControlPoints: [
      {
        id: 'gcp-tam-1',
        label: 'Tambaram Railway Yard Footbridge',
        pixelX: 480,
        pixelY: 486,
        truthLat: 12.9262,
        truthLng: 80.0989,
      },
      {
        id: 'gcp-tam-2',
        label: 'Chromepet GST Sub-arterial',
        pixelX: 544,
        pixelY: 538,
        truthLat: 12.9236,
        truthLng: 80.1011,
      },
      {
        id: 'gcp-tam-3',
        label: 'Irumbuliyur Flyover Ramp',
        pixelX: 492,
        pixelY: 550,
        truthLat: 12.923,
        truthLng: 80.0993,
      },
    ],
    fieldObservation:
      'Hospital approach road experiencing knee-deep waterlogging; commuter rail subway pumps operating at 85% capacity.',
  },
  {
    id: 'zone-adyar',
    wardNumber: 175,
    zoneName: 'Adyar',
    basin: 'Adyar Estuary',
    imagerySource: 'Sentinel-2 MSI + Municipal Gauge Feed',
    capturedAtIso: '2026-11-30T17:18:00+05:30',
    rainfallMm24h: 118,
    waterDepthCm: 28,
    ndwiScore: 0.34,
    populationDensityPerSqKm: 22900,
    vulnerableFacilities: { hospitals: 3, schools: 5, substations: 1 },
    pixelCentroid: { x: 900, y: 450 },
    referenceCenter: { lat: 13.0012, lng: 80.2565 },
    groundControlPoints: [
      {
        id: 'gcp-ady-1',
        label: 'Thiru Vi Ka Bridge Pier',
        pixelX: 872,
        pixelY: 426,
        truthLat: 13.0024,
        truthLng: 80.2555,
      },
      {
        id: 'gcp-ady-2',
        label: 'Sardar Patel Rd Intersection',
        pixelX: 928,
        pixelY: 474,
        truthLat: 13.0,
        truthLng: 80.2575,
      },
      {
        id: 'gcp-ady-3',
        label: 'Kotturpuram Canal Lock',
        pixelX: 858,
        pixelY: 470,
        truthLat: 13.0002,
        truthLng: 80.255,
      },
    ],
    fieldObservation:
      'Estuary sandbar cleared; minor kerbside pooling on low cross streets with functional storm-water drainage.',
  },
  {
    id: 'zone-korattur',
    wardNumber: 84,
    zoneName: 'Korattur',
    basin: 'Cooum / Korattur Surplus',
    imagerySource: 'Cartosat-3 + Municipal UAV',
    capturedAtIso: '2026-11-30T17:10:00+05:30',
    rainfallMm24h: 134,
    waterDepthCm: 42,
    ndwiScore: 0.46,
    populationDensityPerSqKm: 18700,
    vulnerableFacilities: { hospitals: 1, schools: 4, substations: 2 },
    pixelCentroid: { x: 740, y: 400 },
    referenceCenter: { lat: 13.1112, lng: 80.1834 },
    groundControlPoints: [
      {
        id: 'gcp-kor-1',
        label: 'Korattur Lake Surplus Weir',
        pixelX: 710,
        pixelY: 378,
        truthLat: 13.1123,
        truthLng: 80.1823,
      },
      {
        id: 'gcp-kor-2',
        label: 'North Avenue Substation',
        pixelX: 770,
        pixelY: 422,
        truthLat: 13.1101,
        truthLng: 80.1845,
      },
      {
        id: 'gcp-kor-3',
        label: 'Padi Rail Overbridge',
        pixelX: 752,
        pixelY: 368,
        truthLat: 13.1128,
        truthLng: 80.1838,
      },
    ],
    fieldObservation:
      'Surplus channel spilling over North Avenue footpath; substation plinth dry and under continuous monitoring.',
  },
];

/**
 * Verified relief shelters and hospitals across Greater Chennai.
 */
export const CHENNAI_FACILITIES: EmergencyFacility[] = [
  {
    id: 'sh-velachery-school',
    name: 'Velachery Corporation Relief Camp',
    type: 'shelter',
    wardNumber: 178,
    lat: 12.9815,
    lng: 80.218,
    capacity: 450,
    available: 190,
  },
  {
    id: 'sh-tambaram-hall',
    name: 'Tambaram Municipal Relief Center',
    type: 'shelter',
    wardNumber: 164,
    lat: 12.9278,
    lng: 80.1142,
    capacity: 520,
    available: 280,
  },
  {
    id: 'sh-pallikaranai-high',
    name: 'Pallikaranai Govt. High School Shelter',
    type: 'shelter',
    wardNumber: 188,
    lat: 12.9445,
    lng: 80.205,
    capacity: 380,
    available: 165,
  },
  {
    id: 'sh-ambattur-center',
    name: 'Korattur TNHB Community Shelter',
    type: 'shelter',
    wardNumber: 84,
    lat: 13.1065,
    lng: 80.1755,
    capacity: 300,
    available: 140,
  },
  {
    id: 'hosp-guindy-king',
    name: 'King Institute Multi-Speciality Hospital',
    type: 'hospital',
    wardNumber: 170,
    lat: 13.0114,
    lng: 80.2197,
    capacity: 220,
    available: 68,
  },
  {
    id: 'hosp-chromepet-gh',
    name: 'Tambaram Taluk Government Hospital',
    type: 'hospital',
    wardNumber: 164,
    lat: 12.9489,
    lng: 80.1384,
    capacity: 180,
    available: 54,
  },
  {
    id: 'hosp-adyar-fortis',
    name: 'Adyar Coastal Emergency Medical Unit',
    type: 'hospital',
    wardNumber: 175,
    lat: 13.0068,
    lng: 80.2528,
    capacity: 150,
    available: 62,
  },
  {
    id: 'hosp-kilpauk-gh',
    name: 'Kilpauk Medical College Hospital',
    type: 'hospital',
    wardNumber: 102,
    lat: 13.0785,
    lng: 80.2435,
    capacity: 320,
    available: 95,
  },
];
