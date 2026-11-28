import { LabTab } from '../types/lab';

interface TopBarProps {
  activeTab: LabTab;
  onSelectTab: (tab: LabTab) => void;
  onResetLab: () => void;
}

const NAV_ITEMS: { id: LabTab; label: string }[] = [
  { id: 'part1', label: 'Part 1: Identify' },
  { id: 'part2', label: 'Part 2: Titrate' },
  { id: 'part3', label: 'Part 3: Remove' },
];

export function TopBar({ activeTab, onSelectTab, onResetLab }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('part1')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          AC4.1 Calcium Lab
        </button>

        <nav
          aria-label="Lab sections"
          className="flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  isActive
                    ? 'border-sky-700 text-sky-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onResetLab}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            Reset Lab
          </button>
        </div>
      </div>
    </header>
  );
}
