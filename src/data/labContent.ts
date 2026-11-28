import { LabState, UnknownSample } from '../types/lab';

export const UNKNOWN_SAMPLES: UnknownSample[] = [
  {
    id: 'sample-a',
    label: 'Unknown Sample A',
    sourceLabel: 'Municipal Well Water #A-41',
    trueMolarityCa: 0.0032,
  },
  {
    id: 'sample-b',
    label: 'Unknown Sample B',
    sourceLabel: 'Municipal Well Water #B-19',
    trueMolarityCa: 0.0024,
  },
  {
    id: 'sample-c',
    label: 'Unknown Sample C',
    sourceLabel: 'Municipal Well Water #C-08',
    trueMolarityCa: 0.0040,
  },
  {
    id: 'sample-d',
    label: 'Unknown Sample D',
    sourceLabel: 'Municipal Well Water #D-52',
    trueMolarityCa: 0.0028,
  },
];

export const EDTA_MOLARITY = 0.005; // 0.00500 M EDTA
export const TITRATION_SAMPLE_ML = 10.0; // 10.0 mL contaminated water sample
export const REMOVAL_SAMPLE_ML = 15.0; // 15.0 mL water sample in Part 3
export const NA2CO3_MOLARITY = 0.004; // 0.004 M sodium carbonate

export const PART3_EQUIPMENT_OPTIONS = [
  '15 mL / 25 mL Graduated Cylinder',
  '50 mL or 100 mL Beaker',
  'Glass Stirring Rod',
  'Pipette / Dropper (for 0.004 M Na₂CO₃)',
  'Filter Funnel',
  'Filter Paper',
  '125 mL Erlenmeyer Flask (for filtrate)',
  'Spot Plate, AC Buffer & EBT Indicator (for verification)',
];

export function createInitialLabState(): LabState {
  const today = new Date().toISOString().split('T')[0];
  return {
    studentName: '',
    labDate: today,
    sampleId: 'sample-a',
    part1: {
      wellContaminated: { waterDrops: 0, waterType: 'none', bufferDrops: 0, ebtDrops: 0 },
      wellDistilled: { waterDrops: 0, waterType: 'none', bufferDrops: 0, ebtDrops: 0 },
      contaminatedBeforeColor: '',
      contaminatedAfterColor: '',
      contaminatedCaPresent: '',
      distilledBeforeColor: '',
      distilledAfterColor: '',
      distilledCaPresent: '',
      q1WhyDI: '',
      q2HowKnowCalcium: '',
    },
    part2: {
      trials: [
        {
          id: 'practice',
          label: 'Practice Trial',
          edtaConcentrationInput: '0.00500',
          initialVolumeInput: '',
          finalVolumeInput: '',
          volumeTitratedMlInput: '',
          volumeTitratedLInput: '',
          completedInSim: false,
          simInitialMl: 0.0,
          simFinalMl: 0.0,
        },
        {
          id: 'trial-1',
          label: 'Trial 1',
          edtaConcentrationInput: '0.00500',
          initialVolumeInput: '',
          finalVolumeInput: '',
          volumeTitratedMlInput: '',
          volumeTitratedLInput: '',
          completedInSim: false,
          simInitialMl: 0.0,
          simFinalMl: 0.0,
        },
        {
          id: 'trial-2',
          label: 'Trial 2',
          edtaConcentrationInput: '0.00500',
          initialVolumeInput: '',
          finalVolumeInput: '',
          volumeTitratedMlInput: '',
          volumeTitratedLInput: '',
          completedInSim: false,
          simInitialMl: 0.0,
          simFinalMl: 0.0,
        },
      ],
    },
    part3: {
      oxalateEquationInput: '',
      oxalateEquationChecked: false,
      wellUnknownOxalate: { sampleDrops: 0, oxalateDrops: 0 },
      wellStandardOxalate: { sampleDrops: 0, oxalateDrops: 0 },
      obsUnknownOxalate: '',
      obsStandardOxalate: '',
      q1cExplanation: '',
      carbonateEquationInput: '',
      carbonateEquationChecked: false,
      q2bDoubleAmount: '',
      packetCaMolarityInput: '',
      calcWorkInput: '',
      calcVolumeNa2CO3Input: '',
      calcChecked: false,
      selectedEquipment: [],
      experimentalPlanInput: '',
      simSampleAddedMl: 0,
      simCarbonateAddedMl: 0,
      simStirred: false,
      simFiltered: false,
      q2eProofPlan: '',
      verificationBufferAdded: false,
      verificationEbtAdded: false,
      verificationResultColor: 'none',
      verificationObservation: '',
    },
  };
}

export function getSampleById(id: string): UnknownSample {
  return UNKNOWN_SAMPLES.find((s) => s.id === id) ?? UNKNOWN_SAMPLES[0];
}

export function normalizeChemEquation(raw: string): string {
  return raw
    .replace(/\s+/g, '')
    .replace(/−|–|->|=>|→/g, '->')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .toLowerCase();
}

export function checkOxalateEquation(raw: string): { valid: boolean; feedback: string } {
  const norm = normalizeChemEquation(raw);
  if (!norm) {
    return { valid: false, feedback: 'Enter a balanced chemical equation with state symbols.' };
  }
  const hasReactants =
    norm.includes('ca(no3)2(aq)') && norm.includes('na2c2o4(aq)');
  const hasProducts =
    norm.includes('cac2o4(s)') && norm.includes('2nano3(aq)');
  if (hasReactants && hasProducts) {
    return {
      valid: true,
      feedback:
        'Correct: Ca(NO₃)₂(aq) + Na₂C₂O₄(aq) → CaC₂O₄(s) + 2 NaNO₃(aq). Calcium oxalate is insoluble (s) and precipitates.',
    };
  }
  if (norm.includes('cac2o4') && norm.includes('nano3')) {
    if (!norm.includes('2nano3')) {
      return {
        valid: false,
        feedback: 'Check balancing: make sure you have a coefficient of 2 in front of NaNO₃(aq).',
      };
    }
    if (!norm.includes('(s)') || !norm.includes('(aq)')) {
      return {
        valid: false,
        feedback: 'Include all state symbols: (aq) for dissolved ions/salts and (s) for the CaC₂O₄ precipitate.',
      };
    }
  }
  return {
    valid: false,
    feedback:
      'Use formulas Ca(NO₃)₂(aq) + Na₂C₂O₄(aq) → CaC₂O₄(s) + 2 NaNO₃(aq), making sure states and coefficients are included.',
  };
}

export function checkCarbonateEquation(raw: string): { valid: boolean; feedback: string } {
  const norm = normalizeChemEquation(raw);
  if (!norm) {
    return { valid: false, feedback: 'Enter a balanced chemical equation with state symbols.' };
  }
  const hasReactants =
    norm.includes('ca(no3)2(aq)') && norm.includes('na2co3(aq)');
  const hasProducts =
    norm.includes('caco3(s)') && norm.includes('2nano3(aq)');
  if (hasReactants && hasProducts) {
    return {
      valid: true,
      feedback:
        'Correct: Ca(NO₃)₂(aq) + Na₂CO₃(aq) → CaCO₃(s) + 2 NaNO₃(aq). Calcium carbonate precipitates out as a solid.',
    };
  }
  if (norm.includes('caco3') && norm.includes('nano3')) {
    if (!norm.includes('2nano3')) {
      return {
        valid: false,
        feedback: 'Check balancing: sodium nitrate needs a coefficient of 2 (2 NaNO₃(aq)).',
      };
    }
    if (!norm.includes('(s)') || !norm.includes('(aq)')) {
      return {
        valid: false,
        feedback: 'Include state symbols: (aq) for aqueous reactants/NaNO₃ and (s) for CaCO₃ precipitate.',
      };
    }
  }
  return {
    valid: false,
    feedback:
      'Use formulas Ca(NO₃)₂(aq) + Na₂CO₃(aq) → CaCO₃(s) + 2 NaNO₃(aq), balanced with state symbols.',
  };
}
