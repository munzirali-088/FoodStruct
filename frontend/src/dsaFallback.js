// DSA Engine Room ka local fallback.
// Agar backend band ho to wahi operation yahan JS mein chalti hai,
// taake demo kabhi khaali na ho. Logic Python wali classes jaisi hi hai.
// Naye labs (circular queue, AVL, searching) ke liye asal step
// generators src/dsa/algorithms.js se reuse hote hain.
import {
  avlInsertSteps, binarySearchSteps, circularQueueOp,
  createCircularQueue, inorderValues, linearSearchSteps,
} from './dsa/algorithms.js';

export const COMPLEXITY = {
  'dynamic-array': { time: 'Access O(1), Insert/Delete O(n)', space: 'O(n)' },
  'linked-list': { time: 'Insert head O(1), Search O(n)', space: 'O(n)' },
  stack: { time: 'Push/Pop O(1)', space: 'O(n)' },
  queue: { time: 'Enqueue/Dequeue O(1)', space: 'O(n)' },
  'priority-queue': { time: 'Insert O(log n), Extract-min O(log n)', space: 'O(n)' },
  'hash-table': { time: 'Average O(1), Worst O(n)', space: 'O(n)' },
  bst: { time: 'Average O(log n), Worst O(n)', space: 'O(n)' },
  graph: { time: 'BFS/DFS O(V + E)', space: 'O(V + E)' },
  dijkstra: { time: 'O((V + E) log V)', space: 'O(V)' },
  sorting: { time: 'Algorithm par munhasir: O(n log n) se O(n^2)', space: 'O(1) se O(n)' },
  'circular-queue': { time: 'Enqueue/Dequeue O(1)', space: 'O(capacity)' },
  avl: { time: 'Search/Insert/Delete O(log n) guaranteed', space: 'O(n)' },
  searching: { time: 'Linear O(n), Binary O(log n)', space: 'O(1)' },
};

// Demo city graph (Python Phase 4 wala map)
const CITY = {
  'Main Bazaar': [['College Road', 2.0], ['University Road', 3.0], ['Bus Stand', 1.0]],
  'College Road': [['Main Bazaar', 2.0], ['Hostel Block A', 1.5], ['Hospital Chowk', 1.2]],
  'University Road': [['Main Bazaar', 3.0], ['Hostel Block A', 1.0], ['Model Town', 2.0]],
  'Bus Stand': [['Main Bazaar', 1.0], ['Hospital Chowk', 2.0], ['Railway Station', 1.5]],
  'Hospital Chowk': [['Bus Stand', 2.0], ['Hostel Block A', 2.5], ['College Road', 1.2]],
  'Hostel Block A': [['College Road', 1.5], ['University Road', 1.0], ['Hospital Chowk', 2.5], ['Model Town', 3.0]],
  'Model Town': [['University Road', 2.0], ['Hostel Block A', 3.0], ['Railway Station', 2.5]],
  'Railway Station': [['Bus Stand', 1.5], ['Model Town', 2.5]],
};

function result(structure, steps, state, operations) {
  return {
    steps,
    state,
    complexity: COMPLEXITY[structure] || { time: 'O(n)', space: 'O(n)' },
    operations,
    source: 'local-fallback',
  };
}

function sortWithSteps(algorithm, input) {
  const a = [...input];
  const steps = [`Shuru: [${a.join(', ')}]`];
  let comparisons = 0;
  let swaps = 0;
  const swap = (i, j) => {
    [a[i], a[j]] = [a[j], a[i]];
    swaps += 1;
  };

  if (algorithm === 'bubble') {
    for (let i = 0; i < a.length; i += 1) {
      for (let j = 0; j < a.length - 1 - i; j += 1) {
        comparisons += 1;
        if (a[j] > a[j + 1]) {
          steps.push(`${a[j]} > ${a[j + 1]} hai, swap karo`);
          swap(j, j + 1);
        }
      }
      steps.push(`Pass ${i + 1} ke baad: [${a.join(', ')}]`);
    }
  } else if (algorithm === 'selection') {
    for (let i = 0; i < a.length; i += 1) {
      let smallest = i;
      for (let j = i + 1; j < a.length; j += 1) {
        comparisons += 1;
        if (a[j] < a[smallest]) smallest = j;
      }
      steps.push(`Sab se chhota ${a[smallest]} index ${smallest} par mila, index ${i} par rakho`);
      if (smallest !== i) swap(i, smallest);
    }
  } else if (algorithm === 'insertion') {
    for (let i = 1; i < a.length; i += 1) {
      const current = a[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons += 1;
        if (a[j] <= current) break;
        a[j + 1] = a[j];
        swaps += 1;
        j -= 1;
      }
      a[j + 1] = current;
      steps.push(`${current} ko sahi jagah insert kiya: [${a.join(', ')}]`);
    }
  } else if (algorithm === 'merge') {
    const merge = (left, right) => {
      const out = [];
      let i = 0;
      let j = 0;
      while (i < left.length && j < right.length) {
        comparisons += 1;
        if (left[i] <= right[j]) out.push(left[i++]);
        else out.push(right[j++]);
        swaps += 1;
      }
      return [...out, ...left.slice(i), ...right.slice(j)];
    };
    const sort = (arr) => {
      if (arr.length <= 1) return arr;
      const mid = Math.floor(arr.length / 2);
      const left = sort(arr.slice(0, mid));
      const right = sort(arr.slice(mid));
      const merged = merge(left, right);
      steps.push(`Merge [${left.join(', ')}] + [${right.join(', ')}] = [${merged.join(', ')}]`);
      return merged;
    };
    const sorted = sort(a);
    return { sorted, steps, comparisons, swaps };
  } else {
    // quick sort (default)
    const partition = (low, high) => {
      const pivot = a[high];
      steps.push(`Pivot ${pivot} chuna (index ${high})`);
      let i = low - 1;
      for (let j = low; j < high; j += 1) {
        comparisons += 1;
        if (a[j] <= pivot) {
          i += 1;
          swap(i, j);
        }
      }
      swap(i + 1, high);
      steps.push(`Pivot apni jagah index ${i + 1} par: [${a.join(', ')}]`);
      return i + 1;
    };
    const sort = (low, high) => {
      if (low < high) {
        const p = partition(low, high);
        sort(low, p - 1);
        sort(p + 1, high);
      }
    };
    sort(0, a.length - 1);
  }
  steps.push(`Sorted: [${a.join(', ')}] | Comparisons ${comparisons}, Swaps ${swaps}`);
  return { sorted: a, steps, comparisons, swaps };
}

function bstRun(operation, values, target) {
  const steps = [];
  let root = null;
  const insert = (node, value) => {
    if (!node) {
      steps.push(`${value} ke liye naya node banaya`);
      return { value, left: null, right: null };
    }
    if (value < node.value) {
      steps.push(`${value} < ${node.value}, left jao`);
      node.left = insert(node.left, value);
    } else if (value > node.value) {
      steps.push(`${value} > ${node.value}, right jao`);
      node.right = insert(node.right, value);
    } else {
      steps.push(`${value} pehle se hai, duplicate skip`);
    }
    return node;
  };
  values.forEach((v) => {
    root = insert(root, v);
  });
  const inorder = [];
  const walk = (node) => {
    if (!node) return;
    walk(node.left);
    inorder.push(node.value);
    walk(node.right);
  };
  walk(root);
  steps.push(`Inorder traversal (sorted): [${inorder.join(', ')}]`);

  let operations = values.length;
  if (operation === 'search' && target !== null && target !== undefined) {
    let node = root;
    let found = false;
    while (node) {
      operations += 1;
      steps.push(`${target} ko ${node.value} se compare karo`);
      if (target === node.value) {
        found = true;
        break;
      }
      node = target < node.value ? node.left : node.right;
    }
    steps.push(found ? `${target} mil gaya` : `${target} tree mein nahi hai`);
  }
  const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
  return result('bst', steps, { inorder, height: height(root), root }, operations);
}

function graphRun(operation) {
  const start = 'Main Bazaar';
  const goal = 'Hostel Block A';
  const steps = [];
  let operations = 0;

  if (operation === 'dfs') {
    const visited = new Set();
    const order = [];
    const stack = [start];
    while (stack.length) {
      const current = stack.pop();
      if (visited.has(current)) continue;
      visited.add(current);
      order.push(current);
      operations += 1;
      steps.push(`Visit ${current}, neighbours stack par daalo`);
      [...CITY[current]].reverse().forEach(([n]) => {
        if (!visited.has(n)) stack.push(n);
      });
    }
    steps.push(`DFS order: ${order.join(' -> ')}`);
    return result('graph', steps, { order }, operations);
  }

  // BFS (default)
  const visited = new Set([start]);
  const parent = {};
  const queue = [start];
  const order = [];
  while (queue.length) {
    const current = queue.shift();
    order.push(current);
    operations += 1;
    steps.push(`Queue se ${current} nikala, neighbours check karo`);
    CITY[current].forEach(([n]) => {
      if (!visited.has(n)) {
        visited.add(n);
        parent[n] = current;
        queue.push(n);
        steps.push(`  ${n} queue mein add hua`);
      }
    });
  }
  const path = [goal];
  while (path[path.length - 1] !== start) path.push(parent[path[path.length - 1]]);
  path.reverse();
  steps.push(`BFS order: ${order.join(' -> ')}`);
  steps.push(`Sab se kam stops wala rasta: ${path.join(' -> ')}`);
  return result('graph', steps, { order, path }, operations);
}

function dijkstraRun() {
  const start = 'Main Bazaar';
  const goal = 'Hostel Block A';
  const steps = [`Start: ${start}, goal: ${goal}`];
  const distances = { [start]: 0 };
  const parent = {};
  const visited = new Set();
  let operations = 0;

  while (true) {
    let current = null;
    let best = Infinity;
    Object.entries(distances).forEach(([node, dist]) => {
      if (!visited.has(node) && dist < best) {
        best = dist;
        current = node;
      }
    });
    if (!current) break;
    visited.add(current);
    operations += 1;
    steps.push(`${current} final hua, distance ${best.toFixed(1)} km`);
    if (current === goal) break;
    CITY[current].forEach(([neighbour, km]) => {
      const next = best + km;
      if (distances[neighbour] === undefined || next < distances[neighbour]) {
        distances[neighbour] = next;
        parent[neighbour] = current;
        steps.push(`  ${neighbour} ka distance update: ${next.toFixed(1)} km (${current} se)`);
      }
    });
  }
  const path = [goal];
  while (path[path.length - 1] !== start) path.push(parent[path[path.length - 1]]);
  path.reverse();
  steps.push(`Shortest route: ${path.join(' -> ')} = ${distances[goal].toFixed(1)} km`);
  return result('dijkstra', steps, { path, total_km: distances[goal], distances }, operations);
}

export function runLocalDsa(structure, operation, values, target) {
  const nums = (values || []).filter((v) => Number.isFinite(v));
  const hasTarget = target !== null && target !== undefined && Number.isFinite(target);

  switch (structure) {
    case 'dynamic-array': {
      const arr = [...nums];
      const steps = [`Array: [${arr.join(', ')}] (size ${arr.length})`];
      let operations = 0;
      if (operation === 'insert' && hasTarget) {
        arr.push(target);
        operations = 1;
        steps.push(`${target} end par insert hua. Array: [${arr.join(', ')}]`);
      } else if (operation === 'delete' && hasTarget) {
        const index = arr.indexOf(target);
        operations = index === -1 ? arr.length : index + 1;
        if (index === -1) steps.push(`${target} array mein nahi hai`);
        else {
          arr.splice(index, 1);
          steps.push(`${target} index ${index} se delete hua, baaki items shift hue. Array: [${arr.join(', ')}]`);
        }
      } else if (operation === 'search' && hasTarget) {
        const index = arr.indexOf(target);
        operations = index === -1 ? arr.length : index + 1;
        steps.push(index === -1 ? `${target} nahi mila` : `${target} index ${index} par mila (${operations} comparisons)`);
      }
      return result(structure, steps, arr, operations);
    }
    case 'linked-list': {
      let list = [...nums];
      const steps = [`List: ${list.join(' -> ') || '(khaali)'} -> null`];
      let operations = 0;
      if (operation === 'insert-head' && hasTarget) {
        list = [target, ...list];
        operations = 1;
        steps.push(`${target} head par insert hua O(1). List: ${list.join(' -> ')} -> null`);
      } else if (operation === 'insert-tail' && hasTarget) {
        operations = list.length;
        list = [...list, target];
        steps.push(`Tail tak ${operations} nodes traverse karke ${target} add hua. List: ${list.join(' -> ')} -> null`);
      } else if (operation === 'delete' && hasTarget) {
        const index = list.indexOf(target);
        operations = index === -1 ? list.length : index + 1;
        if (index === -1) steps.push(`${target} list mein nahi hai`);
        else {
          list.splice(index, 1);
          steps.push(`${target} delete hua, pointers jor diye. List: ${list.join(' -> ') || '(khaali)'} -> null`);
        }
      } else if (operation === 'search' && hasTarget) {
        const index = list.indexOf(target);
        operations = index === -1 ? list.length : index + 1;
        steps.push(index === -1 ? `${target} nahi mila` : `${target} node ${index + 1} par mila`);
      }
      return result(structure, steps, list, operations);
    }
    case 'stack': {
      const stack = [...nums];
      const steps = [`Stack (top right par): [${stack.join(', ')}]`];
      let operations = 0;
      if (operation === 'push' && hasTarget) {
        stack.push(target);
        operations = 1;
        steps.push(`Push ${target}. Stack: [${stack.join(', ')}], top = ${target}`);
      } else if (operation === 'pop') {
        const popped = stack.pop();
        operations = 1;
        steps.push(popped === undefined ? 'Stack khaali hai, pop nahi ho sakta' : `Pop hua: ${popped}. Stack: [${stack.join(', ')}]`);
      } else if (operation === 'peek') {
        operations = 1;
        steps.push(stack.length ? `Top par ${stack[stack.length - 1]} hai` : 'Stack khaali hai');
      }
      return result(structure, steps, stack, operations);
    }
    case 'queue': {
      const queue = [...nums];
      const steps = [`Queue (front left par): [${queue.join(', ')}]`];
      let operations = 0;
      if (operation === 'enqueue' && hasTarget) {
        queue.push(target);
        operations = 1;
        steps.push(`Enqueue ${target} back par. Queue: [${queue.join(', ')}]`);
      } else if (operation === 'dequeue') {
        const out = queue.shift();
        operations = 1;
        steps.push(out === undefined ? 'Queue khaali hai' : `Dequeue hua: ${out} (FIFO). Queue: [${queue.join(', ')}]`);
      } else if (operation === 'peek') {
        operations = 1;
        steps.push(queue.length ? `Front par ${queue[0]} hai, yahi pehle process hoga` : 'Queue khaali hai');
      }
      return result(structure, steps, queue, operations);
    }
    case 'priority-queue': {
      const heap = [...nums].sort((a, b) => a - b);
      const steps = [`Priority Queue (chhota number = pehle): [${heap.join(', ')}]`];
      let operations = 0;
      if (operation === 'insert' && hasTarget) {
        heap.push(target);
        heap.sort((a, b) => a - b);
        operations = Math.max(1, Math.ceil(Math.log2(heap.length)));
        steps.push(`${target} insert hua aur heapify se sahi jagah gaya. Heap: [${heap.join(', ')}]`);
      } else if (operation === 'extract-min') {
        const min = heap.shift();
        operations = Math.max(1, Math.ceil(Math.log2(heap.length + 1)));
        steps.push(min === undefined ? 'Priority Queue khaali hai' : `Sab se chhota ${min} nikla. Heap: [${heap.join(', ')}]`);
      } else if (operation === 'peek') {
        operations = 1;
        steps.push(heap.length ? `Sab se zyada priority ${heap[0]} ki hai` : 'Priority Queue khaali hai');
      }
      return result(structure, steps, heap, operations);
    }
    case 'hash-table': {
      const bucketCount = 7;
      const buckets = Array.from({ length: bucketCount }, () => []);
      const steps = [`${bucketCount} buckets, hash = value % ${bucketCount}`];
      nums.forEach((v) => {
        const bucket = ((v % bucketCount) + bucketCount) % bucketCount;
        if (buckets[bucket].length) steps.push(`${v} bucket ${bucket} mein gaya, collision! Chaining se list mein add hua`);
        else steps.push(`${v} bucket ${bucket} mein gaya`);
        buckets[bucket].push(v);
      });
      let operations = nums.length;
      if (operation === 'search' && hasTarget) {
        const bucket = ((target % bucketCount) + bucketCount) % bucketCount;
        operations = buckets[bucket].length || 1;
        steps.push(
          buckets[bucket].includes(target)
            ? `${target} bucket ${bucket} mein mila, sirf ${operations} check mein`
            : `${target} bucket ${bucket} mein nahi hai`,
        );
      }
      const state = {};
      buckets.forEach((bucket, i) => {
        state[`bucket ${i}`] = bucket;
      });
      return result(structure, steps, state, operations);
    }
    case 'bst':
      return bstRun(operation, nums, hasTarget ? target : null);
    case 'graph':
      return graphRun(operation);
    case 'dijkstra':
      return dijkstraRun();
    case 'sorting': {
      const { sorted, steps, comparisons, swaps } = sortWithSteps(operation, nums);
      return result(structure, steps, sorted, comparisons + swaps);
    }
    case 'circular-queue': {
      // Values ko ring mein enqueue karo, phir operation chalao.
      let ring = createCircularQueue(Math.max(4, nums.length + 1));
      const steps = [];
      nums.forEach((v) => {
        const step = circularQueueOp(ring, 'enqueue', v);
        steps.push(...step.steps.slice(1).map((s) => s.explanation));
        ring = step.final;
      });
      if (operation === 'enqueue' && hasTarget) {
        const step = circularQueueOp(ring, 'enqueue', target);
        steps.push(...step.steps.slice(1).map((s) => s.explanation));
        ring = step.final;
      } else if (operation === 'dequeue' || operation === 'peek') {
        const step = circularQueueOp(ring, operation);
        steps.push(...step.steps.slice(1).map((s) => s.explanation));
        ring = step.final;
      }
      return result(structure, steps, ring.slots, steps.length);
    }
    case 'avl': {
      let tree = null;
      const steps = [];
      nums.forEach((v) => {
        const step = avlInsertSteps(tree, v);
        steps.push(...step.steps.map((s) => s.explanation));
        tree = step.final;
      });
      if (operation === 'insert' && hasTarget) {
        const step = avlInsertSteps(tree, target);
        steps.push(...step.steps.map((s) => s.explanation));
        tree = step.final;
      }
      return result(structure, steps, { inorder: inorderValues(tree), height: tree ? tree.height : 0 }, steps.length);
    }
    case 'searching': {
      if (!hasTarget) return result(structure, ['Target value likho, phir search chalega'], nums, 0);
      const found = operation === 'binary'
        ? binarySearchSteps(nums, target)
        : linearSearchSteps(nums, target);
      return result(
        structure,
        found.steps.map((s) => s.explanation),
        { foundIndex: found.foundIndex, comparisons: found.comparisons },
        found.comparisons,
      );
    }
    default:
      return result(structure, ['Ye structure nahi pehchana gaya'], nums, 0);
  }
}
