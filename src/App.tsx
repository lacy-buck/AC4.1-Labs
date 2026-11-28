import { useState, useEffect, useMemo } from 'react';
import { createInitialLabState, getSampleById } from './data/labContent';
import { LabState, LabTab } from './types/lab';
import { TopBar } from './components/TopBar';
import { SampleSelectorStrip } from './components/SampleSelectorStrip';
import { Part1Identification } from './components/Part1Identification';
import { Part2Titration } from './components/Part2Titration';
import { Part3Removal } from './components/Part3Removal';

const STORAGE_KEY = 'ac41_calcium_lab_state_v2';

export default function App() {
  const [activeTab, setActiveTab] = useState<LabTab>('part1');
  const [labState, setLabState] = useState<LabState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as LabState;
      }
    } catch {
      // Ignore storage read errors
    }
    return createInitialLabState();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(labState));
    } catch {
      // Ignore storage write errors
    }
  }, [labState]);

  const activeSample = useMemo(
    () => getSampleById(labState.sampleId),
    [labState.sampleId]
  );

  const handleResetLab = () => {
    const fresh = createInitialLabState();
    setLabState(fresh);
    setActiveTab('part1');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetLab={handleResetLab}
      />

      <SampleSelectorStrip
        sampleId={labState.sampleId}
        onChangeSample={(sampleId) =>
          setLabState((prev) => ({ ...prev, sampleId }))
        }
      />

      <main className="flex-1">
        {activeTab === 'part1' && (
          <Part1Identification
            data={labState.part1}
            sampleLabel={activeSample.label}
            onChange={(part1) => setLabState((prev) => ({ ...prev, part1 }))}
            onAdvanceToPart2={() => setActiveTab('part2')}
          />
        )}

        {activeTab === 'part2' && (
          <Part2Titration
            data={labState.part2}
            sample={activeSample}
            onChange={(part2) => setLabState((prev) => ({ ...prev, part2 }))}
            onAdvanceToPart3={() => setActiveTab('part3')}
          />
        )}

        {activeTab === 'part3' && (
          <Part3Removal
            data={labState.part3}
            sample={activeSample}
            onChange={(part3) => setLabState((prev) => ({ ...prev, part3 }))}
          />
        )}
      </main>
    </div>
  );
}
