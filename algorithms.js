// 產生無向邊的唯一 key（確保 A--B 與 B--A 視為同一條邊）
export function edgeKey(u, v) {
  return u < v ? `${u}--${v}` : `${v}--${u}`;
}

// 建立鄰接串列（Adjacency List），鄰居按字母順序排列
export function buildAdjacencyList(nodes, edges) {
  const adj = {};
  for (const n of nodes) adj[n.id] = [];
  for (const e of edges) {
    if (adj[e.u] && adj[e.v]) {
      adj[e.u].push({ to: e.v, weight: e.weight, key: edgeKey(e.u, e.v) });
      adj[e.v].push({ to: e.u, weight: e.weight, key: edgeKey(e.u, e.v) });
    }
  }
  for (const id of Object.keys(adj)) {
    adj[id].sort((a, b) => a.to.localeCompare(b.to));
  }
  return adj;
}

// 建立 Compressed Sparse Row (CSR) 表示法
export function buildCSR(nodes, edges) {
  const sortedIds = nodes.map((n) => n.id).sort((a, b) => a.localeCompare(b));
  const adj = buildAdjacencyList(nodes, edges);
  const vertexArray = [0];
  const edgeArray = [];

  for (const id of sortedIds) {
    for (const nb of adj[id]) {
      edgeArray.push(nb.to);
    }
    vertexArray.push(edgeArray.length);
  }
  return { vertices: sortedIds, vertexArray, edgeArray };
}

// ==================== BFS ====================
export function runBFS(nodes, edges, startId) {
  const adj = buildAdjacencyList(nodes, edges);
  if (!adj[startId]) return [];

  const visited = new Set([startId]);
  const order = [];
  const queue = [startId];
  const treeEdges = [];
  const steps = [];

  steps.push({
    current: startId,
    visited: [],
    frontierLabel: "Queue",
    frontier: [...queue],
    activeEdges: [],
    inspectEdge: null,
    description: `Initialize BFS: mark ${startId} visited and enqueue [${startId}].`,
  });

  while (queue.length > 0) {
    const u = queue.shift();   // 1. 從 Queue 開頭取出節點 u
    order.push(u);             //    記錄 u 已經正式取出造訪

    steps.push({
      current: u,
      visited: [...order],
      frontierLabel: "Queue",
      frontier: [...queue],
      activeEdges: [...treeEdges],
      inspectEdge: null,
      description: `Dequeue ${u} and inspect its neighbors.`,
    });

    for (const nb of adj[u]) { // 2. 依字母順序檢查 u 的每個鄰居
      if (!visited.has(nb.to)) {
        visited.add(nb.to);    //    標記已排隊（避免重複進 Queue！）
        queue.push(nb.to);     //    放進 Queue 尾端
        treeEdges.push(nb.key);

        steps.push({
          current: u,
          visited: [...order],
          frontierLabel: "Queue",
          frontier: [...queue],
          activeEdges: [...treeEdges],
          inspectEdge: nb.key,
          description: `Visit & enqueue neighbor ${nb.to} via ${u}–${nb.to}.`,
        });
      }
    }
  }

  steps.push({
    current: null,
    visited: [...order],
    frontierLabel: "Queue",
    frontier: [],
    activeEdges: [...treeEdges],
    inspectEdge: null,
    description: `BFS complete! Order: ${order.join(" → ")}`,
  });
  return steps;
}

// ==================== DFS ====================
export function runDFS(nodes, edges, startId) {
  const adj = buildAdjacencyList(nodes, edges);
  if (!adj[startId]) return [];

  const visited = new Set();
  const order = [];
  const callStack = [];
  const treeEdges = [];
  const steps = [];

  function dfs(u, incomingKey = null) {
    visited.add(u);
    order.push(u);
    callStack.push(u);
    if (incomingKey) treeEdges.push(incomingKey);

    steps.push({
      current: u,
      visited: [...order],
      frontierLabel: "Call Stack",
      frontier: [...callStack],
      activeEdges: [...treeEdges],
      inspectEdge: incomingKey,
      description: `DFS(${u}): mark ${u} visited.`,
    });

    for (const nb of adj[u]) {
      if (!visited.has(nb.to)) {
        dfs(nb.to, nb.key);
      }
    }

    callStack.pop();
    steps.push({
      current: callStack[callStack.length - 1] || null,
      visited: [...order],
      frontierLabel: "Call Stack",
      frontier: [...callStack],
      activeEdges: [...treeEdges],
      inspectEdge: null,
      description: `Backtrack from ${u}.`,
    });
  }

  dfs(startId);
  steps.push({
    current: null,
    visited: [...order],
    frontierLabel: "Call Stack",
    frontier: [],
    activeEdges: [...treeEdges],
    inspectEdge: null,
    description: `DFS complete! Order: ${order.join(" → ")}`,
  });
  return steps;
}

// ==================== Disjoint Set ====================
// parent[x] < 0 代表 x 是樹根，且 -(parent[x]) - 1 是樹高（對應 Union-by-Height）
export class DisjointSet {
  constructor(ids) {
    this.parent = {};
    for (const id of ids) this.parent[id] = -1; // 初始每個節點獨立，高度 0（記為 -1）
  }

  find(x) {
    if (typeof this.parent[x] === "number" && this.parent[x] < 0) return x;
    return (this.parent[x] = this.find(this.parent[x]));
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false; // 已經在同一個集合（加這條邊會形成 Cycle！）

    // Union-by-Height：把較矮的樹接到較高的樹底下
    const ha = -this.parent[ra] - 1;
    const hb = -this.parent[rb] - 1;
    if (ha < hb) {
      this.parent[ra] = rb;
    } else if (ha > hb) {
      this.parent[rb] = ra;
    } else {
      this.parent[ra] = rb;          // 高度相同時，第一棵接到第二棵
      this.parent[rb] = -(hb + 2);   // 樹高 +1
    }
    return true;
  }

  snapshot() {
    return Object.entries(this.parent).map(([k, v]) => `${k}:${v}`);
  }
}

// ==================== Prim's MST ====================
export function runPrim(nodes, edges, startId) {
  const adj = buildAdjacencyList(nodes, edges);
  if (!adj[startId]) return [];

  const inTree = new Set([startId]);
  const mstEdges = [];
  let totalCost = 0;
  const steps = [
    {
      current: startId,
      visited: [...inTree],
      frontierLabel: "Tree V'",
      frontier: [...inTree],
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      totalCost: 0,
      description: `Initialize Prim's MST from ${startId}: V' = {${startId}}, cost = 0.`,
    },
  ];

  while (inTree.size < nodes.length) {
    let best = null;
    for (const u of inTree) {
      for (const nb of adj[u]) {
        if (!inTree.has(nb.to)) {
          if (
            !best ||
            nb.weight < best.weight ||
            (nb.weight === best.weight && nb.to.localeCompare(best.to) < 0)
          ) {
            best = { from: u, to: nb.to, weight: nb.weight, key: nb.key };
          }
        }
      }
    }
    if (!best) break; // 圖不連通時提早結束

    inTree.add(best.to);
    mstEdges.push(best.key);
    totalCost += best.weight;

    steps.push({
      current: best.to,
      visited: [...inTree],
      frontierLabel: "Tree V'",
      frontier: [...inTree],
      activeEdges: [...mstEdges],
      rejectedEdges: [],
      inspectEdge: best.key,
      totalCost,
      description: `Pick min cut edge ${best.from}–${best.to} (w=${best.weight}) → total cost = ${totalCost}.`,
    });
  }

  steps.push({
    current: null,
    visited: [...inTree],
    frontierLabel: "Tree V'",
    frontier: [...inTree],
    activeEdges: [...mstEdges],
    rejectedEdges: [],
    inspectEdge: null,
    totalCost,
    description: `Prim's MST complete! Edges: ${mstEdges.length}, Final Cost = ${totalCost}.`,
  });
  return steps;
}

// ==================== Kruskal's MST ====================
export function runKruskal(nodes, edges) {
  const ids = nodes.map((n) => n.id).sort((a, b) => a.localeCompare(b));
  const ds = new DisjointSet(ids);
  const sorted = [...edges].sort(
    (a, b) => a.weight - b.weight || edgeKey(a.u, a.v).localeCompare(edgeKey(b.u, b.v))
  );

  const mstEdges = [];
  const rejectedEdges = [];
  const visitedNodes = new Set();
  let totalCost = 0;
  const steps = [
    {
      current: null,
      visited: [],
      frontierLabel: "Disjoint Set",
      frontier: ds.snapshot(),
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      totalCost: 0,
      description: `Sort ${sorted.length} edges by weight ascending; initialize Disjoint Set.`,
    },
  ];

  for (const e of sorted) {
    const key = edgeKey(e.u, e.v);
    if (ds.union(e.u, e.v)) {
      mstEdges.push(key);
      totalCost += e.weight;
      visitedNodes.add(e.u);
      visitedNodes.add(e.v);
      steps.push({
        current: e.v,
        visited: [...visitedNodes],
        frontierLabel: "Disjoint Set",
        frontier: ds.snapshot(),
        activeEdges: [...mstEdges],
        rejectedEdges: [...rejectedEdges],
        inspectEdge: key,
        totalCost,
        description: `Accept ${e.u}–${e.v} (w=${e.weight}): Union(${e.u}, ${e.v}) → cost = ${totalCost}.`,
      });
      if (mstEdges.length === nodes.length - 1) break;
    } else {
      rejectedEdges.push(key);
      steps.push({
        current: null,
        visited: [...visitedNodes],
        frontierLabel: "Disjoint Set",
        frontier: ds.snapshot(),
        activeEdges: [...mstEdges],
        rejectedEdges: [...rejectedEdges],
        inspectEdge: key,
        totalCost,
        description: `Skip ${e.u}–${e.v} (w=${e.weight}): Find(${e.u}) == Find(${e.v}), would form a cycle!`,
      });
    }
  }

  steps.push({
    current: null,
    visited: [...visitedNodes],
    frontierLabel: "Disjoint Set",
    frontier: ds.snapshot(),
    activeEdges: [...mstEdges],
    rejectedEdges: [...rejectedEdges],
    inspectEdge: null,
    totalCost,
    description: `Kruskal's MST complete! Edges: ${mstEdges.length}, Final Cost = ${totalCost}.`,
  });
  return steps;
}

// ==================== Dijkstra's Shortest Path ====================
export function runDijkstra(nodes, edges, startId, targetId = null) {
  const adj = buildAdjacencyList(nodes, edges);
  if (!adj[startId]) return [];

  const dist = {};
  const prev = {};
  const settled = new Set();
  for (const n of nodes) {
    dist[n.id] = Infinity;
    prev[n.id] = null;
  }
  dist[startId] = 0;

  const distSnapshot = () =>
    Object.keys(dist)
      .sort((a, b) => a.localeCompare(b))
      .map((id) => `${id}:${dist[id] === Infinity ? "∞" : dist[id]}`);

  const treeEdges = () => {
    const res = [];
    for (const [id, p] of Object.entries(prev)) {
      if (p !== null) res.push(edgeKey(id, p));
    }
    return res;
  };

  const steps = [
    {
      current: startId,
      visited: [],
      frontierLabel: "Distances",
      frontier: distSnapshot(),
      distances: { ...dist },
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      description: `Initialize Dijkstra from ${startId}: dist[${startId}] = 0, others = ∞.`,
    },
  ];

  while (settled.size < nodes.length) {
    let u = null;
    let bestD = Infinity;
    for (const n of nodes) {
      if (!settled.has(n.id) && dist[n.id] < bestD) {
        bestD = dist[n.id];
        u = n.id;
      }
    }
    if (u === null) break;
    settled.add(u);

    steps.push({
      current: u,
      visited: [...settled],
      frontierLabel: "Distances",
      frontier: distSnapshot(),
      distances: { ...dist },
      activeEdges: treeEdges(),
      rejectedEdges: [],
      inspectEdge: prev[u] ? edgeKey(u, prev[u]) : null,
      description: `Settle closest node ${u} with shortest distance ${dist[u]}.`,
    });

    if (targetId && u === targetId) break;

    for (const nb of adj[u]) {
      if (settled.has(nb.to)) continue;
      const cand = dist[u] + nb.weight;
      if (cand < dist[nb.to]) {
        const old = dist[nb.to] === Infinity ? "∞" : dist[nb.to];
        dist[nb.to] = cand;
        prev[nb.to] = u;
        steps.push({
          current: u,
          visited: [...settled],
          frontierLabel: "Distances",
          frontier: distSnapshot(),
          distances: { ...dist },
          activeEdges: treeEdges(),
          rejectedEdges: [],
          inspectEdge: nb.key,
          description: `Relax ${u}–${nb.to} (w=${nb.weight}): dist[${nb.to}] improved ${old} → ${cand}.`,
        });
      }
    }
  }

  // Highlight shortest path if targetId is specified and reachable
  let pathEdges = treeEdges();
  let summary = `Dijkstra complete from ${startId}!`;
  let totalCost = null;
  if (targetId && dist[targetId] !== Infinity) {
    const pathNodes = [];
    const exactEdges = [];
    let cur = targetId;
    while (cur !== null) {
      pathNodes.unshift(cur);
      if (prev[cur] !== null) exactEdges.push(edgeKey(cur, prev[cur]));
      cur = prev[cur];
    }
    pathEdges = exactEdges;
    totalCost = dist[targetId];
    summary = `Shortest path ${startId} → ${targetId}: ${pathNodes.join(" → ")} (dist = ${totalCost}).`;
  } else if (targetId) {
    summary = `Target ${targetId} is unreachable from ${startId}.`;
  }

  steps.push({
    current: targetId || null,
    visited: [...settled],
    frontierLabel: "Distances",
    frontier: distSnapshot(),
    distances: { ...dist },
    activeEdges: pathEdges,
    rejectedEdges: [],
    inspectEdge: null,
    totalCost,
    description: summary,
  });
  return steps;
}

// ==================== Bellman-Ford Shortest Path ====================
export function runBellmanFord(nodes, edges, startId, targetId = null) {
  const nodeIds = nodes.map((n) => n.id);
  if (!nodeIds.includes(startId)) return [];

  const dist = {};
  const prev = {};
  for (const id of nodeIds) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[startId] = 0;

  const distSnapshot = () =>
    [...nodeIds]
      .sort((a, b) => a.localeCompare(b))
      .map((id) => `${id}:${dist[id] === Infinity ? "∞" : dist[id]}`);

  const treeEdges = () => {
    const res = [];
    for (const [id, p] of Object.entries(prev)) {
      if (p !== null) res.push(edgeKey(id, p));
    }
    return res;
  };

  // 把每條無向邊展開成兩個方向的鬆弛檢查 (u -> v 與 v -> u)
  const directedEdges = [];
  for (const e of edges) {
    directedEdges.push({ from: e.u, to: e.v, weight: e.weight, key: edgeKey(e.u, e.v) });
    directedEdges.push({ from: e.v, to: e.u, weight: e.weight, key: edgeKey(e.u, e.v) });
  }

  const steps = [
    {
      current: startId,
      visited: [startId],
      frontierLabel: "Distances",
      frontier: distSnapshot(),
      distances: { ...dist },
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      description: `Initialize Bellman-Ford from ${startId}: run up to ${nodes.length - 1} relaxation passes.`,
    },
  ];

  for (let pass = 1; pass <= nodes.length - 1; pass++) {
    let updated = false;

    for (const e of directedEdges) {
      if (dist[e.from] !== Infinity && dist[e.from] + e.weight < dist[e.to]) {
        const old = dist[e.to] === Infinity ? "∞" : dist[e.to];
        dist[e.to] = dist[e.from] + e.weight;
        prev[e.to] = e.from;
        updated = true;

        steps.push({
          current: e.to,
          visited: nodeIds.filter((id) => dist[id] !== Infinity),
          frontierLabel: `Pass ${pass} Distances`,
          frontier: distSnapshot(),
          distances: { ...dist },
          activeEdges: treeEdges(),
          rejectedEdges: [],
          inspectEdge: e.key,
          description: `Pass ${pass}: relax ${e.from}→${e.to} (w=${e.weight}): dist[${e.to}] ${old} → ${dist[e.to]}.`,
        });
      }
    }

    if (!updated) {
      steps.push({
        current: startId,
        visited: nodeIds.filter((id) => dist[id] !== Infinity),
        frontierLabel: `Pass ${pass} Distances`,
        frontier: distSnapshot(),
        distances: { ...dist },
        activeEdges: treeEdges(),
        rejectedEdges: [],
        inspectEdge: null,
        description: `Pass ${pass}: no distances changed; early stop.`,
      });
      break;
    }
  }

  // 最後標示最短路徑（若有選 Target）
  let pathEdges = treeEdges();
  let totalCost = null;
  let summary = `Bellman-Ford complete from ${startId}!`;
  if (targetId && dist[targetId] !== Infinity) {
    const pathNodes = [];
    const exactEdges = [];
    let cur = targetId;
    while (cur !== null) {
      pathNodes.unshift(cur);
      if (prev[cur] !== null) exactEdges.push(edgeKey(cur, prev[cur]));
      cur = prev[cur];
    }
    pathEdges = exactEdges;
    totalCost = dist[targetId];
    summary = `Shortest path ${startId} → ${targetId}: ${pathNodes.join(" → ")} (dist = ${totalCost}).`;
  } else if (targetId) {
    summary = `Target ${targetId} is unreachable from ${startId}.`;
  }

  steps.push({
    current: targetId || null,
    visited: nodeIds.filter((id) => dist[id] !== Infinity),
    frontierLabel: "Distances",
    frontier: distSnapshot(),
    distances: { ...dist },
    activeEdges: pathEdges,
    rejectedEdges: [],
    inspectEdge: null,
    totalCost,
    description: summary,
  });
  return steps;
}

// ==================== Connected Components (Disjoint Set) ====================
const COMPONENT_PALETTE = [
  "#38bdf8", // sky
  "#34d399", // emerald
  "#a78bfa", // violet
  "#fbbf24", // amber
  "#fb7185", // rose
  "#22d3ee", // cyan
  "#fb923c", // orange
  "#818cf8", // indigo
];

export function runConnectedComponents(nodes, edges) {
  const ids = nodes.map((n) => n.id).sort((a, b) => a.localeCompare(b));
  if (!ids.length) return [];

  const ds = new DisjointSet(ids);
  const sortedEdges = [...edges].sort((a, b) =>
    edgeKey(a.u, a.v).localeCompare(edgeKey(b.u, b.v))
  );

  function buildGroups() {
    const groups = new Map();
    for (const id of ids) {
      const root = ds.find(id);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(id);
    }
    const list = [...groups.values()];
    const nodeColors = {};
    list.forEach((members, idx) => {
      const color = COMPONENT_PALETTE[idx % COMPONENT_PALETTE.length];
      for (const m of members) nodeColors[m] = color;
    });
    const labels = list.map((members) => `{${members.join(", ")}}`);
    return { count: list.length, nodeColors, labels };
  }

  const activeEdges = [];
  const initState = buildGroups();
  const steps = [
    {
      current: null,
      visited: [...ids],
      nodeColors: initState.nodeColors,
      frontierLabel: "Components",
      frontier: initState.labels,
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      totalCost: initState.count,
      description: `Initialize Disjoint Set: ${initState.count} separate singleton components.`,
    },
  ];

  for (const e of sortedEdges) {
    const key = edgeKey(e.u, e.v);
    if (ds.union(e.u, e.v)) {
      activeEdges.push(key);
      const state = buildGroups();
      steps.push({
        current: e.v,
        visited: [...ids],
        nodeColors: state.nodeColors,
        frontierLabel: "Components",
        frontier: state.labels,
        activeEdges: [...activeEdges],
        rejectedEdges: [],
        inspectEdge: key,
        totalCost: state.count,
        description: `Edge ${e.u}–${e.v}: Union(${e.u}, ${e.v}) merged two components → ${state.count} remaining.`,
      });
    } else {
      const state = buildGroups();
      steps.push({
        current: null,
        visited: [...ids],
        nodeColors: state.nodeColors,
        frontierLabel: "Components",
        frontier: state.labels,
        activeEdges: [...activeEdges],
        rejectedEdges: [],
        inspectEdge: key,
        totalCost: state.count,
        description: `Edge ${e.u}–${e.v}: already in the same component (Find(${e.u}) == Find(${e.v})).`,
      });
    }
  }

  const finalState = buildGroups();
  steps.push({
    current: null,
    visited: [...ids],
    nodeColors: finalState.nodeColors,
    frontierLabel: "Components",
    frontier: finalState.labels,
    activeEdges: [...activeEdges],
    rejectedEdges: [],
    inspectEdge: null,
    totalCost: finalState.count,
    description: `Done! Found ${finalState.count} connected component${finalState.count === 1 ? "" : "s"}: ${finalState.labels.join(" · ")}`,
  });
  return steps;
}

// ==================== A* Search (Admissible Scaled-Euclidean Heuristic) ====================
export function runAStar(nodes, edges, startId, targetId = null) {
  const adj = buildAdjacencyList(nodes, edges);
  if (!adj[startId]) return [];

  const sortedIds = nodes.map((n) => n.id).sort((a, b) => a.localeCompare(b));
  const goalId = targetId && adj[targetId] ? targetId : sortedIds[sortedIds.length - 1];
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));

  // Compute an admissible Euclidean scale: min(weight / pixelDist) across all edges
  // Guarantees h(u) <= true shortest-path cost via the triangle inequality!
  let minScale = Infinity;
  for (const e of edges) {
    const a = nodeById[e.u];
    const b = nodeById[e.v];
    if (!a || !b || a.x === undefined || b.x === undefined) continue;
    const px = Math.hypot(a.x - b.x, a.y - b.y);
    if (px > 0) minScale = Math.min(minScale, e.weight / px);
  }
  const hScale = Number.isFinite(minScale) ? minScale : 0;

  function heuristic(id) {
    const a = nodeById[id];
    const b = nodeById[goalId];
    if (!a || !b || a.x === undefined || b.x === undefined) return 0;
    return hScale * Math.hypot(a.x - b.x, a.y - b.y);
  }

  const gScore = {};
  const fScore = {};
  const prev = {};
  for (const id of sortedIds) {
    gScore[id] = Infinity;
    fScore[id] = Infinity;
    prev[id] = null;
  }
  gScore[startId] = 0;
  fScore[startId] = heuristic(startId);

  const openSet = new Set([startId]);
  const closedSet = new Set();

  const openSnapshot = () =>
    [...openSet]
      .sort((a, b) => fScore[a] - fScore[b] || a.localeCompare(b))
      .map((id) => `${id}:f=${fScore[id].toFixed(1)}`);

  const treeEdges = () => {
    const res = [];
    for (const [id, p] of Object.entries(prev)) {
      if (p !== null) res.push(edgeKey(id, p));
    }
    return res;
  };

  const steps = [
    {
      current: startId,
      visited: [],
      frontierLabel: "Open Set (f=g+h)",
      frontier: openSnapshot(),
      distances: { ...gScore },
      activeEdges: [],
      rejectedEdges: [],
      inspectEdge: null,
      description: `Initialize A* (${startId} → ${goalId}): g[${startId}]=0, h[${startId}]=${heuristic(startId).toFixed(1)}.`,
    },
  ];

  while (openSet.size > 0) {
    let u = null;
    let bestF = Infinity;
    for (const id of openSet) {
      if (fScore[id] < bestF || (fScore[id] === bestF && u && id.localeCompare(u) < 0)) {
        bestF = fScore[id];
        u = id;
      }
    }
    if (u === null) break;

    openSet.delete(u);
    closedSet.add(u);

    steps.push({
      current: u,
      visited: [...closedSet],
      frontierLabel: "Open Set (f=g+h)",
      frontier: openSnapshot(),
      distances: { ...gScore },
      activeEdges: treeEdges(),
      rejectedEdges: [],
      inspectEdge: prev[u] ? edgeKey(u, prev[u]) : null,
      description: `Expand ${u} with lowest f=${fScore[u].toFixed(1)} (g=${gScore[u]}, h=${heuristic(u).toFixed(1)}).`,
    });

    if (u === goalId) break;

    for (const nb of adj[u]) {
      if (closedSet.has(nb.to)) continue;
      const tentativeG = gScore[u] + nb.weight;
      if (tentativeG < gScore[nb.to]) {
        const oldG = gScore[nb.to] === Infinity ? "∞" : gScore[nb.to];
        gScore[nb.to] = tentativeG;
        fScore[nb.to] = tentativeG + heuristic(nb.to);
        prev[nb.to] = u;
        openSet.add(nb.to);

        steps.push({
          current: u,
          visited: [...closedSet],
          frontierLabel: "Open Set (f=g+h)",
          frontier: openSnapshot(),
          distances: { ...gScore },
          activeEdges: treeEdges(),
          rejectedEdges: [],
          inspectEdge: nb.key,
          description: `Update ${nb.to} via ${u}–${nb.to}: g ${oldG} → ${tentativeG}, f=${fScore[nb.to].toFixed(1)}.`,
        });
      }
    }
  }

  let pathEdges = treeEdges();
  let totalCost = null;
  let summary = `Target ${goalId} is unreachable from ${startId}.`;
  if (gScore[goalId] !== Infinity) {
    const pathNodes = [];
    const exactEdges = [];
    let cur = goalId;
    while (cur !== null) {
      pathNodes.unshift(cur);
      if (prev[cur] !== null) exactEdges.push(edgeKey(cur, prev[cur]));
      cur = prev[cur];
    }
    pathEdges = exactEdges;
    totalCost = gScore[goalId];
    summary = `A* found optimal path ${startId} → ${goalId}: ${pathNodes.join(" → ")} (dist = ${totalCost}, expanded ${closedSet.size}/${nodes.length} nodes).`;
  }

  steps.push({
    current: goalId,
    visited: [...closedSet],
    frontierLabel: "Open Set (f=g+h)",
    frontier: openSnapshot(),
    distances: { ...gScore },
    activeEdges: pathEdges,
    rejectedEdges: [],
    inspectEdge: null,
    totalCost,
    description: summary,
  });
  return steps;
}