import {
  buildCSR,
  DisjointSet,
  runAStar,
  runBFS,
  runBellmanFord,
  runConnectedComponents,
  runDFS,
  runDijkstra,
  runKruskal,
  runPrim,
} from "./algorithms.js";

let passed = 0;
function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`FAIL [${msg}]: expected ${b}, got ${a}`);
  passed++;
}

// 1. Disjoint Set Union-by-Height + Path Compression
{
  const ds = new DisjointSet(["0", "1", "2", "3", "4", "5", "6", "7", "8"]);
  for (const [a, b] of [
    ["0", "1"], ["2", "3"], ["4", "5"], ["1", "3"],
    ["5", "6"], ["5", "7"], ["5", "8"], ["3", "5"],
  ]) {
    ds.union(a, b);
  }
  const root0 = ds.find("0");
  assertEqual(ds.find("8"), root0, "All 9 nodes in same equivalence class");
  assertEqual(ds.parent["0"], root0, "Path compression updates parent[0] directly to root");
  assertEqual(ds.union("0", "8"), false, "Union on same set returns false (cycle)");
}

// 2. Prim's & Kruskal's MST (expected Final Cost = 10)
{
  const nodes = ["1", "2", "3", "4", "5", "6"].map((id) => ({ id }));
  const edges = [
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
  ];

  const prim = runPrim(nodes, edges, "1");
  const kruskal = runKruskal(nodes, edges);
  assertEqual(prim[prim.length - 1].totalCost, 10, "Prim MST final cost = 10");
  assertEqual(prim[prim.length - 1].activeEdges.length, 5, "Prim MST has |V|-1 = 5 edges");
  assertEqual(kruskal[kruskal.length - 1].totalCost, 10, "Kruskal MST final cost = 10");
  assertEqual(kruskal[kruskal.length - 1].activeEdges.length, 5, "Kruskal MST has 5 edges");
  assertEqual(kruskal[kruskal.length - 1].rejectedEdges.length > 0, true, "Kruskal rejects cycle edges");

  const csr = buildCSR(nodes, edges);
  assertEqual(csr.vertexArray, [0, 3, 7, 11, 14, 17, 20], "CSR vertex offsets match degrees");
  assertEqual(csr.edgeArray.length, 20, "CSR edge array holds 2*|E| directed entries");

  // Shortest path 1 -> 6 via 1-3(1)-6(6)=7!
  const dijkstra = runDijkstra(nodes, edges, "1", "6");
  assertEqual(dijkstra[dijkstra.length - 1].totalCost, 7, "Dijkstra shortest path 1 -> 6 = 7");

  const bf = runBellmanFord(nodes, edges, "1", "6");
  assertEqual(bf[bf.length - 1].totalCost, 7, "Bellman-Ford shortest path 1 -> 6 = 7");
  assertEqual(
    bf.some((s) => s.description.includes("early stop")),
    true,
    "Bellman-Ford triggers early stopping when converged"
  );
}

// 3. BFS & DFS alphabetical traversal (A-G)
{
  const nodes = ["A", "B", "C", "D", "E", "F", "G"].map((id) => ({ id }));
  const edges = [
    { u: "A", v: "C", weight: 1 },
    { u: "B", v: "C", weight: 1 },
    { u: "B", v: "D", weight: 1 },
    { u: "C", v: "D", weight: 1 },
    { u: "C", v: "E", weight: 1 },
    { u: "C", v: "G", weight: 1 },
    { u: "D", v: "F", weight: 1 },
    { u: "E", v: "F", weight: 1 },
  ];

  const bfs = runBFS(nodes, edges, "A");
  const dfs = runDFS(nodes, edges, "A");
  assertEqual(bfs[bfs.length - 1].visited, ["A", "C", "B", "D", "E", "G", "F"], "BFS(A) matches expected alphabetical order");
  assertEqual(dfs[dfs.length - 1].visited, ["A", "C", "B", "D", "F", "E", "G"], "DFS(A) matches expected alphabetical order");
}

// 4. Connected Components (3 disconnected islands + single connected component)
{
  const nodes = ["A", "B", "C", "D", "E", "F", "G", "H"].map((id) => ({ id }));
  const edges = [
    { u: "A", v: "B", weight: 3 },
    { u: "B", v: "C", weight: 4 },
    { u: "A", v: "C", weight: 5 },
    { u: "D", v: "E", weight: 2 },
    { u: "E", v: "F", weight: 6 },
    { u: "G", v: "H", weight: 1 },
  ];
  const compSteps = runConnectedComponents(nodes, edges);
  const last = compSteps[compSteps.length - 1];
  assertEqual(last.totalCost, 3, "Finds 3 disconnected components");
  assertEqual(last.frontier, ["{A, B, C}", "{D, E, F}", "{G, H}"], "Groups exact equivalence classes");
  assertEqual(last.nodeColors["A"], last.nodeColors["C"], "Same component shares color");
  assertEqual(last.nodeColors["A"] !== last.nodeColors["D"], true, "Different components get distinct colors");
}

// 5. A* Search with admissible scaled-Euclidean heuristic (matches Dijkstra optimality)
{
  const nodes = [
    { id: "1", x: 350, y: 95 },
    { id: "2", x: 170, y: 235 },
    { id: "3", x: 350, y: 235 },
    { id: "4", x: 530, y: 235 },
    { id: "5", x: 455, y: 390 },
    { id: "6", x: 210, y: 390 },
  ];
  const edges = [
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
  ];
  for (const target of ["2", "4", "5", "6"]) {
    const a = runAStar(nodes, edges, "1", target);
    const d = runDijkstra(nodes, edges, "1", target);
    assertEqual(
      a[a.length - 1].totalCost,
      d[d.length - 1].totalCost,
      `A* optimal cost 1 -> ${target} matches Dijkstra`
    );
  }
  const unreachable = runAStar([...nodes, { id: "9", x: 650, y: 80 }], edges, "1", "9");
  assertEqual(unreachable[unreachable.length - 1].totalCost, null, "A* reports unreachable target");
}

const msg = `All ${passed} algorithm assertions passed!`;
if (typeof console !== "undefined") console.log(msg);
else print(msg);
