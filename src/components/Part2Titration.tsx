import { useState, useMemo } from 'react';
import {
  Beaker,
  Droplets,
  RotateCcw,
  Plus,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { EDTA_MOLARITY, TITRATION_SAMPLE_ML } from '../data/labContent';
import { Part2Data, TitrationTrialRow, UnknownSample } from '../types/lab';

interface Part2TitrationProps {
  data: Part2Data;
  sample: UnknownSample;
  onChange: (next: Part2Data) => void;
  onAdvanceToPart3: () => void;
}

interface FlaskPrepState {
  buretFilled: boolean;
  sampleAddedMl: number;
  bufferAdded: boolean;
  ebtDrops: number;
  initialBuretMl: number;
  currentBuretMl: number;
  flashingBlue: boolean;
  swirling: boolean;
  dropAnimating: boolean;
}

function randomInitialBuretMl(): number {
  return Number((0.12 + Math.random() * 1.82).toFixed(2));
}

function getTrialEqJitter(trialId: string): number {
  if (trialId === 'practice') return 0.0;
  if (trialId === 'trial-1') return 0.02;
  if (trialId === 'trial-2') return -0.02;
  return 0.01;
}

export function Part2Titration({
  data,
  sample,
  onChange,
  onAdvanceToPart3,
}: Part2TitrationProps) {
  const [activeTrialId, setActiveTrialId] = useState<string>(
    data.trials[0]?.id ?? 'practice'
  );
  const [prep, setPrep] = useState<FlaskPrepState>(() => {
    const initMl = randomInitialBuretMl();
    return {
      buretFilled: false,
      sampleAddedMl: 0,
      bufferAdded: false,
      ebtDrops: 0,
      initialBuretMl: initMl,
      currentBuretMl: initMl,
      flashingBlue: false,
      swirling: false,
      dropAnimating: false,
    };
  });

  const [benchAlert, setBenchAlert] = useState<string | null>(null);
  const [tableFeedback, setTableFeedback] = useState<string | null>(null);

  const activeTrial =
    data.trials.find((t) => t.id === activeTrialId) ?? data.trials[0];

  const equivalenceVolumeMl = useMemo(() => {
    const baseEq = (sample.trueMolarityCa * TITRATION_SAMPLE_ML) / EDTA_MOLARITY;
    return Number((baseEq + getTrialEqJitter(activeTrial.id)).toFixed(2));
  }, [sample.trueMolarityCa, activeTrial.id]);

  const edtaAddedMl = Number(
    Math.max(0, prep.currentBuretMl - prep.initialBuretMl).toFixed(2)
  );

  const isEndpointReached =
    prep.sampleAddedMl === 10 &&
    prep.bufferAdded &&
    prep.ebtDrops >= 5 &&
    edtaAddedMl >= equivalenceVolumeMl;

  const isNearEndpoint =
    prep.sampleAddedMl === 10 &&
    prep.bufferAdded &&
    prep.ebtDrops >= 5 &&
    edtaAddedMl >= Math.max(0, equivalenceVolumeMl - 0.8) &&
    edtaAddedMl < equivalenceVolumeMl;

  const isOverTitrated =
    isEndpointReached && edtaAddedMl > equivalenceVolumeMl + 0.35;

  const selectTrial = (trialId: string) => {
    setActiveTrialId(trialId);
    const initMl = randomInitialBuretMl();
    setBenchAlert(null);
    setPrep({
      buretFilled: false,
      sampleAddedMl: 0,
      bufferAdded: false,
      ebtDrops: 0,
      initialBuretMl: initMl,
      currentBuretMl: initMl,
      flashingBlue: false,
      swirling: false,
      dropAnimating: false,
    });
  };

  const fillBuret = () => {
    setBenchAlert(null);
    const initMl = randomInitialBuretMl();
    setPrep((p) => ({
      ...p,
      buretFilled: true,
      initialBuretMl: initMl,
      currentBuretMl: initMl,
    }));
  };

  const prepareFlaskStep = (step: 'sample' | 'buffer' | 'ebt') => {
    setBenchAlert(null);
    if (step === 'sample') {
      setPrep((p) => ({ ...p, sampleAddedMl: 10.0 }));
    } else if (step === 'buffer') {
      setPrep((p) => ({ ...p, bufferAdded: true }));
    } else if (step === 'ebt') {
      setPrep((p) => ({ ...p, ebtDrops: 6 }));
    }
  };

  const flaskReadyToTitrate =
    prep.buretFilled &&
    prep.sampleAddedMl === 10 &&
    prep.bufferAdded &&
    prep.ebtDrops >= 5;

  const dispenseEdta = (deltaMl: number) => {
    if (!flaskReadyToTitrate) {
      setBenchAlert(
        'Complete all setup steps (fill buret, add 10.0 mL sample, AC buffer, and EBT indicator) before titrating.'
      );
      return;
    }
    if (prep.currentBuretMl + deltaMl > 50.0) {
      setBenchAlert('Buret reached 50.00 mL mark.');
      return;
    }
    setBenchAlert(null);

    const nextBuretMl = Number((prep.currentBuretMl + deltaMl).toFixed(2));
    const nextAdded = Number((nextBuretMl - prep.initialBuretMl).toFixed(2));
    const willBeNear =
      nextAdded >= Math.max(0, equivalenceVolumeMl - 0.8) &&
      nextAdded < equivalenceVolumeMl;

    setPrep((p) => ({
      ...p,
      currentBuretMl: nextBuretMl,
      dropAnimating: true,
      flashingBlue: willBeNear,
      swirling: true,
    }));

    window.setTimeout(() => {
      setPrep((p) => ({
        ...p,
        dropAnimating: false,
        swirling: false,
        flashingBlue: false,
      }));
    }, 520);

    const updatedTrials = data.trials.map((row) =>
      row.id === activeTrial.id
        ? {
            ...row,
            simInitialMl: prep.initialBuretMl,
            simFinalMl: nextBuretMl,
            completedInSim: nextAdded >= equivalenceVolumeMl,
          }
        : row
    );
    onChange({ ...data, trials: updatedTrials });
  };

  const swirlFlask = () => {
    setPrep((p) => ({ ...p, swirling: true, flashingBlue: false }));
    window.setTimeout(() => {
      setPrep((p) => ({ ...p, swirling: false }));
    }, 450);
  };

  const updateTrialField = (
    trialId: string,
    field: keyof TitrationTrialRow,
    value: string
  ) => {
    setTableFeedback(null);
    const updated = data.trials.map((row) =>
      row.id === trialId ? { ...row, [field]: value } : row
    );
    onChange({ ...data, trials: updated });
  };

  const addExtraTrial = () => {
    const nextNum = data.trials.length;
    const newTrial: TitrationTrialRow = {
      id: `trial-${nextNum}`,
      label: `Trial ${nextNum}`,
      edtaConcentrationInput: '0.00500',
      initialVolumeInput: '',
      finalVolumeInput: '',
      volumeTitratedMlInput: '',
      volumeTitratedLInput: '',
      completedInSim: false,
      simInitialMl: 0,
      simFinalMl: 0,
    };
    onChange({ ...data, trials: [...data.trials, newTrial] });
  };

  const verifyDataTableMath = () => {
    const issues: string[] = [];
    let validRows = 0;

    for (const row of data.trials) {
      const init = parseFloat(row.initialVolumeInput);
      const fin = parseFloat(row.finalVolumeInput);
      const volMl = parseFloat(row.volumeTitratedMlInput);
      const volL = parseFloat(row.volumeTitratedLInput);

      if (isNaN(init) || isNaN(fin)) continue;

      if (
        row.initialVolumeInput.split('.')[1]?.length !== 2 ||
        row.finalVolumeInput.split('.')[1]?.length !== 2
      ) {
        issues.push(
          `${row.label}: record buret readings to two decimal places.`
        );
      }
      const expectedMl = Number((fin - init).toFixed(2));
      const expectedL = expectedMl / 1000;

      if (isNaN(volMl) || Math.abs(volMl - expectedMl) > 0.03) {
        issues.push(
          `${row.label}: Volume Titrated (mL) should equal Final − Initial (${expectedMl.toFixed(2)} mL).`
        );
      } else if (isNaN(volL) || Math.abs(volL - expectedL) > 0.0001) {
        issues.push(
          `${row.label}: Volume Titrated (L) should equal mL ÷ 1000 (${expectedL.toFixed(5)} L).`
        );
      } else {
        validRows++;
      }
    }

    if (issues.length > 0) {
      setTableFeedback(issues[0]);
    } else if (validRows === 0) {
      setTableFeedback(
        'Run a titration trial and enter your initial and final buret readings first.'
      );
    } else {
      setTableFeedback(
        `All ${validRows} recorded trial calculation(s) verified accurately. Make sure these values are copied into your printed packet.`
      );
    }
  };

  const getFlaskColorInfo = () => {
    if (
      prep.sampleAddedMl === 0 &&
      !prep.bufferAdded &&
      prep.ebtDrops === 0
    ) {
      return {
        fill: 'transparent',
        label: 'Empty 125 mL Erlenmeyer Flask',
        textTone: 'text-slate-500',
      };
    }
    if (prep.ebtDrops === 0) {
      return {
        fill: 'rgba(224, 242, 254, 0.55)',
        label: 'Colorless Solution (Sample + Buffer)',
        textTone: 'text-slate-700',
      };
    }
    if (isEndpointReached) {
      return {
        fill: '#1d4ed8',
        label: isOverTitrated
          ? 'Deep Blue (Endpoint Reached — Slight Overshoot)'
          : 'Permanent Blue (Endpoint Reached)',
        textTone: 'text-blue-800',
      };
    }
    if (prep.flashingBlue) {
      return {
        fill: '#3b82f6',
        label: 'Flashing Blue (Approaching Endpoint — Swirl & Go Drop by Drop)',
        textTone: 'text-sky-700',
      };
    }
    if (isNearEndpoint) {
      return {
        fill: '#86198f',
        label: 'Wine-Violet (Near Endpoint — Add Drop by Drop)',
        textTone: 'text-fuchsia-900',
      };
    }
    return {
      fill: '#9f1239',
      label: 'Wine Red (Ca²⁺–EBT Complex)',
      textTone: 'text-rose-800',
    };
  };

  const flaskColor = getFlaskColorInfo();

  const centerTick = Math.round(prep.currentBuretMl * 10) / 10;
  const loupeTicks = Array.from({ length: 13 }, (_, idx) =>
    Number((centerTick - 0.6 + idx * 0.1).toFixed(1))
  ).filter((v) => v >= 0 && v <= 50);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
            Unit 4.1 · Quantitative Complexometric Titration
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
            Part 2 Lab: EDTA Titration of Calcium Ions
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
            Titrate <span className="font-mono">10.0 mL</span> aliquots of{' '}
            <span className="font-medium text-slate-800">{sample.label}</span> with{' '}
            <span className="font-mono">0.00500 M EDTA</span>, and record all buret readings and
            volumes in your printed lab packet (complete your stoichiometry calculations in your
            packet).
          </p>
        </div>

        <div className="text-right font-mono text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
          Ca²⁺(aq) + EDTA(aq) → Ca²⁺-EDTA(aq) · 1:1 Mole Ratio
        </div>
      </div>

      {/* Titration Procedure at Top */}
      <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-2.5">
          Titration Procedure
        </h2>
        <ol className="space-y-1.5 text-sm text-slate-700 list-decimal pl-5">
          <li>
            Fill the buret with <span className="font-mono">0.00500 M EDTA</span> solution.
            Record the initial volume reading on the buret to <strong>two decimal places</strong>.
          </li>
          <li>
            In a <span className="font-mono">125 mL</span> Erlenmeyer flask, add{' '}
            <span className="font-mono">10.0 mL</span> of contaminated water sample, the whole
            bottle of premeasured AC buffer, and <span className="font-mono">5–7 drops</span> of
            EBT indicator.
          </li>
          <li>
            Slowly add <span className="font-mono">0.00500 M EDTA</span> while swirling. When the
            color flashes blue, add drop by drop until the solution <strong>stays blue</strong>.
            Record the final volume to two decimal places and calculate the volume titrated in mL
            and L.
          </li>
          <li>
            Repeat for at least 3 trials (Practice Trial, Trial 1, Trial 2) and copy your data into
            your printed lab packet.
          </li>
        </ol>
      </div>

      {/* Trial Selector Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {data.trials.map((trial) => (
            <button
              key={trial.id}
              type="button"
              onClick={() => selectTrial(trial.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTrialId === trial.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {trial.label}
              {trial.completedInSim ? ' ✓' : ''}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span>
            Active Trial:{' '}
            <strong className="text-slate-900">{activeTrial.label}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Titrant: 0.00500 M EDTA
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Interactive Titration Bench (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            {/* Prep Step Bar (No Rinse Step) */}
            <div className="mb-5 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  1. Setup & Flask Preparation ({activeTrial.label})
                </h2>
                <button
                  type="button"
                  onClick={() => selectTrial(activeTrial.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Apparatus
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={fillBuret}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    prep.buretFilled
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  1. Fill Buret {prep.buretFilled ? '✓' : ''}
                </button>

                <button
                  type="button"
                  onClick={() => prepareFlaskStep('sample')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    prep.sampleAddedMl === 10
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  2a. +10.0 mL Sample {prep.sampleAddedMl === 10 ? '✓' : ''}
                </button>

                <button
                  type="button"
                  onClick={() => prepareFlaskStep('buffer')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    prep.bufferAdded
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  2b. +AC Buffer {prep.bufferAdded ? '✓' : ''}
                </button>

                <button
                  type="button"
                  onClick={() => prepareFlaskStep('ebt')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    prep.ebtDrops >= 5
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  2c. +6 Drops EBT {prep.ebtDrops >= 5 ? '✓' : ''}
                </button>
              </div>
            </div>

            {benchAlert && (
              <div className="mb-4 flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{benchAlert}</span>
              </div>
            )}

            {/* Apparatus + Magnified Meniscus Loupe */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-slate-100 border border-slate-200 rounded-xl p-5">
              <div className="md:col-span-7 flex flex-col items-center">
                <svg viewBox="0 0 260 350" className="w-full max-w-[260px] h-auto">
                  <rect x="28" y="324" width="160" height="10" rx="3" fill="#334155" />
                  <rect x="44" y="18" width="8" height="308" fill="#475569" />
                  <rect x="48" y="88" width="82" height="7" rx="2" fill="#64748b" />
                  <circle cx="132" cy="91.5" r="7" fill="none" stroke="#475569" strokeWidth="3" />

                  <rect
                    x="124"
                    y="22"
                    width="16"
                    height="185"
                    rx="2"
                    fill="#ffffff"
                    fillOpacity="0.85"
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />

                  {prep.buretFilled && (
                    <rect
                      x="125.5"
                      y={28 + (prep.currentBuretMl / 50) * 165}
                      width="13"
                      height={Math.max(4, 179 - (prep.currentBuretMl / 50) * 165)}
                      fill="#bae6fd"
                      fillOpacity="0.7"
                    />
                  )}

                  {Array.from({ length: 11 }, (_, i) => {
                    const y = 30 + i * 16;
                    return (
                      <g key={i}>
                        <line
                          x1="124"
                          y1={y}
                          x2={i % 2 === 0 ? '132' : '129'}
                          y2={y}
                          stroke="#475569"
                          strokeWidth="1"
                        />
                        {i % 2 === 0 && (
                          <text
                            x="119"
                            y={y + 3}
                            textAnchor="end"
                            fontSize="7"
                            fontFamily="IBM Plex Mono"
                            fill="#475569"
                          >
                            {i * 5}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <rect x="128" y="207" width="8" height="16" fill="#e2e8f0" stroke="#94a3b8" />
                  <rect x="118" y="212" width="28" height="6" rx="2" fill="#0284c7" />
                  <polygon points="129,223 135,223 133,238 131,238" fill="#cbd5e1" />

                  {prep.dropAnimating && (
                    <circle cx="132" cy="248" r="3" fill="#38bdf8" />
                  )}

                  <g
                    transform={
                      prep.swirling ? 'rotate(-3 132 300) translate(2, 0)' : undefined
                    }
                    className="transition-transform duration-150"
                  >
                    {(prep.sampleAddedMl > 0 || prep.bufferAdded || prep.ebtDrops > 0) && (
                      <path
                        d="M 96 318 L 168 318 L 154 288 L 110 288 Z"
                        fill={flaskColor.fill}
                        fillOpacity="0.9"
                        className="transition-colors duration-300"
                      />
                    )}
                    <path
                      d="M 122 246 L 122 268 L 90 318 Q 88 323 95 323 L 169 323 Q 176 323 174 318 L 142 268 L 142 246 Z"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="2"
                    />
                    <ellipse
                      cx="132"
                      cy="246"
                      rx="11"
                      ry="2.5"
                      fill="#f8fafc"
                      stroke="#64748b"
                      strokeWidth="1.5"
                    />
                    <text
                      x="132"
                      y="309"
                      textAnchor="middle"
                      fontSize="8"
                      fontFamily="IBM Plex Mono"
                      fill={prep.ebtDrops > 0 ? '#ffffff' : '#475569'}
                    >
                      125 mL
                    </text>
                  </g>
                </svg>

                <p className={`text-xs font-semibold mt-1 text-center ${flaskColor.textTone}`}>
                  {flaskColor.label}
                </p>
              </div>

              {/* Magnified Meniscus Loupe */}
              <div className="md:col-span-5 bg-white border border-slate-300 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Buret Meniscus Loupe
                  </span>
                  <span className="text-xs font-mono text-slate-500">0.01 mL precision</span>
                </div>

                {prep.buretFilled ? (
                  <>
                    <div className="relative h-56 bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                      <svg viewBox="0 0 180 180" className="w-full h-full">
                        {(() => {
                          const minT = centerTick - 0.6;
                          const maxT = centerTick + 0.6;
                          const frac = (prep.currentBuretMl - minT) / (maxT - minT);
                          const meniscusY = 18 + frac * 144;
                          return (
                            <>
                              <path
                                d={`M 0 ${meniscusY - 6} Q 90 ${meniscusY + 6} 180 ${meniscusY - 6} L 180 180 L 0 180 Z`}
                                fill="#bae6fd"
                                fillOpacity="0.65"
                              />
                              <path
                                d={`M 0 ${meniscusY - 6} Q 90 ${meniscusY + 6} 180 ${meniscusY - 6}`}
                                fill="none"
                                stroke="#0284c7"
                                strokeWidth="2.2"
                              />
                              <line
                                x1="48"
                                y1={meniscusY}
                                x2="176"
                                y2={meniscusY}
                                stroke="#0369a1"
                                strokeWidth="1"
                                strokeDasharray="3 2"
                              />
                            </>
                          );
                        })()}

                        {loupeTicks.map((tickVal) => {
                          const minT = centerTick - 0.6;
                          const maxT = centerTick + 0.6;
                          const y = 18 + ((tickVal - minT) / (maxT - minT)) * 144;
                          const isWhole = Math.abs(tickVal - Math.round(tickVal)) < 0.01;
                          const isHalf = Math.abs((tickVal * 10) % 5) < 0.01;
                          return (
                            <g key={tickVal}>
                              <line
                                x1="0"
                                y1={y}
                                x2={isWhole ? '46' : isHalf ? '34' : '24'}
                                y2={y}
                                stroke="#334155"
                                strokeWidth={isWhole ? '1.8' : '1.1'}
                              />
                              <line
                                x1={isWhole ? '46' : isHalf ? '34' : '24'}
                                y1={y}
                                x2="180"
                                y2={y}
                                stroke="#cbd5e1"
                                strokeWidth="0.5"
                                strokeOpacity="0.65"
                              />
                              {(isWhole || isHalf) && (
                                <text
                                  x="50"
                                  y={y + 3.5}
                                  fontSize="10"
                                  fontFamily="IBM Plex Mono"
                                  fontWeight={isWhole ? '600' : '400'}
                                  fill="#1e293b"
                                >
                                  {tickVal.toFixed(1)}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    <p className="mt-3 pt-2.5 border-t border-slate-200 text-xs text-slate-600">
                      Read the bottom of the meniscus to 2 decimal places and enter it in the data
                      table.
                    </p>
                  </>
                ) : (
                  <div className="h-48 flex items-center justify-center text-center text-xs text-slate-400 px-4">
                    Fill the buret with 0.00500 M EDTA to view the magnified meniscus reading.
                  </div>
                )}
              </div>
            </div>

            {/* Titration Dispense Controls */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  2. Stopcock & Swirling Controls
                </span>
                <span className="text-xs text-slate-600">
                  {isEndpointReached
                    ? 'Endpoint reached — record final buret volume!'
                    : isNearEndpoint
                    ? 'Flashing blue — switch to drop-by-drop (+0.05 mL)!'
                    : 'Add EDTA slowly while swirling'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => dispenseEdta(1.0)}
                  className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors font-mono tabular-nums"
                >
                  +1.00 mL
                </button>
                <button
                  type="button"
                  onClick={() => dispenseEdta(0.5)}
                  className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors font-mono tabular-nums"
                >
                  +0.50 mL
                </button>
                <button
                  type="button"
                  onClick={() => dispenseEdta(0.1)}
                  className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors font-mono tabular-nums"
                >
                  +0.10 mL
                </button>
                <button
                  type="button"
                  onClick={() => dispenseEdta(0.05)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition-colors font-mono tabular-nums"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  +1 Drop (0.05)
                </button>
                <button
                  type="button"
                  onClick={swirlFlask}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Swirl
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Data Table (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Part 2 Titration Data Table
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Read initial & final buret volumes from the loupe to 2 decimal places, calculate
                  volume titrated, and copy your table into your printed lab packet.
                </p>
              </div>
              <button
                type="button"
                onClick={addExtraTrial}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Trial
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left font-semibold text-slate-700">
                    <th className="py-2.5 px-2">Trial</th>
                    <th className="py-2.5 px-2">EDTA (M)</th>
                    <th className="py-2.5 px-2">Initial Vol (mL)</th>
                    <th className="py-2.5 px-2">Final Vol (mL)</th>
                    <th className="py-2.5 px-2">Vol Titrated (mL)</th>
                    <th className="py-2.5 px-2">Vol Titrated (L)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.trials.map((row) => (
                    <tr
                      key={row.id}
                      className={activeTrialId === row.id ? 'bg-sky-50/40' : ''}
                    >
                      <td className="py-2.5 px-2 font-medium text-slate-900 whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.edtaConcentrationInput}
                          onChange={(e) =>
                            updateTrialField(
                              row.id,
                              'edtaConcentrationInput',
                              e.target.value
                            )
                          }
                          className="w-20 px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.initialVolumeInput}
                          onChange={(e) =>
                            updateTrialField(
                              row.id,
                              'initialVolumeInput',
                              e.target.value
                            )
                          }
                          aria-label={`${row.label} initial volume in mL`}
                          className="w-20 px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.finalVolumeInput}
                          onChange={(e) =>
                            updateTrialField(
                              row.id,
                              'finalVolumeInput',
                              e.target.value
                            )
                          }
                          aria-label={`${row.label} final volume in mL`}
                          className="w-20 px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.volumeTitratedMlInput}
                          onChange={(e) =>
                            updateTrialField(
                              row.id,
                              'volumeTitratedMlInput',
                              e.target.value
                            )
                          }
                          aria-label={`${row.label} volume titrated in mL`}
                          className="w-20 px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.volumeTitratedLInput}
                          onChange={(e) =>
                            updateTrialField(
                              row.id,
                              'volumeTitratedLInput',
                              e.target.value
                            )
                          }
                          aria-label={`${row.label} volume titrated in L`}
                          className="w-24 px-2 py-1 font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={verifyDataTableMath}
                className="px-3.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors"
              >
                Verify Table Subtraction
              </button>
              {tableFeedback && (
                <p className="text-xs text-slate-700">{tableFeedback}</p>
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Complete the [Ca²⁺] stoichiometry calculation on page 10 of your printed packet
                before starting Part 3.
              </p>
              <button
                type="button"
                onClick={onAdvanceToPart3}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors shrink-0"
              >
                <Beaker className="w-4 h-4" />
                Continue to Part 3: Removal
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
