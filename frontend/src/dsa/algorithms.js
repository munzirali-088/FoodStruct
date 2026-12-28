// ============================================================
// FoodStruct DSA Engine Room — pure algorithm step generators.
//
// Har function asal algorithm ko chala kar "steps" ki list banata
// hai. Har step us lamhe ki state ka snapshot + explanation hai,
// taake UI step-by-step / play-pause mein dikha sake. Ye file
// React se bilkul alag hai, is liye node se unit-test ho sakti hai.
// Names/complexities backend Python (foodstruct/) se match karti hain.
// ============================================================

const clone = (value) => JSON.parse(JSON.stringify(value));

// ------------------------------------------------------------
// 1) DYNAMIC ARRAY  (backend: DynamicArray, capacity 4 se shuru,
//    full hone par double — bilkul Python _resize jaisa)
// state = { items: [...], capacity: number }
// ------------------------------------------------------------
export function dynamicArrayOp(state, op, value, index) {
  const items = [...state.items];
  let { capacity } = state;
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ items: [...items], capacity, size: items.length, highlight, explanation });

  snap(`Shuru: size ${items.length}, capacity ${capacity}. Khali slots = ${capacity - items.length}.`);

  // Full ho to pehle resize: nayi double-size array, purane copy.
  const ensureRoom = () => {
    if (items.length === capacity) {
      const old = capacity;
      capacity = capacity === 0 ? 4 : capacity * 2;
      snap(`Array full hai (size = capacity = ${old})! Resize: nayi capacity ${capacity} (double), purane ${items.length} items copy hue. Yehi amortized O(1) ki wajah hai.`);
    }
  };

  if (op === 'append') {
    ensureRoom();
    items.push(value);
    snap(`Append ${value}: index ${items.length - 1} par rakha. Size ab ${items.length}/${capacity}.`, [items.length - 1]);
  } else if (op === 'insert') {
    if (index < 0 || index > items.length) {
      snap(`Index ${index} ghalat hai — valid range 0 se ${items.length} tak hai. Kuch change nahi hua.`);
      return { steps, final: { items: state.items, capacity: state.capacity } };
    }
    ensureRoom();
    // Right se left shift karo taake data overwrite na ho.
    for (let i = items.length; i > index; i -= 1) {
      items[i] = items[i - 1];
      snap(`${items[i]} ko index ${i - 1} se ${i} par shift kiya (jagah banane ke liye).`, [i]);
    }
    items[index] = value;
    snap(`Insert ${value} index ${index} par. Size ab ${items.length}/${capacity}.`, [index]);
  } else if (op === 'remove') {
    if (index < 0 || index >= items.length) {
      snap(`Index ${index} par koi item nahi (size ${items.length}). Kuch change nahi hua.`);
      return { steps, final: { items: state.items, capacity: state.capacity } };
    }
    const removed = items[index];
    for (let i = index; i < items.length - 1; i += 1) {
      items[i] = items[i + 1];
      snap(`${items[i]} ko index ${i + 1} se ${i} par shift kiya (gap bharne ke liye).`, [i]);
    }
    items.pop();
    snap(`Remove ho gaya: ${removed} (index ${index}). Size ab ${items.length}/${capacity}, capacity wahi rehti hai.`, []);
  } else if (op === 'update') {
    if (index < 0 || index >= items.length) {
      snap(`Index ${index} par koi item nahi (size ${items.length}). Kuch change nahi hua.`);
      return { steps, final: { items: state.items, capacity: state.capacity } };
    }
    const old = items[index];
    items[index] = value;
    snap(`Update: index ${index} par ${old} ki jagah ${value}. Direct access O(1) hai kyunke address = base + index.`, [index]);
  } else if (op === 'search') {
    let foundAt = -1;
    for (let i = 0; i < items.length; i += 1) {
      snap(`Index ${i} check karo: ${items[i]} ${items[i] === value ? '===' : '!=='} ${value}.`, [i]);
      if (items[i] === value) { foundAt = i; break; }
    }
    snap(foundAt >= 0
      ? `${value} index ${foundAt} par mil gaya (${foundAt + 1} comparisons).`
      : `${value} array mein nahi hai (${items.length} comparisons, poora scan).`,
    foundAt >= 0 ? [foundAt] : []);
  }
  return { steps, final: { items, capacity } };
}

// ------------------------------------------------------------
// 2) LINKED LIST — singly / doubly / circular (mode sirf UI ke
//    arrows badalta hai; core operations teeno mein yahi hain)
// state = plain array of values (HEAD = index 0)
// ------------------------------------------------------------
export function linkedListOp(list, mode, op, value, position) {
  const items = [...list];
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ items: [...items], mode, highlight, explanation });
  const tailNote = mode === 'circular' ? 'TAIL wapas HEAD ki taraf point karta hai.' : 'TAIL ka next = NULL hai.';

  snap(`Shuru: HEAD ${items.length ? `-> ${items[0]}` : '= NULL (khaali list)'}. ${tailNote}`);

  if (op === 'insert-beginning') {
    items.unshift(value);
    snap(`Naya node ${value} banaya, uska next purane HEAD par lagaya, HEAD = ${value}. Sirf pointer change — O(1).`, [0]);
  } else if (op === 'insert-end') {
    for (let i = 0; i < items.length; i += 1) {
      snap(`Traverse: node ${items[i]} (index ${i})${i === items.length - 1 ? ' — ye TAIL hai.' : ', next par jao.'}`, [i]);
    }
    items.push(value);
    snap(`${value} TAIL ke baad jor diya${mode === 'doubly' ? ' (prev pointer bhi set kiya)' : ''}${mode === 'circular' ? ', aur naya TAIL wapas HEAD ko point karta hai' : ''}. Traverse ki wajah se O(n).`, [items.length - 1]);
  } else if (op === 'insert-position') {
    if (position < 0 || position > items.length) {
      snap(`Position ${position} ghalat hai — valid range 0 se ${items.length} tak hai.`);
      return { steps, final: list };
    }
    for (let i = 0; i < position; i += 1) {
      snap(`Traverse: node ${items[i]} (index ${i}), position ${position} ki taraf barho.`, [i]);
    }
    items.splice(position, 0, value);
    snap(`${value} position ${position} par insert hua: pehle naye node ka next agle node par, phir pichle node ka next naye node par${mode === 'doubly' ? '; prev pointers bhi update hue' : ''}.`, [position]);
  } else if (op === 'delete') {
    const at = items.indexOf(value);
    const scanTo = at === -1 ? items.length : at + 1;
    for (let i = 0; i < scanTo; i += 1) {
      snap(`Search: node ${items[i]} ${items[i] === value ? `=== ${value}, mil gaya!` : `!== ${value}, next par jao.`}`, [i]);
    }
    if (at === -1) {
      snap(`${value} list mein nahi hai, delete kuch nahi hua.`);
    } else {
      items.splice(at, 1);
      snap(`${value} unlink kar diya: pichle node ka next seedha agle node par${mode === 'doubly' ? ', agle ka prev bhi theek kiya' : ''}${mode === 'circular' && items.length ? ', TAIL ab bhi HEAD ko point karta hai' : ''}.`, []);
    }
  } else if (op === 'search') {
    let foundAt = -1;
    for (let i = 0; i < items.length; i += 1) {
      snap(`Node ${i + 1}: ${items[i]} ${items[i] === value ? `=== ${value}` : `!== ${value}, next par jao.`}`, [i]);
      if (items[i] === value) { foundAt = i; break; }
    }
    snap(foundAt >= 0 ? `${value} position ${foundAt} par mil gaya (${foundAt + 1} nodes dekhe).` : `${value} nahi mila — poori list scan hui.`, foundAt >= 0 ? [foundAt] : []);
  } else if (op === 'traverse') {
    items.forEach((v, i) => snap(`Visit node ${v} (position ${i})${mode === 'doubly' ? ' — prev aur next dono maujood hain' : ''}.`, [i]));
    snap(mode === 'circular'
      ? `Traversal mukammal: ${items.length} nodes. Circular list mein TAIL se wapas HEAD aa jate hain, is liye count par rukna zaroori hai.`
      : `Traversal mukammal: ${items.length} nodes, aakhir mein NULL mila.`);
  }
  return { steps, final: items };
}

// ------------------------------------------------------------
// 3) STACK — LIFO (backend: Stack). state = array, top = aakhir.
// ------------------------------------------------------------
export function stackOp(stack, op, value) {
  const items = [...stack];
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ items: [...items], highlight, explanation });
  snap(`Shuru: stack mein ${items.length} items, TOP = ${items.length ? items[items.length - 1] : '(khaali)'}.`);
  if (op === 'push') {
    items.push(value);
    snap(`Push ${value}: TOP ke upar rakha. Ab TOP = ${value}. O(1).`, [items.length - 1]);
  } else if (op === 'pop') {
    if (!items.length) snap('Stack khaali hai — pop nahi ho sakta (underflow).');
    else {
      const out = items.pop();
      snap(`Pop: TOP wala ${out} nikla (jo sab se aakhir mein aaya tha, wahi pehle nikla — LIFO). Naya TOP = ${items.length ? items[items.length - 1] : '(khaali)'}.`, []);
    }
  } else if (op === 'peek') {
    snap(items.length ? `Peek: TOP par ${items[items.length - 1]} hai — dekha, nikala nahi. O(1).` : 'Stack khaali hai, peek ke liye kuch nahi.', items.length ? [items.length - 1] : []);
  }
  return { steps, final: items };
}

// ------------------------------------------------------------
// 4) QUEUE — FIFO (backend: Queue). state = array, front = 0.
// ------------------------------------------------------------
export function queueOp(queue, op, value) {
  const items = [...queue];
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ items: [...items], highlight, explanation });
  snap(`Shuru: FRONT = ${items.length ? items[0] : '(khaali)'}, REAR = ${items.length ? items[items.length - 1] : '(khaali)'}.`);
  if (op === 'enqueue') {
    items.push(value);
    snap(`Enqueue ${value}: REAR par line ke aakhir mein khara ho gaya. O(1).`, [items.length - 1]);
  } else if (op === 'dequeue') {
    if (!items.length) snap('Queue khaali hai — dequeue nahi ho sakta.');
    else {
      const out = items.shift();
      snap(`Dequeue: FRONT wala ${out} nikla (jo pehle aaya, wahi pehle gaya — FIFO). Naya FRONT = ${items.length ? items[0] : '(khaali)'}.`, items.length ? [0] : []);
    }
  } else if (op === 'peek') {
    snap(items.length ? `Peek: FRONT par ${items[0]} hai, yahi sab se pehle process hoga. O(1).` : 'Queue khaali hai.', items.length ? [0] : []);
  }
  return { steps, final: items };
}

// ------------------------------------------------------------
// 5) CIRCULAR QUEUE — fixed capacity ring buffer.
// state = { slots: [null|value...], front, rear, count }
// rear = agla khaali slot; dono pointers modulo capacity ghoomte hain.
// ------------------------------------------------------------
export function createCircularQueue(capacity) {
  return { slots: Array(capacity).fill(null), front: 0, rear: 0, count: 0, capacity };
}

export function circularQueueOp(state, op, value) {
  const s = clone(state);
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ ...clone(s), highlight, explanation });
  snap(`Shuru: capacity ${s.capacity}, count ${s.count}, FRONT slot ${s.front}, REAR slot ${s.rear}.`);

  if (op === 'enqueue') {
    if (s.count === s.capacity) {
      snap(`Queue FULL hai (${s.count}/${s.capacity}) — enqueue nahi ho sakta. Pehle dequeue karo.`, [s.rear]);
    } else {
      const at = s.rear;
      const wrapped = at === s.capacity - 1;
      s.slots[at] = value;
      s.rear = (s.rear + 1) % s.capacity;
      s.count += 1;
      snap(`Enqueue ${value} slot ${at} mein. REAR ${at} -> ${s.rear}${wrapped ? ' (wrap-around! aakhir se wapas slot 0 par)' : ''}. Count ab ${s.count}/${s.capacity}.`, [at]);
    }
  } else if (op === 'dequeue') {
    if (s.count === 0) {
      snap('Queue khaali hai — dequeue nahi ho sakta.');
    } else {
      const at = s.front;
      const out = s.slots[at];
      const wrapped = at === s.capacity - 1;
      s.slots[at] = null;
      s.front = (s.front + 1) % s.capacity;
      s.count -= 1;
      snap(`Dequeue: slot ${at} se ${out} nikla (FIFO). FRONT ${at} -> ${s.front}${wrapped ? ' (wrap-around!)' : ''}. Count ab ${s.count}/${s.capacity}. Koi shifting nahi — yahi circular queue ka faida hai.`, [at]);
    }
  } else if (op === 'peek') {
    snap(s.count ? `Peek: FRONT slot ${s.front} par ${s.slots[s.front]} hai.` : 'Queue khaali hai.', s.count ? [s.front] : []);
  }
  return { steps, final: s };
}

// ------------------------------------------------------------
// 6) PRIORITY QUEUE — binary min-heap (backend: PriorityQueue,
//    chhota number = zyada priority). state = heap array.
// ------------------------------------------------------------
export function priorityQueueOp(heap, op, value) {
  const items = [...heap];
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ items: [...items], highlight, explanation });
  snap(`Shuru: heap [${items.join(', ')}]${items.length ? `, sab se zyada priority (root) = ${items[0]}` : ' (khaali)'}.`);

  if (op === 'insert') {
    items.push(value);
    let i = items.length - 1;
    snap(`${value} aakhir (index ${i}) par rakha, ab bubble-up hoga.`, [i]);
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (items[i] >= items[parent]) {
        snap(`${items[i]} >= parent ${items[parent]} — sahi jagah par hai, ruk jao.`, [i, parent]);
        break;
      }
      snap(`${items[i]} < parent ${items[parent]} — swap karo (bubble-up).`, [i, parent]);
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
      snap(`Ab heap: [${items.join(', ')}].`, [i]);
    }
    snap(`Insert mukammal. Root (sab se urgent) = ${items[0]}. O(log n).`, [0]);
  } else if (op === 'extract-min') {
    if (!items.length) snap('Priority Queue khaali hai.');
    else {
      const min = items[0];
      const last = items.pop();
      if (items.length) {
        items[0] = last;
        snap(`Root ${min} nikla. Aakhri item ${last} ko root par rakha, ab bubble-down hoga.`, [0]);
        let i = 0;
        for (;;) {
          const left = 2 * i + 1;
          const right = 2 * i + 2;
          let smallest = i;
          if (left < items.length && items[left] < items[smallest]) smallest = left;
          if (right < items.length && items[right] < items[smallest]) smallest = right;
          if (smallest === i) {
            snap(`${items[i]} dono children se chhota/barabar hai — heap theek hai.`, [i]);
            break;
          }
          snap(`${items[i]} > child ${items[smallest]} — chhote child se swap (bubble-down).`, [i, smallest]);
          [items[i], items[smallest]] = [items[smallest], items[i]];
          i = smallest;
          snap(`Ab heap: [${items.join(', ')}].`, [i]);
        }
      } else {
        snap(`Root ${min} nikla. Heap ab khaali hai.`);
      }
      snap(`Extract-min mukammal: ${min} gaya.${items.length ? ` Naya root = ${items[0]}.` : ''} O(log n).`, items.length ? [0] : []);
    }
  } else if (op === 'peek') {
    snap(items.length ? `Peek: root par ${items[0]} hai — sab se urgent. O(1).` : 'Priority Queue khaali hai.', items.length ? [0] : []);
  }
  return { steps, final: items };
}

// ------------------------------------------------------------
// 7) HASH TABLE — chaining (backend: HashTable). 7 buckets,
//    hash = value % 7 taake haath se verify ho sake.
// state = buckets: array of arrays
// ------------------------------------------------------------
export const HASH_BUCKETS = 7;
export const hashOf = (value) => ((value % HASH_BUCKETS) + HASH_BUCKETS) % HASH_BUCKETS;

export function hashTableOp(buckets, op, value) {
  const table = clone(buckets);
  const steps = [];
  const snap = (explanation, highlightBucket = -1, highlightValue = null) =>
    steps.push({ buckets: clone(table), highlightBucket, highlightValue, explanation });
  const bucket = hashOf(value);
  snap(`Shuru: ${HASH_BUCKETS} buckets. hash(${value}) = ${value} % ${HASH_BUCKETS} = ${bucket}.`, bucket);

  if (op === 'insert') {
    if (table[bucket].includes(value)) {
      snap(`${value} bucket ${bucket} mein pehle se hai — duplicate nahi dala.`, bucket, value);
    } else {
      const collision = table[bucket].length > 0;
      table[bucket].push(value);
      snap(collision
        ? `Collision! Bucket ${bucket} mein pehle se [${table[bucket].slice(0, -1).join(', ')}] tha. Chaining: ${value} usi bucket ki list mein jud gaya.`
        : `${value} seedha bucket ${bucket} mein gaya. Average O(1).`, bucket, value);
    }
  } else if (op === 'search') {
    let checks = 0;
    let found = false;
    for (const entry of table[bucket]) {
      checks += 1;
      snap(`Bucket ${bucket} mein ${entry} check karo: ${entry} ${entry === value ? '===' : '!=='} ${value}.`, bucket, entry);
      if (entry === value) { found = true; break; }
    }
    snap(found
      ? `${value} mil gaya — sirf bucket ${bucket} dekha, ${checks} check(s). Poori table scan nahi hui, yahi hashing ka kamaal hai.`
      : `${value} bucket ${bucket} mein nahi hai (${checks} check(s)) — matlab table mein hai hi nahi.`, bucket, found ? value : null);
  } else if (op === 'delete') {
    const at = table[bucket].indexOf(value);
    if (at === -1) snap(`${value} bucket ${bucket} mein nahi hai, delete kuch nahi hua.`, bucket);
    else {
      table[bucket].splice(at, 1);
      snap(`${value} bucket ${bucket} ki chain se nikal diya.`, bucket);
    }
  }
  return { steps, final: table };
}

// ------------------------------------------------------------
// 8) BINARY SEARCH TREE (backend: BinarySearchTree)
// node = { value, left, right }
// ------------------------------------------------------------
export const cloneTree = (node) => (node ? clone(node) : null);

export function treeHeight(node) {
  return node ? 1 + Math.max(treeHeight(node.left), treeHeight(node.right)) : 0;
}

export function inorderValues(node, out = []) {
  if (!node) return out;
  inorderValues(node.left, out);
  out.push(node.value);
  inorderValues(node.right, out);
  return out;
}

export function bstInsertSteps(root, value) {
  const tree = cloneTree(root);
  const steps = [];
  const snap = (explanation, highlight = [], visited = []) =>
    steps.push({ tree: cloneTree(tree), highlight, visited, explanation });

  if (!tree) {
    const fresh = { value, left: null, right: null };
    steps.push({ tree: cloneTree(fresh), highlight: [value], visited: [], explanation: `Tree khaali tha — ${value} ROOT ban gaya.` });
    return { steps, final: fresh };
  }
  snap(`Insert ${value}: ROOT ${tree.value} se shuru karo.`, [tree.value]);
  let node = tree;
  for (;;) {
    if (value === node.value) {
      snap(`${value} pehle se tree mein hai — duplicate insert nahi hota.`, [node.value]);
      break;
    }
    const goLeft = value < node.value;
    snap(`${value} ${goLeft ? '<' : '>'} ${node.value}, is liye ${goLeft ? 'LEFT' : 'RIGHT'} jao.`, [node.value]);
    const next = goLeft ? node.left : node.right;
    if (!next) {
      const leaf = { value, left: null, right: null };
      if (goLeft) node.left = leaf; else node.right = leaf;
      snap(`${goLeft ? 'Left' : 'Right'} jagah khaali thi — ${value} wahan leaf ban gaya. Inorder ab: [${inorderValues(tree).join(', ')}] (hamesha sorted!).`, [value]);
      break;
    }
    node = next;
  }
  return { steps, final: tree };
}

export function bstSearchSteps(root, value) {
  const steps = [];
  const snap = (explanation, highlight = [], visited = []) =>
    steps.push({ tree: cloneTree(root), highlight, visited, explanation });
  const visited = [];
  let node = root;
  snap(`Search ${value}: ROOT se shuru. Har step par aadha tree kat jata hai.`, node ? [node.value] : []);
  while (node) {
    visited.push(node.value);
    if (value === node.value) {
      snap(`${value} mil gaya! Sirf ${visited.length} node(s) dekhe.`, [node.value], [...visited]);
      return { steps, final: root, found: true };
    }
    const goLeft = value < node.value;
    snap(`${value} ${goLeft ? '<' : '>'} ${node.value} — ${goLeft ? 'LEFT' : 'RIGHT'} subtree mein hoga, doosri side poori skip.`, [node.value], [...visited]);
    node = goLeft ? node.left : node.right;
  }
  snap(`${value} tree mein nahi hai — NULL tak pohonch gaye (${visited.length} comparisons).`, [], visited);
  return { steps, final: root, found: false };
}

export function bstDeleteSteps(root, value) {
  const tree = cloneTree(root);
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ tree: cloneTree(tree), highlight, visited: [], explanation });

  // Pehle node aur uska parent dhoondo (iterative, taake steps saaf hon).
  let parent = null;
  let node = tree;
  snap(`Delete ${value}: pehle node dhoondo.`, node ? [node.value] : []);
  while (node && node.value !== value) {
    const goLeft = value < node.value;
    snap(`${value} ${goLeft ? '<' : '>'} ${node.value}, ${goLeft ? 'LEFT' : 'RIGHT'} jao.`, [node.value]);
    parent = node;
    node = goLeft ? node.left : node.right;
  }
  if (!node) {
    snap(`${value} tree mein nahi hai — delete kuch nahi hua.`);
    return { steps, final: root };
  }

  const replaceInParent = (replacement) => {
    if (!parent) return replacement; // root hi replace ho raha hai
    if (parent.left === node) parent.left = replacement;
    else parent.right = replacement;
    return tree;
  };

  let finalTree = tree;
  if (!node.left && !node.right) {
    snap(`${value} leaf hai (koi child nahi) — Case 1: seedha hata do.`, [value]);
    finalTree = replaceInParent(null);
  } else if (!node.left || !node.right) {
    const child = node.left || node.right;
    snap(`${value} ka sirf ek child hai (${child.value}) — Case 2: child ko ${value} ki jagah bitha do.`, [value, child.value]);
    finalTree = replaceInParent(child);
  } else {
    // Case 3: do children — inorder successor (right subtree ka sab se chhota).
    let succParent = node;
    let succ = node.right;
    snap(`${value} ke do children hain — Case 3: inorder successor dhoondo (right subtree ka sab se chhota).`, [value, succ.value]);
    while (succ.left) {
      succParent = succ;
      succ = succ.left;
      snap(`Left jate raho... ${succ.value}.`, [succ.value]);
    }
    snap(`Successor = ${succ.value}. Uski value ${value} ki jagah copy karo, phir purane successor node ko hata do (uske zyada se zyada ek right child hoga).`, [value, succ.value]);
    node.value = succ.value;
    if (succParent === node) succParent.right = succ.right;
    else succParent.left = succ.right;
    finalTree = tree;
  }
  steps.push({
    tree: cloneTree(finalTree), highlight: [], visited: [],
    explanation: `Delete mukammal. Inorder ab bhi sorted hai: [${inorderValues(finalTree).join(', ')}].`,
  });
  return { steps, final: finalTree };
}

export function bstTraversalSteps(root, order) {
  const steps = [];
  const visited = [];
  const names = { inorder: 'Inorder (Left -> Root -> Right)', preorder: 'Preorder (Root -> Left -> Right)', postorder: 'Postorder (Left -> Right -> Root)' };
  steps.push({ tree: cloneTree(root), highlight: [], visited: [], explanation: `${names[order]} shuru.` });
  const walk = (node) => {
    if (!node) return;
    if (order === 'preorder') visit(node);
    walk(node.left);
    if (order === 'inorder') visit(node);
    walk(node.right);
    if (order === 'postorder') visit(node);
  };
  const visit = (node) => {
    visited.push(node.value);
    steps.push({
      tree: cloneTree(root), highlight: [node.value], visited: [...visited],
      explanation: `Visit ${node.value}. Ab tak: [${visited.join(', ')}].`,
    });
  };
  walk(root);
  steps.push({
    tree: cloneTree(root), highlight: [], visited: [...visited],
    explanation: `${names[order]} mukammal: [${visited.join(', ')}].${order === 'inorder' ? ' Dekho — BST ka inorder hamesha sorted hota hai!' : ''}`,
  });
  return { steps, final: root, order: visited };
}

// ------------------------------------------------------------
// 9) AVL TREE (backend: AVLTree) — self-balancing BST.
// node = { value, left, right, height }; balance factor =
// height(left) - height(right), hamesha -1, 0 ya 1 rehna chahiye.
// Insert/delete iterative hain (parent stack ke saath) taake har
// rotation ke baad poora tree snapshot mein dikh sake.
// ------------------------------------------------------------
const avlHeight = (node) => (node ? node.height : 0);
export const balanceFactor = (node) => (node ? avlHeight(node.left) - avlHeight(node.right) : 0);
const avlUpdate = (node) => { node.height = 1 + Math.max(avlHeight(node.left), avlHeight(node.right)); };

// Right rotation: y ke left child x ko upar lao (LL case ka ilaaj).
function rotateRight(y) {
  const x = y.left;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  avlUpdate(y);
  avlUpdate(x);
  return x;
}
// Left rotation: x ke right child y ko upar lao (RR case ka ilaaj).
function rotateLeft(x) {
  const y = x.right;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  avlUpdate(x);
  avlUpdate(y);
  return y;
}

// path = root se node tak ke ancestors (node khud aakhir mein).
// Neeche se upar heights theek karo, jahan |bf| > 1 ho wahan
// case pehchano (LL/RR/LR/RL) aur rotation karke parent se joro.
function avlRebalance(tree, path, snap) {
  let root = tree;
  for (let i = path.length - 1; i >= 0; i -= 1) {
    const node = path[i];
    avlUpdate(node);
    const bf = balanceFactor(node);
    if (Math.abs(bf) <= 1) continue;

    let caseName;
    let newSubRoot;
    if (bf > 1 && balanceFactor(node.left) >= 0) {
      caseName = 'LL';
      snap(`Node ${node.value} ka balance factor ${bf} ho gaya — LL case! Ek RIGHT rotation lagegi.`, [node.value, node.left.value]);
      newSubRoot = rotateRight(node);
    } else if (bf < -1 && balanceFactor(node.right) <= 0) {
      caseName = 'RR';
      snap(`Node ${node.value} ka balance factor ${bf} ho gaya — RR case! Ek LEFT rotation lagegi.`, [node.value, node.right.value]);
      newSubRoot = rotateLeft(node);
    } else if (bf > 1) {
      caseName = 'LR';
      snap(`Node ${node.value} ka balance factor ${bf} — LR case! Pehle left child par LEFT rotation, phir node par RIGHT rotation.`, [node.value, node.left.value]);
      node.left = rotateLeft(node.left);
      snap(`LR ka pehla step ho gaya (left child par left rotation) — ab LL jaisi surat hai.`, [node.value, node.left.value]);
      newSubRoot = rotateRight(node);
    } else {
      caseName = 'RL';
      snap(`Node ${node.value} ka balance factor ${bf} — RL case! Pehle right child par RIGHT rotation, phir node par LEFT rotation.`, [node.value, node.right.value]);
      node.right = rotateRight(node.right);
      snap(`RL ka pehla step ho gaya (right child par right rotation) — ab RR jaisi surat hai.`, [node.value, node.right.value]);
      newSubRoot = rotateLeft(node);
    }

    // Rotated subtree ko parent (ya root) se dobara joro.
    const parent = path[i - 1];
    if (!parent) root = newSubRoot;
    else if (parent.left === node) parent.left = newSubRoot;
    else parent.right = newSubRoot;
    path[i] = newSubRoot;
    snap(`${caseName} rotation mukammal: ${newSubRoot.value} upar aa gaya, balance factors wapas -1..1 mein hain.`, [newSubRoot.value]);
  }
  return root;
}

export function avlInsertSteps(root, value) {
  let tree = cloneTree(root);
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ tree: cloneTree(tree), highlight, visited: [], explanation });

  if (!tree) {
    tree = { value, left: null, right: null, height: 1 };
    snap(`Tree khaali tha — ${value} ROOT ban gaya (height 1, bf 0).`, [value]);
    return { steps, final: tree };
  }
  snap(`AVL insert ${value}: pehle aam BST ki tarah jagah dhoondo.`, [tree.value]);
  const path = [];
  let node = tree;
  for (;;) {
    path.push(node);
    if (value === node.value) {
      snap(`${value} pehle se hai — duplicate insert nahi hota.`, [node.value]);
      return { steps, final: root };
    }
    const goLeft = value < node.value;
    snap(`${value} ${goLeft ? '<' : '>'} ${node.value}, ${goLeft ? 'LEFT' : 'RIGHT'} jao.`, [node.value]);
    const next = goLeft ? node.left : node.right;
    if (!next) {
      const leaf = { value, left: null, right: null, height: 1 };
      if (goLeft) node.left = leaf; else node.right = leaf;
      path.push(leaf);
      snap(`${value} leaf ban gaya. Ab wapas upar ja kar heights aur balance factors check karo.`, [value]);
      break;
    }
    node = next;
  }
  tree = avlRebalance(tree, path, (explanation, highlight) => {
    steps.push({ tree: cloneTree(tree), highlight, visited: [], explanation });
  });
  steps.push({
    tree: cloneTree(tree), highlight: [value], visited: [],
    explanation: `Insert mukammal. Tree balanced hai (height ${tree.height}), inorder sorted: [${inorderValues(tree).join(', ')}].`,
  });
  return { steps, final: tree };
}

export function avlDeleteSteps(root, value) {
  let tree = cloneTree(root);
  const steps = [];
  const snap = (explanation, highlight = []) =>
    steps.push({ tree: cloneTree(tree), highlight, visited: [], explanation });

  const path = [];
  let node = tree;
  snap(`AVL delete ${value}: pehle node dhoondo.`, node ? [node.value] : []);
  while (node && node.value !== value) {
    path.push(node);
    const goLeft = value < node.value;
    snap(`${value} ${goLeft ? '<' : '>'} ${node.value}, ${goLeft ? 'LEFT' : 'RIGHT'} jao.`, [node.value]);
    node = goLeft ? node.left : node.right;
  }
  if (!node) {
    snap(`${value} tree mein nahi hai — delete kuch nahi hua.`);
    return { steps, final: root };
  }

  // Do children hon to successor ki value copy karke successor delete karo.
  let target = node;
  let targetPath = [...path, node];
  if (node.left && node.right) {
    let succ = node.right;
    const succPath = [...path, node];
    while (succ.left) { succPath.push(succ); succ = succ.left; }
    snap(`${value} ke do children hain — successor ${succ.value} ki value copy karo, phir successor node hatao.`, [value, succ.value]);
    node.value = succ.value;
    target = succ;
    targetPath = [...succPath, succ];
  }

  const child = target.left || target.right;
  const parent = targetPath[targetPath.length - 2];
  snap(child
    ? `${target.value} hata kar uska child ${child.value} uski jagah aa gaya.`
    : `${target.value} leaf tha — seedha hata diya.`, [target.value]);
  if (!parent) tree = child;
  else if (parent.left === target) parent.left = child;
  else parent.right = child;

  // Delete ke baad ek se zyada jagah imbalance aa sakta hai,
  // is liye poore path par rebalance chalao.
  if (tree) {
    tree = avlRebalance(tree, targetPath.slice(0, -1), (explanation, highlight) => {
      steps.push({ tree: cloneTree(tree), highlight, visited: [], explanation });
    });
  }
  steps.push({
    tree: cloneTree(tree), highlight: [], visited: [],
    explanation: `Delete mukammal. Tree ab bhi balanced hai, inorder: [${inorderValues(tree).join(', ')}].`,
  });
  return { steps, final: tree };
}

// ------------------------------------------------------------
// 10) GRAPH (backend: CityGraph) — FoodStruct city areas/roads.
// adjacency = { area: [[neighbour, km], ...], ... }
// ------------------------------------------------------------
export const DEFAULT_GRAPH = {
  'Main Bazaar': [['College Road', 2.0], ['University Road', 3.0], ['Bus Stand', 1.0]],
  'College Road': [['Main Bazaar', 2.0], ['Hostel Block A', 1.5], ['Hospital Chowk', 1.2]],
  'University Road': [['Main Bazaar', 3.0], ['Hostel Block A', 1.0], ['Model Town', 2.0]],
  'Bus Stand': [['Main Bazaar', 1.0], ['Hospital Chowk', 2.0], ['Railway Station', 1.5]],
  'Hospital Chowk': [['Bus Stand', 2.0], ['Hostel Block A', 2.5], ['College Road', 1.2]],
  'Hostel Block A': [['College Road', 1.5], ['University Road', 1.0], ['Hospital Chowk', 2.5], ['Model Town', 3.0]],
  'Model Town': [['University Road', 2.0], ['Hostel Block A', 3.0], ['Railway Station', 2.5]],
  'Railway Station': [['Bus Stand', 1.5], ['Model Town', 2.5]],
};

export function graphAddVertex(adjacency, name) {
  const graph = clone(adjacency);
  if (!graph[name]) graph[name] = [];
  return graph;
}

export function graphAddEdge(adjacency, from, to, km) {
  const graph = clone(adjacency);
  if (!graph[from]) graph[from] = [];
  if (!graph[to]) graph[to] = [];
  // Road dono taraf chalti hai (undirected), purani entry update ho jati hai.
  const upsert = (a, b) => {
    const existing = graph[a].find(([n]) => n === b);
    if (existing) existing[1] = km;
    else graph[a].push([b, km]);
  };
  upsert(from, to);
  upsert(to, from);
  return graph;
}

export function graphBfsSteps(adjacency, start) {
  const steps = [];
  const visited = new Set([start]);
  const order = [];
  const queue = [start];
  const snap = (explanation, current = null) =>
    steps.push({ visited: [...order], current, frontier: [...queue], explanation });
  snap(`BFS shuru ${start} se. Queue mein pehle ${start} dala. BFS level-by-level phailta hai (pehle qareebi areas).`, start);
  while (queue.length) {
    const current = queue.shift();
    order.push(current);
    snap(`Queue se ${current} nikala aur visit kiya. Uske neighbours check karo.`, current);
    for (const [neighbour] of adjacency[current] || []) {
      if (!visited.has(neighbour)) {
        visited.add(neighbour);
        queue.push(neighbour);
        snap(`${neighbour} pehli dafa mila — visited mark karke queue ke aakhir mein dala.`, neighbour);
      }
    }
  }
  snap(`BFS mukammal. Order: ${order.join(' -> ')}. Complexity O(V + E).`);
  return { steps, order };
}

export function graphDfsSteps(adjacency, start) {
  const steps = [];
  const visited = new Set();
  const order = [];
  const stack = [start];
  const snap = (explanation, current = null) =>
    steps.push({ visited: [...order], current, frontier: [...stack], explanation });
  snap(`DFS shuru ${start} se. Stack mein ${start} dala. DFS ek raste par gehra jata hai, phir backtrack karta hai.`, start);
  while (stack.length) {
    const current = stack.pop();
    if (visited.has(current)) {
      snap(`${current} pehle se visited hai — stack se phenk diya.`, current);
      continue;
    }
    visited.add(current);
    order.push(current);
    const fresh = (adjacency[current] || []).map(([n]) => n).filter((n) => !visited.has(n));
    // Reverse push taake pehla neighbour pehle pop ho (natural order).
    [...fresh].reverse().forEach((n) => stack.push(n));
    snap(`Visit ${current}. Unvisited neighbours [${fresh.join(', ') || 'koi nahi'}] stack par dale — ab sab se upar wala pehle explore hoga.`, current);
  }
  snap(`DFS mukammal. Order: ${order.join(' -> ')}. Complexity O(V + E).`);
  return { steps, order };
}

export function dijkstraSteps(adjacency, start, goal) {
  const steps = [];
  const distances = { [start]: 0 };
  const parent = {};
  const visited = new Set();
  const snap = (explanation, current = null) =>
    steps.push({ visited: [...visited], current, frontier: [], distances: { ...distances }, explanation });
  snap(`Dijkstra: ${start} se ${goal} tak sab se kam distance. ${start} = 0 km, baaki sab abhi unknown (infinity).`, start);

  for (;;) {
    // Unvisited nodes mein sab se chhoti distance wala chuno.
    let current = null;
    let best = Infinity;
    for (const [node, dist] of Object.entries(distances)) {
      if (!visited.has(node) && dist < best) { best = dist; current = node; }
    }
    if (!current) break;
    visited.add(current);
    snap(`${current} final ho gaya — is se chhota rasta ab nahi mil sakta (${best.toFixed(1)} km).`, current);
    if (current === goal) break;
    for (const [neighbour, km] of adjacency[current] || []) {
      const next = best + km;
      if (distances[neighbour] === undefined || next < distances[neighbour]) {
        distances[neighbour] = next;
        parent[neighbour] = current;
        snap(`Relax: ${current} se ${neighbour} = ${best.toFixed(1)} + ${km.toFixed(1)} = ${next.toFixed(1)} km (pehle se behtar).`, neighbour);
      }
    }
  }

  if (distances[goal] === undefined) {
    snap(`${goal} tak koi rasta nahi mila.`);
    return { steps, path: [], totalKm: null };
  }
  const path = [goal];
  while (path[path.length - 1] !== start) path.push(parent[path[path.length - 1]]);
  path.reverse();
  snap(`Shortest route: ${path.join(' -> ')} = ${distances[goal].toFixed(1)} km. Complexity O((V + E) log V).`, goal);
  return { steps, path, totalKm: distances[goal] };
}

// ------------------------------------------------------------
// 11) SORTING — Bubble / Selection / Insertion / Merge / Quick.
// Har step: array snapshot + compare/swap/pivot/range highlights
// + counters. Asal algorithm chalta hai, koi tayyar sequence nahi.
// ------------------------------------------------------------
export function sortSteps(algorithm, input) {
  const a = [...input];
  const steps = [];
  let comparisons = 0;
  let swaps = 0;
  const sortedSet = new Set();
  const snap = (explanation, extra = {}) => steps.push({
    array: [...a],
    compare: [], swap: [], pivot: -1, range: null,
    sorted: [...sortedSet],
    comparisons, swaps, explanation, ...extra,
  });

  snap(`Shuru: [${a.join(', ')}]. ${algorithm} sort chal raha hai.`);

  if (algorithm === 'bubble') {
    for (let i = 0; i < a.length; i += 1) {
      let swappedInPass = false;
      for (let j = 0; j < a.length - 1 - i; j += 1) {
        comparisons += 1;
        snap(`Compare ${a[j]} aur ${a[j + 1]} (index ${j}, ${j + 1}).`, { compare: [j, j + 1] });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swaps += 1;
          swappedInPass = true;
          snap(`${a[j + 1]} > ${a[j]} tha, is liye swap kiya. Bara element bubble ki tarah right ja raha hai.`, { swap: [j, j + 1] });
        }
      }
      sortedSet.add(a.length - 1 - i);
      snap(`Pass ${i + 1} mukammal — sab se bara bacha hua element index ${a.length - 1 - i} par fix ho gaya.`);
      if (!swappedInPass) {
        for (let k = 0; k < a.length; k += 1) sortedSet.add(k);
        snap('Is pass mein koi swap nahi hua — array pehle se sorted hai, jaldi ruk gaye (best case O(n)).');
        break;
      }
    }
  } else if (algorithm === 'selection') {
    for (let i = 0; i < a.length; i += 1) {
      let smallest = i;
      snap(`Index ${i} ke liye baaki array mein sab se chhota dhoondo. Abhi candidate ${a[smallest]} hai.`, { compare: [i] });
      for (let j = i + 1; j < a.length; j += 1) {
        comparisons += 1;
        snap(`Compare candidate ${a[smallest]} (index ${smallest}) se ${a[j]} (index ${j}).`, { compare: [smallest, j] });
        if (a[j] < a[smallest]) {
          smallest = j;
          snap(`Naya sab se chhota mila: ${a[smallest]} index ${smallest} par.`, { compare: [smallest] });
        }
      }
      if (smallest !== i) {
        [a[i], a[smallest]] = [a[smallest], a[i]];
        swaps += 1;
        snap(`Sab se chhota ${a[i]} index ${i} par rakha (swap).`, { swap: [i, smallest] });
      } else {
        snap(`${a[i]} pehle se sahi jagah par hai, swap ki zaroorat nahi.`, { compare: [i] });
      }
      sortedSet.add(i);
    }
  } else if (algorithm === 'insertion') {
    sortedSet.add(0);
    for (let i = 1; i < a.length; i += 1) {
      const key = a[i];
      snap(`Key = ${key} (index ${i}). Left wala hissa sorted hai, key ko us mein sahi jagah ghusao — jaise taash ke patte sort karte hain.`, { compare: [i], range: [0, i] });
      let j = i - 1;
      while (j >= 0) {
        comparisons += 1;
        snap(`Compare key ${key} se ${a[j]} (index ${j}).`, { compare: [j, j + 1], range: [0, i] });
        if (a[j] <= key) break;
        a[j + 1] = a[j];
        swaps += 1;
        snap(`${a[j]} > ${key}, is liye ${a[j]} ko ek jagah right shift kiya.`, { swap: [j, j + 1], range: [0, i] });
        j -= 1;
      }
      a[j + 1] = key;
      for (let k = 0; k <= i; k += 1) sortedSet.add(k);
      snap(`Key ${key} index ${j + 1} par baith gaya. Left hissa [${a.slice(0, i + 1).join(', ')}] sorted hai.`, { compare: [j + 1] });
    }
  } else if (algorithm === 'merge') {
    // In-place style merge taake poora array har step mein dikhe.
    const merge = (lo, mid, hi) => {
      const left = a.slice(lo, mid + 1);
      const right = a.slice(mid + 1, hi + 1);
      snap(`Merge karo [${left.join(', ')}] aur [${right.join(', ')}] (index ${lo}..${hi}). Dono hisse pehle se sorted hain.`, { range: [lo, hi] });
      let i = 0;
      let j = 0;
      let k = lo;
      while (i < left.length && j < right.length) {
        comparisons += 1;
        snap(`Compare left ka ${left[i]} aur right ka ${right[j]} — chhota wala pehle jayega.`, { compare: [lo + i, mid + 1 + j], range: [lo, hi] });
        if (left[i] <= right[j]) { a[k] = left[i]; i += 1; } else { a[k] = right[j]; j += 1; }
        swaps += 1;
        snap(`${a[k]} index ${k} par rakha.`, { swap: [k], range: [lo, hi] });
        k += 1;
      }
      while (i < left.length) { a[k] = left[i]; i += 1; swaps += 1; snap(`Left ka bacha hua ${a[k]} index ${k} par rakha.`, { swap: [k], range: [lo, hi] }); k += 1; }
      while (j < right.length) { a[k] = right[j]; j += 1; swaps += 1; snap(`Right ka bacha hua ${a[k]} index ${k} par rakha.`, { swap: [k], range: [lo, hi] }); k += 1; }
      snap(`Range ${lo}..${hi} merge ho gaya: [${a.slice(lo, hi + 1).join(', ')}].`, { range: [lo, hi] });
    };
    const sort = (lo, hi) => {
      if (lo >= hi) return;
      const mid = Math.floor((lo + hi) / 2);
      snap(`Divide: [${a.slice(lo, hi + 1).join(', ')}] ko [${a.slice(lo, mid + 1).join(', ')}] aur [${a.slice(mid + 1, hi + 1).join(', ')}] mein todo.`, { range: [lo, hi] });
      sort(lo, mid);
      sort(mid + 1, hi);
      merge(lo, mid, hi);
    };
    sort(0, a.length - 1);
    for (let k = 0; k < a.length; k += 1) sortedSet.add(k);
  } else {
    // Quick sort — Lomuto partition, pivot = aakhri element.
    const partition = (lo, hi) => {
      const pivot = a[hi];
      snap(`Pivot = ${pivot} (index ${hi}). Pivot se chhote left, bare right jayenge.`, { pivot: hi, range: [lo, hi] });
      let i = lo - 1;
      for (let j = lo; j < hi; j += 1) {
        comparisons += 1;
        snap(`Compare ${a[j]} (index ${j}) pivot ${pivot} se.`, { compare: [j], pivot: hi, range: [lo, hi] });
        if (a[j] <= pivot) {
          i += 1;
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            swaps += 1;
            snap(`${a[i]} <= pivot hai, is liye use left hisse mein bheja (index ${i} se swap).`, { swap: [i, j], pivot: hi, range: [lo, hi] });
          } else {
            snap(`${a[j]} <= pivot hai aur pehle se left hisse mein hai.`, { compare: [j], pivot: hi, range: [lo, hi] });
          }
        } else {
          snap(`${a[j]} > pivot hai, right hisse mein rahega.`, { compare: [j], pivot: hi, range: [lo, hi] });
        }
      }
      [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
      swaps += 1;
      sortedSet.add(i + 1);
      snap(`Pivot ${pivot} apni final jagah index ${i + 1} par aa gaya — ye ab kabhi nahi hilega.`, { swap: [i + 1, hi], pivot: i + 1, range: [lo, hi] });
      return i + 1;
    };
    const sort = (lo, hi) => {
      if (lo > hi) return;
      if (lo === hi) { sortedSet.add(lo); return; }
      const p = partition(lo, hi);
      sort(lo, p - 1);
      sort(p + 1, hi);
    };
    sort(0, a.length - 1);
    for (let k = 0; k < a.length; k += 1) sortedSet.add(k);
  }

  snap(`Sorted! [${a.join(', ')}] | Comparisons: ${comparisons}, Swaps/Moves: ${swaps}.`);
  return { steps, sorted: [...a], comparisons, swaps };
}

// ------------------------------------------------------------
// 12) SEARCHING — Linear + Binary.
// ------------------------------------------------------------
export function linearSearchSteps(input, target) {
  const steps = [];
  let comparisons = 0;
  let foundIndex = -1;
  steps.push({ array: [...input], current: -1, lo: 0, hi: input.length - 1, comparisons, foundIndex, explanation: `Linear search: ${target} ko index 0 se ek ek karke dhoondo. Sorted hona zaroori nahi.` });
  for (let i = 0; i < input.length; i += 1) {
    comparisons += 1;
    const hit = input[i] === target;
    steps.push({
      array: [...input], current: i, lo: 0, hi: input.length - 1, comparisons,
      foundIndex: hit ? i : -1,
      explanation: `Index ${i}: ${input[i]} ${hit ? `=== ${target} — mil gaya!` : `!== ${target}, aage barho.`}`,
    });
    if (hit) { foundIndex = i; break; }
  }
  steps.push({
    array: [...input], current: foundIndex, lo: 0, hi: input.length - 1, comparisons, foundIndex,
    explanation: foundIndex >= 0
      ? `${target} index ${foundIndex} par mila, ${comparisons} comparison(s) mein.`
      : `${target} nahi mila — poora array scan hua, ${comparisons} comparisons. Worst case O(n).`,
  });
  return { steps, foundIndex, comparisons };
}

export function binarySearchSteps(input, target) {
  // Binary search sirf sorted array par chalta hai — pehle sort karo.
  const a = [...input].sort((x, y) => x - y);
  const wasSorted = input.every((v, i) => v === a[i]);
  const steps = [];
  let comparisons = 0;
  let foundIndex = -1;
  let lo = 0;
  let hi = a.length - 1;
  steps.push({
    array: [...a], current: -1, lo, hi, comparisons, foundIndex,
    explanation: wasSorted
      ? `Array pehle se sorted hai: [${a.join(', ')}]. Binary search shuru — har step par aadha array kat jayega.`
      : `Binary search ke liye sorted array lazmi hai, is liye input pehle sort kar diya: [${a.join(', ')}].`,
  });
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    comparisons += 1;
    if (a[mid] === target) {
      foundIndex = mid;
      steps.push({ array: [...a], current: mid, lo, hi, comparisons, foundIndex, explanation: `mid = ${mid}, a[mid] = ${a[mid]} === ${target} — mil gaya!` });
      break;
    }
    if (target < a[mid]) {
      steps.push({ array: [...a], current: mid, lo, hi, comparisons, foundIndex, explanation: `mid = ${mid}, a[mid] = ${a[mid]}. ${target} < ${a[mid]}, is liye right aadha phenk do, hi = ${mid - 1}.` });
      hi = mid - 1;
    } else {
      steps.push({ array: [...a], current: mid, lo, hi, comparisons, foundIndex, explanation: `mid = ${mid}, a[mid] = ${a[mid]}. ${target} > ${a[mid]}, is liye left aadha phenk do, lo = ${mid + 1}.` });
      lo = mid + 1;
    }
  }
  steps.push({
    array: [...a], current: foundIndex, lo, hi, comparisons, foundIndex,
    explanation: foundIndex >= 0
      ? `${target} sorted array ke index ${foundIndex} par mila, sirf ${comparisons} comparison(s) mein — O(log n) ka kamaal.`
      : `${target} nahi mila (lo > hi ho gaya), ${comparisons} comparisons. O(log n).`,
  });
  return { steps, foundIndex, comparisons, sortedArray: a };
}
