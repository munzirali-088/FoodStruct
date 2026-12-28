// Linear data structures ke labs: Dynamic Array, Linked List,
// Stack, Queue, Circular Queue, Priority Queue, Hash Table.
// Har lab: inputs + operation buttons + dark viz + step player
// + complexity/info. Asal logic algorithms.js mein hai.
import React, { useState } from 'react';
import {
  circularQueueOp, createCircularQueue, dynamicArrayOp, hashOf,
  hashTableOp, linkedListOp, priorityQueueOp, queueOp, stackOp,
} from './algorithms.js';
import {
  Cell, InfoPanel, LAB_INFO, LabError, NumField, OpButton,
  VizPanel, readIndex, readNumber, usePlayer,
} from './ui.jsx';

// Har lab ka aam pattern: state + steps; operation chale to
// steps bante hain aur final state commit ho jata hai. Viz
// current step ka snapshot dikhata hai.
function useLab(initialState, initialStep) {
  const [state, setState] = useState(initialState);
  const [steps, setSteps] = useState([initialStep]);
  const [error, setError] = useState('');
  const player = usePlayer(steps);
  const run = (result) => {
    setError('');
    setSteps(result.steps);
    setState(result.final);
  };
  const reset = (freshState, freshStep) => {
    setError('');
    setState(freshState);
    setSteps([freshStep]);
  };
  return { state, steps, step: steps[player.index], player, error, setError, run, reset };
}

const ready = (explanation, extra = {}) => ({ explanation, highlight: [], ...extra });

// ------------------------------------------------------------
// 1) Dynamic Array
// ------------------------------------------------------------
export function DynamicArrayLab() {
  const initial = { items: [450, 120, 900], capacity: 4 };
  const lab = useLab(initial, ready('Ready: size 3, capacity 4. Ek aur append par array full hoga, uske baad resize (double) dikhega.', initial));
  const [value, setValue] = useState('350');
  const [index, setIndex] = useState('1');

  const withValue = (op) => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    lab.run(dynamicArrayOp(lab.state, op, parsed.value));
  };
  const withIndex = (op, needsValue) => {
    const parsedIndex = readIndex(index);
    if (parsedIndex.error) return lab.setError(parsedIndex.error);
    if (needsValue) {
      const parsed = readNumber(value);
      if (parsed.error) return lab.setError(parsed.error);
      return lab.run(dynamicArrayOp(lab.state, op, parsed.value, parsedIndex.value));
    }
    return lab.run(dynamicArrayOp(lab.state, op, null, parsedIndex.value));
  };

  const { items, capacity, highlight } = lab.step;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <NumField label="Index" value={index} onChange={setIndex} width="w-24" />
        <OpButton primary onClick={() => withValue('append')}>Append</OpButton>
        <OpButton onClick={() => withIndex('insert', true)}>Insert at Index</OpButton>
        <OpButton onClick={() => withIndex('remove', false)}>Remove at Index</OpButton>
        <OpButton onClick={() => withIndex('update', true)}>Update Index</OpButton>
        <OpButton onClick={() => withValue('search')}>Search Value</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya: size 3, capacity 4.', initial))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        <p className="mb-3 text-sm font-bold text-neutral-200">
          Size: <span className="text-brand">{items.length}</span>
          {'  '}|{'  '}Capacity: <span className="text-brand">{capacity}</span>
          {'  '}|{'  '}Khali slots: {capacity - items.length}
        </p>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: capacity }, (_, i) => (
            <Cell key={i} sub={`[${i}]`} tone={highlight.includes(i) ? 'hot' : i < items.length ? 'normal' : 'dim'}>
              {i < items.length ? items[i] : '·'}
            </Cell>
          ))}
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-neutral-700">
          <div className="h-full bg-brand transition-all" style={{ width: `${capacity ? (items.length / capacity) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-xs text-neutral-400">Bar full hote hi agli append par capacity double ho jayegi (resize).</p>
      </VizPanel>
      <InfoPanel info={LAB_INFO['dynamic-array']} />
    </div>
  );
}

// ------------------------------------------------------------
// 2) Linked List — singly / doubly / circular
// ------------------------------------------------------------
export function LinkedListLab() {
  const initial = [450, 120, 900, 300];
  const [mode, setMode] = useState('singly');
  const lab = useLab(initial, ready('Ready: HEAD se chain shuru hoti hai. Mode badal kar arrows ka farq dekho.', { items: initial, mode: 'singly' }));
  const [value, setValue] = useState('350');
  const [position, setPosition] = useState('2');

  const runOp = (op, needsPosition = false) => {
    const parsed = readNumber(value);
    if (parsed.error && op !== 'traverse') return lab.setError(parsed.error);
    let pos = null;
    if (needsPosition) {
      const parsedPos = readIndex(position, 'Position');
      if (parsedPos.error) return lab.setError(parsedPos.error);
      pos = parsedPos.value;
    }
    return lab.run(linkedListOp(lab.state, mode, op, parsed.value, pos));
  };

  const { items, highlight } = lab.step;
  const arrow = mode === 'doubly' ? '⇌' : '→';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[['singly', 'Singly'], ['doubly', 'Doubly'], ['circular', 'Circular']].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${mode === id ? 'bg-brand text-white' : 'border border-neutral-300 bg-white text-neutral-800 hover:border-brand'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <NumField label="Position" value={position} onChange={setPosition} width="w-24" />
        <OpButton primary onClick={() => runOp('insert-beginning')}>Insert Beginning</OpButton>
        <OpButton onClick={() => runOp('insert-end')}>Insert End</OpButton>
        <OpButton onClick={() => runOp('insert-position', true)}>Insert at Position</OpButton>
        <OpButton onClick={() => runOp('delete')}>Delete Value</OpButton>
        <OpButton onClick={() => runOp('search')}>Search</OpButton>
        <OpButton onClick={() => runOp('traverse')}>Traverse</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya.', { items: initial, mode }))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        {items.length === 0 ? (
          <p className="text-sm font-bold text-neutral-300">HEAD → NULL (list khaali hai)</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-brand px-2 py-1 text-xs font-bold text-white">HEAD</span>
            <span className="text-brand">→</span>
            {items.map((item, i) => (
              <React.Fragment key={i}>
                <span className={`flex overflow-hidden rounded-xl border-2 font-bold ${highlight.includes(i) ? 'border-brand' : 'border-neutral-600'}`}>
                  {mode === 'doubly' ? (
                    <span className="flex items-center bg-neutral-700 px-1.5 text-[10px] text-neutral-300">{i === 0 ? 'prev: NULL' : 'prev'}</span>
                  ) : null}
                  <span className={`flex h-11 min-w-11 items-center justify-center px-2 ${highlight.includes(i) ? 'bg-brand text-white' : 'bg-neutral-800 text-neutral-100'}`}>
                    {item}
                  </span>
                  <span className="flex items-center bg-neutral-700 px-1.5 text-[10px] text-neutral-300">
                    {i === items.length - 1 ? (mode === 'circular' ? 'next: HEAD' : 'next: NULL') : 'next'}
                  </span>
                </span>
                {i < items.length - 1 ? <span className="text-lg font-bold text-brand">{arrow}</span> : null}
              </React.Fragment>
            ))}
            {mode === 'circular' ? (
              <span className="rounded-lg border border-brand px-2 py-1 text-xs font-bold text-brand">↩ TAIL wapas HEAD par</span>
            ) : (
              <>
                <span className="text-lg font-bold text-brand">→</span>
                <span className="rounded-lg bg-neutral-700 px-2 py-1 text-xs font-bold text-neutral-300">NULL</span>
              </>
            )}
          </div>
        )}
        <p className="mt-3 text-xs text-neutral-400">
          {mode === 'singly' && 'Singly: har node sirf agle ko janta hai (next). Peeche jana mumkin nahi.'}
          {mode === 'doubly' && 'Doubly: har node prev aur next dono janta hai — dono taraf traverse ho sakta hai, lekin extra memory lagti hai.'}
          {mode === 'circular' && 'Circular: tail ka next NULL nahi, wapas HEAD hai — chain kabhi khatam nahi hoti.'}
        </p>
      </VizPanel>
      <InfoPanel info={LAB_INFO['linked-list']} />
    </div>
  );
}

// ------------------------------------------------------------
// 3) Stack
// ------------------------------------------------------------
export function StackLab() {
  const initial = [450, 120, 900];
  const lab = useLab(initial, ready('Ready: TOP sab se upar hai. Push/Pop sirf wahi se hoga.', { items: initial }));
  const [value, setValue] = useState('350');
  const push = () => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    return lab.run(stackOp(lab.state, 'push', parsed.value));
  };
  const { items, highlight } = lab.step;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <OpButton primary onClick={push}>Push</OpButton>
        <OpButton onClick={() => lab.run(stackOp(lab.state, 'pop'))}>Pop</OpButton>
        <OpButton onClick={() => lab.run(stackOp(lab.state, 'peek'))}>Peek</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya.', { items: initial }))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        <div className="flex flex-col items-center gap-1.5">
          {items.length === 0 ? <p className="text-sm font-bold text-neutral-300">Stack khaali hai</p> : null}
          {[...items].reverse().map((item, reversedIndex) => {
            const i = items.length - 1 - reversedIndex;
            const isTop = i === items.length - 1;
            return (
              <div key={i} className="flex items-center gap-2">
                <span className={`flex h-11 w-36 items-center justify-center rounded-xl border-2 font-bold ${highlight.includes(i) || isTop ? 'border-brand bg-brand text-white' : 'border-neutral-600 bg-neutral-800 text-neutral-100'}`}>
                  {item}
                </span>
                {isTop ? <span className="text-xs font-bold uppercase tracking-wide text-brand">← TOP</span> : <span className="w-14" />}
              </div>
            );
          })}
          <div className="h-1.5 w-44 rounded bg-neutral-600" />
          <p className="text-xs text-neutral-400">LIFO — jo aakhir mein aaya, wahi pehle niklega.</p>
        </div>
      </VizPanel>
      <InfoPanel info={LAB_INFO.stack} />
    </div>
  );
}

// ------------------------------------------------------------
// 4) Queue
// ------------------------------------------------------------
export function QueueLab() {
  const initial = [450, 120, 900, 300];
  const lab = useLab(initial, ready('Ready: FRONT left par hai, REAR right par. Kitchen line ki tarah.', { items: initial }));
  const [value, setValue] = useState('350');
  const enqueue = () => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    return lab.run(queueOp(lab.state, 'enqueue', parsed.value));
  };
  const { items, highlight } = lab.step;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <OpButton primary onClick={enqueue}>Enqueue</OpButton>
        <OpButton onClick={() => lab.run(queueOp(lab.state, 'dequeue'))}>Dequeue</OpButton>
        <OpButton onClick={() => lab.run(queueOp(lab.state, 'peek'))}>Peek Front</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya.', { items: initial }))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        {items.length === 0 ? <p className="text-sm font-bold text-neutral-300">Queue khaali hai</p> : (
          <div className="flex flex-wrap items-start gap-2">
            {items.map((item, i) => (
              <React.Fragment key={i}>
                <Cell
                  tone={highlight.includes(i) ? 'hot' : 'normal'}
                  sub={i === 0 && i === items.length - 1 ? 'FRONT+REAR' : i === 0 ? 'FRONT' : i === items.length - 1 ? 'REAR' : `[${i}]`}
                >
                  {item}
                </Cell>
                {i < items.length - 1 ? <span className="pt-3 text-brand">→</span> : null}
              </React.Fragment>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-neutral-400">FIFO — jo pehle aaya, wahi pehle process hoga. Dequeue FRONT se, enqueue REAR par.</p>
      </VizPanel>
      <InfoPanel info={LAB_INFO.queue} />
    </div>
  );
}

// ------------------------------------------------------------
// 5) Circular Queue — ring visualization
// ------------------------------------------------------------
export function CircularQueueLab() {
  const initial = createCircularQueue(6);
  const lab = useLab(initial, ready('Ready: 6 slots ka ring. Enqueue/dequeue karke FRONT/REAR ka wrap-around dekho.', { ...initial }));
  const [value, setValue] = useState('350');
  const [capacity, setCapacity] = useState(6);

  const enqueue = () => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    return lab.run(circularQueueOp(lab.state, 'enqueue', parsed.value));
  };
  const changeCapacity = (next) => {
    setCapacity(next);
    const fresh = createCircularQueue(next);
    lab.reset(fresh, ready(`Capacity ${next} ka naya ring ban gaya.`, { ...fresh }));
  };

  const { slots, front, rear, count, highlight } = lab.step;
  const cap = slots.length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <label className="block">
          <span className="label">Capacity</span>
          <select className="input w-24" value={capacity} onChange={(event) => changeCapacity(Number(event.target.value))}>
            {[4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <OpButton primary onClick={enqueue}>Enqueue</OpButton>
        <OpButton onClick={() => lab.run(circularQueueOp(lab.state, 'dequeue'))}>Dequeue</OpButton>
        <OpButton onClick={() => lab.run(circularQueueOp(lab.state, 'peek'))}>Peek Front</OpButton>
        <OpButton onClick={() => changeCapacity(capacity)}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        <div className="flex flex-wrap items-center gap-6">
          {/* Ring: slots gol dairay mein, FRONT/REAR markers ke saath */}
          <div className="relative mx-auto h-60 w-60 shrink-0">
            <div className="absolute inset-6 rounded-full border-2 border-dashed border-neutral-600" />
            {slots.map((slot, i) => {
              const angle = (i / cap) * 2 * Math.PI - Math.PI / 2;
              const x = 50 + 42 * Math.cos(angle);
              const y = 50 + 42 * Math.sin(angle);
              const isFront = i === front && count > 0;
              const isRear = i === rear;
              return (
                <span
                  key={i}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  <span className={`flex h-12 min-w-12 items-center justify-center rounded-full border-2 px-1 text-sm font-bold ${highlight.includes(i) ? 'border-brand bg-brand text-white' : slot === null ? 'border-neutral-600 bg-neutral-900 text-neutral-500' : 'border-neutral-500 bg-neutral-800 text-neutral-100'}`}>
                    {slot === null ? '·' : slot}
                  </span>
                  <span className="mt-0.5 text-[10px] font-bold uppercase text-neutral-400">
                    [{i}]{isFront ? ' FRONT' : ''}{isRear ? ' REAR' : ''}
                  </span>
                </span>
              );
            })}
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-xs font-bold text-neutral-300">
              {count}/{cap}<br />{count === cap ? 'FULL' : count === 0 ? 'EMPTY' : 'items'}
            </span>
          </div>
          <div className="min-w-52 flex-1 space-y-2 text-sm text-neutral-200">
            <p><span className="font-bold text-brand">FRONT</span> slot {front} — yahan se dequeue hoga.</p>
            <p><span className="font-bold text-brand">REAR</span> slot {rear} — agla enqueue yahan hoga.</p>
            <p className="text-neutral-400">Pointer aakhri slot ke baad modulo {cap} se wapas slot 0 par aa jata hai — yahi wrap-around hai. Koi shifting nahi hoti.</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {slots.map((slot, i) => (
                <Cell key={i} sub={`[${i}]`} tone={highlight.includes(i) ? 'hot' : slot === null ? 'dim' : 'normal'}>
                  {slot === null ? '·' : slot}
                </Cell>
              ))}
            </div>
          </div>
        </div>
      </VizPanel>
      <InfoPanel info={LAB_INFO['circular-queue']} />
    </div>
  );
}

// ------------------------------------------------------------
// 6) Priority Queue (min-heap) — array + heap tree
// ------------------------------------------------------------
export function PriorityQueueLab() {
  const initial = [120, 300, 450, 900];
  const lab = useLab(initial, ready('Ready: root par sab se urgent (chhota number) hai. Insert karke bubble-up dekho.', { items: initial }));
  const [value, setValue] = useState('50');
  const insert = () => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    return lab.run(priorityQueueOp(lab.state, 'insert', parsed.value));
  };
  const { items, highlight } = lab.step;
  const levels = items.length ? Math.floor(Math.log2(items.length)) + 1 : 0;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Priority (chhota = urgent)" value={value} onChange={setValue} width="w-36" />
        <OpButton primary onClick={insert}>Insert</OpButton>
        <OpButton onClick={() => lab.run(priorityQueueOp(lab.state, 'extract-min'))}>Extract Min</OpButton>
        <OpButton onClick={() => lab.run(priorityQueueOp(lab.state, 'peek'))}>Peek</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya.', { items: initial }))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        {items.length === 0 ? <p className="text-sm font-bold text-neutral-300">Priority Queue khaali hai</p> : (
          <>
            {/* Heap tree: level-order positions */}
            <div className="space-y-2">
              {Array.from({ length: levels }, (_, level) => (
                <div key={level} className="flex justify-center gap-6">
                  {items.slice(2 ** level - 1, 2 ** (level + 1) - 1).map((item, offset) => {
                    const i = 2 ** level - 1 + offset;
                    return (
                      <span
                        key={i}
                        className={`flex h-11 min-w-11 items-center justify-center rounded-full border-2 px-1 font-bold ${highlight.includes(i) || i === 0 ? 'border-brand bg-brand text-white' : 'border-neutral-500 bg-neutral-800 text-neutral-100'}`}
                      >
                        {item}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-neutral-400">Heap array (index i ke children: 2i+1, 2i+2)</p>
            <div className="flex flex-wrap gap-2">
              {items.map((item, i) => (
                <Cell key={i} sub={i === 0 ? 'ROOT' : `[${i}]`} tone={highlight.includes(i) || i === 0 ? 'hot' : 'normal'}>{item}</Cell>
              ))}
            </div>
          </>
        )}
      </VizPanel>
      <InfoPanel info={LAB_INFO['priority-queue']} />
    </div>
  );
}

// ------------------------------------------------------------
// 7) Hash Table — chaining
// ------------------------------------------------------------
export function HashTableLab() {
  const initial = [[], [], [], [10, 17], [450], [], [120]];
  const lab = useLab(initial, ready('Ready: hash = value % 7. Bucket 3 mein collision ki chain pehle se hai — 24 insert karke dekho.', { buckets: initial, highlightBucket: -1, highlightValue: null }));
  const [value, setValue] = useState('24');
  const runOp = (op) => {
    const parsed = readNumber(value);
    if (parsed.error) return lab.setError(parsed.error);
    return lab.run(hashTableOp(lab.state, op, parsed.value));
  };
  const { buckets, highlightBucket, highlightValue } = lab.step;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value / Order ID" value={value} onChange={setValue} width="w-36" />
        <OpButton primary onClick={() => runOp('insert')}>Insert</OpButton>
        <OpButton onClick={() => runOp('search')}>Search</OpButton>
        <OpButton onClick={() => runOp('delete')}>Delete</OpButton>
        <OpButton onClick={() => lab.reset(initial, ready('Reset ho gaya.', { buckets: initial, highlightBucket: -1, highlightValue: null }))}>Reset Lab</OpButton>
      </div>
      <LabError message={lab.error} />
      <VizPanel steps={lab.steps} player={lab.player}>
        <p className="mb-3 text-sm text-neutral-300">
          hash(value) = value % 7
          {value.trim() !== '' && Number.isFinite(Number(value)) ? (
            <> — hash({value}) = <span className="font-bold text-brand">{hashOf(Number(value))}</span></>
          ) : null}
        </p>
        <div className="space-y-1.5">
          {buckets.map((bucket, i) => (
            <div key={i} className={`flex flex-wrap items-center gap-2 rounded-xl px-2 py-1 ${i === highlightBucket ? 'bg-neutral-800 ring-1 ring-brand' : ''}`}>
              <span className={`flex h-9 w-20 items-center justify-center rounded-lg text-xs font-bold ${i === highlightBucket ? 'bg-brand text-white' : 'bg-neutral-700 text-neutral-200'}`}>
                bucket {i}
              </span>
              <span className="text-brand">→</span>
              {bucket.length === 0 ? <span className="text-sm text-neutral-500">NULL</span> : bucket.map((entry, j) => (
                <React.Fragment key={j}>
                  <Cell tone={entry === highlightValue && i === highlightBucket ? 'hot' : 'normal'}>{entry}</Cell>
                  {j < bucket.length - 1 ? <span className="text-brand">→</span> : null}
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </VizPanel>
      <InfoPanel info={LAB_INFO['hash-table']} />
    </div>
  );
}
