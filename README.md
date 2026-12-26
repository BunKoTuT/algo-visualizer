# Graph & MST Algorithm Visualizer

[![CI](https://github.com/BunKoTuT/algo-visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/BunKoTuT/algo-visualizer/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-10b981?style=flat)](https://bunkotut.github.io/algo-visualizer/)

An interactive, browser-based graph & Minimum Spanning Tree algorithm visualizer built with **vanilla JavaScript (ES Modules)**, **SVG**, and **Tailwind CSS** — zero build step, deployed live on **GitHub Pages**.

🌍 **Live Website:** https://bunkotut.github.io/algo-visualizer/

## Features
- **8 Classic Graph Algorithms** with step-by-step animation & time-travel controls (`Play / Pause`, `⏮ Step Back`, `⏭ Step Forward`, speed slider):
  - **BFS** — Breadth-First Search with live `Queue` state
  - **DFS** — Depth-First Search with live `Call Stack` state & backtracking
  - **Prim's MST** — Greedy incremental spanning tree with live total cost
  - **Kruskal's MST** — Powered by a custom **Disjoint Set (Union-by-Height + Path Compression)** with cycle rejection highlights and live `parent[]` array
  - **Dijkstra's Shortest Path** — Live distance relaxation badges (`d=...`) and exact shortest-path highlight
  - **Bellman-Ford Shortest Path** — Edge-by-edge relaxation passes with early-stopping detection
  - **A\* Search** — Uses an admissible scaled-Euclidean heuristic (`f = g + h`) guaranteed to find optimal paths on any custom graph
  - **Connected Components** — Groups disconnected subgraphs via `DisjointSet` with color-coded islands
- **Live CSR Inspector:** Automatically converts the current graph into **Compressed Sparse Row (`Vertex Array` + `Edge Array`)** as you edit nodes or edges
- **Interactive Graph Editor:** Drag nodes, click to add nodes, connect weighted edges, delete elements, or generate random connected weighted graphs

## Algorithms & Complexities

| Algorithm | Data Structure | Time Complexity |
|---|---|---|
| **BFS / DFS** | Queue / Stack | `O(V + E)` |
| **Disjoint Set (`Find` / `Union`)** | Union-by-Height + Path Compression | `O(log V)` (`O(α(V))` amortized) |
| **Prim's MST** | Min-Heap / Adjacency List | `O((V + E) log V)` |
| **Kruskal's MST** | Sorted Edges + Disjoint Set | `O(E log E)` |
| **Dijkstra** | Min-Priority Queue | `O((V + E) log V)` |
| **Bellman-Ford** | Edge List Relaxation (`\|V\| - 1` passes) | `O(V · E)` |
| **A\* Search** | Open Set Priority (`f = g + h`) | `O((V + E) log V)` |
| **Connected Components** | Disjoint Set (`Union-Find`) | `O((V + E) · α(V))` |

## Run Locally

```bash
git clone https://github.com/BunKoTuT/algo-visualizer.git
cd algo-visualizer
python3 -m http.server 8080
# Open http://127.0.0.1:8080
```

## Run Tests

```bash
node test_algorithms.mjs
```
