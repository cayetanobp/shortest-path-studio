Refactored modular graph playground

This folder contains a modularized implementation of the original `graph.js`.

Structure
- `dom.js`: SVG helpers and layer creation
- `store.js`: shared mutable state used across modules
- `nodes.js`: node creation, movement and highlighting
- `edges.js`: edge creation, direction handling and visuals
- `handles.js`: origin/destination handles
- `astar.js`: pathfinding and route visualization (A*)
- `ui.js`: UI controls, event wiring and sample import
- `main.js`: bootstrap that wires modules together

Notes
- The original `graph.js` has been preserved as `graph.legacy.js` in the same directory for reference.
- The page still loads `graph.js` as a module; `graph.js` is now a small bootstrap that imports `src/main.js`.
- Cross-module references are intentionally wired in `src/main.js` to avoid circular import issues.

Development
- To modify behavior, edit the relevant module in `src/`.
- Keep changes small and well-scoped for easier maintenance and review.
