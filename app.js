import {
  buildCSR,
  edgeKey,
  runAStar,
  runBFS,
  runBellmanFord,
  runConnectedComponents,
  runDFS,
  runDijkstra,
  runKruskal,
  runPrim,
} from "./algorithms.js?v=7";

// ==================== PRESET GRAPHS ====================
const PRESETS = {
  mst_classic: {
    name: "Classic MST Graph (6 Nodes)",
    nodes: [
      { id: "1", x: 350, y: 95 },
      { id: "2", x: 170, y: 235 },
      { id: "3", x: 350, y: 235 },
      { id: "4", x: 530, y: 235 },
      { id: "5", x: 455, y: 390 },
      { id: "6", x: 210, y: 390 },
    ],
    edges: [
      { u: "1", v: "2", weight: 10 },
      { u: "1", v: "3", weight: 1 },
      { u: "1", v: "4", weight: 5 },
      { u: "2", v: "3", weight: 8 },
      { u: "2", v: "5", weight: 1 },
      { u: "2", v: "6", weight: 1 },
      { u: "3", v: "4", weight: 3 },
      { u: "3", v: "6", weight: 6 },
      { u: "4", v: "5", weight: 4 },
      { u: "5", v: "6", weight: 2 },
    ],
  },
  mst_weighted: {
    name: "Weighted Graph (7 Nodes)",
    nodes: [
      { id: "1", x: 250, y: 110 },
      { id: "2", x: 470, y: 110 },
      { id: "3", x: 570, y: 245 },
      { id: "4", x: 470, y: 380 },
      { id: "5", x: 250, y: 380 },
      { id: "6", x: 140, y: 245 },
      { id: "7", x: 360, y: 245 },
    ],
    edges: [
      { u: "1", v: "2", weight: 28 },
      { u: "1", v: "6", weight: 10 },
      { u: "2", v: "3", weight: 16 },
      { u: "2", v: "7", weight: 14 },
      { u: "3", v: "4", weight: 12 },
      { u: "4", v: "5", weight: 22 },
      { u: "4", v: "7", weight: 18 },
      { u: "5", v: "6", weight: 25 },
      { u: "5", v: "7", weight: 24 },
    ],
  },
  traversal_graph: {
    name: "BFS / DFS Graph (A–G)",
    nodes: [
      { id: "A", x: 150, y: 315 },
      { id: "B", x: 225, y: 160 },
      { id: "C", x: 345, y: 250 },
      { id: "D", x: 385, y: 110 },
      { id: "E", x: 475, y: 335 },
      { id: "F", x: 550, y: 190 },
      { id: "G", x: 310, y: 390 },
    ],
    edges: [
      { u: "A", v: "C", weight: 2 },
      { u: "B", v: "C", weight: 4 },
      { u: "B", v: "D", weight: 3 },
      { u: "C", v: "D", weight: 5 },
      { u: "C", v: "E", weight: 6 },
      { u: "C", v: "G", weight: 1 },
      { u: "D", v: "F", weight: 2 },
      { u: "E", v: "F", weight: 3 },
    ],
  },
  islands_graph: {
    name: "Disconnected Islands (3 Components)",
    nodes: [
      { id: "A", x: 140, y: 150 },
      { id: "B", x: 255, y: 120 },
      { id: "C", x: 200, y: 265 },
      { id: "D", x: 400, y: 155 },
      { id: "E", x: 540, y: 140 },
      { id: "F", x: 470, y: 275 },
      { id: "G", x: 300, y: 390 },
      { id: "H", x: 440, y: 390 },
    ],
    edges: [
      { u: "A", v: "B", weight: 3 },
      { u: "B", v: "C", weight: 4 },
      { u: "A", v: "C", weight: 5 },
      { u: "D", v: "E", weight: 2 },
      { u: "E", v: "F", weight: 6 },
      { u: "G", v: "H", weight: 1 },
    ],
  },
};

// ==================== STATE ====================
let nodes = [];
let edges = [];
let steps = [];
let stepIndex = -1;
let timer = null;
let mode = "drag"; // "drag" | "add-node" | "add-edge" | "delete"
let edgeSourceId = null;
let draggingNode = null;

// ==================== DOM ELEMENTS ====================
const svg = document.getElementById("graph-svg");
const algoSelect = document.getElementById("algo-select");
const presetSelect = document.getElementById("preset-select");
const startSelect = document.getElementById("start-select");
const targetWrap = document.getElementById("target-wrap");
const targetSelect = document.getElementById("target-select");
const weightInput = document.getElementById("edge-weight-input");

const btnPlay = document.getElementById("btn-play");
const btnPrev = document.getElementById("btn-prev");
const btnNext = document.getElementById("btn-next");
const btnReset = document.getElementById("btn-reset");
const speedSlider = document.getElementById("speed-slider");
const speedLabel = document.getElementById("speed-label");

const stepBadge = document.getElementById("step-badge");
const stepProgress = document.getElementById("step-progress");
const stepDesc = document.getElementById("step-desc");
const costCard = document.getElementById("cost-card");
const costLabel = document.getElementById("cost-label");
const costValue = document.getElementById("cost-value");
const frontierTitle = document.getElementById("frontier-title");
const frontierList = document.getElementById("frontier-list");
const csrVertices = document.getElementById("csr-vertices");
const csrVertexArr = document.getElementById("csr-vertex-arr");
const csrEdgeArr = document.getElementById("csr-edge-arr");
const modeButtons = document.querySelectorAll("[data-mode]");

// ==================== HELPERS ====================
function clonePreset(key) {
  const p = PRESETS[key];
  nodes = p.nodes.map((n) => ({ ...n }));
  edges = p.edges.map((e) => ({ ...e }));
  stopPlayback();
  steps = [];
  stepIndex = -1;
  edgeSourceId = null;
  syncSelectors();
  renderAll();
}

function generateRandomGraph() {
  const count = 7;
  const cx = 360, cy = 245, r = 155;
  nodes = [];
  edges = [];
  const used = new Set();

  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    const jitter = (Math.random() - 0.5) * 32;
    nodes.push({
      id: String.fromCharCode(65 + i),
      x: Math.round(cx + (r + jitter) * Math.cos(angle)),
      y: Math.round(cy + (r + jitter) * Math.sin(angle)),
    });
  }
  // Guarantee connectivity via a random spanning tree first
  for (let i = 1; i < count; i++) {
    const j = Math.floor(Math.random() * i);
    const u = nodes[i].id, v = nodes[j].id;
    used.add(edgeKey(u, v));
    edges.push({ u, v, weight: Math.floor(Math.random() * 14) + 1 });
  }
  // Add 4 extra cross edges
  for (let tries = 0; tries < 30 && edges.length < count + 4; tries++) {
    const a = nodes[Math.floor(Math.random() * count)].id;
    const b = nodes[Math.floor(Math.random() * count)].id;
    if (a === b) continue;
    const k = edgeKey(a, b);
    if (!used.has(k)) {
      used.add(k);
      edges.push({ u: a, v: b, weight: Math.floor(Math.random() * 15) + 1 });
    }
  }
  stopPlayback();
  steps = [];
  stepIndex = -1;
  edgeSourceId = null;
  syncSelectors();
  renderAll();
}

function nextNodeId() {
  const existing = new Set(nodes.map((n) => n.id));
  const useLetters = nodes.some((n) => /^[A-Z]$/.test(n.id));
  if (useLetters) {
    for (let i = 0; i < 26; i++) {
      const ch = String.fromCharCode(65 + i);
      if (!existing.has(ch)) return ch;
    }
  }
  for (let i = 1; i <= 99; i++) {
    if (!existing.has(String(i))) return String(i);
  }
  return `N${nodes.length + 1}`;
}

function syncSelectors() {
  const sorted = nodes.map((n) => n.id).sort((a, b) => a.localeCompare(b));
  const prevStart = startSelect.value;
  const prevTarget = targetSelect.value;

  startSelect.replaceChildren();
  targetSelect.replaceChildren();

  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "All nodes";
  targetSelect.appendChild(noneOpt);

  for (const id of sorted) {
    const o1 = document.createElement("option");
    o1.value = id;
    o1.textContent = id;
    startSelect.appendChild(o1);

    const o2 = document.createElement("option");
    o2.value = id;
    o2.textContent = id;
    targetSelect.appendChild(o2);
  }

  if (sorted.includes(prevStart)) startSelect.value = prevStart;
  else if (sorted.length) startSelect.value = sorted[0];

  if (sorted.includes(prevTarget)) targetSelect.value = prevTarget;
  else if (sorted.length > 1) targetSelect.value = sorted[sorted.length - 1];

  targetWrap.classList.toggle(
    "hidden",
    !["dijkstra", "bellman-ford", "astar"].includes(algoSelect.value)
  );
}

function computeSteps() {
  const algo = algoSelect.value;
  const startId = startSelect.value;
  const targetId = targetSelect.value || null;
  if (!nodes.length) return [];
  if (algo === "bfs") return runBFS(nodes, edges, startId);
  if (algo === "dfs") return runDFS(nodes, edges, startId);
  if (algo === "prim") return runPrim(nodes, edges, startId);
  if (algo === "kruskal") return runKruskal(nodes, edges);
  if (algo === "dijkstra") return runDijkstra(nodes, edges, startId, targetId);
  if (algo === "bellman-ford") return runBellmanFord(nodes, edges, startId, targetId);
  if (algo === "astar") return runAStar(nodes, edges, startId, targetId);
  if (algo === "components") return runConnectedComponents(nodes, edges);
  return [];
}

function stopPlayback() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  btnPlay.textContent = "▶ Play";
}

function stepDelayMs() {
  return Math.round(900 / Number(speedSlider.value));
}

function startPlayback() {
  if (!steps.length || stepIndex >= steps.length - 1) {
    steps = computeSteps();
    stepIndex = 0;
    renderAll();
  }
  if (!steps.length) return;
  btnPlay.textContent = "⏸ Pause";
  timer = setInterval(() => {
    if (stepIndex < steps.length - 1) {
      stepIndex++;
      renderAll();
    } else {
      stopPlayback();
    }
  }, stepDelayMs());
}

// ==================== RENDERING ====================
function renderCSR() {
  const { vertices, vertexArray, edgeArray } = buildCSR(nodes, edges);
  csrVertices.textContent = `[ ${vertices.join(", ")} ]`;
  csrVertexArr.textContent = `[ ${vertexArray.join(", ")} ]`;
  csrEdgeArr.textContent = `[ ${edgeArray.join(", ")} ]`;
}

function renderInspector() {
  const st = stepIndex >= 0 && stepIndex < steps.length ? steps[stepIndex] : null;
  if (!st) {
    stepBadge.textContent = "Ready";
    if (stepProgress) stepProgress.style.width = "0%";
    stepDesc.textContent = "Press Play (Space) or Step (→) to visualize.";
    costCard.classList.add("hidden");
    frontierTitle.textContent = "State";
    frontierList.replaceChildren();
    const span = document.createElement("span");
    span.className = "text-xs text-slate-500 italic";
    span.textContent = "Waiting to run...";
    frontierList.appendChild(span);
    return;
  }

  stepBadge.textContent = `${stepIndex + 1} / ${steps.length}`;
  if (stepProgress) {
    stepProgress.style.width = `${Math.round(((stepIndex + 1) / steps.length) * 100)}%`;
  }
  stepDesc.textContent = st.description;

  if (typeof st.totalCost === "number") {
    costCard.classList.remove("hidden");
    costLabel.textContent =
      algoSelect.value === "components"
        ? "Components Found"
        : ["dijkstra", "bellman-ford", "astar"].includes(algoSelect.value)
          ? "Shortest Distance"
          : "MST Total Cost";
    costValue.textContent = st.totalCost;
  } else {
    costCard.classList.add("hidden");
  }

  frontierTitle.textContent = st.frontierLabel || "State";
  frontierList.replaceChildren();
  const items = st.frontier || [];
  if (!items.length) {
    const span = document.createElement("span");
    span.className = "text-xs text-slate-500 italic";
    span.textContent = "(empty)";
    frontierList.appendChild(span);
  } else {
    for (const val of items) {
      const pill = document.createElement("span");
      pill.className =
        "px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono text-xs text-sky-300";
      pill.textContent = val;
      frontierList.appendChild(pill);
    }
  }
}

function renderGraph() {
  const NS = "http://www.w3.org/2000/svg";
  svg.replaceChildren();

  // Soft SVG glow filters:
  // - glow-emerald uses userSpaceOnUse so perfectly vertical/horizontal <line> elements (0px bbox width/height) never clip.
  // - glow-amber uses objectBoundingBox because <circle r="22"> lives inside a translated <g> centered at local (0, 0).
  const defs = document.createElementNS(NS, "defs");
  defs.innerHTML = `
    <filter id="glow-emerald" filterUnits="userSpaceOnUse" x="-20" y="-20" width="760" height="520">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="glow-amber" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="4" result="blur" />
      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  `;
  svg.appendChild(defs);

  const st = stepIndex >= 0 && stepIndex < steps.length ? steps[stepIndex] : null;
  const visitedSet = new Set(st?.visited || []);
  const activeEdgeSet = new Set(st?.activeEdges || []);
  const rejectedEdgeSet = new Set(st?.rejectedEdges || []);
  const inspectEdge = st?.inspectEdge || null;
  const currentNode = st?.current || null;
  const distances = st?.distances || null;
  const nodeColors = st?.nodeColors || null;

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));

  // Draw edges first
  for (const e of edges) {
    const a = nodeById[e.u];
    const b = nodeById[e.v];
    if (!a || !b) continue;
    const key = edgeKey(e.u, e.v);

    const g = document.createElementNS(NS, "g");
    if (mode === "delete") g.style.cursor = "pointer";
    g.addEventListener("click", (ev) => {
      if (mode !== "delete") return;
      ev.stopPropagation();
      edges = edges.filter((item) => edgeKey(item.u, item.v) !== key);
      stopPlayback();
      steps = [];
      stepIndex = -1;
      renderAll();
    });

    const isInspect = key === inspectEdge;
    const isActive = activeEdgeSet.has(key);
    const isRejected = rejectedEdgeSet.has(key);

    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", a.x);
    line.setAttribute("y1", a.y);
    line.setAttribute("x2", b.x);
    line.setAttribute("y2", b.y);
    line.setAttribute(
      "stroke",
      isInspect ? "#fbbf24" : isActive ? "#34d399" : isRejected ? "#fb7185" : "#334155"
    );
    line.setAttribute("stroke-width", isInspect || isActive ? "3.5" : "2");
    if (isActive && !isInspect) line.setAttribute("filter", "url(#glow-emerald)");
    if (isRejected) line.setAttribute("stroke-dasharray", "6 5");
    if (isInspect) line.setAttribute("stroke-dasharray", "8 4");
    g.appendChild(line);

    // Weight pill at midpoint
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const pill = document.createElementNS(NS, "rect");
    pill.setAttribute("x", mx - 13);
    pill.setAttribute("y", my - 10);
    pill.setAttribute("width", 26);
    pill.setAttribute("height", 20);
    pill.setAttribute("rx", 6);
    pill.setAttribute("fill", isActive ? "#064e3b" : isRejected ? "#4c0519" : "#0f172a");
    pill.setAttribute(
      "stroke",
      isInspect ? "#fbbf24" : isActive ? "#34d399" : isRejected ? "#fb7185" : "#334155"
    );
    pill.setAttribute("stroke-width", "1.2");

    const wTxt = document.createElementNS(NS, "text");
    wTxt.setAttribute("x", mx);
    wTxt.setAttribute("y", my + 4);
    wTxt.setAttribute("text-anchor", "middle");
    wTxt.setAttribute("fill", isInspect ? "#fde68a" : isActive ? "#a7f3d0" : "#cbd5e1");
    wTxt.setAttribute("font-size", "11");
    wTxt.setAttribute("font-weight", "600");
    wTxt.setAttribute("font-family", "ui-monospace, monospace");
    wTxt.textContent = e.weight;

    g.append(pill, wTxt);
    svg.appendChild(g);
  }

  // Draw nodes on top
  for (const n of nodes) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `translate(${n.x}, ${n.y})`);
    g.style.cursor = mode === "drag" ? "grab" : "pointer";

    const isCurrent = n.id === currentNode;
    const isVisited = visitedSet.has(n.id);
    const isEdgeSrc = n.id === edgeSourceId;
    const customColor = nodeColors ? nodeColors[n.id] : null;

    const circle = document.createElementNS(NS, "circle");
    circle.setAttribute("r", "22");
    circle.setAttribute(
      "fill",
      isEdgeSrc
        ? "#a855f7"
        : customColor
          ? customColor
          : isCurrent
            ? "#f59e0b"
            : isVisited
              ? "#0ea5e9"
              : "#0f172a"
    );
    circle.setAttribute(
      "stroke",
      isCurrent ? "#fef3c7" : isEdgeSrc ? "#e9d5ff" : customColor ? "#f8fafc" : isVisited ? "#7dd3fc" : "#475569"
    );
    circle.setAttribute("stroke-width", isCurrent || isEdgeSrc ? "3" : "2");
    if (isCurrent) circle.setAttribute("filter", "url(#glow-amber)");

    const label = document.createElementNS(NS, "text");
    label.setAttribute("y", "5");
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", isCurrent || isVisited || isEdgeSrc || customColor ? "#020617" : "#f1f5f9");
    label.setAttribute("font-size", "14");
    label.setAttribute("font-weight", "700");
    label.setAttribute("font-family", "system-ui, sans-serif");
    label.textContent = n.id;

    g.append(circle, label);

    // Distance tag above node during Dijkstra
    if (distances && distances[n.id] !== undefined) {
      const dStr = distances[n.id] === Infinity ? "∞" : String(distances[n.id]);
      const dTag = document.createElementNS(NS, "text");
      dTag.setAttribute("y", "-28");
      dTag.setAttribute("text-anchor", "middle");
      dTag.setAttribute("fill", "#38bdf8");
      dTag.setAttribute("font-size", "11");
      dTag.setAttribute("font-weight", "600");
      dTag.setAttribute("font-family", "ui-monospace, monospace");
      dTag.textContent = `d=${dStr}`;
      g.appendChild(dTag);
    }

    // Interactions
    g.addEventListener("mousedown", (ev) => {
      if (mode !== "drag") return;
      ev.stopPropagation();
      draggingNode = n;
    });

    g.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (mode === "delete") {
        nodes = nodes.filter((item) => item.id !== n.id);
        edges = edges.filter((e) => e.u !== n.id && e.v !== n.id);
        stopPlayback();
        steps = [];
        stepIndex = -1;
        syncSelectors();
        renderAll();
      } else if (mode === "add-edge") {
        if (!edgeSourceId) {
          edgeSourceId = n.id;
          renderGraph();
        } else if (edgeSourceId === n.id) {
          edgeSourceId = null;
          renderGraph();
        } else {
          const w = Math.max(1, parseInt(weightInput.value, 10) || 1);
          const key = edgeKey(edgeSourceId, n.id);
          const existing = edges.find((e) => edgeKey(e.u, e.v) === key);
          if (existing) existing.weight = w;
          else edges.push({ u: edgeSourceId, v: n.id, weight: w });
          edgeSourceId = null;
          stopPlayback();
          steps = [];
          stepIndex = -1;
          renderAll();
        }
      }
    });

    svg.appendChild(g);
  }
}

function renderAll() {
  renderGraph();
  renderInspector();
  renderCSR();
}

// ==================== CANVAS POINTER EVENTS ====================
function svgCoords(ev) {
  const rect = svg.getBoundingClientRect();
  return {
    x: Math.round(((ev.clientX - rect.left) / rect.width) * 720),
    y: Math.round(((ev.clientY - rect.top) / rect.height) * 480),
  };
}

svg.addEventListener("mousemove", (ev) => {
  if (!draggingNode) return;
  const pt = svgCoords(ev);
  draggingNode.x = Math.max(30, Math.min(690, pt.x));
  draggingNode.y = Math.max(35, Math.min(445, pt.y));
  renderGraph();
});
window.addEventListener("mouseup", () => {
  draggingNode = null;
});

svg.addEventListener("click", (ev) => {
  if (mode !== "add-node") return;
  const pt = svgCoords(ev);
  nodes.push({
    id: nextNodeId(),
    x: Math.max(30, Math.min(690, pt.x)),
    y: Math.max(35, Math.min(445, pt.y)),
  });
  stopPlayback();
  steps = [];
  stepIndex = -1;
  syncSelectors();
  renderAll();
});

// ==================== CONTROLS WIRING ====================
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    edgeSourceId = null;
    modeButtons.forEach((b) => {
      const active = b.dataset.mode === mode;
      const isDel = b.dataset.mode === "delete";
      b.className = active
        ? isDel
          ? "px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-pointer transition"
          : "px-2.5 py-1 rounded-lg text-xs font-medium bg-sky-500/20 text-sky-300 border border-sky-500/40 cursor-pointer transition"
        : "px-2.5 py-1 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/5 border border-transparent cursor-pointer transition";
    });
    renderGraph();
  });
});

// Keyboard shortcuts: Space (Play/Pause), Left/Right arrows (Step), R (Reset)
window.addEventListener("keydown", (ev) => {
  if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
  if (ev.code === "Space") {
    ev.preventDefault();
    btnPlay.click();
  } else if (ev.key === "ArrowRight") {
    ev.preventDefault();
    btnNext.click();
  } else if (ev.key === "ArrowLeft") {
    ev.preventDefault();
    btnPrev.click();
  } else if (ev.key.toLowerCase() === "r") {
    btnReset.click();
  }
});

presetSelect.addEventListener("change", () => {
  if (presetSelect.value === "random") generateRandomGraph();
  else clonePreset(presetSelect.value);
});

document.getElementById("btn-random").addEventListener("click", () => {
  presetSelect.value = "random";
  generateRandomGraph();
});

algoSelect.addEventListener("change", () => {
  stopPlayback();
  steps = [];
  stepIndex = -1;
  syncSelectors();
  renderAll();
});

startSelect.addEventListener("change", () => {
  stopPlayback();
  steps = [];
  stepIndex = -1;
  renderAll();
});

targetSelect.addEventListener("change", () => {
  stopPlayback();
  steps = [];
  stepIndex = -1;
  renderAll();
});

btnPlay.addEventListener("click", () => {
  if (timer) stopPlayback();
  else startPlayback();
});

btnNext.addEventListener("click", () => {
  stopPlayback();
  if (!steps.length) steps = computeSteps();
  if (stepIndex < steps.length - 1) {
    stepIndex++;
    renderAll();
  }
});

btnPrev.addEventListener("click", () => {
  stopPlayback();
  if (stepIndex > 0) {
    stepIndex--;
    renderAll();
  }
});

btnReset.addEventListener("click", () => {
  stopPlayback();
  steps = [];
  stepIndex = -1;
  renderAll();
});

speedSlider.addEventListener("input", () => {
  speedLabel.textContent = `${speedSlider.value}x`;
  if (timer) {
    stopPlayback();
    startPlayback();
  }
});

// Boot with default preset graph
clonePreset("mst_classic");
