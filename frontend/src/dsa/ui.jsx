// DSA Engine Room ke shared UI hisse: step player (play/pause,
// prev/next), dark visualization panel, complexity badges aur
// har lab ki info (what/how/best/average/worst/space + FoodStruct use).
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

// ------------------------------------------------------------
// Har lab ki maloomat. Complexity backend Python se match karti hai.
// ------------------------------------------------------------
export const LAB_INFO = {
  'dynamic-array': {
    name: 'Dynamic Array',
    what: 'Aisi array jo full hone par khud double size ki ho jati hai. Index se direct access milta hai.',
    how: 'Size aur capacity alag rakhe jate hain. Append par jagah na ho to nayi double-capacity array bana kar purane items copy karte hain — is liye append amortized O(1) hai. Insert/remove par items shift karne parte hain.',
    best: 'Access O(1), Append amortized O(1)', average: 'Insert/Delete O(n), Search O(n)', worst: 'Resize wala append O(n)', space: 'O(n)',
    integration: 'FoodStruct mein restaurants aur menu items ki collections isi par hain — menu barhta hai to array khud resize ho jati hai.',
  },
  'linked-list': {
    name: 'Linked List',
    what: 'Nodes ki chain, har node mein data + agle node ka pointer. Singly mein sirf next, doubly mein prev bhi, circular mein tail wapas head ko point karta hai.',
    how: 'Insert/delete sirf pointers badalne se hota hai, shifting nahi. Lekin kisi position tak pohonchne ke liye head se traverse karna parta hai, is liye search O(n) hai.',
    best: 'Insert at head O(1)', average: 'Search/Delete O(n)', worst: 'Search/Delete O(n)', space: 'O(n)',
    integration: 'FoodStruct mein customer ki order history aur cart items linked list mein hain — naye orders head par judte jate hain.',
  },
  stack: {
    name: 'Stack',
    what: 'LIFO structure: jo sab se aakhir mein gaya, wahi sab se pehle niklega. Sirf TOP se push/pop hota hai.',
    how: 'Push top par rakhta hai, pop top se uthata hai, peek sirf dekhta hai. Teeno O(1) hain kyunke sirf ek end use hota hai.',
    best: 'Push/Pop/Peek O(1)', average: 'O(1)', worst: 'O(1)', space: 'O(n)',
    integration: 'FoodStruct mein admin actions ki history aur Undo stack se chalta hai — last action sab se pehle undo hota hai.',
  },
  queue: {
    name: 'Queue',
    what: 'FIFO structure: jo pehle aaya, wahi pehle jayega. Enqueue REAR par, dequeue FRONT se.',
    how: 'Do pointers (front/rear) rakhe jate hain taake dono operations O(1) rahen aur shifting na karni pare.',
    best: 'Enqueue/Dequeue O(1)', average: 'O(1)', worst: 'O(1)', space: 'O(n)',
    integration: 'FoodStruct mein restaurant ki kitchen queue: orders jis order mein aate hain, usi order mein process hote hain.',
  },
  'circular-queue': {
    name: 'Circular Queue',
    what: 'Fixed capacity ka ring buffer. Front/rear pointers modulo capacity ghoomte hain, is liye khaali jagah dobara use ho jati hai.',
    how: 'Enqueue rear slot par likh kar rear = (rear + 1) % capacity karta hai. Dequeue front se nikal kar front aage barhata hai. Count se full/empty pata chalta hai, shifting bilkul nahi.',
    best: 'Enqueue/Dequeue O(1)', average: 'O(1)', worst: 'O(1)', space: 'O(capacity)',
    integration: 'FoodStruct mein rider rotation aur kitchen ring isi se chalta hai — riders bari bari orders lete hain aur pointer ghoomta rehta hai.',
  },
  'priority-queue': {
    name: 'Priority Queue (Binary Heap)',
    what: 'Har item ki priority hoti hai; sab se urgent (chhota number) hamesha root par hota hai. Andar binary min-heap hai.',
    how: 'Insert aakhir mein rakh kar bubble-up karta hai, extract-min root nikal kar aakhri item ko bubble-down karta hai. Dono tree ki height jitne steps lete hain: O(log n).',
    best: 'Peek O(1)', average: 'Insert/Extract O(log n)', worst: 'Insert/Extract O(log n)', space: 'O(n)',
    integration: 'FoodStruct mein VIP/urgent orders aur smart rider assignment priority queue se hota hai — urgent order line se pehle nikalta hai.',
  },
  'hash-table': {
    name: 'Hash Table',
    what: 'Key ko hash function se bucket number mein badal kar direct wahan rakha jata hai. Collision par chaining (usi bucket mein list) use hoti hai.',
    how: 'Yahan hash = value % 7 hai. Search sirf ek bucket dekhta hai, poori table nahi — is liye average O(1). Agar saari keys ek hi bucket mein gir jayen to worst O(n) ho jata hai.',
    best: 'Search/Insert O(1)', average: 'O(1)', worst: 'O(n) (saare collisions ek bucket mein)', space: 'O(n)',
    integration: 'FoodStruct mein order, customer aur rider lookup hash table se hota hai — order ID do, foran record mil jata hai.',
  },
  bst: {
    name: 'Binary Search Tree',
    what: 'Har node ke left mein chhoti, right mein bari values. Isi rule se search har step par aadha tree kaat deta hai.',
    how: 'Insert/search root se compare karke left ya right jata hai. Delete ke teen cases hain: leaf, ek child, do children (inorder successor se replace). Inorder traversal hamesha sorted list deta hai.',
    best: 'Search/Insert O(log n)', average: 'O(log n)', worst: 'O(n) (sorted input se tree ek line ban jaye)', space: 'O(n)',
    integration: 'FoodStruct mein menu items price ke hisaab se BST mein index hain — price range search isi se tez hoti hai.',
  },
  avl: {
    name: 'AVL Tree',
    what: 'Self-balancing BST. Har node ka balance factor (left height − right height) hamesha −1, 0 ya 1 rehta hai.',
    how: 'Insert/delete ke baad upar ja kar balance check hota hai. Imbalance par case pehchana jata hai: LL par right rotation, RR par left, LR/RL par double rotation. Isi liye height hamesha O(log n) rehti hai.',
    best: 'Search/Insert/Delete O(log n)', average: 'O(log n)', worst: 'O(log n) (guaranteed)', space: 'O(n)',
    integration: 'FoodStruct mein balanced menu index AVL se banta hai — menu jitna bhi bare, price search hamesha tez rehti hai.',
  },
  graph: {
    name: 'Graph (BFS / DFS / Dijkstra)',
    what: 'Areas vertices hain, roads edges (km ke saath). BFS level-by-level, DFS gehra ja kar backtrack, Dijkstra sab se kam distance wala rasta deta hai.',
    how: 'BFS queue use karta hai (qareebi areas pehle), DFS stack (ek rasta pehle mukammal). Dijkstra har dafa sab se chhoti tentative distance wale node ko final karke neighbours ko relax karta hai.',
    best: 'BFS/DFS O(V + E)', average: 'BFS/DFS O(V + E)', worst: 'Dijkstra O((V + E) log V)', space: 'O(V + E)',
    integration: 'FoodStruct ka delivery network yahi graph hai — rider ka route Dijkstra se, qareebi restaurants BFS se milte hain.',
  },
  sorting: {
    name: 'Sorting Algorithms',
    what: 'Array ko chhote se bare order mein lagana. Har algorithm ka apna tareeqa aur apni complexity hai.',
    how: 'Bubble/Selection/Insertion compare-swap par chalte hain (O(n²)). Merge divide-and-conquer hai, Quick pivot partition par — dono average O(n log n).',
    best: 'Algorithm par munhasir', average: 'O(n log n) se O(n²)', worst: 'O(n²) (Quick ka worst bhi)', space: 'O(1) se O(n)',
    integration: 'FoodStruct mein restaurants rating, price ya popularity se sort hote hain — Merge/Quick bare data par, Insertion chhote par.',
  },
  searching: {
    name: 'Searching Algorithms',
    what: 'Array mein target value dhoondna. Linear ek ek karke, Binary sorted array ko aadha kaat kaat kar.',
    how: 'Linear ko sorted array nahi chahiye lekin O(n) hai. Binary ko sorted lazmi chahiye, badle mein O(log n) milta hai — 1000 items mein sirf ~10 comparisons.',
    best: 'O(1) (pehle hi mil jaye)', average: 'Linear O(n), Binary O(log n)', worst: 'Linear O(n), Binary O(log n)', space: 'O(1)',
    integration: 'FoodStruct mein restaurant ya menu item dhoondna searching hai — sorted menu par binary search foran jawab deta hai.',
  },
};

export const SORT_INFO = {
  bubble: { name: 'Bubble Sort', best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', note: 'Sath wale compare karo, bara ho to swap. Bara element bubble ki tarah right tairta hai. Koi swap na ho to jaldi ruk jata hai.' },
  selection: { name: 'Selection Sort', best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', note: 'Har dafa baaki array se sab se chhota chun kar sahi jagah rakho. Swaps sab se kam hote hain.' },
  insertion: { name: 'Insertion Sort', best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', note: 'Taash ke patton ki tarah: har naye element ko sorted hisse mein sahi jagah ghusao. Chhote ya taqreeban sorted data par tez hai.' },
  merge: { name: 'Merge Sort', best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', note: 'Divide and conquer: aadha todo, sort karo, phir do sorted hisse merge karo. Hamesha O(n log n), lekin extra memory chahiye.' },
  quick: { name: 'Quick Sort', best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', note: 'Pivot chuno, chhote left bare right, phir dono hisse recursively sort karo. Amuman sab se tez, lekin bura pivot worst case deta hai.' },
};

// ------------------------------------------------------------
// Step player hook: steps ki list par index, play/pause, speed.
// Naye steps aane par player pehle step par reset ho jata hai.
// ------------------------------------------------------------
export function usePlayer(steps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(900);
  const stepsRef = useRef(steps);

  useEffect(() => {
    if (stepsRef.current !== steps) {
      stepsRef.current = steps;
      setIndex(0);
      setPlaying(false);
    }
  }, [steps]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setIndex((current) => {
        if (current >= steps.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, speed);
    return () => clearInterval(timer);
  }, [playing, speed, steps.length]);

  return {
    index: Math.min(index, Math.max(0, steps.length - 1)),
    playing,
    speed,
    setSpeed,
    toggle: () => {
      if (!playing && index >= steps.length - 1) setIndex(0);
      setPlaying((value) => !value);
    },
    next: () => { setPlaying(false); setIndex((c) => Math.min(steps.length - 1, c + 1)); },
    prev: () => { setPlaying(false); setIndex((c) => Math.max(0, c - 1)); },
    restart: () => { setPlaying(false); setIndex(0); },
    toEnd: () => { setPlaying(false); setIndex(Math.max(0, steps.length - 1)); },
    playFromStart: () => { setIndex(0); setPlaying(true); },
  };
}

export function PlayerControls({ player, total }) {
  const btn = 'inline-flex items-center gap-1 rounded-full border border-neutral-600 bg-neutral-800 px-3 py-1.5 text-xs font-bold text-neutral-100 transition hover:border-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={btn} onClick={player.restart} disabled={total === 0} title="Pehle step par jao">
        <RotateCcw size={14} /> Restart
      </button>
      <button type="button" className={btn} onClick={player.prev} disabled={player.index <= 0}>
        <ChevronLeft size={14} /> Prev
      </button>
      <button
        type="button"
        onClick={player.toggle}
        disabled={total === 0}
        className="inline-flex items-center gap-1 rounded-full bg-brand px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-brandDark disabled:opacity-40"
      >
        {player.playing ? <Pause size={14} /> : <Play size={14} />}
        {player.playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" className={btn} onClick={player.next} disabled={player.index >= total - 1}>
        Next <ChevronRight size={14} />
      </button>
      <button type="button" className={btn} onClick={player.toEnd} disabled={total === 0} title="Aakhri step par jao">
        <SkipForward size={14} /> End
      </button>
      <span className="text-xs font-bold text-neutral-300">
        Step {total ? player.index + 1 : 0} / {total}
      </span>
      <label className="ml-auto flex items-center gap-1 text-xs font-semibold text-neutral-300">
        Speed
        <select
          value={player.speed}
          onChange={(event) => player.setSpeed(Number(event.target.value))}
          className="rounded-lg border border-neutral-600 bg-neutral-800 px-2 py-1 text-xs font-bold text-neutral-100"
        >
          <option value={1400}>Slow</option>
          <option value={900}>Normal</option>
          <option value={450}>Fast</option>
        </select>
      </label>
    </div>
  );
}

// Dark visualization panel: andar viz, neeche player + explanation.
export function VizPanel({ steps, player, children, footer }) {
  const step = steps[player.index];
  return (
    <div className="rounded-2xl bg-neutral-900 p-4 shadow-inner">
      <div className="min-h-40 overflow-x-auto py-2">{children}</div>
      {footer}
      <div className="mt-3 border-t border-neutral-700 pt-3">
        <PlayerControls player={player} total={steps.length} />
        <p className="mt-3 min-h-10 rounded-xl bg-neutral-800 px-3 py-2 text-sm leading-relaxed text-neutral-100">
          {step ? step.explanation : 'Operation chalao, steps yahan ayenge.'}
        </p>
      </div>
    </div>
  );
}

// Complexity badges + algorithm info + FoodStruct integration note.
export function InfoPanel({ info }) {
  const badge = (label, value) => (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800">
      {label}: {value}
    </span>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {badge('Best', info.best)}
        {badge('Average', info.average)}
        {badge('Worst', info.worst)}
        {badge('Space', info.space)}
      </div>
      <div className="grid gap-3 text-sm leading-relaxed text-neutral-600 md:grid-cols-2">
        <p><span className="font-bold text-neutral-900">Kya hai: </span>{info.what}</p>
        <p><span className="font-bold text-neutral-900">Kaise kaam karta hai: </span>{info.how}</p>
      </div>
      <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
        <span className="font-bold">FoodStruct mein use: </span>{info.integration}
      </p>
    </div>
  );
}

// Chhote shared hisse: number field, operation button, error.
export function NumField({ label, value, onChange, width = 'w-28' }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`input ${width}`}
      />
    </label>
  );
}

export function OpButton({ onClick, children, primary = false }) {
  return (
    <button type="button" onClick={onClick} className={primary ? 'btn-primary' : 'btn-ghost'}>
      {children}
    </button>
  );
}

export function LabError({ message }) {
  if (!message) return null;
  return (
    <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
      {message}
    </p>
  );
}

// Value lazmi number ho warna friendly error. { value } ya { error }.
export function readNumber(text, label = 'Value') {
  if (String(text).trim() === '') return { error: `${label} likho pehle — khaali field se operation nahi chalega.` };
  const value = Number(text);
  if (!Number.isFinite(value)) return { error: `${label} mein sirf number likho, masalan 42.` };
  return { value };
}

export function readIndex(text, label = 'Index') {
  const parsed = readNumber(text, label);
  if (parsed.error) return parsed;
  if (!Number.isInteger(parsed.value) || parsed.value < 0) {
    return { error: `${label} 0 ya us se bara poora number hona chahiye.` };
  }
  return parsed;
}

// "45, 12, 90" jaisi list parse karo. Ghalat entry par error.
export function readNumberList(text, { min = 1, max = 14 } = {}) {
  const parts = String(text).split(/[\s,]+/).filter(Boolean);
  if (!parts.length) return { error: 'Array khaali hai — kuch numbers likho, masalan 45, 12, 90, 33.' };
  const values = parts.map(Number);
  if (values.some((value) => !Number.isFinite(value))) {
    return { error: 'Array mein sirf numbers honay chahiye, comma se alag. Masalan: 45, 12, 90, 33.' };
  }
  if (values.length < min) return { error: `Kam az kam ${min} numbers likho taake visualization saaf dikhe.` };
  if (values.length > max) return { error: `Zyada se zyada ${max} numbers rakho, warna steps boht lambe ho jayenge.` };
  return { values };
}

// Dark panel ke andar ek value cell. tone: normal|hot|good|warn|dim
export function Cell({ children, tone = 'normal', sub = null }) {
  const tones = {
    normal: 'border-neutral-600 bg-neutral-800 text-neutral-100',
    hot: 'border-brand bg-brand text-white',
    good: 'border-emerald-500 bg-emerald-600 text-white',
    warn: 'border-amber-400 bg-amber-500 text-neutral-900',
    dim: 'border-neutral-700 bg-neutral-900 text-neutral-500',
  };
  return (
    <span className="inline-flex flex-col items-center gap-0.5">
      <span className={`flex h-11 min-w-11 items-center justify-center rounded-xl border-2 px-2 font-bold transition-colors ${tones[tone]}`}>
        {children}
      </span>
      {sub !== null ? <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">{sub}</span> : null}
    </span>
  );
}
