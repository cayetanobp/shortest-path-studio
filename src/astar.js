import { state } from './store.js';
import { pairKey } from './utils.js';

export const heuristic = (a, b) => {
  const na = state.nodes.get(a);
  const nb = state.nodes.get(b);
  if (!na || !nb) return 0;
  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  return Math.hypot(dx, dy);
};

export function astarPath(startId, targetId) {
  if (!state.nodes.has(startId) || !state.nodes.has(targetId)) return null;
  const openSet = new Set([startId]);
  const cameFrom = {};
  const gScore = {};
  const fScore = {};
  state.nodes.forEach((n, id) => { gScore[id] = Infinity; fScore[id] = Infinity; });
  gScore[startId] = 0;
  fScore[startId] = heuristic(startId, targetId);

  while (openSet.size) {
    let current = null;
    let best = Infinity;
    openSet.forEach((id) => { if (fScore[id] < best) { best = fScore[id]; current = id; } });

    if (current === targetId) {
      const path = [];
      let node = current;
      while (node) {
        path.unshift(node);
        node = cameFrom[node];
      }
      return path;
    }

    openSet.delete(current);

    state.getNeighbors(current).forEach(({ id: neighbor, weight }) => {
      const tentative = gScore[current] + weight;
      if (tentative < gScore[neighbor]) {
        cameFrom[neighbor] = current;
        gScore[neighbor] = tentative;
        fScore[neighbor] = tentative + heuristic(neighbor, targetId);
        openSet.add(neighbor);
      }
    });
  }
  return null;
}

export function highlightRouteEdges(path = []) {
  state.edges.forEach((e) => e.line.classList && e.line.classList.remove('edge-highlight'));
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = pairKey(path[i], path[i + 1]);
    state.edges.get(key)?.line?.classList.add('edge-highlight');
  }
}

export function updateRouteVisualization() {
  if (!state.originAnchor || !state.destinationAnchor) {
    state.routeLine.setAttribute('points', '');
    state.statusLabel && (state.statusLabel.textContent = 'Origen o destino no definidos.');
    state.originLabel && (state.originLabel.textContent = state.originAnchor || '--');
    state.destinationLabel && (state.destinationLabel.textContent = state.destinationAnchor || '--');
    state.distanceLabel && (state.distanceLabel.textContent = '0.00 u');
    state.highlightNodes && state.highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }
  if (state.originAnchor === state.destinationAnchor) {
    state.routeLine.setAttribute('points', '');
    state.statusLabel && (state.statusLabel.textContent = 'Origen y destino deben ser distintos.');
    state.originLabel && (state.originLabel.textContent = state.originAnchor);
    state.destinationLabel && (state.destinationLabel.textContent = state.destinationAnchor);
    state.distanceLabel && (state.distanceLabel.textContent = '0.00 u');
    state.highlightNodes && state.highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }

  const path = astarPath(state.originAnchor, state.destinationAnchor);
  if (!path) {
    state.routeLine.setAttribute('points', '');
    state.statusLabel && (state.statusLabel.textContent = 'No hay una ruta válida entre los nodos seleccionados.');
    state.originLabel && (state.originLabel.textContent = state.originAnchor);
    state.destinationLabel && (state.destinationLabel.textContent = state.destinationAnchor);
    state.distanceLabel && (state.distanceLabel.textContent = '0.00 u');
    state.highlightNodes && state.highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }

  const pointsAttr = path.map((id) => {
    const n = state.nodes.get(id);
    return `${n.x},${n.y}`;
  }).join(' ');
  state.routeLine.setAttribute('points', pointsAttr);

  let total = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    const k = pairKey(path[i], path[i + 1]);
    total += state.edges.get(k)?.weight ?? 0;
  }
  if (state.statusLabel) state.statusLabel.textContent = '';
  state.originLabel && (state.originLabel.textContent = state.originAnchor);
  state.destinationLabel && (state.destinationLabel.textContent = state.destinationAnchor);
  state.distanceLabel && (state.distanceLabel.textContent = `${total.toFixed(2)} u`);
  state.highlightNodes && state.highlightNodes(path);
  highlightRouteEdges(path);
}
