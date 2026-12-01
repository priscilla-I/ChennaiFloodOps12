import React from 'react';

interface HowItWorksSectionProps {
  highContrast?: boolean;
}

const PIPELINE_STEPS = [
  {
    step: '01. Data Ingestion Agent',
    detail:
      'Normalizes Sentinel-2/SAR satellite feeds, UAV imagery, 24-hour rainfall, water depth gauges, and validated field uploads for Greater Chennai wards.',
  },
  {
    step: '02. Damage Assessment Agent',
    detail:
      'Calls the server-side Gemini multimodal proxy to classify each zone as None, Minor, Major, or Destroyed with confidence scores, automatically engaging a deterministic rule-based hydrological classifier if the API is unreachable.',
  },
  {
    step: '03. Georeferencing Agent',
    detail:
      'Solves a least-squares pixel-to-WGS84 transformation against Ground Control Points and reports positional error in metres against the <=10 m target.',
  },
  {
    step: '04. Prioritization Agent',
    detail:
      'Ranks affected wards by combining weighted flood severity (55%), population density (25%), and vulnerable hospitals, schools, and substations (20%).',
  },
  {
    step: '05. Dispatch / Response Agent',
    detail:
      'Allocates available rescue boats, NDRF teams, and medical units by priority rank and maps evacuation corridors to the nearest open shelter and hospital.',
  },
];

/**
 * Explains the end-to-end multi-agent disaster assessment pipeline directly in the dashboard.
 */
export const HowItWorksSection: React.FC<HowItWorksSectionProps> = React.memo(
  ({ highContrast = false }) => {
    return (
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className={`rounded-lg border p-5 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <h2
          id="how-it-works-heading"
          className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
        >
          How the Multi-Agent Pipeline Works
        </h2>
        <p className={`mt-1 text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
          Traceable 5-agent disaster assessment workflow engineered for &le;10 m georeferencing
          precision
        </p>

        <ol className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {PIPELINE_STEPS.map((item) => (
            <li
              key={item.step}
              className={`rounded-md border p-3 ${
                highContrast ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <h3 className="text-xs font-semibold">{item.step}</h3>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${highContrast ? 'text-slate-200' : 'text-slate-700'}`}
              >
                {item.detail}
              </p>
            </li>
          ))}
        </ol>
      </section>
    );
  }
);
HowItWorksSection.displayName = 'HowItWorksSection';
