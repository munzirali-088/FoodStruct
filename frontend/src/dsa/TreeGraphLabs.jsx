// Tree aur Graph labs: BST, AVL (rotations ke saath) aur
// FoodStruct city Graph (BFS/DFS/Dijkstra). Tree SVG mein
// inorder position se layout hota hai taake edges cross na hon.
import React, { useMemo, useState } from 'react';
import {
  DEFAULT_GRAPH, avlDeleteSteps, avlInsertSteps, balanceFactor,
  bstDeleteSteps, bstInsertSteps, bstSearchSteps, bstTraversalSteps,
  dijkstraSteps, graphAddEdge, graphAddVertex, graphBfsSteps,
  graphDfsSteps, inorderValues, treeHeight,
} from './algorithms.js';
import {
  InfoPanel, LAB_INFO, LabError, NumField, OpButton, VizPanel,
  readNumber, usePlayer,
} from './ui.jsx';

// Tree ko positions do: x = inorder number, y = depth.
function layoutTree(root) {
  const nodes = [];
  const edges = [];
  let counter = 0;
  let maxDepth = 0;
  const walk = (node, depth, parent) => {
    if (!node) return;
    walk(node.left, depth + 1, node);
    const placed = { node, x: counter, depth };
    counter += 1;
    maxDepth = Math.max(maxDepth, depth);
    nodes.push(placed);
    if (parent) edges.push({ from: parent, to: node });
    walk(node.right, depth + 1, node);
  };
  walk(root, 0, null);
  const pos = new Map(nodes.map((entry) => [entry.node, entry]));
  return { nodes, edges, pos, width: Math.max(1, counter), maxDepth };
}

export function TreeSvg({ tree, highlight = [], visited = [], showBalance = false }) {
  const { nodes, edges, pos, width, maxDepth } = useMemo(() => layoutTree(tree), [tree]);
  if (!tree) return <p className="text-sm font-bold text-neutral-300">Tree khaali hai (NULL)</p>;
  const xGap = 58;
  const yGap = 74;
  const svgWidth = Math.max(420, width * xGap);
  const svgHeight = (maxDepth + 1) * yGap + 16;
  const px = (entry) => (entry.x + 0.5) * (svgWidth / width);
  const py = (entry) => entry.depth * yGap + 30;
  return (
    <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="mx-auto w-full max-w-3xl" role="img" aria-label="Tree visualization">
      {edges.map((edge, i) => {
        const from = pos.get(edge.from);
        const to = pos.get(edge.to);
        return <line key={i} x1={px(from)} y1={py(from)} x2={px(to)} y2={py(to)} stroke="#737373" strokeWidth="2" />;
      })}
      {nodes.map((entry) => {
        const { node } = entry;
        const isHot = highlight.includes(node.value);
        const isVisited = visited.includes(node.value);
        const bf = balanceFactor(node);
        return (
          <g key={`${node.value}-${entry.x}`}>
            <circle
              cx={px(entry)} cy={py(entry)} r="20"
              fill={isHot ? '#C8102E' : isVisited ? '#059669' : '#262626'}
              stroke={isHot ? '#FCA5A5' : '#A3A3A3'} strokeWidth="2"
            />
            <text x={px(entry)} y={py(entry) + 4} textAnchor="middle" fontSize="13" fontWeight="bold" fill="#FFFFFF">
              {node.value}
            </text>
            {showBalance ? (
              <text
                x={px(entry) + 24} y={py(entry) - 12} fontSize="11" fontWeight="bold"
                fill={Math.abs(bf) > 1 ? '#F87171' : '#A3A3A3'}
              >
                bf {bf > 0 ? `+${bf}` : bf}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

// Sequence insert karke tree banao (default trees ke liye).
function buildBst(values) {
  return values.reduce((tree, value) => bstInsertSteps(tree, value).final, null);
}
function buildAvl(values) {
  return values.reduce((tree, value) => avlInsertSteps(tree, value).final, null);
}
// Poori sequence ke steps jor kar ek lambi animation banao.
function sequenceSteps(insertFn, values) {
  let tree = null;
  const steps = [];
  values.forEach((value) => {
    const result = insertFn(tree, value);
    steps.push(...result.steps);
    tree = result.final;
  });
  return { steps, final: tree };
}

const treeReady = (tree, explanation) => ({ tree, highlight: [], visited: [], explanation });

// ------------------------------------------------------------
// BST Lab
// ------------------------------------------------------------
export function BstLab() {
  const initial = buildBst([50, 30, 70, 20, 40, 60, 80]);
  const [tree, setTree] = useState(initial);
  const [steps, setSteps] = useState([treeReady(initial, 'Ready: menu prices ka BST. Insert/Search/Delete ya traversal chalao — inorder hamesha sorted ayega.')]);
  const [error, setError] = useState('');
  const [value, setValue] = useState('35');
  const player = usePlayer(steps);
  const step = steps[player.index];

  const run = (result) => { setError(''); setSteps(result.steps); setTree(result.final); };
  const withValue = (fn) => {
    const parsed = readNumber(value);
    if (parsed.error) return setError(parsed.error);
    return run(fn(tree, parsed.value));
  };
  const reset = (nextTree, message) => {
    setError('');
    setTree(nextTree);
    setSteps([treeReady(nextTree, message)]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value (menu price)" value={value} onChange={setValue} width="w-36" />
        <OpButton primary onClick={() => withValue(bstInsertSteps)}>Insert</OpButton>
        <OpButton onClick={() => withValue(bstSearchSteps)}>Search</OpButton>
        <OpButton onClick={() => withValue(bstDeleteSteps)}>Delete</OpButton>
        <OpButton onClick={() => run(bstTraversalSteps(tree, 'inorder'))}>Inorder</OpButton>
        <OpButton onClick={() => run(bstTraversalSteps(tree, 'preorder'))}>Preorder</OpButton>
        <OpButton onClick={() => run(bstTraversalSteps(tree, 'postorder'))}>Postorder</OpButton>
        <OpButton onClick={() => run(sequenceSteps(bstInsertSteps, [10, 20, 30, 40, 50, 60, 70]))}>
          Sorted Input (Worst Case)
        </OpButton>
        <OpButton onClick={() => reset(initial, 'Reset ho gaya: balanced BST wapas aa gaya.')}>Reset Lab</OpButton>
      </div>
      <LabError message={error} />
      <VizPanel steps={steps} player={player}>
        <TreeSvg tree={step.tree} highlight={step.highlight} visited={step.visited} />
        <p className="mt-2 text-center text-sm text-neutral-300">
          Height: <span className="font-bold text-brand">{treeHeight(step.tree)}</span>
          {'  '}|{'  '}Inorder: [{inorderValues(step.tree).join(', ')}]
          {step.visited?.length ? <>{'  '}|{'  '}Visited: [{step.visited.join(', ')}]</> : null}
        </p>
      </VizPanel>
      <InfoPanel info={LAB_INFO.bst} />
    </div>
  );
}

// ------------------------------------------------------------
// AVL Lab — balance factors + LL/RR/LR/RL rotation demos
// ------------------------------------------------------------
export function AvlLab() {
  const initial = buildAvl([50, 30, 70, 20, 40, 60, 80]);
  const [tree, setTree] = useState(initial);
  const [steps, setSteps] = useState([treeReady(initial, 'Ready: har node ke saath balance factor (bf) likha hai. LL/RR/LR/RL demo buttons se rotations dekho.')]);
  const [error, setError] = useState('');
  const [value, setValue] = useState('10');
  const player = usePlayer(steps);
  const step = steps[player.index];

  const run = (result) => { setError(''); setSteps(result.steps); setTree(result.final); };
  const withValue = (fn) => {
    const parsed = readNumber(value);
    if (parsed.error) return setError(parsed.error);
    return run(fn(tree, parsed.value));
  };
  const demo = (values) => run(sequenceSteps(avlInsertSteps, values));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <NumField label="Value" value={value} onChange={setValue} />
        <OpButton primary onClick={() => withValue(avlInsertSteps)}>Insert</OpButton>
        <OpButton onClick={() => withValue(avlDeleteSteps)}>Delete</OpButton>
        <OpButton onClick={() => run(bstTraversalSteps(tree, 'inorder'))}>Inorder</OpButton>
        <OpButton onClick={() => {
          setError('');
          setTree(initial);
          setSteps([treeReady(initial, 'Reset ho gaya: balanced AVL wapas aa gaya.')]);
        }}>Reset Lab</OpButton>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-neutral-500">Rotation demos:</span>
        <OpButton onClick={() => demo([30, 20, 10])}>LL Case (30, 20, 10)</OpButton>
        <OpButton onClick={() => demo([10, 20, 30])}>RR Case (10, 20, 30)</OpButton>
        <OpButton onClick={() => demo([30, 10, 20])}>LR Case (30, 10, 20)</OpButton>
        <OpButton onClick={() => demo([10, 30, 20])}>RL Case (10, 30, 20)</OpButton>
        <OpButton onClick={() => demo([10, 20, 30, 40, 50, 60, 70])}>Sorted Input (AVL phir bhi balanced)</OpButton>
      </div>
      <LabError message={error} />
      <VizPanel steps={steps} player={player}>
        <TreeSvg tree={step.tree} highlight={step.highlight} visited={step.visited} showBalance />
        <p className="mt-2 text-center text-sm text-neutral-300">
          Height: <span className="font-bold text-brand">{treeHeight(step.tree)}</span>
          {'  '}|{'  '}Inorder: [{inorderValues(step.tree).join(', ')}]
          {'  '}|{'  '}bf = left height − right height (hamesha −1, 0 ya 1)
        </p>
      </VizPanel>
      <InfoPanel info={LAB_INFO.avl} />
    </div>
  );
}

// ------------------------------------------------------------
// Graph Lab — city areas, BFS/DFS/Dijkstra, add vertex/edge
// ------------------------------------------------------------
export function GraphLab() {
  const [graph, setGraph] = useState(DEFAULT_GRAPH);
  const [steps, setSteps] = useState([{
    visited: [], current: null, frontier: [],
    explanation: 'Ready: FoodStruct city graph. BFS, DFS ya Dijkstra chalao — ya apna area/road add karo.',
  }]);
  const [error, setError] = useState('');
  const [start, setStart] = useState('Main Bazaar');
  const [goal, setGoal] = useState('Hostel Block A');
  const [newVertex, setNewVertex] = useState('');
  const [edgeFrom, setEdgeFrom] = useState('Main Bazaar');
  const [edgeTo, setEdgeTo] = useState('Railway Station');
  const [edgeKm, setEdgeKm] = useState('2.5');
  const player = usePlayer(steps);
  const step = steps[player.index];
  const vertices = Object.keys(graph);

  const runTraversal = (result) => { setError(''); setSteps(result.steps); };

  const addVertex = () => {
    const name = newVertex.trim();
    if (!name) return setError('Naye area ka naam likho, masalan "Cantt Area".');
    if (graph[name]) return setError(`"${name}" pehle se graph mein hai.`);
    const next = graphAddVertex(graph, name);
    setGraph(next);
    setNewVertex('');
    setError('');
    setSteps([{ visited: [], current: name, frontier: [], explanation: `Naya area "${name}" add ho gaya. Ab neeche se isay kisi area se road joro, warna BFS/DFS wahan nahi pohonchega.` }]);
    return undefined;
  };

  const addEdge = () => {
    if (edgeFrom === edgeTo) return setError('Road ke dono ends alag areas honay chahiye.');
    const parsed = readNumber(edgeKm, 'Distance (km)');
    if (parsed.error) return setError(parsed.error);
    if (parsed.value <= 0) return setError('Distance 0 se zyada honi chahiye.');
    const next = graphAddEdge(graph, edgeFrom, edgeTo, parsed.value);
    setGraph(next);
    setError('');
    setSteps([{ visited: [], current: edgeTo, frontier: [], explanation: `Road ban gayi: ${edgeFrom} ↔ ${edgeTo} (${parsed.value} km, dono taraf). Ab BFS/Dijkstra mein ye rasta bhi use hoga.` }]);
    return undefined;
  };

  const reset = () => {
    setGraph(DEFAULT_GRAPH);
    setStart('Main Bazaar');
    setGoal('Hostel Block A');
    setError('');
    setSteps([{ visited: [], current: null, frontier: [], explanation: 'Reset ho gaya: asal city graph wapas aa gaya.' }]);
  };

  // Gol layout: vertices dairay par, edges lines mein.
  const size = 460;
  const center = size / 2;
  const radius = 165;
  const positionOf = (name) => {
    const i = vertices.indexOf(name);
    const angle = (i / Math.max(1, vertices.length)) * 2 * Math.PI - Math.PI / 2;
    return { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
  };
  const edgeList = [];
  vertices.forEach((from) => {
    (graph[from] || []).forEach(([to, km]) => {
      if (from < to) edgeList.push({ from, to, km });
    });
  });

  const areaSelect = (label, value, onChange) => (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input w-44" value={value} onChange={(event) => onChange(event.target.value)}>
        {vertices.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {areaSelect('Start area', start, setStart)}
        {areaSelect('Goal area (Dijkstra)', goal, setGoal)}
        <OpButton primary onClick={() => runTraversal(graphBfsSteps(graph, start))}>Run BFS</OpButton>
        <OpButton onClick={() => runTraversal(graphDfsSteps(graph, start))}>Run DFS</OpButton>
        <OpButton onClick={() => runTraversal(dijkstraSteps(graph, start, goal))}>Dijkstra Shortest Route</OpButton>
        <OpButton onClick={reset}>Reset Lab</OpButton>
      </div>
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-neutral-200 bg-white p-3">
        <label className="block">
          <span className="label">Naya area (vertex)</span>
          <input
            className="input w-44"
            value={newVertex}
            onChange={(event) => setNewVertex(event.target.value)}
            placeholder="Masalan: Cantt Area"
          />
        </label>
        <OpButton onClick={addVertex}>Add Vertex</OpButton>
        {areaSelect('Road from', edgeFrom, setEdgeFrom)}
        {areaSelect('Road to', edgeTo, setEdgeTo)}
        <NumField label="Distance (km)" value={edgeKm} onChange={setEdgeKm} width="w-28" />
        <OpButton onClick={addEdge}>Add Edge</OpButton>
      </div>
      <LabError message={error} />
      <VizPanel steps={steps} player={player}>
        <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-xl" role="img" aria-label="City graph visualization">
          {edgeList.map((edge) => {
            const a = positionOf(edge.from);
            const b = positionOf(edge.to);
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#525252" strokeWidth="2" />
                <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#FCA5A5">
                  {edge.km.toFixed(1)} km
                </text>
              </g>
            );
          })}
          {vertices.map((name) => {
            const { x, y } = positionOf(name);
            const isCurrent = step.current === name;
            const isVisited = step.visited?.includes(name);
            const inFrontier = step.frontier?.includes(name);
            return (
              <g key={name}>
                <circle
                  cx={x} cy={y} r="17"
                  fill={isCurrent ? '#C8102E' : isVisited ? '#059669' : '#262626'}
                  stroke={inFrontier && !isCurrent ? '#F59E0B' : '#A3A3A3'}
                  strokeWidth={inFrontier && !isCurrent ? '3.5' : '2'}
                />
                <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#FFFFFF">
                  {name.split(' ').map((word) => word[0]).join('')}
                </text>
                <text x={x} y={y + 32} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#E5E5E5">
                  {name}
                </text>
                {step.distances && step.distances[name] !== undefined ? (
                  <text x={x} y={y - 24} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#FCA5A5">
                    {step.distances[name].toFixed(1)} km
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        <p className="text-center text-xs text-neutral-400">
          <span className="font-bold text-brand">Laal</span> = current,{' '}
          <span className="font-bold text-emerald-400">hara</span> = visited,{' '}
          <span className="font-bold text-amber-400">peela ring</span> = queue/stack mein intezaar kar raha hai.
        </p>
        {step.visited?.length ? (
          <p className="mt-2 text-center text-sm text-neutral-200">
            Visited order: <span className="font-bold">{step.visited.join(' → ')}</span>
          </p>
        ) : null}
        <div className="mt-4 border-t border-neutral-700 pt-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-400">Adjacency List</p>
          <div className="grid gap-1 text-sm text-neutral-200 sm:grid-cols-2">
            {vertices.map((name) => (
              <p key={name}>
                <span className="font-bold text-brand">{name}</span>
                {' → '}
                {(graph[name] || []).length
                  ? graph[name].map(([to, km]) => `${to} (${km.toFixed(1)} km)`).join(', ')
                  : '(koi road nahi)'}
              </p>
            ))}
          </div>
        </div>
      </VizPanel>
      <InfoPanel info={LAB_INFO.graph} />
    </div>
  );
}
