import { useState } from 'react';
import { Droplets, RotateCcw, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Part1Data, SpotPlateWell } from '../types/lab';

interface Part1IdentificationProps {
  data: Part1Data;
  sampleLabel: string;
  onChange: (next: Part1Data) => void;
  onAdvanceToPart2: () => void;
}

type WellKey = 'wellContaminated' | 'wellDistilled';

function getWellAppearance(well: SpotPlateWell) {
  const totalDrops = well.waterDrops + well.bufferDrops + well.ebtDrops;
  if (totalDrops === 0) {
    return {
      fill: 'transparent',
      label: 'Empty well',
      sublabel: 'Add water sample, AC buffer, and EBT indicator',
      state: 'empty' as const,
    };
  }
  if (well.ebtDrops === 0) {
    return {
      fill: 'rgba(224, 242, 254, 0.55)',
      label: 'Colorless (Clear)',
      sublabel:
        well.waterDrops > 0
          ? 'Solution is colorless before adding EBT'
          : 'Buffer only — add water sample & EBT',
      state: 'colorless' as const,
    };
  }
  if (well.waterDrops === 0) {
    return {
      fill: '#2563EB',
      label: 'Blue (No water sample)',
      sublabel: 'Add 10 drops of water sample first',
      state: 'incomplete' as const,
    };
  }
  if (well.bufferDrops < 5) {
    return {
      fill: '#7E22CE',
      label: 'Unbuffered Violet',
      sublabel: 'Add 10 drops of AC Buffer to stabilize pH ~10',
      state: 'unbuffered' as const,
    };
  }
  if (well.waterType === 'contaminated') {
    return {
      fill: '#9F1239',
      label: 'Wine Red (Ca²⁺–EBT Complex)',
      sublabel: 'EBT bound to Ca²⁺ ions',
      state: 'wine-red' as const,
    };
  }
  return {
    fill: '#1D4ED8',
    label: 'Blue (Free EBT, No Ca²⁺)',
    sublabel: 'No calcium ions present to bind EBT',
    state: 'blue' as const,
  };
}

export function Part1Identification({
  data,
  sampleLabel,
  onChange,
  onAdvanceToPart2,
}: Part1IdentificationProps) {
  const [selectedWell, setSelectedWell] = useState<WellKey>('wellContaminated');
  const [viewMode, setViewMode] = useState<'macro' | 'molecular'>('macro');
  const [benchNotice, setBenchNotice] = useState<string | null>(null);
  const [droppingKey, setDroppingKey] = useState<{
    well: WellKey;
    color: string;
    id: number;
  } | null>(null);
  const [feedbackQ1, setFeedbackQ1] = useState<string | null>(null);
  const [feedbackQ2, setFeedbackQ2] = useState<string | null>(null);

  const activeWell = data[selectedWell];

  const triggerDropAnim = (well: WellKey, color: string) => {
    setDroppingKey({ well, color, id: Date.now() });
    window.setTimeout(() => {
      setDroppingKey((prev) => (prev?.well === well ? null : prev));
    }, 350);
  };

  const addReagent = (
    reagent: 'contaminated' | 'distilled' | 'buffer' | 'ebt',
    amount: number
  ) => {
    setBenchNotice(null);
    const current = data[selectedWell];

    if (reagent === 'contaminated' || reagent === 'distilled') {
      if (current.waterType !== 'none' && current.waterType !== reagent) {
        setBenchNotice(
          `This well already contains ${
            current.waterType === 'contaminated' ? 'contaminated water' : 'distilled water'
          }. Rinse the well before switching water samples.`
        );
        return;
      }
      if (current.waterDrops + amount > 15) {
        setBenchNotice('Well capacity reached (max 15 drops water). Target is 10 drops.');
        return;
      }
      triggerDropAnim(selectedWell, '#bae6fd');
      onChange({
        ...data,
        [selectedWell]: {
          ...current,
          waterType: reagent,
          waterDrops: current.waterDrops + amount,
        },
      });
      return;
    }

    if (reagent === 'buffer') {
      if (current.bufferDrops + amount > 15) {
        setBenchNotice('Target is 10 drops of AC Buffer.');
        return;
      }
      triggerDropAnim(selectedWell, '#e2e8f0');
      onChange({
        ...data,
        [selectedWell]: {
          ...current,
          bufferDrops: current.bufferDrops + amount,
        },
      });
      return;
    }

    if (reagent === 'ebt') {
      if (current.ebtDrops >= 3) {
        setBenchNotice('Only 1 drop of EBT indicator is needed (max 3 drops).');
        return;
      }
      triggerDropAnim(selectedWell, '#9f1239');
      onChange({
        ...data,
        [selectedWell]: {
          ...current,
          ebtDrops: current.ebtDrops + amount,
        },
      });
    }
  };

  const resetWell = (wellKey: WellKey) => {
    setBenchNotice(null);
    onChange({
      ...data,
      [wellKey]: { waterDrops: 0, waterType: 'none', bufferDrops: 0, ebtDrops: 0 },
    });
  };

  const checkQ1 = () => {
    const text = data.q1WhyDI.toLowerCase();
    if (!text.trim()) {
      setFeedbackQ1('Write your explanation first before checking.');
      return;
    }
    if (
      text.includes('control') ||
      text.includes('compare') ||
      text.includes('baseline') ||
      text.includes('no calcium') ||
      text.includes('no ions') ||
      text.includes('negative')
    ) {
      setFeedbackQ1(
        'Strong explanation: DI water serves as a negative control with zero Ca²⁺ ions, showing what the blue EBT color looks like when no calcium is present.'
      );
    } else {
      setFeedbackQ1(
        'Hint: Think about experimental controls. How does testing pure water (with no calcium ions) help you interpret the color in the contaminated sample?'
      );
    }
  };

  const checkQ2 = () => {
    const text = data.q2HowKnowCalcium.toLowerCase();
    if (!text.trim()) {
      setFeedbackQ2('Write your explanation first before checking.');
      return;
    }
    if (
      (text.includes('red') || text.includes('wine')) &&
      (text.includes('blue') || text.includes('ebt') || text.includes('bind') || text.includes('control'))
    ) {
      setFeedbackQ2(
        'Correct: EBT turns wine red when bound to Ca²⁺ ions (whereas the DI control without Ca²⁺ turned blue), confirming calcium ions are present in the contaminated sample.'
      );
    } else {
      setFeedbackQ2(
        'Hint: Compare the final color of the contaminated water well (wine red) against the DI water control (blue) and explain what EBT binds to.'
      );
    }
  };

  const well1App = getWellAppearance(data.wellContaminated);
  const well2App = getWellAppearance(data.wellDistilled);

  const well1Ready =
    data.wellContaminated.waterType === 'contaminated' &&
    data.wellContaminated.waterDrops >= 10 &&
    data.wellContaminated.bufferDrops >= 10 &&
    data.wellContaminated.ebtDrops >= 1;

  const well2Ready =
    data.wellDistilled.waterType === 'distilled' &&
    data.wellDistilled.waterDrops >= 10 &&
    data.wellDistilled.bufferDrops >= 10 &&
    data.wellDistilled.ebtDrops >= 1;

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
            Unit 4.1 · Qualitative Identification
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
            Part 1 Lab: Identification of Calcium Ions
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
            Use Eriochrome Black T (EBT) indicator dye and AC Buffer on a spot plate to test{' '}
            <span className="font-medium text-slate-800">{sampleLabel}</span> alongside a distilled
            water control.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('macro')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'macro'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Spot Plate Bench
          </button>
          <button
            type="button"
            onClick={() => setViewMode('molecular')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'molecular'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Molecular Dye View
          </button>
        </div>
      </div>

      {/* Lab Procedure at Top */}
      <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-2.5">Lab Procedure</h2>
        <ol className="space-y-1.5 text-sm text-slate-700 list-decimal pl-5">
          <li>
            Put <span className="font-mono font-medium">10 drops</span> of the contaminated water
            sample into Well 1 in the spot plate along with{' '}
            <span className="font-mono font-medium">10 drops</span> of AC buffer and{' '}
            <span className="font-mono font-medium">1 drop</span> of EBT. Record the color in
            your data table (before and after) and in your printed lab packet.
          </li>
          <li>
            In Well 2, put <span className="font-mono font-medium">10 drops</span> of distilled
            water along with <span className="font-mono font-medium">10 drops</span> of AC buffer
            and <span className="font-mono font-medium">1 drop</span> of EBT. Record the color in
            your data table (before and after) and in your printed lab packet.
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Interactive Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Ceramic Spot Plate Apparatus
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click a well to select it, then dispense reagents from the dropper bench below.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span>
                  Selected:{' '}
                  <strong className="text-slate-900">
                    {selectedWell === 'wellContaminated' ? 'Well 1 (Contaminated)' : 'Well 2 (DI Control)'}
                  </strong>
                </span>
              </div>
            </div>

            {viewMode === 'macro' ? (
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 md:p-8">
                {/* Ceramic Spot Plate */}
                <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-300 shadow-sm p-6 md:p-8">
                  <div className="grid grid-cols-2 gap-8">
                    {(
                      [
                        {
                          key: 'wellContaminated' as WellKey,
                          title: 'Well 1',
                          subtitle: 'Contaminated Water',
                          well: data.wellContaminated,
                          app: well1App,
                          ready: well1Ready,
                        },
                        {
                          key: 'wellDistilled' as WellKey,
                          title: 'Well 2',
                          subtitle: 'Distilled Water (DI)',
                          well: data.wellDistilled,
                          app: well2App,
                          ready: well2Ready,
                        },
                      ] as const
                    ).map((item) => {
                      const isSelected = selectedWell === item.key;
                      const totalDrops =
                        item.well.waterDrops + item.well.bufferDrops + item.well.ebtDrops;
                      const liquidScale = Math.min(1, totalDrops / 21);

                      return (
                        <div key={item.key} className="flex flex-col items-center">
                          <div className="flex items-center justify-between w-full mb-3 px-1">
                            <div>
                              <span className="text-sm font-semibold text-slate-900">
                                {item.title}
                              </span>
                              <span className="text-xs text-slate-500 block">{item.subtitle}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => resetWell(item.key)}
                              title={`Rinse ${item.title}`}
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedWell(item.key)}
                            className={`relative w-36 h-36 rounded-full flex items-center justify-center transition-all focus-visible:outline-none ${
                              isSelected
                                ? 'ring-4 ring-sky-600/30 border-2 border-sky-700 bg-slate-50'
                                : 'border-2 border-slate-200 bg-slate-50 hover:border-slate-300'
                            }`}
                            aria-label={`Select ${item.title}: ${item.subtitle}`}
                          >
                            {/* Falling drop animation */}
                            <AnimatePresence>
                              {droppingKey?.well === item.key && (
                                <motion.div
                                  key={droppingKey.id}
                                  initial={{ y: -48, opacity: 0.9, scale: 0.7 }}
                                  animate={{ y: 0, opacity: 0, scale: 1.1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.32, ease: 'easeIn' }}
                                  className="absolute z-20 w-4 h-5 rounded-full pointer-events-none"
                                  style={{ backgroundColor: droppingKey.color }}
                                />
                              )}
                            </AnimatePresence>

                            {/* Ceramic Well Inner Rim */}
                            <div className="w-28 h-28 rounded-full bg-slate-200/70 shadow-inner flex items-center justify-center overflow-hidden relative">
                              {/* Liquid Fill */}
                              <motion.div
                                className="rounded-full transition-colors duration-300"
                                animate={{
                                  scale: totalDrops === 0 ? 0 : 0.45 + liquidScale * 0.52,
                                  opacity: totalDrops === 0 ? 0 : 0.92,
                                }}
                                transition={{ duration: 0.2 }}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  backgroundColor: item.app.fill,
                                  boxShadow:
                                    totalDrops > 0
                                      ? 'inset 0 4px 10px rgba(255,255,255,0.35)'
                                      : 'none',
                                }}
                              />
                              {totalDrops === 0 && (
                                <span className="text-xs font-mono text-slate-400">Empty</span>
                              )}
                            </div>
                          </button>

                          {/* Explicit text color readout (Never hue-only!) */}
                          <div className="mt-3 text-center">
                            <p className="text-xs font-semibold text-slate-900">
                              {item.app.label}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">{item.app.sublabel}</p>
                            <p className="text-xs font-mono tabular-nums text-slate-600 mt-2">
                              Water: {item.well.waterDrops}/10 · Buffer: {item.well.bufferDrops}/10 · EBT: {item.well.ebtDrops}/1
                            </p>
                            {item.ready && (
                              <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 mt-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Sample complete
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Molecular Dye View */
              <div className="bg-slate-900 text-slate-100 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Molecular Interaction: EBT Indicator Behavior at pH 10
                  </h3>
                  <span className="text-xs font-mono text-slate-400">
                    Buffer maintains pH ~ 10.0
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                    <p className="text-xs font-mono text-rose-300 mb-2">
                      Well 1 · Contaminated Water (Ca²⁺ Present)
                    </p>
                    <svg viewBox="0 0 260 120" className="w-full h-28">
                      <rect width="260" height="120" rx="8" fill="#4c0519" fillOpacity="0.45" />
                      {/* Ca2+ ions bound to EBT */}
                      {[
                        { x: 65, y: 45 },
                        { x: 145, y: 72 },
                        { x: 205, y: 42 },
                      ].map((pt, idx) => (
                        <g key={idx}>
                          <circle cx={pt.x} cy={pt.y} r="13" fill="#e11d48" opacity="0.85" />
                          <text
                            x={pt.x}
                            y={pt.y + 4}
                            textAnchor="middle"
                            fill="#fff"
                            fontSize="9"
                            fontFamily="IBM Plex Mono"
                          >
                            Ca²⁺
                          </text>
                          <path
                            d={`M ${pt.x + 13} ${pt.y} Q ${pt.x + 26} ${pt.y - 12} ${pt.x + 34} ${pt.y}`}
                            stroke="#fda4af"
                            strokeWidth="2"
                            fill="none"
                          />
                          <circle cx={pt.x + 38} cy={pt.y} r="8" fill="#9f1239" stroke="#fda4af" />
                          <text
                            x={pt.x + 38}
                            y={pt.y + 3}
                            textAnchor="middle"
                            fill="#ffe4e6"
                            fontSize="6.5"
                            fontFamily="IBM Plex Mono"
                          >
                            EBT
                          </text>
                        </g>
                      ))}
                    </svg>
                    <p className="text-xs text-slate-300 mt-2">
                      EBT chelates dissolved Ca²⁺ ions, forming the wine-red{' '}
                      <span className="font-mono">Ca²⁺–EBT</span> complex.
                    </p>
                  </div>

                  <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                    <p className="text-xs font-mono text-sky-300 mb-2">
                      Well 2 · Distilled Water (No Ca²⁺ Ions)
                    </p>
                    <svg viewBox="0 0 260 120" className="w-full h-28">
                      <rect width="260" height="120" rx="8" fill="#172554" fillOpacity="0.55" />
                      {[
                        { x: 60, y: 45 },
                        { x: 130, y: 70 },
                        { x: 195, y: 48 },
                      ].map((pt, idx) => (
                        <g key={idx}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="12"
                            fill="#2563eb"
                            stroke="#93c5fd"
                            strokeWidth="1.5"
                          />
                          <text
                            x={pt.x}
                            y={pt.y + 3}
                            textAnchor="middle"
                            fill="#eff6ff"
                            fontSize="8"
                            fontFamily="IBM Plex Mono"
                          >
                            EBT²⁻
                          </text>
                        </g>
                      ))}
                    </svg>
                    <p className="text-xs text-slate-300 mt-2">
                      With zero Ca²⁺ ions available, EBT remains uncomplexed in its native{' '}
                      <span className="font-mono">HIn²⁻</span> blue form.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {benchNotice && (
              <div className="mt-4 flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{benchNotice}</span>
              </div>
            )}

            {/* Reagent Dropper Bench */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Reagent Dropper Bottles (Dispensing into{' '}
                  {selectedWell === 'wellContaminated' ? 'Well 1' : 'Well 2'})
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Water: {activeWell.waterDrops} · Buffer: {activeWell.bufferDrops} · EBT:{' '}
                  {activeWell.ebtDrops}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Droplets className="w-4 h-4 text-sky-600" />
                    <span className="text-xs font-semibold text-slate-800">
                      Contaminated Water
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => addReagent('contaminated', 1)}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-800 transition-colors"
                    >
                      +1 drop
                    </button>
                    <button
                      type="button"
                      disabled={activeWell.waterDrops >= 10}
                      onClick={() => addReagent('contaminated', Math.max(1, 10 - activeWell.waterDrops))}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-sky-700 text-white rounded hover:bg-sky-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Add 10
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Droplets className="w-4 h-4 text-cyan-600" />
                    <span className="text-xs font-semibold text-slate-800">
                      Distilled Water (DI)
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => addReagent('distilled', 1)}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-800 transition-colors"
                    >
                      +1 drop
                    </button>
                    <button
                      type="button"
                      disabled={activeWell.waterDrops >= 10}
                      onClick={() => addReagent('distilled', Math.max(1, 10 - activeWell.waterDrops))}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-sky-700 text-white rounded hover:bg-sky-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Add 10
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Droplets className="w-4 h-4 text-slate-600" />
                    <span className="text-xs font-semibold text-slate-800">AC Buffer (pH 10)</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => addReagent('buffer', 1)}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-800 transition-colors"
                    >
                      +1 drop
                    </button>
                    <button
                      type="button"
                      disabled={activeWell.bufferDrops >= 10}
                      onClick={() => addReagent('buffer', Math.max(1, 10 - activeWell.bufferDrops))}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-slate-800 text-white rounded hover:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Add 10
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-4 h-4 text-rose-700" />
                    <span className="text-xs font-semibold text-slate-800">EBT Indicator</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addReagent('ebt', 1)}
                    className="w-full px-2.5 py-1.5 text-xs font-medium bg-rose-800 text-white rounded hover:bg-rose-900 transition-colors"
                  >
                    +1 drop EBT
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Data Collection & Post-Lab Questions (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Part 1 Data Table
              </h2>
              <span className="text-xs text-slate-500">Record your observed colors</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pr-3">Sample Well</th>
                    <th className="py-2.5 px-2">Before EBT</th>
                    <th className="py-2.5 px-2">After EBT</th>
                    <th className="py-2.5 pl-2">Ca²⁺ Present?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 pr-3 font-medium text-slate-900">
                      Well 1: Contaminated Water
                    </td>
                    <td className="py-3 px-2">
                      <input
                        type="text"
                        value={data.contaminatedBeforeColor}
                        onChange={(e) =>
                          onChange({ ...data, contaminatedBeforeColor: e.target.value })
                        }
                        aria-label="Contaminated water color before EBT"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </td>
                    <td className="py-3 px-2">
                      <input
                        type="text"
                        value={data.contaminatedAfterColor}
                        onChange={(e) =>
                          onChange({ ...data, contaminatedAfterColor: e.target.value })
                        }
                        aria-label="Contaminated water color after EBT"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </td>
                    <td className="py-3 pl-2">
                      <select
                        value={data.contaminatedCaPresent}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            contaminatedCaPresent: e.target.value as '' | 'Yes' | 'No',
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                  </tr>

                  <tr>
                    <td className="py-3 pr-3 font-medium text-slate-900">
                      Well 2: Distilled Water (DI)
                    </td>
                    <td className="py-3 px-2">
                      <input
                        type="text"
                        value={data.distilledBeforeColor}
                        onChange={(e) =>
                          onChange({ ...data, distilledBeforeColor: e.target.value })
                        }
                        aria-label="Distilled water color before EBT"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </td>
                    <td className="py-3 px-2">
                      <input
                        type="text"
                        value={data.distilledAfterColor}
                        onChange={(e) =>
                          onChange({ ...data, distilledAfterColor: e.target.value })
                        }
                        aria-label="Distilled water color after EBT"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </td>
                    <td className="py-3 pl-2">
                      <select
                        value={data.distilledCaPresent}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            distilledCaPresent: e.target.value as '' | 'Yes' | 'No',
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">
              Analysis Questions
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                1. Why did you run a sample of DI water?
              </label>
              <textarea
                rows={3}
                value={data.q1WhyDI}
                onChange={(e) => onChange({ ...data, q1WhyDI: e.target.value })}
                placeholder="Write your response here"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={checkQ1}
                  className="text-xs font-medium text-sky-700 hover:text-sky-800 underline underline-offset-2"
                >
                  Check Understanding
                </button>
              </div>
              {feedbackQ1 && (
                <p className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  {feedbackQ1}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200">
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                2. How do you know that calcium ions are in the contaminated water?
              </label>
              <textarea
                rows={3}
                value={data.q2HowKnowCalcium}
                onChange={(e) => onChange({ ...data, q2HowKnowCalcium: e.target.value })}
                placeholder="Write your response here"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={checkQ2}
                  className="text-xs font-medium text-sky-700 hover:text-sky-800 underline underline-offset-2"
                >
                  Check Understanding
                </button>
              </div>
              {feedbackQ2 && (
                <p className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  {feedbackQ2}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={onAdvanceToPart2}
                className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors"
              >
                Continue to Part 2: Titration
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
