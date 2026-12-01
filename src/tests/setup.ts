import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = vi.fn(() => 'blob:mock-url');
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = vi.fn();
}

vi.mock('leaflet', () => {
  const createLayer = () => ({
    bindPopup: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    addTo: vi.fn().mockReturnThis(),
  });

  const createGroup = () => ({
    addTo: vi.fn().mockReturnThis(),
    clearLayers: vi.fn(),
  });

  const createMap = () => ({
    setView: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  });

  return {
    default: {
      map: vi.fn(createMap),
      tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
      layerGroup: vi.fn(createGroup),
      circle: vi.fn(createLayer),
      circleMarker: vi.fn(createLayer),
      polyline: vi.fn(createLayer),
    },
  };
});
