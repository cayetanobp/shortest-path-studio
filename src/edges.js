import { SVG_NS } from './dom.js';
import { state } from './store.js';
import { pairKey } from './utils.js';

export function createEdge(a, b) {
  if (a === b) return;
  const key = pairKey(a, b);
  if (state.edges.has(key)) return;
  const na = state.nodes.get(a);
  const nb = state.nodes.get(b);
  if (!na || !nb) return;

  const line = document.createElementNS(SVG_NS, 'line');
  line.classList.add('edge-line');
  line.setAttribute('x1', na.x);
  line.setAttribute('y1', na.y);
  line.setAttribute('x2', nb.x);
  line.setAttribute('y2', nb.y);
  line.setAttribute('stroke', 'rgba(15,23,42,0.3)');
  line.setAttribute('stroke-width', '2');
  state.edgeLayer.appendChild(line);

  const label = document.createElementNS(SVG_NS, 'text');
  label.classList.add('edge-weight');
  state.edgeLabelLayer.appendChild(label);

  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  const dist = Math.hypot(dx, dy);
  const weight = Math.round(dist * 100) / 100;

  state.edges.set(key, { a, b, line, label, weight, orient: null });
  if (!state.nodeEdges.has(a)) state.nodeEdges.set(a, new Set());
  if (!state.nodeEdges.has(b)) state.nodeEdges.set(b, new Set());
  state.nodeEdges.get(a).add(key);
  state.nodeEdges.get(b).add(key);

  updateEdgeVisual(key);
}

// Remove an existing edge between a and b (if present)
export function removeEdge(a, b) {
  const key = pairKey(a, b);
  const e = state.edges.get(key);
  if (!e) return false;
  try { e.line.remove(); } catch (err) {}
  try { e.label.remove(); } catch (err) {}
  state.edges.delete(key);
  const sa = state.nodeEdges.get(a);
  const sb = state.nodeEdges.get(b);
  sa && sa.delete(key);
  sb && sb.delete(key);
  // cleanup empty sets
  if (sa && sa.size === 0) state.nodeEdges.delete(a);
  if (sb && sb.size === 0) state.nodeEdges.delete(b);
  // update visuals and route
  state.updateRouteVisualization && state.updateRouteVisualization();
  return true;
}

export function setEdgeDirection(from, to) {
  if (from === to) return;
  const key = pairKey(from, to);
  if (!state.edges.has(key)) {
    createEdge(from, to);
  }
  const e = state.edges.get(key);
  if (!e) return;
  if (e.orient && e.orient.from === to && e.orient.to === from) {
    if (state.statusLabel) state.statusLabel.textContent = `No se puede dirigir ${from} → ${to} porque ya está dirigido ${to} → ${from}`;
    return;
  }
  if (e.orient && e.orient.from === from && e.orient.to === to) {
    e.orient = null;
    if (state.statusLabel) state.statusLabel.textContent = `Dirección eliminada entre ${from} y ${to} (ahora bidireccional)`;
  } else {
    e.orient = { from, to };
    if (state.statusLabel) state.statusLabel.textContent = `Dirigido ${from} → ${to}`;
  }
  updateEdgeVisual(key);
  state.updateRouteVisualization && state.updateRouteVisualization();
}

export function getNeighbors(nodeId) {
  const set = state.nodeEdges.get(nodeId);
  if (!set) return [];
  const out = [];
  set.forEach((key) => {
    const e = state.edges.get(key);
    if (!e) return;
    if (!e.orient) {
      const neighbor = e.a === nodeId ? e.b : e.a;
      out.push({ id: neighbor, weight: e.weight });
    } else {
      if (e.orient.from === nodeId) out.push({ id: e.orient.to, weight: e.weight });
    }
  });
  return out;
}

export function updateEdgeVisual(key) {
  const e = state.edges.get(key);
  if (!e) return;
  let na = state.nodes.get(e.a);
  let nb = state.nodes.get(e.b);
  if (e.orient) {
    const nf = state.nodes.get(e.orient.from);
    const nt = state.nodes.get(e.orient.to);
    if (!nf || !nt) return;
    na = nf; nb = nt;
  }
  if (!na || !nb) return;
  e.line.setAttribute('x1', na.x);
  e.line.setAttribute('y1', na.y);
  e.line.setAttribute('x2', nb.x);
  e.line.setAttribute('y2', nb.y);
  e.line.removeAttribute('marker-start');
  e.line.removeAttribute('marker-end');
  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  const dist = Math.hypot(dx, dy);
  e.weight = Math.round(dist * 100) / 100;
  e.label.textContent = e.weight.toFixed(2);
  const midX = (na.x + nb.x) / 2;
  const midY = (na.y + nb.y) / 2;
  e.label.setAttribute('x', midX);
  e.label.setAttribute('y', midY - 8);
  if (e.orient) {
    e.line.setAttribute('marker-end', 'url(#edge-arrow)');
    e.line.classList.add('edge-directed');
  } else {
    e.line.classList.remove('edge-directed');
  }
}

export function updateEdgesForNode(nodeId) {
  const set = state.nodeEdges.get(nodeId);
  if (set) set.forEach((key) => updateEdgeVisual(key));
  updateAnchorsForNode && updateAnchorsForNode(nodeId); // provided by handles
  state.updateRouteVisualization && state.updateRouteVisualization();
}

export function clearAllEdges() {
  state.edges.forEach((val) => { val.line.remove(); val.label.remove(); });
  state.edges.clear();
  state.nodeEdges.clear();
}

// placeholder to be injected by handles module (circular dependency avoided by function reference)
let updateAnchorsForNode = null;
export function setUpdateAnchorsForNode(fn) { updateAnchorsForNode = fn; }
