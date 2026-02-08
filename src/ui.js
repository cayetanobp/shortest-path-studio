import { createSvgLayers, clampToViewBox, getSvgPoint, VIEWBOX } from './dom.js';
import { state } from './store.js';
import { createNodeAt, createNodeFromData, clearAllNodes, updateNodePosition } from './nodes.js';
import { createEdge, clearAllEdges, setEdgeDirection, removeEdge } from './edges.js';
import { createOrResetHandles, clearHandles } from './handles.js';
import { SAMPLE_NODE_DATA, SAMPLE_EDGE_DATA } from './sample-data.js';

export function initUI() {
  const graphArea = document.querySelector('.graph-area') || document.body;
  // create svg and layers
  const { svg, nodeLayer, edgeLayer, edgeLabelLayer, routeLine } = createSvgLayers('graph');
  state.svg = svg; state.nodeLayer = nodeLayer; state.edgeLayer = edgeLayer; state.edgeLabelLayer = edgeLabelLayer; state.routeLine = routeLine;

  state.statusLabel = document.getElementById('status') || null;
  state.originLabel = document.getElementById('origin-node') || null;
  state.destinationLabel = document.getElementById('destination-node') || null;
  state.distanceLabel = document.getElementById('distance') || null;

  // Controls container
  const controls = document.createElement('div');
  controls.className = 'graph-controls';

  const addBtn = document.createElement('button');
  addBtn.type = 'button'; addBtn.textContent = 'Añadir nodo';
  addBtn.className = 'btn';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button'; clearBtn.textContent = 'Limpiar nodos';
  clearBtn.className = 'btn';

  const createExampleBtn = document.createElement('button');
  createExampleBtn.type = 'button'; createExampleBtn.textContent = 'Crear ejemplo';
  createExampleBtn.className = 'btn';
  createExampleBtn.setAttribute('tabindex','0');
  createExampleBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); createExampleBtn.click(); } });

  const joinBtn = document.createElement('button');
  joinBtn.type = 'button'; joinBtn.textContent = 'Unir';
  joinBtn.className = 'btn'; joinBtn.setAttribute('aria-pressed', 'false');

  const dirigirBtn = document.createElement('button');
  dirigirBtn.type = 'button'; dirigirBtn.textContent = 'Dirigir';
  dirigirBtn.className = 'btn'; dirigirBtn.setAttribute('aria-pressed', 'false');

  const addHandlesBtn = document.createElement('button');
  addHandlesBtn.type = 'button'; addHandlesBtn.textContent = 'Añadir origen/destino';
  addHandlesBtn.className = 'btn'; addHandlesBtn.setAttribute('tabindex','0');

  controls.appendChild(addBtn); controls.appendChild(clearBtn); controls.appendChild(createExampleBtn);
  controls.appendChild(joinBtn); controls.appendChild(dirigirBtn); controls.appendChild(addHandlesBtn);

  graphArea.insertBefore(controls, svg);

  // expose handlers used by node click events

  function handleJoinClick(id) {
    if (!state.joinMode) return;
    // if first not set, set and highlight
    if (!state.joinFirst) {
      state.joinFirst = id;
      const n = state.nodes.get(id);
      if (n) n.circle.classList.add('node-selected');
      if (state.statusLabel) state.statusLabel.textContent = `Seleccionado ${id}. Elige otro nodo para unir.`;
      return;
    }

    // if clicking same node, don't create a self-edge
    if (state.joinFirst === id) {
      if (state.statusLabel) state.statusLabel.textContent = 'No puedes unir un nodo consigo mismo; elige otro nodo.';
      return;
    }

      // If edge exists, remove it (toggle); otherwise create it
    const key = [state.joinFirst, id].sort().join('-');
    if (state.edges.has(key)) {
      // remove existing edge
      const removed = removeEdge(state.joinFirst, id);
      if (removed) {
        state.statusLabel && (state.statusLabel.textContent = `Desconectados ${state.joinFirst} ↔ ${id}`);
      }
    } else {
      createEdge(state.joinFirst, id);
      state.statusLabel && (state.statusLabel.textContent = `Unidos ${state.joinFirst} ↔ ${id}`);
    }
    const f = state.nodes.get(state.joinFirst);
    f && f.circle && f.circle.classList.remove('node-selected');
    state.joinFirst = null; // keep joinMode enabled for subsequent unions
  }

  function handleDirClick(id) {
    if (!state.dirigirMode) return;
    if (!state.dirigirFirst) {
      state.dirigirFirst = id;
      const n = state.nodes.get(id);
      if (n) n.circle.classList.add('node-selected');
      if (state.statusLabel) state.statusLabel.textContent = `Seleccionado para dirigir ${id}. Elige el nodo destino.`;
      return;
    }

    if (state.dirigirFirst === id) {
      if (state.statusLabel) state.statusLabel.textContent = 'No puedes dirigir un nodo hacia sí mismo; elige otro nodo.';
      return;
    }

    setEdgeDirection(state.dirigirFirst, id);
    const f = state.nodes.get(state.dirigirFirst);
    f && f.circle && f.circle.classList.remove('node-selected');
    state.dirigirFirst = null; // keep dirigirMode enabled
  }

  state.handleJoinClick = handleJoinClick;
  state.handleDirClick = handleDirClick;

  addBtn.addEventListener('click', () => {
    const cx = VIEWBOX.width / 2; const cy = VIEWBOX.height / 2;
    const id = createNodeAt(cx + (Math.random() - 0.5) * 40, cy + (Math.random() - 0.5) * 40);
    const ng = state.nodes.get(id).group; ng && ng.focus && ng.focus();
  });

  clearBtn.addEventListener('click', () => {
    clearAllNodes();
    clearAllEdges();
    clearHandles();
    state.updateRouteVisualization && state.updateRouteVisualization();
  });

  createExampleBtn.addEventListener('click', () => {
    populateExample(SAMPLE_NODE_DATA, SAMPLE_EDGE_DATA);
    if (state.statusLabel) state.statusLabel.textContent = 'Ejemplo cargado (desde datos embebidos)';
  });

  joinBtn.setAttribute('tabindex','0');
  joinBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); joinBtn.click(); } });

  dirigirBtn.setAttribute('tabindex','0');
  dirigirBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); dirigirBtn.click(); } });

  dirigirBtn.addEventListener('click', () => {
    if (!state.dirigirMode && state.joinMode) {
      if (state.statusLabel) state.statusLabel.textContent = 'No se puede activar Dirigir mientras Unir está activo.';
      return;
    }
    state.dirigirMode = !state.dirigirMode;
    dirigirBtn.setAttribute('aria-pressed', String(state.dirigirMode));
    dirigirBtn.classList.toggle('active', state.dirigirMode);
    if (state.statusLabel) state.statusLabel.textContent = state.dirigirMode ? 'Modo dirigir activado' : 'Modo dirigir desactivado';
    if (state.dirigirMode) { state.joinMode = false; joinBtn.classList.remove('active'); joinBtn.setAttribute('aria-pressed','false'); }
    else { if (state.dirigirFirst) { const nf = state.nodes.get(state.dirigirFirst); nf && nf.circle && nf.circle.classList.remove('node-selected'); state.dirigirFirst = null; } }
    if (!state.dirigirMode && state.joinFirst) { const n = state.nodes.get(state.joinFirst); n && n.circle && n.circle.classList.remove('node-selected'); state.joinFirst = null; }
  });

  joinBtn.addEventListener('click', () => {
    if (!state.joinMode && state.dirigirMode) {
      if (state.statusLabel) state.statusLabel.textContent = 'No se puede activar Unir mientras Dirigir está activo.';
      return;
    }
    state.joinMode = !state.joinMode;
    joinBtn.setAttribute('aria-pressed', String(state.joinMode));
    joinBtn.classList.toggle('active', state.joinMode);
    if (state.statusLabel) state.statusLabel.textContent = state.joinMode ? 'Modo unir activado' : 'Modo unir desactivado';
    if (!state.joinMode && state.joinFirst) { const n = state.nodes.get(state.joinFirst); n && n.circle && n.circle.classList.remove('node-selected'); state.joinFirst = null; }
  });

  addHandlesBtn.addEventListener('click', () => {
    if (state.nodes.size < 2) { if (state.statusLabel) state.statusLabel.textContent = 'Se necesitan al menos dos nodos para añadir origen y destino.'; return; }
    const ids = Array.from(state.nodes.keys());
    state.originAnchor = ids[0]; state.destinationAnchor = ids[1];
    createOrResetHandles();
    state.updateRouteVisualization && state.updateRouteVisualization();
    if (state.statusLabel) state.statusLabel.textContent = `Origen: ${state.originAnchor}, Destino: ${state.destinationAnchor}`;
  });

  // pointermove on svg to move active node or active handle
  svg.addEventListener('pointermove', (ev) => {
    if (state.activeNode) {
      // Use rAF to throttle drag updates and avoid flooding layout/paint.
      state.pendingEvent = ev;
      if (!state.pendingEvent.scheduled) {
        state.pendingEvent.scheduled = true;
        requestAnimationFrame(() => {
          const e = state.pendingEvent; state.pendingEvent = null; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); const clamped = clampToViewBox(p.x, p.y);
          const node = state.nodes.get(state.activeNode);
          if (!node) return;
          node.x = clamped.x; node.y = clamped.y; node.group._moved = true; node.moved = true;
          // update position (includes updating text and background rect) and edges
          updateNodePosition(node);
          state.updateEdgesForNode && state.updateEdgesForNode(node.id);
        });
      }
      return;
    }

    if (state.activeHandleType) {
      if (state.activeHandlePointerId && ev.pointerId !== state.activeHandlePointerId) return;
      if (!state.pendingEvent) {
        state.pendingEvent = ev;
        requestAnimationFrame(() => {
          const e = state.pendingEvent; state.pendingEvent = null; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); const clamped = clampToViewBox(p.x, p.y);
          if (state.activeHandleType === 'origin' && state.originHandleEl) { state.originHandleEl.setAttribute('cx', clamped.x); state.originHandleEl.setAttribute('cy', clamped.y); }
          if (state.activeHandleType === 'destination' && state.destinationHandleEl) { state.destinationHandleEl.setAttribute('cx', clamped.x); state.destinationHandleEl.setAttribute('cy', clamped.y); }
        });
      }
    }
  });

  svg.addEventListener('pointerup', (ev) => {
    if (!state.activeNode) return;
    const nodeGroup = state.nodes.get(state.activeNode)?.group;
    try { nodeGroup && nodeGroup.releasePointerCapture && nodeGroup.releasePointerCapture(ev.pointerId); } catch (err) {}
    state.activeNode = null; state.activePointerId = null;
  });
  svg.addEventListener('pointercancel', () => { state.activeNode = null; state.activePointerId = null; });

  // expose helper to populate example data
  function populateExample(nodeData, edgeData) {
    clearAllNodes(); state.nodeCounter = 0; clearAllEdges(); clearHandles();
    Object.entries(nodeData).forEach(([id, pos]) => { createNodeFromData(id, pos.x, pos.y, pos.label ? pos.label.replace(/^Nodo\s*/i, '') : id.slice(1)); });
    state.nodes.forEach((v, k) => { const num = parseInt(k.slice(1), 10) || 0; if (num > state.nodeCounter) state.nodeCounter = num; });
    const processedPairs = new Set();
    edgeData.forEach((edge) => {
      const pair = [edge.from, edge.to].sort().join('-');
      if (processedPairs.has(pair)) return;
      const reverse = edgeData.find((e) => e.from === edge.to && e.to === edge.from);
      if (reverse) {
        const w1 = typeof edge.weight === 'number' ? edge.weight : null; const w2 = typeof reverse.weight === 'number' ? reverse.weight : null;
        const unified = Math.round((((w1 ?? w2 ?? 0) + (w2 ?? w1 ?? 0)) / 2) * 100) / 100;
        createEdge(edge.from, edge.to);
        const key = [edge.from, edge.to].sort().join('-');
        const e = state.edges.get(key);
        if (e) { e.weight = unified; e.label.textContent = e.weight.toFixed(2); }
        processedPairs.add(pair);
      } else {
        createEdge(edge.from, edge.to);
        const key = [edge.from, edge.to].sort().join('-');
        const e = state.edges.get(key);
        if (e) {
          if (typeof edge.weight === 'number') { e.weight = edge.weight; e.label.textContent = e.weight.toFixed(2); }
          e.orient = { from: edge.from, to: edge.to };
          state.updateEdgeVisual && state.updateEdgeVisual(key);
        }
      }
    });
    svg.focus && svg.focus();
    state.updateRouteVisualization && state.updateRouteVisualization();
  }

  return { populateExample };
}
