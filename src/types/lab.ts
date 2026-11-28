export type LabTab = 'part1' | 'part2' | 'part3';

export interface UnknownSample {
  id: string;
  label: string;
  sourceLabel: string;
  trueMolarityCa: number; // mol/L (M)
}

export interface SpotPlateWell {
  waterDrops: number;
  waterType: 'none' | 'contaminated' | 'distilled';
  bufferDrops: number;
  ebtDrops: number;
}

export interface Part1Data {
  wellContaminated: SpotPlateWell;
  wellDistilled: SpotPlateWell;
  contaminatedBeforeColor: string;
  contaminatedAfterColor: string;
  contaminatedCaPresent: '' | 'Yes' | 'No';
  distilledBeforeColor: string;
  distilledAfterColor: string;
  distilledCaPresent: '' | 'Yes' | 'No';
  q1WhyDI: string;
  q2HowKnowCalcium: string;
}

export interface TitrationTrialRow {
  id: string;
  label: string;
  edtaConcentrationInput: string;
  initialVolumeInput: string;
  finalVolumeInput: string;
  volumeTitratedMlInput: string;
  volumeTitratedLInput: string;
  completedInSim: boolean;
  simInitialMl: number;
  simFinalMl: number;
}

export interface Part2Data {
  trials: TitrationTrialRow[];
}

export interface OxalateWell {
  sampleDrops: number;
  oxalateDrops: number;
}

export interface Part3Data {
  // 1a
  oxalateEquationInput: string;
  oxalateEquationChecked: boolean;
  // 1b
  wellUnknownOxalate: OxalateWell;
  wellStandardOxalate: OxalateWell;
  obsUnknownOxalate: string;
  obsStandardOxalate: string;
  // 1c
  q1cExplanation: string;
  // 2a
  carbonateEquationInput: string;
  carbonateEquationChecked: boolean;
  // 2b
  q2bDoubleAmount: string;
  // 2c
  packetCaMolarityInput: string;
  calcWorkInput: string;
  calcVolumeNa2CO3Input: string;
  calcChecked: boolean;
  // 2d
  selectedEquipment: string[];
  experimentalPlanInput: string;
  simSampleAddedMl: number;
  simCarbonateAddedMl: number;
  simStirred: boolean;
  simFiltered: boolean;
  // 2e
  q2eProofPlan: string;
  verificationBufferAdded: boolean;
  verificationEbtAdded: boolean;
  verificationResultColor: 'none' | 'blue' | 'wine-red';
  verificationObservation: string;
}

export interface LabState {
  studentName: string;
  labDate: string;
  sampleId: string;
  part1: Part1Data;
  part2: Part2Data;
  part3: Part3Data;
}
