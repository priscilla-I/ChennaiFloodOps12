import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Search } from 'lucide-react';
import { DEFAULT_PAGE_SIZE } from '../config/constants';
import { FloodSeverity, PrioritizedZone } from '../types';
import { SeverityBadge } from './AccessibilityBar';

interface PriorityZonesTableProps {
  zones: PrioritizedZone[];
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string) => void;
  searchQuery: string;
  filterQuery?: string;
  onSearchChange: (value: string) => void;
  severityFilter: FloodSeverity | 'All';
  onSeverityFilterChange: (severity: FloodSeverity | 'All') => void;
  highContrast?: boolean;
}

const SEVERITY_OPTIONS: Array<FloodSeverity | 'All'> = [
  'All',
  'Destroyed',
  'Major',
  'Minor',
  'None',
];

/**
 * Searchable, filterable, paginated table of prioritized Chennai flood zones.
 */
export const PriorityZonesTable: React.FC<PriorityZonesTableProps> = React.memo(
  ({
    zones,
    selectedZoneId,
    onSelectZone,
    searchQuery,
    filterQuery,
    onSearchChange,
    severityFilter,
    onSeverityFilterChange,
    highContrast = false,
  }) => {
    const [page, setPage] = useState(1);

    const filteredZones = useMemo(() => {
      const normalized = (filterQuery ?? searchQuery).trim().toLowerCase();
      return zones.filter((zone) => {
        const matchesSeverity = severityFilter === 'All' || zone.severity === severityFilter;
        const matchesQuery =
          normalized.length === 0 ||
          zone.zoneName.toLowerCase().includes(normalized) ||
          zone.basin.toLowerCase().includes(normalized) ||
          String(zone.wardNumber).includes(normalized);
        return matchesSeverity && matchesQuery;
      });
    }, [zones, filterQuery, searchQuery, severityFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredZones.length / DEFAULT_PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);

    const pageItems = useMemo(() => {
      const start = (currentPage - 1) * DEFAULT_PAGE_SIZE;
      return filteredZones.slice(start, start + DEFAULT_PAGE_SIZE);
    }, [filteredZones, currentPage]);

    return (
      <section
        aria-labelledby="priority-table-heading"
        className={`rounded-lg border p-4 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2
              id="priority-table-heading"
              className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
            >
              Prioritized Flood Zones &amp; Georeferencing Accuracy
            </h2>
            <p className={`text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
              Ranked by severity, population density, and critical facilities (target &le;10 m
              error)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <label htmlFor="zone-search-input" className="sr-only">
                Search zones by name, ward, or basin
              </label>
              <Search
                className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="zone-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ward or zone..."
                className={`pl-9 pr-3 py-1.5 text-sm rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  highContrast
                    ? 'border-yellow-300 bg-black text-white placeholder:text-slate-400 focus-visible:outline-yellow-300'
                    : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus-visible:outline-sky-700'
                }`}
              />
            </div>

            <div
              role="group"
              aria-label="Filter zones by flood severity"
              className={`inline-flex flex-wrap items-center gap-1 rounded-md p-1 ${
                highContrast ? 'bg-slate-900 border border-yellow-300' : 'bg-slate-100'
              }`}
            >
              {SEVERITY_OPTIONS.map((option) => {
                const active = severityFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      onSeverityFilterChange(option);
                      setPage(1);
                    }}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      active
                        ? highContrast
                          ? 'bg-yellow-300 text-black'
                          : 'bg-white text-slate-900 shadow-sm'
                        : highContrast
                          ? 'text-slate-200 hover:text-yellow-300'
                          : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {pageItems.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium">
              No zones match the current search or severity filter.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSeverityFilterChange('All');
              }}
              className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600">
                  <th scope="col" className="py-2.5 pr-3 font-semibold">
                    Rank
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">
                    Zone &amp; Basin
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">
                    Severity
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold text-right">
                    Score
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold text-right">
                    Depth
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold text-right">
                    Georef Error
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">
                    Engine
                  </th>
                  <th scope="col" className="py-2.5 font-semibold text-right">
                    Map Focus
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((zone) => {
                  const isSelected = zone.zoneId === selectedZoneId;
                  return (
                    <tr
                      key={zone.zoneId}
                      className={`border-b border-slate-100 transition-colors ${
                        isSelected
                          ? highContrast
                            ? 'bg-slate-900'
                            : 'bg-sky-50/70'
                          : highContrast
                            ? 'hover:bg-slate-950'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 pr-3 font-mono font-semibold tabular-nums">
                        #{zone.rank}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">
                          {zone.zoneName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            (Ward {zone.wardNumber})
                          </span>
                        </div>
                        <div
                          className={`text-xs ${highContrast ? 'text-slate-300' : 'text-slate-600'}`}
                        >
                          {zone.basin} · {zone.vulnerableFacilities.hospitals} hospitals ·{' '}
                          {zone.vulnerableFacilities.schools} schools
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <SeverityBadge severity={zone.severity} highContrast={highContrast} />
                        <div className="mt-1 font-mono text-xs tabular-nums text-slate-600">
                          {Math.round(zone.confidence * 100)}% conf.
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-semibold tabular-nums">
                        {zone.priorityScore.toFixed(1)}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums">
                        {zone.waterDepthCm} cm
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            zone.withinGeorefTarget
                              ? highContrast
                                ? 'text-yellow-300'
                                : 'text-emerald-800'
                              : 'text-red-700'
                          }`}
                        >
                          {zone.georefErrorMetres.toFixed(2)} m
                        </span>
                        <div className="text-xs font-sans text-slate-600">
                          {zone.withinGeorefTarget ? 'Pass <=10 m' : 'Exceeds 10 m'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        {zone.assessmentEngine === 'gemini' ? 'Gemini AI' : 'Rule Fallback'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectZone(zone.zoneId)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${
                            highContrast
                              ? 'border-yellow-300 text-yellow-300 hover:bg-slate-900'
                              : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isSelected ? 'Focused' : 'Inspect'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
            <span>
              Showing {pageItems.length} of {filteredZones.length} zones (Page {currentPage} of{' '}
              {totalPages})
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
PriorityZonesTable.displayName = 'PriorityZonesTable';
