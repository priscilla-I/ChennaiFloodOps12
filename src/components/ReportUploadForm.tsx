import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { UploadedAssessmentInput } from '../types';
import { toSafeErrorMessage } from '../utils/errors';
import { validateAssessmentInput, validateImageFile } from '../utils/sanitization';

interface ReportUploadFormProps {
  onSubmitReport: (input: UploadedAssessmentInput) => Promise<void>;
  isSubmitting: boolean;
  highContrast?: boolean;
}

/**
 * Accessible UAV/satellite imagery & field report upload form with client-side MIME,
 * size, and range validation.
 */
export const ReportUploadForm: React.FC<ReportUploadFormProps> = React.memo(
  ({ onSubmitReport, isSubmitting, highContrast = false }) => {
    const [zoneName, setZoneName] = useState('Saidapet');
    const [wardNumber, setWardNumber] = useState('170');
    const [basin, setBasin] = useState('Adyar Riverfront');
    const [imagerySource, setImagerySource] = useState('DJI Phantom 4 RTK UAV');
    const [rainfallMm24h, setRainfallMm24h] = useState('165');
    const [waterDepthCm, setWaterDepthCm] = useState('84');
    const [ndwiScore, setNdwiScore] = useState('0.64');
    const [fieldObservation, setFieldObservation] = useState(
      'Water overtopping Maraimalai Adigal bridge approach; ground-floor shops flooded.'
    );
    const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
    const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
    const [imageName, setImageName] = useState<string>('');
    const [formError, setFormError] = useState<string | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setFormError(null);
      const file = event.target.files?.[0];
      if (!file) {
        setImagePreview(undefined);
        setImageMimeType(undefined);
        setImageName('');
        return;
      }

      try {
        validateImageFile({ type: file.type, size: file.size, name: file.name });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setImagePreview(reader.result);
            setImageMimeType(file.type);
            setImageName(file.name);
          }
        };
        reader.readAsDataURL(file);
      } catch (err) {
        setFormError(toSafeErrorMessage(err));
        event.target.value = '';
      }
    };

    const handleSubmit = async (event: React.FormEvent) => {
      event.preventDefault();
      setFormError(null);

      try {
        const validated = validateAssessmentInput({
          zoneName,
          wardNumber: Number(wardNumber),
          basin,
          imagerySource,
          rainfallMm24h: Number(rainfallMm24h),
          waterDepthCm: Number(waterDepthCm),
          ndwiScore: Number(ndwiScore),
          fieldObservation,
          imageBase64: imagePreview,
          imageMimeType,
          imagePreviewDataUrl: imagePreview,
        });

        await onSubmitReport(validated);
      } catch (err) {
        setFormError(toSafeErrorMessage(err));
      }
    };

    const inputClass = highContrast
      ? 'w-full rounded-md border border-yellow-300 bg-black px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-yellow-300'
      : 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-700';

    return (
      <section
        aria-labelledby="upload-form-heading"
        className={`rounded-lg border p-4 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="pb-3 border-b border-slate-200">
          <h2
            id="upload-form-heading"
            className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
          >
            Ingest New UAV / Field Telemetry Report
          </h2>
          <p className={`text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
            Validates imagery (PNG, JPEG, WebP &le; 4 MB) and re-runs the 5-agent assessment
            pipeline
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {formError && (
            <div
              role="alert"
              id="upload-form-error"
              className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="upload-zone-name" className="block text-xs font-semibold mb-1">
                Chennai Zone Name
              </label>
              <input
                id="upload-zone-name"
                type="text"
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                required
                aria-describedby={formError ? 'upload-form-error' : undefined}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="upload-ward-num" className="block text-xs font-semibold mb-1">
                Ward Number (1–200)
              </label>
              <input
                id="upload-ward-num"
                type="number"
                min={1}
                max={200}
                value={wardNumber}
                onChange={(e) => setWardNumber(e.target.value)}
                required
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="upload-rainfall" className="block text-xs font-semibold mb-1">
                24h Rainfall (mm)
              </label>
              <input
                id="upload-rainfall"
                type="number"
                min={0}
                max={1000}
                value={rainfallMm24h}
                onChange={(e) => setRainfallMm24h(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="upload-depth" className="block text-xs font-semibold mb-1">
                Water Depth (cm)
              </label>
              <input
                id="upload-depth"
                type="number"
                min={0}
                max={600}
                value={waterDepthCm}
                onChange={(e) => setWaterDepthCm(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="upload-ndwi" className="block text-xs font-semibold mb-1">
                NDWI (-1.0 to 1.0)
              </label>
              <input
                id="upload-ndwi"
                type="number"
                step="0.01"
                min={-1}
                max={1}
                value={ndwiScore}
                onChange={(e) => setNdwiScore(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="upload-basin" className="block text-xs font-semibold mb-1">
                Drainage Basin
              </label>
              <input
                id="upload-basin"
                type="text"
                value={basin}
                onChange={(e) => setBasin(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="upload-source" className="block text-xs font-semibold mb-1">
                Imagery / Sensor Source
              </label>
              <input
                id="upload-source"
                type="text"
                value={imagerySource}
                onChange={(e) => setImagerySource(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="upload-observation" className="block text-xs font-semibold mb-1">
              Field Observation
            </label>
            <textarea
              id="upload-observation"
              rows={2}
              value={fieldObservation}
              onChange={(e) => setFieldObservation(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="upload-imagery-file" className="block text-xs font-semibold mb-1">
              Optional Satellite / UAV Image (PNG, JPEG, WebP · Max 4 MB)
            </label>
            <input
              id="upload-imagery-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-700 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold hover:file:bg-slate-100"
            />
            {imagePreview && (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={imagePreview}
                  alt={`Uploaded UAV flood imagery preview for ${zoneName}`}
                  loading="lazy"
                  className="h-14 w-20 rounded border border-slate-300 object-cover"
                />
                <span className="text-xs text-slate-600">{imageName}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              highContrast
                ? 'bg-yellow-300 text-black hover:bg-yellow-200 focus-visible:outline-yellow-300'
                : 'bg-sky-700 text-white hover:bg-sky-800 focus-visible:outline-sky-700'
            }`}
          >
            <UploadCloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isSubmitting ? 'Running Multi-Agent Pipeline...' : 'Ingest & Run Pipeline'}
            </span>
          </button>
        </form>
      </section>
    );
  }
);
ReportUploadForm.displayName = 'ReportUploadForm';
