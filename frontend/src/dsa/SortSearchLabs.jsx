// Sorting (Bubble/Selection/Insertion/Merge/Quick) aur
// Searching (Linear/Binary) labs. Bars/cells par compare, swap,
// pivot aur sorted hisse rangon se highlight hote hain.
import React, { useState } from 'react';
import { binarySearchSteps, linearSearchSteps, sortSteps } from './algorithms.js';
import {
  Cell, InfoPanel, LAB_INFO, LabError, NumField, OpButton,
  SORT_INFO, VizPanel, readNumber, readNumberList, usePlayer,
} from './ui.jsx';

const SORT_IDS = ['bubble', 'selection', 'insertion', 'merge', 'quick'];

// ------------------------------------------------------------
// Sorting Lab
// ------------------------------------------------------------
export function SortingLab() {
  const [algorithm, setAlgorithm] = useState('bubble');
  const [inputText, setInputText] = useState('450, 120, 900, 300, 350, 80, 620');
  const [steps, setSteps] = useState([{
    array: [450, 120, 900, 300, 350, 80, 620], compare: [], swap: [], pivot: -1,
    range: null, sorted: [], comparisons: 0, swaps: 0,
    explanation: 'Ready: array likho (ya Random dabao), algorithm chuno aur Execute karo.',
  }]);
  const [error, setError] = useState('');
  const player = usePlayer(steps);
  const step = steps[player.index];

  const execute = (algo = algorithm, text = inputText) => {
    const parsed = readNumberList(text, { min: 2, max: 12 });
    if (parsed.error) return setError(parsed.error);
    setError('');
    setSteps(sortSteps(algo, parsed.values).steps);
    return undefined;
  };

  const randomize = () => {
    const values = Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 10);
    const text = values.join(', ');
    setInputText(text);
    execute(algorithm, text);
  };

  const chooseAlgorithm = (algo) => {
    setAlgorithm(algo);
    execute(algo);
  };

  const reset = () => {
    setInputText('450, 120, 900, 300, 350, 80, 620');
    setError('');
    setSteps([{
      array: [450, 120, 900, 300, 350, 80, 620], compare: [], swap: [], pivot: -1,
      range: null, sorted: [], comparisons: 0, swaps: 0,
      explanation: 'Reset ho gaya. Execute dabao aur step-by-step dekho.',
    }]);
  };

  const maxValue = Math.max(...step.array.map((value) => Math.abs(value)), 1);
  const info = SORT_INFO[algorithm];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SORT_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => chooseAlgorithm(id)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${algorithm === id ? 'bg-brand text-white' : 'border border-neutral-300 bg-white text-neutral-800 hover:border-brand'}`}
          >
            {SORT_INFO[id].name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-64 flex-1">
          <span className="label">Input array (comma se alag, 2–12 numbers)</span>
          <input className="input" value={inputText} onChange={(event) => setInputText(event.target.value)} />
        </label>
        <OpButton primary onClick={() => execute()}>Execute</OpButton>
        <OpButton onClick={randomize}>Random Array</OpButton>
        <OpButton onClick={reset}>Reset Lab</OpButton>
      </div>
      <LabError message={error} />
      <VizPanel steps={steps} player={player}>
        <div className="flex flex-wrap items-center gap-2 pb-3">
          <span className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-100">
            Comparisons: <span className="text-brand">{step.comparisons}</span>
          </span>
          <span className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-100">
            Swaps/Moves: <span className="text-brand">{step.swaps}</span>
          </span>
          <span className="text-xs text-neutral-400">
            <span className="font-bold text-amber-400">Peela</span> = compare,{' '}
            <span className="font-bold text-brand">laal</span> = swap,{' '}
            <span className="font-bold text-violet-400">jamni</span> = pivot,{' '}
            <span className="font-bold text-emerald-400">hara</span> = sorted fix
          </span>
        </div>
        <div className="flex items-end justify-center gap-2" style={{ minHeight: 190 }}>
          {step.array.map((value, i) => {
            const inRange = step.range && i >= step.range[0] && i <= step.range[1];
            const tone = step.swap.includes(i)
              ? 'bg-brand'
              : i === step.pivot
                ? 'bg-violet-500'
                : step.compare.includes(i)
                  ? 'bg-amber-500'
                  : step.sorted.includes(i)
                    ? 'bg-emerald-600'
                    : 'bg-neutral-600';
            return (
              <div key={i} className={`flex flex-col items-center gap-1 rounded-lg px-1 pb-1 pt-2 ${inRange ? 'bg-neutral-800 ring-1 ring-neutral-500' : ''}`}>
                <span className="text-xs font-bold text-neutral-100">{value}</span>
                <div
                  className={`w-9 rounded-t-md transition-all duration-300 ${tone}`}
                  style={{ height: `${Math.max(14, (Math.abs(value) / maxValue) * 130)}px` }}
                />
                <span className="text-[10px] font-bold text-neutral-400">[{i}]</span>
              </div>
            );
          })}
        </div>
        {step.range ? (
          <p className="mt-2 text-center text-xs text-neutral-400">
            Highlighted range: index {step.range[0]}..{step.range[1]} (is hisse par kaam ho raha hai)
          </p>
        ) : null}
      </VizPanel>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[['Best', info.best], ['Average', info.average], ['Worst', info.worst], ['Space', info.space]].map(([label, value]) => (
            <span key={label} className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800">
              {label}: {value}
            </span>
          ))}
        </div>
        <p className="text-sm leading-relaxed text-neutral-600">
          <span className="font-bold text-neutral-900">{info.name}: </span>{info.note}
        </p>
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          <span className="font-bold">FoodStruct mein use: </span>{LAB_INFO.sorting.integration}
        </p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Searching Lab — Linear + Binary (binary pehle auto-sort karta hai)
// ------------------------------------------------------------
export function SearchingLab() {
  const [algorithm, setAlgorithm] = useState('linear');
  const [inputText, setInputText] = useState('450, 120, 900, 300, 350, 80, 620, 210');
  const [targetText, setTargetText] = useState('350');
  const [steps, setSteps] = useState([{
    array: [450, 120, 900, 300, 350, 80, 620, 210], current: -1, lo: 0, hi: 7,
    comparisons: 0, foundIndex: -1,
    explanation: 'Ready: array aur target likho, phir Search dabao. Binary search input ko pehle khud sort kar dega.',
  }]);
  const [error, setError] = useState('');
  const player = usePlayer(steps);
  const step = steps[player.index];

  const execute = (algo = algorithm) => {
    const parsed = readNumberList(inputText, { min: 2, max: 14 });
    if (parsed.error) return setError(parsed.error);
    const target = readNumber(targetText, 'Target');
    if (target.error) return setError(target.error);
    setError('');
    const result = algo === 'binary'
      ? binarySearchSteps(parsed.values, target.value)
      : linearSearchSteps(parsed.values, target.value);
    setSteps(result.steps);
    return undefined;
  };

  const chooseAlgorithm = (algo) => {
    setAlgorithm(algo);
    execute(algo);
  };

  const reset = () => {
    setInputText('450, 120, 900, 300, 350, 80, 620, 210');
    setTargetText('350');
    setError('');
    setSteps([{
      array: [450, 120, 900, 300, 350, 80, 620, 210], current: -1, lo: 0, hi: 7,
      comparisons: 0, foundIndex: -1,
      explanation: 'Reset ho gaya. Search dabao aur har comparison dekho.',
    }]);
  };

  const isLast = player.index === steps.length - 1 && steps.length > 1;
  const progress = step.array.length
    ? Math.min(100, (step.comparisons / step.array.length) * 100)
    : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[['linear', 'Linear Search'], ['binary', 'Binary Search']].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => chooseAlgorithm(id)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${algorithm === id ? 'bg-brand text-white' : 'border border-neutral-300 bg-white text-neutral-800 hover:border-brand'}`}
          >
            {label}
          </button>
        ))}
        {algorithm === 'binary' ? (
          <span className="self-center text-xs font-semibold text-neutral-500">
            Note: binary search ke liye array pehle auto-sort ho jata hai.
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-64 flex-1">
          <span className="label">Input array (comma se alag, 2–14 numbers)</span>
          <input className="input" value={inputText} onChange={(event) => setInputText(event.target.value)} />
        </label>
        <NumField label="Target" value={targetText} onChange={setTargetText} />
        <OpButton primary onClick={() => execute()}>Search</OpButton>
        <OpButton onClick={reset}>Reset Lab</OpButton>
      </div>
      <LabError message={error} />
      <VizPanel steps={steps} player={player}>
        <div className="flex flex-wrap items-center gap-2 pb-3">
          <span className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-100">
            Comparisons: <span className="text-brand">{step.comparisons}</span>
          </span>
          {algorithm === 'binary' ? (
            <span className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-100">
              Range: lo {step.lo} .. hi {step.hi}
            </span>
          ) : null}
          {isLast ? (
            <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${step.foundIndex >= 0 ? 'bg-emerald-600' : 'bg-brand'}`}>
              {step.foundIndex >= 0 ? `Mil gaya index ${step.foundIndex} par` : 'Nahi mila'}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {step.array.map((value, i) => {
            const eliminated = algorithm === 'binary' && (i < step.lo || i > step.hi) && step.current !== i;
            const tone = i === step.foundIndex && step.current === i
              ? 'good'
              : i === step.current
                ? 'hot'
                : eliminated
                  ? 'dim'
                  : 'normal';
            const sub = algorithm === 'binary'
              ? [i === step.lo ? 'lo' : '', i === step.current ? 'mid' : '', i === step.hi ? 'hi' : ''].filter(Boolean).join('/') || `[${i}]`
              : `[${i}]`;
            return <Cell key={i} tone={tone} sub={sub}>{value}</Cell>;
          })}
        </div>
        <div className="mt-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-neutral-700">
            <div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Progress: {step.comparisons} comparisons
            {algorithm === 'linear'
              ? ` — worst case mein poore ${step.array.length} check honge (O(n)).`
              : ` — binary mein zyada se zyada ~${Math.ceil(Math.log2(step.array.length + 1))} comparisons (O(log n)). Dhundla hissa eliminate ho chuka hai.`}
          </p>
        </div>
      </VizPanel>
      <InfoPanel info={LAB_INFO.searching} />
    </div>
  );
}
