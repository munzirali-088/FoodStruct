// DSA Engine Room — interactive visualization laboratory.
// Har lab asal algorithm chalata hai (src/dsa/algorithms.js ke
// step generators), step-by-step / play-pause ke saath. Backend
// Python classes (foodstruct/) se names aur complexities match
// karti hain; POST /dsa/run wala purana flow dsaFallback.js mein
// mehfooz hai. DSA ON/OFF gating App.jsx karta hai — ye page
// sirf lab render karta hai.
import React, { useState } from 'react';
import {
  ArrowDownWideNarrow, Binary, GitBranch, Hash, Layers, Link2,
  ListOrdered, Network, RefreshCcw, Search, SquareStack, TreePine,
  Wrench, Zap,
} from 'lucide-react';
import {
  CircularQueueLab, DynamicArrayLab, HashTableLab, LinkedListLab,
  PriorityQueueLab, QueueLab, StackLab,
} from '../dsa/LinearLabs.jsx';
import { AvlLab, BstLab, GraphLab } from '../dsa/TreeGraphLabs.jsx';
import { SearchingLab, SortingLab } from '../dsa/SortSearchLabs.jsx';
import { LAB_INFO } from '../dsa/ui.jsx';

const GROUPS = [
  {
    title: 'Data Structures',
    labs: [
      { id: 'dynamic-array', icon: Layers, component: DynamicArrayLab },
      { id: 'linked-list', icon: Link2, component: LinkedListLab },
      { id: 'stack', icon: SquareStack, component: StackLab },
      { id: 'queue', icon: ListOrdered, component: QueueLab },
      { id: 'circular-queue', icon: RefreshCcw, component: CircularQueueLab },
      { id: 'priority-queue', icon: Zap, component: PriorityQueueLab },
      { id: 'hash-table', icon: Hash, component: HashTableLab },
      { id: 'bst', icon: TreePine, component: BstLab },
      { id: 'avl', icon: GitBranch, component: AvlLab },
      { id: 'graph', icon: Network, component: GraphLab },
    ],
  },
  {
    title: 'Algorithms',
    labs: [
      { id: 'sorting', icon: ArrowDownWideNarrow, component: SortingLab },
      { id: 'searching', icon: Search, component: SearchingLab },
    ],
  },
];

const ALL_LABS = GROUPS.flatMap((group) => group.labs);

export default function EngineRoom() {
  const [labId, setLabId] = useState('dynamic-array');
  const active = ALL_LABS.find((lab) => lab.id === labId) || ALL_LABS[0];
  const ActiveLab = active.component;
  const info = LAB_INFO[active.id];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-display text-3xl font-bold uppercase text-neutral-900">
          <Wrench className="text-brand" /> DSA Engine Room
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-neutral-500">
          Interactive visualization laboratory — {ALL_LABS.length} labs, har operation asal
          algorithm logic se chalti hai. Values likho, operation dabao, phir Play ya
          Prev/Next se har step dekho. Har lab ke neeche complexity aur FoodStruct
          mein uska asal use bhi diya hai.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        {/* Lab picker: bari screen par sidebar, chhoti par upar chips */}
        <aside className="space-y-4">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-neutral-500">
                <Binary size={13} className="text-brand" /> {group.title}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {group.labs.map((lab) => {
                  const Icon = lab.icon;
                  const selected = lab.id === labId;
                  return (
                    <button
                      key={lab.id}
                      type="button"
                      onClick={() => setLabId(lab.id)}
                      className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition lg:w-full ${
                        selected
                          ? 'border-brand bg-red-100 text-red-900'
                          : 'border-neutral-200 bg-white text-neutral-800 hover:border-red-300'
                      }`}
                    >
                      <Icon size={16} className={selected ? 'text-brand' : 'text-neutral-400'} />
                      {LAB_INFO[lab.id].name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <section className="card min-w-0">
          <h3 className="mb-4 font-display text-2xl font-bold uppercase text-neutral-900">
            {info.name}
          </h3>
          {/* key badalne se har lab fresh state se shuru hota hai */}
          <ActiveLab key={active.id} />
        </section>
      </div>
    </div>
  );
}
