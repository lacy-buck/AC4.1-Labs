import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Droplets,
  Filter,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import {
  NA2CO3_MOLARITY,
  PART3_EQUIPMENT_OPTIONS,
  REMOVAL_SAMPLE_ML,
  checkCarbonateEquation,
  checkOxalateEquation,
} from '../data/labContent';
import { Part3Data, UnknownSample } from '../types/lab';

interface Part3RemovalProps {
  data: Part3Data;
  sample: UnknownSample;
  onChange: (next: Part3Data) => void;
}

export function Part3Removal({
  data,
  sample,
  onChange,
}: Part3RemovalProps) {
  const [oxalateEqFeedback, setOxalateEqFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [q1cFeedback, setQ1cFeedback] = useState<string | null>(null);
  const [carbonateEqFeedback, setCarbonateEqFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [q2bFeedback, setQ2bFeedback] = useState<string | null>(null);
  const [calcFeedback, setCalcFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [removalNotice, setRemovalNotice] = useState<string | null>(null);

  // True stoichiometric volume of 0.004 M Na2CO3 needed for 15.0 mL of sample
  const trueRequiredNa2CO3Ml = Number(
    ((sample.trueMolarityCa * REMOVAL_SAMPLE_ML) / NA2CO3_MOLARITY).toFixed(2)
  );

  // Student's [Ca2+] entered from their printed packet
  const studentCaMolarity = parseFloat(data.packetCaMolarityInput);
  const studentExpectedNa2CO3Ml = !isNaN(studentCaMolarity)
    ? Number(((studentCaMolarity * REMOVAL_SAMPLE_ML) / NA2CO3_MOLARITY).toFixed(2))
    : null;

  const insertSymbol = (field: 'oxalateEquationInput' | 'carbonateEquationInput', sym: string) => {
    onChange({
      ...data,
      [field]: data[field] + sym,
      ...(field === 'oxalateEquationInput'
        ? { oxalateEquationChecked: false }
        : { carbonateEquationChecked: false }),
    });
  };

  const handleCheckOxalateEq = () => {
    const res = checkOxalateEquation(data.oxalateEquationInput);
    setOxalateEqFeedback({ ok: res.valid, msg: res.feedback });
    onChange({ ...data, oxalateEquationChecked: res.valid });
  };

  const handleCheckCarbonateEq = () => {
    const res = checkCarbonateEquation(data.carbonateEquationInput);
    setCarbonateEqFeedback({ ok: res.valid, msg: res.feedback });
    onChange({ ...data, carbonateEquationChecked: res.valid });
  };

  const addOxalateWellDrops = (
    well: 'wellUnknownOxalate' | 'wellStandardOxalate',
    reagent: 'sample' | 'oxalate',
    amount: number
  ) => {
    const current = data[well];
    const next = {
      ...current,
      sampleDrops:
        reagent === 'sample' ? Math.min(10, current.sampleDrops + amount) : current.sampleDrops,
      oxalateDrops:
        reagent === 'oxalate' ? Math.min(10, current.oxalateDrops + amount) : current.oxalateDrops,
    };
    onChange({ ...data, [well]: next });
  };

  const resetOxalatePlate = () => {
    onChange({
      ...data,
      wellUnknownOxalate: { sampleDrops: 0, oxalateDrops: 0 },
      wellStandardOxalate: { sampleDrops: 0, oxalateDrops: 0 },
    });
  };

  const checkQ1c = () => {
    const t = data.q1cExplanation.toLowerCase();
    if (!t.trim()) {
      setQ1cFeedback('Write your explanation first before checking.');
      return;
    }
    if (
      (t.includes('concentrat') || t.includes('amount') || t.includes('molarity') || t.includes('dilute')) &&
      (t.includes('precipitate') || t.includes('solid') || t.includes('visible') || t.includes('0.5'))
    ) {
      setQ1cFeedback(
        'Strong explanation: The 0.5 M Ca(NO₃)₂ standard has a much higher concentration of Ca²⁺ ions, producing enough insoluble CaC₂O₄ solid to be clearly visible, whereas the unknown water sample is too dilute to form a visible precipitate.'
      );
    } else {
      setQ1cFeedback(
        'Hint: Compare the ion concentration of the unknown water (~0.002–0.004 M) with the 0.5 M Ca(NO₃)₂ solution and explain how that affects the amount of solid CaC₂O₄ precipitate formed.'
      );
    }
  };

  const checkQ2b = () => {
    const t = data.q2bDoubleAmount.toLowerCase();
    if (!t.trim()) {
      setQ2bFeedback('Write your answer before checking.');
      return;
    }
    if (
      (t.includes('yes') || t.includes('still effective') || t.includes('still remove')) &&
      (t.includes('excess') || t.includes('limiting') || t.includes('all') || t.includes('react'))
    ) {
      setQ2bFeedback(
        'Correct: Yes, it is still effective. Ca²⁺ is the limiting reactant, so adding excess Na₂CO₃ still precipitates all Ca²⁺ as CaCO₃(s) (leaving harmless excess carbonate/sodium ions in solution).'
      );
    } else {
      setQ2bFeedback(
        'Hint: Identify which reactant is limiting (Ca²⁺) and which is in excess (Na₂CO₃). Will all calcium still precipitate out?'
      );
    }
  };

  const checkPart3Calc = () => {
    const val = parseFloat(data.calcVolumeNa2CO3Input);
    if (isNaN(val)) {
      setCalcFeedback({
        ok: false,
        msg: 'Enter your calculated volume of 0.004 M Na₂CO₃ in mL.',
      });
      return;
    }
    const target = studentExpectedNa2CO3Ml ?? trueRequiredNa2CO3Ml;
    if (Math.abs(val - target) <= Math.max(0.3, target * 0.04)) {
      onChange({ ...data, calcChecked: true });
      setCalcFeedback({
        ok: true,
        msg: `Calculation checked and approved! Using [Ca²⁺] = ${(studentCaMolarity || sample.trueMolarityCa).toFixed(5)} M and 15.0 mL sample, you need ${target.toFixed(2)} mL of 0.004 M Na₂CO₃ (1:1 stoichiometry).`,
      });
    } else {
      onChange({ ...data, calcChecked: false });
      setCalcFeedback({
        ok: false,
        msg: `Recheck your stoichiometry: M₁V₁ = M₂V₂ → (${(studentCaMolarity || sample.trueMolarityCa).toFixed(5)} M × 15.0 mL) ÷ 0.004 M = ${target.toFixed(2)} mL.`,
      });
    }
  };

  const toggleEquipment = (item: string) => {
    const exists = data.selectedEquipment.includes(item);
    onChange({
      ...data,
      selectedEquipment: exists
        ? data.selectedEquipment.filter((x) => x !== item)
        : [...data.selectedEquipment, item],
    });
  };

  // Interactive Removal Simulation Handlers
  const addSampleToBeaker = () => {
    setRemovalNotice(null);
    onChange({
      ...data,
      simSampleAddedMl: 15.0,
      simFiltered: false,
      verificationBufferAdded: false,
      verificationEbtAdded: false,
      verificationResultColor: 'none',
    });
  };

  const addCarbonateToBeaker = (deltaMl: number) => {
    if (data.simSampleAddedMl < 15) {
      setRemovalNotice('Measure 15.0 mL of the contaminated water sample into the beaker first.');
      return;
    }
    if (data.simFiltered) {
      setRemovalNotice('This mixture has already been filtered. Reset the removal bench to run a new batch.');
      return;
    }
    setRemovalNotice(null);
    const nextVol = Number(Math.min(40, data.simCarbonateAddedMl + deltaMl).toFixed(2));
    onChange({
      ...data,
      simCarbonateAddedMl: nextVol,
      simStirred: false,
    });
  };

  const stirMixture = () => {
    if (data.simSampleAddedMl < 15 || data.simCarbonateAddedMl <= 0) {
      setRemovalNotice('Add both the 15.0 mL water sample and 0.004 M Na₂CO₃ before stirring.');
      return;
    }
    setRemovalNotice(null);
    onChange({ ...data, simStirred: true });
  };

  const filterMixture = () => {
    if (!data.simStirred) {
      setRemovalNotice('Stir the mixture thoroughly so CaCO₃(s) finishes precipitating before filtering.');
      return;
    }
    setRemovalNotice(null);
    onChange({
      ...data,
      simFiltered: true,
      verificationBufferAdded: false,
      verificationEbtAdded: false,
      verificationResultColor: 'none',
    });
  };

  const resetRemovalBench = () => {
    setRemovalNotice(null);
    onChange({
      ...data,
      simSampleAddedMl: 0,
      simCarbonateAddedMl: 0,
      simStirred: false,
      simFiltered: false,
      verificationBufferAdded: false,
      verificationEbtAdded: false,
      verificationResultColor: 'none',
    });
  };

  const runVerificationStep = (step: 'buffer' | 'ebt') => {
    if (!data.simFiltered) {
      setRemovalNotice('Complete precipitation and gravity filtration before testing the filtrate.');
      return;
    }
    setRemovalNotice(null);
    if (step === 'buffer') {
      onChange({ ...data, verificationBufferAdded: true });
    } else {
      if (!data.verificationBufferAdded) {
        setRemovalNotice('Add AC Buffer to the filtrate sample before adding EBT indicator.');
        return;
      }
      // Check if enough Na2CO3 was added (>= 95% of true stoichiometric volume)
      const enoughCarbonate = data.simCarbonateAddedMl >= trueRequiredNa2CO3Ml * 0.95;
      onChange({
        ...data,
        verificationEbtAdded: true,
        verificationResultColor: enoughCarbonate ? 'blue' : 'wine-red',
      });
    }
  };

  const unknownWellDone =
    data.wellUnknownOxalate.sampleDrops >= 10 && data.wellUnknownOxalate.oxalateDrops >= 10;
  const standardWellDone =
    data.wellStandardOxalate.sampleDrops >= 10 && data.wellStandardOxalate.oxalateDrops >= 10;

  const hasPrecipitateInBeaker = data.simCarbonateAddedMl > 0 && data.simStirred;

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
          Unit 4.1 · Precipitation Stoichiometry & Ion Removal
        </p>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mt-1 text-balance">
          Part 3 Lab: Removal of Calcium Ions
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Investigate how ion concentration affects visible precipitation with sodium oxalate, then
          quantitatively precipitate, filter, and verify the removal of Ca²⁺ using sodium carbonate.
        </p>
      </div>

      {/* Procedure Overview at Top */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-2.5">Lab Procedure</h2>
        <ol className="space-y-1.5 text-sm text-slate-700 list-decimal pl-5">
          <li>
            Write the balanced oxalate equation, then test <span className="font-mono">10 drops</span>{' '}
            of unknown water + <span className="font-mono">10 drops</span> sodium oxalate in Well 1
            and <span className="font-mono">10 drops</span> <span className="font-mono">0.5 M</span>{' '}
            calcium nitrate + <span className="font-mono">10 drops</span> sodium oxalate in Well 2.
          </li>
          <li>
            Write the sodium carbonate reaction, calculate the volume of{' '}
            <span className="font-mono">0.004 M Na₂CO₃</span> needed for a{' '}
            <span className="font-mono">15 mL</span> sample, plan your removal steps, run the
            precipitation and filtration bench, and test the filtrate to prove Ca²⁺ is removed.
          </li>
          <li>Record all observations, equations, and answers in your printed lab packet.</li>
        </ol>
      </div>

      {/* SECTION 1: OXALATE CONCENTRATION TEST */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Section 1: Concentration & Visible Precipitation (Sodium Oxalate Test)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            The amount of substance in a sample matters when completing double replacement
            reactions. If a sample is not concentrated enough, you will not be able to see any of
            the precipitate form.
          </p>
        </div>

        {/* 1a. Double Replacement Equation */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-900">
              1a. Write the balanced double replacement reaction between calcium nitrate and sodium
              oxalate (include states).
            </label>
            <div className="flex items-center gap-1">
              {['→', '₂', '₃', '₄', '(aq)', '(s)'].map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => insertSymbol('oxalateEquationInput', sym)}
                  className="px-2 py-1 text-xs font-mono bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-slate-800"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={data.oxalateEquationInput}
              onChange={(e) =>
                onChange({
                  ...data,
                  oxalateEquationInput: e.target.value,
                  oxalateEquationChecked: false,
                })
              }
              placeholder="Enter balanced chemical equation with states"
              className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="button"
              onClick={handleCheckOxalateEq}
              className="px-4 py-2 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
            >
              Check Equation
            </button>
          </div>

          {oxalateEqFeedback && (
            <div
              className={`text-xs rounded-lg p-3 border flex items-start gap-2 ${
                oxalateEqFeedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {oxalateEqFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              )}
              <span>{oxalateEqFeedback.msg}</span>
            </div>
          )}
        </div>

        {/* 1b. Interactive Oxalate Spot Plate */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-4 border-t border-slate-200">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                1b. Spot Plate Precipitation Comparison
              </h3>
              <button
                type="button"
                onClick={resetOxalatePlate}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Rinse Plate
              </button>
            </div>

            <div className="bg-slate-100 border border-slate-200 rounded-xl p-5">
              <div className="bg-white border border-slate-300 rounded-2xl p-6 grid grid-cols-2 gap-6">
                {/* Well 1: Unknown Water + Sodium Oxalate */}
                <div className="flex flex-col items-center text-center">
                  <span className="text-xs font-semibold text-slate-900 mb-1">
                    Well 1: Unknown Sample
                  </span>
                  <span className="text-xs text-slate-500 mb-3">
                    {sample.label}
                  </span>
                  <div className="w-28 h-28 rounded-full bg-slate-100 border-2 border-slate-200 shadow-inner flex items-center justify-center relative overflow-hidden">
                    {(data.wellUnknownOxalate.sampleDrops > 0 ||
                      data.wellUnknownOxalate.oxalateDrops > 0) && (
                      <div className="w-24 h-24 rounded-full bg-sky-100/60 flex items-center justify-center">
                        <span className="text-[11px] font-mono text-slate-500">Clear</span>
                      </div>
                    )}
                    {data.wellUnknownOxalate.sampleDrops === 0 &&
                      data.wellUnknownOxalate.oxalateDrops === 0 && (
                        <span className="text-xs font-mono text-slate-400">Empty</span>
                      )}
                  </div>
                  <p className="text-xs font-mono tabular-nums text-slate-600 mt-2">
                    Sample: {data.wellUnknownOxalate.sampleDrops}/10 · Oxalate:{' '}
                    {data.wellUnknownOxalate.oxalateDrops}/10
                  </p>
                  <p className="text-xs font-medium text-slate-800 mt-1">
                    {unknownWellDone
                      ? 'Remains colorless & clear (no visible precipitate)'
                      : 'Add 10 drops each'}
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => addOxalateWellDrops('wellUnknownOxalate', 'sample', 10)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded hover:bg-slate-100"
                    >
                      +10 drops Unknown Water
                    </button>
                    <button
                      type="button"
                      onClick={() => addOxalateWellDrops('wellUnknownOxalate', 'oxalate', 10)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-sky-700 text-white rounded hover:bg-sky-800"
                    >
                      +10 drops Na₂C₂O₄
                    </button>
                  </div>
                </div>

                {/* Well 2: 0.5 M Ca(NO3)2 + Sodium Oxalate */}
                <div className="flex flex-col items-center text-center">
                  <span className="text-xs font-semibold text-slate-900 mb-1">
                    Well 2: Standard Ca(NO₃)₂
                  </span>
                  <span className="text-xs text-slate-500 mb-3">0.5 M Ca(NO₃)₂</span>
                  <div className="w-28 h-28 rounded-full bg-slate-100 border-2 border-slate-200 shadow-inner flex items-center justify-center relative overflow-hidden">
                    {(data.wellStandardOxalate.sampleDrops > 0 ||
                      data.wellStandardOxalate.oxalateDrops > 0) && (
                      <div
                        className={`w-24 h-24 rounded-full flex items-center justify-center transition-colors duration-300 ${
                          standardWellDone
                            ? 'bg-white border border-slate-300 shadow-sm'
                            : 'bg-sky-100/60'
                        }`}
                      >
                        {standardWellDone ? (
                          <div className="flex flex-col items-center">
                            <div className="grid grid-cols-3 gap-1">
                              {Array.from({ length: 9 }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className="w-2 h-2 rounded-full bg-slate-300 border border-slate-400/50"
                                />
                              ))}
                            </div>
                            <span className="text-[10px] font-mono font-semibold text-slate-700 mt-1">
                              White ppt
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-500">Clear</span>
                        )}
                      </div>
                    )}
                    {data.wellStandardOxalate.sampleDrops === 0 &&
                      data.wellStandardOxalate.oxalateDrops === 0 && (
                        <span className="text-xs font-mono text-slate-400">Empty</span>
                      )}
                  </div>
                  <p className="text-xs font-mono tabular-nums text-slate-600 mt-2">
                    0.5M Ca: {data.wellStandardOxalate.sampleDrops}/10 · Oxalate:{' '}
                    {data.wellStandardOxalate.oxalateDrops}/10
                  </p>
                  <p className="text-xs font-medium text-slate-800 mt-1">
                    {standardWellDone
                      ? 'Thick milky-white CaC₂O₄ precipitate!'
                      : 'Add 10 drops each'}
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => addOxalateWellDrops('wellStandardOxalate', 'sample', 10)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded hover:bg-slate-100"
                    >
                      +10 drops 0.5 M Ca(NO₃)₂
                    </button>
                    <button
                      type="button"
                      onClick={() => addOxalateWellDrops('wellStandardOxalate', 'oxalate', 10)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-sky-700 text-white rounded hover:bg-sky-800"
                    >
                      +10 drops Na₂C₂O₄
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Well 1 Observations (10 drops unknown water + 10 drops sodium oxalate)
              </label>
              <input
                type="text"
                value={data.obsUnknownOxalate}
                onChange={(e) => onChange({ ...data, obsUnknownOxalate: e.target.value })}
                placeholder="Record your observations"
                aria-label="Well 1 observations"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Well 2 Observations (10 drops 0.5 M calcium nitrate + 10 drops sodium oxalate)
              </label>
              <input
                type="text"
                value={data.obsStandardOxalate}
                onChange={(e) => onChange({ ...data, obsStandardOxalate: e.target.value })}
                placeholder="Record your observations"
                aria-label="Well 2 observations"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="pt-2">
              <label className="block text-sm font-medium text-slate-800 mb-1">
                1c. Explain the difference in your observations between the two wells. Refer to ion
                concentration and how it affects visible precipitate formation.
              </label>
              <textarea
                rows={3}
                value={data.q1cExplanation}
                onChange={(e) => onChange({ ...data, q1cExplanation: e.target.value })}
                placeholder="Write your explanation here"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              <button
                type="button"
                onClick={checkQ1c}
                className="mt-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 underline underline-offset-2"
              >
                Check Understanding
              </button>
              {q1cFeedback && (
                <p className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  {q1cFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CARBONATE REMOVAL, FILTRATION & VERIFICATION */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Section 2: Removing Calcium Ions with Sodium Carbonate (15.0 mL Sample)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Calculate the exact volume of <span className="font-mono">0.004 M Na₂CO₃</span> required,
            write your experimental plan, carry out precipitation and filtration, and prove that Ca²⁺
            has been removed.
          </p>
        </div>

        {/* 2a & 2b */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-900">
                2a. Double replacement reaction for calcium nitrate and sodium carbonate (balanced
                with states)
              </label>
              <div className="flex items-center gap-1">
                {['→', '₂', '₃', '(aq)', '(s)'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => insertSymbol('carbonateEquationInput', sym)}
                    className="px-2 py-1 text-xs font-mono bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-slate-800"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={data.carbonateEquationInput}
                onChange={(e) =>
                  onChange({
                    ...data,
                    carbonateEquationInput: e.target.value,
                    carbonateEquationChecked: false,
                  })
                }
                placeholder="Enter balanced chemical equation with states"
                className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              <button
                type="button"
                onClick={handleCheckCarbonateEq}
                className="px-3.5 py-2 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 whitespace-nowrap shrink-0"
              >
                Check
              </button>
            </div>
            {carbonateEqFeedback && (
              <p
                className={`text-xs rounded-lg p-2.5 border ${
                  carbonateEqFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {carbonateEqFeedback.msg}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-900">
              2b. If you add twice the amount of sodium carbonate, is it still effective in removing
              calcium? Why or why not?
            </label>
            <textarea
              rows={3}
              value={data.q2bDoubleAmount}
              onChange={(e) => onChange({ ...data, q2bDoubleAmount: e.target.value })}
              placeholder="Write your response here"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="button"
              onClick={checkQ2b}
              className="text-xs font-medium text-sky-700 hover:text-sky-800 underline underline-offset-2"
            >
              Check Understanding
            </button>
            {q2bFeedback && (
              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                {q2bFeedback}
              </p>
            )}
          </div>
        </div>

        {/* 2c Stoichiometry Calculation */}
        <div className="pt-5 border-t border-slate-200 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              2c. Calculate Volume of 0.004 M Sodium Carbonate Needed (for 15.0 mL Sample)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Enter the calcium concentration you calculated in your packet (page 10), show your
              work, and have your calculation checked before running the removal bench.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-3">
              <label className="block text-xs font-medium text-slate-700">
                [Ca²⁺] from Your Packet (M)
                <input
                  type="text"
                  value={data.packetCaMolarityInput}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      packetCaMolarityInput: e.target.value,
                      calcChecked: false,
                    })
                  }
                  placeholder="Enter molarity (M)"
                  className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Volume of 0.004 M Na₂CO₃ (mL)
                <input
                  type="text"
                  value={data.calcVolumeNa2CO3Input}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      calcVolumeNa2CO3Input: e.target.value,
                      calcChecked: false,
                    })
                  }
                  placeholder="Enter volume (mL)"
                  className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </label>
            </div>

            <div className="lg:col-span-5">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Show Your Stoichiometry Work
              </label>
              <textarea
                rows={4}
                value={data.calcWorkInput}
                onChange={(e) =>
                  onChange({ ...data, calcWorkInput: e.target.value, calcChecked: false })
                }
                placeholder="Show your calculation work here"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="lg:col-span-3 pt-5">
              <button
                type="button"
                onClick={checkPart3Calc}
                className="w-full px-4 py-2 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition-colors"
              >
                Have Calculation Checked
              </button>
            </div>
          </div>

          {calcFeedback && (
            <div
              className={`text-xs rounded-lg p-3 border flex items-start gap-2 ${
                calcFeedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {calcFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              )}
              <span>{calcFeedback.msg}</span>
            </div>
          )}
        </div>

        {/* 2d & 2e: Experimental Plan + Interactive Bench + Verification */}
        <div className="pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Plan + Equipment + Proof Question (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                2d. Glassware, Equipment & Experimental Plan
              </h3>
              <div className="grid grid-cols-1 gap-1.5 mb-3">
                {PART3_EQUIPMENT_OPTIONS.map((item) => {
                  const checked = data.selectedEquipment.includes(item);
                  return (
                    <label
                      key={item}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer py-1"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEquipment(item)}
                        className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>

              <label className="block text-xs font-medium text-slate-700 mb-1">
                Step-by-Step Experimental Plan
              </label>
              <textarea
                rows={4}
                value={data.experimentalPlanInput}
                onChange={(e) => onChange({ ...data, experimentalPlanInput: e.target.value })}
                placeholder="Write your experimental plan here"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="pt-4 border-t border-slate-200">
              <label className="block text-sm font-semibold text-slate-900 mb-1.5">
                2e. How will you &ldquo;prove&rdquo; that the calcium ions are no longer present
                after carrying out your plan?
              </label>
              <textarea
                rows={3}
                value={data.q2eProofPlan}
                onChange={(e) => onChange({ ...data, q2eProofPlan: e.target.value })}
                placeholder="Write your response here"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Final Verification Observations (Filtrate + EBT)
              </label>
              <input
                type="text"
                value={data.verificationObservation}
                onChange={(e) => onChange({ ...data, verificationObservation: e.target.value })}
                placeholder="Record your observations"
                aria-label="Final verification observations"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          {/* Right: Interactive Precipitation, Filtration & Verification Bench (7 cols) */}
          <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Interactive Removal & Verification Lab Bench
                </h3>
                <p className="text-xs text-slate-500">
                  Carry out your plan on the 15.0 mL sample, filter out CaCO₃(s), and test the
                  filtrate with EBT.
                </p>
              </div>
              <button
                type="button"
                onClick={resetRemovalBench}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Bench
              </button>
            </div>

            {removalNotice && (
              <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{removalNotice}</span>
              </div>
            )}

            {/* 3-Stage Apparatus Visual */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Stage 1: Precipitation Beaker */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center">
                <span className="text-xs font-semibold text-slate-900 mb-2">
                  1. Reaction Beaker
                </span>
                <svg viewBox="0 0 120 130" className="w-28 h-28">
                  {/* Beaker fill */}
                  {data.simSampleAddedMl > 0 && (
                    <rect
                      x="28"
                      y={data.simCarbonateAddedMl > 0 ? 45 : 65}
                      width="64"
                      height={data.simCarbonateAddedMl > 0 ? 67 : 47}
                      rx="3"
                      fill={hasPrecipitateInBeaker ? '#e2e8f0' : '#e0f2fe'}
                      fillOpacity="0.8"
                    />
                  )}
                  {/* Fine CaCO3 precipitate particles */}
                  {hasPrecipitateInBeaker && !data.simFiltered && (
                    <g fill="#ffffff" stroke="#94a3b8" strokeWidth="0.6">
                      {[36, 46, 55, 64, 74, 83, 42, 60, 78].map((x, idx) => (
                        <circle key={idx} cx={x} cy={104 - (idx % 3) * 6} r="2.2" />
                      ))}
                    </g>
                  )}
                  {/* Beaker glass outline */}
                  <path
                    d="M 24 22 L 26 112 Q 26 115 30 115 L 90 115 Q 94 115 94 112 L 96 22"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="2"
                  />
                  <line x1="21" y1="22" x2="27" y2="22" stroke="#475569" strokeWidth="2" />
                  <line x1="93" y1="22" x2="99" y2="22" stroke="#475569" strokeWidth="2" />
                </svg>
                <div className="text-xs font-mono tabular-nums text-slate-600 mt-1 space-y-0.5">
                  <p>Sample: {data.simSampleAddedMl.toFixed(1)} mL</p>
                  <p>0.004 M Na₂CO₃: {data.simCarbonateAddedMl.toFixed(2)} mL</p>
                </div>
                <p className="text-xs text-slate-700 font-medium mt-1.5">
                  {data.simSampleAddedMl === 0
                    ? 'Empty 50 mL Beaker'
                    : data.simFiltered
                    ? 'Transferred to filter'
                    : hasPrecipitateInBeaker
                    ? 'Cloudy white CaCO₃(s) suspension'
                    : data.simCarbonateAddedMl > 0
                    ? 'Ready to stir'
                    : '15.0 mL water sample'}
                </p>
              </div>

              {/* Stage 2: Gravity Filtration */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center">
                <span className="text-xs font-semibold text-slate-900 mb-2">
                  2. Gravity Filtration
                </span>
                <svg viewBox="0 0 120 130" className="w-28 h-28">
                  {/* Funnel cone */}
                  <polygon
                    points="30,18 90,18 64,54 56,54"
                    fill="#f8fafc"
                    stroke="#475569"
                    strokeWidth="1.8"
                  />
                  {/* Funnel stem */}
                  <rect
                    x="57"
                    y="54"
                    width="6"
                    height="22"
                    fill="#f8fafc"
                    stroke="#475569"
                    strokeWidth="1.5"
                  />
                  {/* Filter paper & trapped CaCO3 residue */}
                  <polygon
                    points="35,20 85,20 60,50"
                    fill={data.simFiltered ? '#f1f5f9' : '#ffffff'}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                  />
                  {data.simFiltered && (
                    <polygon points="48,36 72,36 60,49" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.7" />
                  )}
                  {/* Filtrate inside bottom Erlenmeyer flask */}
                  {data.simFiltered && (
                    <path d="M 40 112 L 80 112 L 72 92 L 48 92 Z" fill="#e0f2fe" fillOpacity="0.85" />
                  )}
                  {/* Bottom flask */}
                  <path
                    d="M 52 74 L 52 84 L 36 112 Q 35 115 39 115 L 81 115 Q 85 115 84 112 L 68 84 L 68 74 Z"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="1.8"
                  />
                </svg>
                <p className="text-xs text-slate-700 font-medium mt-2">
                  {data.simFiltered
                    ? 'CaCO₃(s) trapped on filter paper · Clear filtrate collected'
                    : 'Awaiting mixture'}
                </p>
              </div>

              {/* Stage 3: Verification Well (EBT Test) */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center">
                <span className="text-xs font-semibold text-slate-900 mb-2">
                  3. Filtrate Proof Test
                </span>
                <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-slate-200 shadow-inner flex items-center justify-center my-2">
                  {data.simFiltered ? (
                    <div
                      className="w-20 h-20 rounded-full transition-colors duration-300 flex items-center justify-center"
                      style={{
                        backgroundColor:
                          data.verificationResultColor === 'blue'
                            ? '#1d4ed8'
                            : data.verificationResultColor === 'wine-red'
                            ? '#9f1239'
                            : 'rgba(224, 242, 254, 0.6)',
                      }}
                    >
                      <span
                        className={`text-[10px] font-mono font-semibold ${
                          data.verificationResultColor === 'none' ? 'text-slate-600' : 'text-white'
                        }`}
                      >
                        {data.verificationResultColor === 'blue'
                          ? 'BLUE'
                          : data.verificationResultColor === 'wine-red'
                          ? 'WINE RED'
                          : 'Filtrate'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-slate-400">Empty</span>
                  )}
                </div>
                <p className="text-xs font-semibold mt-1 text-slate-800">
                  {data.verificationResultColor === 'blue'
                    ? 'Blue: Ca²⁺ Removed!'
                    : data.verificationResultColor === 'wine-red'
                    ? 'Wine Red: Ca²⁺ Still Present!'
                    : data.simFiltered
                    ? 'Add AC Buffer + EBT'
                    : 'Filter sample first'}
                </p>
              </div>
            </div>

            {/* Bench Action Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addSampleToBeaker}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors"
                >
                  1. Add 15.0 mL Sample
                </button>
                <button
                  type="button"
                  onClick={() => addCarbonateToBeaker(5.0)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-mono tabular-nums"
                >
                  +5.0 mL Na₂CO₃
                </button>
                <button
                  type="button"
                  onClick={() => addCarbonateToBeaker(1.0)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-mono tabular-nums"
                >
                  +1.0 mL Na₂CO₃
                </button>
                <button
                  type="button"
                  onClick={() => addCarbonateToBeaker(0.25)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-mono tabular-nums"
                >
                  +0.25 mL Na₂CO₃
                </button>
                {data.calcVolumeNa2CO3Input && !isNaN(parseFloat(data.calcVolumeNa2CO3Input)) && (
                  <button
                    type="button"
                    onClick={() =>
                      addCarbonateToBeaker(parseFloat(data.calcVolumeNa2CO3Input))
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 font-mono tabular-nums"
                  >
                    +Calculated ({parseFloat(data.calcVolumeNa2CO3Input).toFixed(2)} mL)
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={stirMixture}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  2. Stir Mixture
                </button>
                <button
                  type="button"
                  onClick={filterMixture}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
                >
                  <Filter className="w-3.5 h-3.5" />
                  3. Gravity Filter
                </button>
                <button
                  type="button"
                  onClick={() => runVerificationStep('buffer')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  4a. Test: +AC Buffer
                </button>
                <button
                  type="button"
                  onClick={() => runVerificationStep('ebt')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-rose-800 hover:bg-rose-900 text-white rounded-lg transition-colors"
                >
                  4b. Test: +EBT Indicator
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
          <p className="text-sm text-slate-700 font-medium">
            Make sure all observations, balanced equations, calculations, and verification results
            from Parts 1–3 are recorded in your printed lab packet.
          </p>
        </div>
      </section>
    </div>
  );
}
