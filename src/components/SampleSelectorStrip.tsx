import { ClipboardList } from 'lucide-react';
import { UNKNOWN_SAMPLES } from '../data/labContent';

interface SampleSelectorStripProps {
  sampleId: string;
  onChangeSample: (id: string) => void;
}

export function SampleSelectorStrip({
  sampleId,
  onChangeSample,
}: SampleSelectorStripProps) {
  return (
    <section className="bg-slate-100 border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm text-slate-800">
          <ClipboardList className="w-4 h-4 text-sky-700 shrink-0" />
          <span className="font-medium">
            Record all observations, buret readings, calculations, and answers in your printed lab
            packet as you complete each part.
          </span>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 shrink-0">
          <span className="font-medium text-slate-600 whitespace-nowrap">Assigned Sample</span>
          <select
            value={sampleId}
            onChange={(e) => onChangeSample(e.target.value)}
            className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            {UNKNOWN_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} · {s.sourceLabel}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
