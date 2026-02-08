/* Minimal interactive canvas for node placement and dragging
   - Adds a control button to add nodes (unconnected)
   - Nodes can be created multiple times and moved with the mouse
   - No edges, no origin/destination handling (we'll add those later)
*/

const SVG_NS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('graph');
svg.innerHTML = '';
svg.setAttribute('viewBox', '0 0 420 360');

// defs for arrow marker used by directed edges
const defs = document.createElementNS(SVG_NS, 'defs');
const arrowHead = document.createElementNS(SVG_NS, 'marker');
arrowHead.setAttribute('id', 'edge-arrow');
arrowHead.setAttribute('viewBox', '0 0 6 6');
arrowHead.setAttribute('markerUnits', 'userSpaceOnUse');
arrowHead.setAttribute('markerWidth', '15');
arrowHead.setAttribute('markerHeight', '15');
arrowHead.setAttribute('refX', '6');
arrowHead.setAttribute('refY', '3');
arrowHead.setAttribute('orient', 'auto');
const arrowPath = document.createElementNS(SVG_NS, 'path');
arrowPath.setAttribute('d', 'M0,0 L6,3 L0,6 Z');
arrowPath.setAttribute('fill', 'rgba(71, 85, 105, 0.9)');
arrowHead.appendChild(arrowPath);
defs.appendChild(arrowHead);
svg.appendChild(defs);

// Simple viewbox clamp
const VIEWBOX = { minX: 0, minY: 0, width: 420, height: 360 };
const clampToViewBox = (x, y) => ({
  x: Math.max(VIEWBOX.minX, Math.min(VIEWBOX.width, x)),
  y: Math.max(VIEWBOX.minY, Math.min(VIEWBOX.height, y)),
});

// Convert a mouse/touch event to SVG-local coordinates
const getSvgPoint = (event) => {
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(svg.getScreenCTM().inverse());
};

// Find the nearest node id to a given point {x,y}
const findNearestNode = ({ x, y }) => {
  let closest = null;
  let minDist = Infinity;
  nodes.forEach((n, id) => {
    const dx = n.x - x;
    const dy = n.y - y;
    const d = dx * dx + dy * dy;
    if (d < minDist) {
      minDist = d;
      closest = id;
    }
  });
  console.debug && console.debug('findNearestNode', { x, y, closest });
  return closest;
};

// Controls container (inserted above SVG)
const graphArea = document.querySelector('.graph-area') || document.body;
const controls = document.createElement('div');
controls.className = 'graph-controls';
controls.style.marginBottom = '0.5rem';

const addBtn = document.createElement('button');
addBtn.type = 'button';
addBtn.textContent = 'Añadir nodo';
addBtn.style.padding = '0.4rem 0.75rem';
addBtn.style.borderRadius = '6px';
addBtn.style.border = '1px solid rgba(15,23,42,0.06)';
addBtn.style.background = 'white';
addBtn.style.cursor = 'pointer';

const clearBtn = document.createElement('button');
clearBtn.type = 'button';
clearBtn.textContent = 'Limpiar nodos';
clearBtn.style.marginLeft = '0.5rem';
clearBtn.style.padding = '0.4rem 0.6rem';
clearBtn.style.borderRadius = '6px';
clearBtn.style.border = '1px solid rgba(15,23,42,0.06)';
clearBtn.style.background = 'white';
clearBtn.style.cursor = 'pointer';

controls.appendChild(addBtn);
controls.appendChild(clearBtn);

// Button to auto-load a sample graph from `graph-no-modify.js`
const createExampleBtn = document.createElement('button');
createExampleBtn.type = 'button';
createExampleBtn.textContent = 'Crear ejemplo';
createExampleBtn.style.marginLeft = '0.5rem';
createExampleBtn.style.padding = '0.4rem 0.6rem';
createExampleBtn.style.borderRadius = '6px';
createExampleBtn.style.border = '1px solid rgba(15,23,42,0.06)';
createExampleBtn.style.cursor = 'pointer';
controls.appendChild(createExampleBtn);
createExampleBtn.setAttribute('tabindex','0');
createExampleBtn.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); createExampleBtn.click(); }
});

// Toggle button to create connections between nodes
const joinBtn = document.createElement('button');
joinBtn.type = 'button';
joinBtn.textContent = 'Unir';
joinBtn.style.marginLeft = '0.5rem';
joinBtn.style.padding = '0.4rem 0.6rem';
joinBtn.style.borderRadius = '6px';
joinBtn.style.border = '1px solid rgba(15,23,42,0.06)';
// Do not set inline background so CSS .active can control visual state
joinBtn.style.cursor = 'pointer';
joinBtn.setAttribute('aria-pressed', 'false');
controls.appendChild(joinBtn);

// Toggle button to create directed edges (dirigir)
const dirigirBtn = document.createElement('button');
dirigirBtn.type = 'button';
dirigirBtn.textContent = 'Dirigir';
dirigirBtn.style.marginLeft = '0.5rem';
dirigirBtn.style.padding = '0.4rem 0.6rem';
dirigirBtn.style.borderRadius = '6px';
dirigirBtn.style.border = '1px solid rgba(15,23,42,0.06)';
dirigirBtn.style.cursor = 'pointer';
dirigirBtn.setAttribute('aria-pressed', 'false');
controls.appendChild(dirigirBtn);

// Button to add origin and destination handles (anchor to N1 and N2)
const addHandlesBtn = document.createElement('button');
addHandlesBtn.type = 'button';
addHandlesBtn.textContent = 'Añadir origen/destino';
addHandlesBtn.style.marginLeft = '0.5rem';
addHandlesBtn.style.padding = '0.4rem 0.6rem';
addHandlesBtn.style.borderRadius = '6px';
addHandlesBtn.style.border = '1px solid rgba(15,23,42,0.06)';
addHandlesBtn.style.cursor = 'pointer';
addHandlesBtn.setAttribute('tabindex','0');
controls.appendChild(addHandlesBtn);

// allow keyboard toggling for join
joinBtn.setAttribute('tabindex','0');
joinBtn.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    joinBtn.click();
  }
});

// dirigir button keyboard toggle
dirigirBtn.setAttribute('tabindex','0');
dirigirBtn.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    dirigirBtn.click();
  }
});

// ensure join and dirigir are mutually exclusive
let dirigirMode = false;
let dirigirFirst = null;

dirigirBtn.addEventListener('click', () => {
  // Prevent enabling Dirigir while Unir is active
  if (!dirigirMode && typeof joinMode !== 'undefined' && joinMode) {
    if (statusLabel) statusLabel.textContent = 'No se puede activar Dirigir mientras Unir está activo.';
    return;
  }
  dirigirMode = !dirigirMode;
  dirigirBtn.setAttribute('aria-pressed', String(dirigirMode));
  dirigirBtn.classList.toggle('active', dirigirMode);
  console.debug && console.debug('Dirigir mode toggled', dirigirMode);
  if (statusLabel) statusLabel.textContent = dirigirMode ? 'Modo dirigir activado' : 'Modo dirigir desactivado';
  if (dirigirMode) {
    // when enabling dirigir we ensure join mode is off (redundant but safe)
    joinMode = false; joinBtn.classList.remove('active'); joinBtn.setAttribute('aria-pressed','false');
  } else {
    if (dirigirFirst) { const nf = nodes.get(dirigirFirst); nf && nf.circle && nf.circle.classList.remove('node-selected'); dirigirFirst = null; }
  }
  // clear any selection from join mode
  if (!dirigirMode && joinFirst) { const n = nodes.get(joinFirst); n && n.circle && n.circle.classList.remove('node-selected'); joinFirst = null; }
});

graphArea.insertBefore(controls, svg);

// status label (optional - may not exist in all pages)
const statusLabel = document.getElementById('status') || null
const originLabel = document.getElementById('origin-node') || null;
const destinationLabel = document.getElementById('destination-node') || null;
const distanceLabel = document.getElementById('distance') || null;

// add handles button logic
addHandlesBtn.addEventListener('click', () => {
  // require at least two nodes
  if (nodes.size < 2) {
    if (statusLabel) statusLabel.textContent = 'Se necesitan al menos dos nodos para añadir origen y destino.';
    return;
  }
  // pick first two nodes present in the canvas (safe even if IDs are not N1/N2)
  const ids = Array.from(nodes.keys());
  originAnchor = ids[0];
  destinationAnchor = ids[1];
  createOrResetHandles();
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
  if (statusLabel) statusLabel.textContent = `Origen: ${originAnchor}, Destino: ${destinationAnchor}`;
});

// Layer for nodes
const nodeLayer = document.createElementNS(SVG_NS, 'g');
nodeLayer.classList.add('nodes');
svg.appendChild(nodeLayer);

// Layer for edges (lines) and labels
const edgeLayer = document.createElementNS(SVG_NS, 'g');
edgeLayer.classList.add('edges');
svg.insertBefore(edgeLayer, nodeLayer); // draw edges beneath nodes

const edgeLabelLayer = document.createElementNS(SVG_NS, 'g');
edgeLabelLayer.classList.add('edge-labels');
svg.appendChild(edgeLabelLayer);

// Route polyline (drawn on top of edges but beneath nodes)
const routeLine = document.createElementNS(SVG_NS, 'polyline');
routeLine.classList.add('route-line');
routeLine.setAttribute('fill', 'none');
routeLine.setAttribute('stroke', 'rgba(59,130,246,0.9)');
routeLine.setAttribute('stroke-width', '4');
routeLine.setAttribute('stroke-linecap', 'round');
routeLine.setAttribute('stroke-linejoin', 'round');
svg.insertBefore(routeLine, nodeLayer);

// wire create example button — use embedded sample data (no external fetch)
createExampleBtn.addEventListener('click', () => {
  populateExample(SAMPLE_NODE_DATA, SAMPLE_EDGE_DATA);
  if (statusLabel) statusLabel.textContent = 'Ejemplo cargado (desde datos embebidos)';
});



// Edges storage: key is sorted pair 'A-B'
const edges = new Map(); // pairKey -> {a,b,line,label,weight}
const nodeEdges = new Map(); // nodeId -> Set(pairKey)
const SNAP_RADIUS = 28; // maximum distance to snap a dragged handle to a node (SVG units)

// Embedded example data (copied from graph-no-modify.js) — used by "Crear ejemplo"
const SAMPLE_NODE_DATA = {
  N1: { x: 40, y: 50, label: 'Nodo 1' },
  N2: { x: 120, y: 60, label: 'Nodo 2' },
  N3: { x: 200, y: 50, label: 'Nodo 3' },
  N4: { x: 80, y: 140, label: 'Nodo 4' },
  N5: { x: 170, y: 140, label: 'Nodo 5' },
  N6: { x: 260, y: 140, label: 'Nodo 6' },
  N7: { x: 40, y: 220, label: 'Nodo 7' },
  N8: { x: 140, y: 230, label: 'Nodo 8' },
  N9: { x: 260, y: 220, label: 'Nodo 9' },
  N10: { x: 110, y: 300, label: 'Nodo 10' },
  N11: { x: 200, y: 300, label: 'Nodo 11' },
  N12: { x: 300, y: 320, label: 'Nodo 12' },
  N13: { x: 340, y: 60, label: 'Nodo 13' },
  N14: { x: 360, y: 140, label: 'Nodo 14' },
  N15: { x: 360, y: 220, label: 'Nodo 15' },
  N16: { x: 60, y: 320, label: 'Nodo 16' },
  N17: { x: 220, y: 20, label: 'Nodo 17' },
};

const SAMPLE_EDGE_DATA = [
  { from: 'N1', to: 'N2' },
  { from: 'N2', to: 'N3' },
  { from: 'N2', to: 'N4' },
  { from: 'N1', to: 'N4' },
  { from: 'N2', to: 'N5' },
  { from: 'N3', to: 'N6' },
  { from: 'N4', to: 'N5' },
  { from: 'N5', to: 'N6' },
  { from: 'N5', to: 'N8' },
  { from: 'N6', to: 'N9' },
  { from: 'N6', to: 'N11' },
  { from: 'N7', to: 'N4' },
  { from: 'N7', to: 'N8' },
  { from: 'N8', to: 'N5' },
  { from: 'N8', to: 'N10' },
  { from: 'N8', to: 'N9' },
  { from: 'N9', to: 'N12' },
  { from: 'N10', to: 'N11' },
  { from: 'N11', to: 'N12' },
  { from: 'N4', to: 'N7' },
  // extra connections among the 17-node graph
  { from: 'N3', to: 'N13' },
  { from: 'N3', to: 'N17' },
  { from: 'N6', to: 'N13' },
  { from: 'N6', to: 'N14' },
  { from: 'N14', to: 'N15' },
  { from: 'N15', to: 'N11' },
  { from: 'N9', to: 'N15' },
  { from: 'N16', to: 'N10' },
  { from: 'N16', to: 'N7' },
];


let nodeCounter = 0;
const nodes = new Map(); // id -> {id, x, y, group, circle, text, rect}
let activeNode = null;
let activePointerId = null;

function createNodeAt(x, y) {
  nodeCounter += 1;
  const id = `N${nodeCounter}`;
  const gx = document.createElementNS(SVG_NS, 'g');
  gx.classList.add('node-item');
  gx.dataset.id = id;

  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.classList.add('node');
  circle.setAttribute('r', 12);
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  circle.setAttribute('fill', '#ffffff');
  circle.setAttribute('stroke', 'rgba(15,23,42,0.3)');
  circle.setAttribute('stroke-width', '1.5');

  const labelGroup = document.createElementNS(SVG_NS, 'g');
  labelGroup.classList.add('node-label-group');

  const text = document.createElementNS(SVG_NS, 'text');
  text.classList.add('node-label');
  text.setAttribute('x', x);
  text.setAttribute('y', y - 14);
  text.setAttribute('text-anchor', 'middle');
  text.textContent = String(nodeCounter);

  labelGroup.appendChild(text);
  gx.appendChild(circle);
  gx.appendChild(labelGroup);

  nodeLayer.appendChild(gx);

  // measure and add rect behind text
  try {
    const bbox = text.getBBox();
    const paddingX = 8;
    const paddingY = 6;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', bbox.x - paddingX / 2);
    rect.setAttribute('y', bbox.y - paddingY / 2);
    rect.setAttribute('width', bbox.width + paddingX);
    rect.setAttribute('height', bbox.height + paddingY);
    rect.setAttribute('rx', '5');
    rect.setAttribute('fill', 'rgba(255,255,255,0.9)');
    rect.setAttribute('stroke', 'rgba(15,23,42,0.06)');
    rect.setAttribute('stroke-width', '1');
    rect.setAttribute('pointer-events', 'none');
    labelGroup.insertBefore(rect, text);
  } catch (err) {
    // ignore; text may not be rendered yet in some browsers
  }

  // store
  nodes.set(id, { id, x, y, group: gx, circle, text });

  // pointer handling
  gx.style.touchAction = 'none';
  gx.setAttribute('tabindex', '0');
  // track small drag vs click
  gx._down = null;
  gx._moved = false;
  gx.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    activeNode = id;
    activePointerId = ev.pointerId;
    gx._down = { x: ev.clientX, y: ev.clientY };
    gx._moved = false;
    gx.setPointerCapture(ev.pointerId);
  });

  // Use pointerup only for tap detection to avoid duplicate click/pointer events
  gx.addEventListener('pointerup', (ev) => {
    // if node wasn't moved, treat as a tap
    if (!gx._moved) {
      // prefer dirigir mode if active, otherwise unir
      if (typeof dirigirMode !== 'undefined' && dirigirMode) {
        handleDirClick(id);
      } else {
        handleJoinClick(id);
      }
    }
    gx._moved = false;
    try { gx.releasePointerCapture && gx.releasePointerCapture(ev.pointerId); } catch (err) {}
  });

  gx.addEventListener('keydown', (ev) => {
    // small keyboard move for accessibility
    const step = ev.shiftKey ? 10 : 2;
    let n = nodes.get(id);
    if (!n) return;
    if (ev.key === 'ArrowUp') { n.y = clampToViewBox(n.x, n.y - step).y; }
    else if (ev.key === 'ArrowDown') { n.y = clampToViewBox(n.x, n.y + step).y; }
    else if (ev.key === 'ArrowLeft') { n.x = clampToViewBox(n.x - step, n.y).x; }
    else if (ev.key === 'ArrowRight') { n.x = clampToViewBox(n.x + step, n.y).x; }
    else return;
    updateNodePosition(n);
    n.group._moved = true;
    n.moved = true;
    updateEdgesForNode(n.id);
    ev.preventDefault();
  });

  return id;
}

// Create a node using a specific id/label (used when importing examples)
function createNodeFromData(id, x, y, labelText) {
  // ensure nodeCounter keeps increasing and doesn't collide
  const num = parseInt(id.slice(1), 10) || 0;
  nodeCounter = Math.max(nodeCounter, num);

  const gx = document.createElementNS(SVG_NS, 'g');
  gx.classList.add('node-item');
  gx.dataset.id = id;

  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.classList.add('node');
  circle.setAttribute('r', 12);
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  circle.setAttribute('fill', '#ffffff');
  circle.setAttribute('stroke', 'rgba(15,23,42,0.3)');
  circle.setAttribute('stroke-width', '1.5');

  const labelGroup = document.createElementNS(SVG_NS, 'g');
  labelGroup.classList.add('node-label-group');

  const text = document.createElementNS(SVG_NS, 'text');
  text.classList.add('node-label');
  text.setAttribute('x', x);
  text.setAttribute('y', y - 14);
  text.setAttribute('text-anchor', 'middle');
  text.textContent = labelText ?? id.slice(1);

  labelGroup.appendChild(text);
  gx.appendChild(circle);
  gx.appendChild(labelGroup);
  nodeLayer.appendChild(gx);

  // measure and add rect behind text
  try {
    const bbox = text.getBBox();
    const paddingX = 8;
    const paddingY = 6;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', bbox.x - paddingX / 2);
    rect.setAttribute('y', bbox.y - paddingY / 2);
    rect.setAttribute('width', bbox.width + paddingX);
    rect.setAttribute('height', bbox.height + paddingY);
    rect.setAttribute('rx', '5');
    rect.setAttribute('fill', 'rgba(255,255,255,0.9)');
    rect.setAttribute('stroke', 'rgba(15,23,42,0.06)');
    rect.setAttribute('stroke-width', '1');
    rect.setAttribute('pointer-events', 'none');
    labelGroup.insertBefore(rect, text);
  } catch (err) {
    // ignore
  }

  // store
  nodes.set(id, { id, x, y, group: gx, circle, text });

  // pointer handling (same as createNodeAt)
  gx.style.touchAction = 'none';
  gx.setAttribute('tabindex', '0');
  gx._down = null;
  gx._moved = false;
  gx.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    activeNode = id;
    activePointerId = ev.pointerId;
    gx._down = { x: ev.clientX, y: ev.clientY };
    gx._moved = false;
    gx.setPointerCapture(ev.pointerId);
  });

  gx.addEventListener('pointerup', (ev) => {
    if (!gx._moved) {
      if (typeof dirigirMode !== 'undefined' && dirigirMode) {
        handleDirClick(id);
      } else {
        handleJoinClick(id);
      }
    }
    gx._moved = false;
    try { gx.releasePointerCapture && gx.releasePointerCapture(ev.pointerId); } catch (err) {}
  });

  gx.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 10 : 2;
    let n = nodes.get(id);
    if (!n) return;
    if (ev.key === 'ArrowUp') { n.y = clampToViewBox(n.x, n.y - step).y; }
    else if (ev.key === 'ArrowDown') { n.y = clampToViewBox(n.x, n.y + step).y; }
    else if (ev.key === 'ArrowLeft') { n.x = clampToViewBox(n.x - step, n.y).x; }
    else if (ev.key === 'ArrowRight') { n.x = clampToViewBox(n.x + step, n.y).x; }
    else return;
    updateNodePosition(n);
    n.group._moved = true;
    n.moved = true;
    updateEdgesForNode(n.id);
    ev.preventDefault();
  });

  return id;
}

function updateNodePosition(node) {
  const { id, x, y, circle, text, group } = node;
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  if (text) {
    text.setAttribute('x', x);
    text.setAttribute('y', y - 14);
    // update rect if present
    const labelGroup = text.parentNode;
    const rect = labelGroup.querySelector('rect');
    if (rect) {
      try {
        const bbox = text.getBBox();
        rect.setAttribute('x', bbox.x - 8 / 2);
        rect.setAttribute('y', bbox.y - 6 / 2);
        rect.setAttribute('width', bbox.width + 8);
        rect.setAttribute('height', bbox.height + 6);
      } catch (err) {
        // ignore
      }
    }
  }
  // ensure edges connected to this node are updated
  updateEdgesForNode(id);
}

// pointermove on svg to move active node or active handle
let pendingEvent = null;
svg.addEventListener('pointermove', (ev) => {
  // moving a node
  if (activeNode) {
    pendingEvent = ev;
    if (!pendingEvent.scheduled) {
      pendingEvent.scheduled = true;
      requestAnimationFrame(() => {
        const e = pendingEvent;
        pendingEvent = null;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const clamped = clampToViewBox(p.x, p.y);
        const node = nodes.get(activeNode);
        if (!node) return;
        node.x = clamped.x;
        node.y = clamped.y;
        node.group._moved = true;
        node.moved = true;
        updateNodePosition(node);
        // live update connected edges and weights
        updateEdgesForNode(node.id);
      });
    }
    return;
  }

  // moving a handle
  if (activeHandleType) {
    // only respond to pointer with the right id
    if (activeHandlePointerId && ev.pointerId !== activeHandlePointerId) return;
    // throttle with RAF
    if (!pendingEvent) {
      pendingEvent = ev;
      requestAnimationFrame(() => {
        const e = pendingEvent;
        pendingEvent = null;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const clamped = clampToViewBox(p.x, p.y);
        if (activeHandleType === 'origin' && originHandleEl) {
          originHandleEl.setAttribute('cx', clamped.x);
          originHandleEl.setAttribute('cy', clamped.y);
        }
        if (activeHandleType === 'destination' && destinationHandleEl) {
          destinationHandleEl.setAttribute('cx', clamped.x);
          destinationHandleEl.setAttribute('cy', clamped.y);
        }
      });
    }
  }
});

svg.addEventListener('pointerup', (ev) => {
  if (!activeNode) return;
  const nodeGroup = nodes.get(activeNode)?.group;
  try {
    nodeGroup && nodeGroup.releasePointerCapture && nodeGroup.releasePointerCapture(ev.pointerId);
  } catch (err) {}
  activeNode = null;
  activePointerId = null;
});
svg.addEventListener('pointercancel', (ev) => { activeNode = null; activePointerId = null; });

// buttons
addBtn.addEventListener('click', () => {
  // add at center
  const cx = VIEWBOX.width / 2;
  const cy = VIEWBOX.height / 2;
  const id = createNodeAt(cx + (Math.random() - 0.5) * 40, cy + (Math.random() - 0.5) * 40);
  // focus newly created node for keyboard accessibility
  const ng = nodes.get(id).group;
  ng && ng.focus && ng.focus();
});

clearBtn.addEventListener('click', () => {
  nodes.forEach((n) => {
    n.group.remove();
  });
  nodes.clear();
  nodeCounter = 0;
  // remove edges too
  clearAllEdges();
  // remove origin/dest handles if present
  clearHandles();
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
});

// initial empty canvas
svg.setAttribute('aria-label', 'Lienzo de nodos - añade nodos con el botón');
console.info('Nodo playground listo: pulsa "Añadir nodo" para crear nodos movibles');

// Join mode: toggle with button; click two nodes to create an undirected edge (weight=distance)
let joinMode = false;
let joinFirst = null;

// Origin/destination handles
let originHandleEl = null;
let destinationHandleEl = null;
let originAnchor = null; // node id anchored
let destinationAnchor = null;
let activeHandleType = null; // 'origin' | 'destination' when dragging
let activeHandlePointerId = null;

joinBtn.addEventListener('click', () => {
  // Prevent enabling Unir while Dirigir is active
  if (!joinMode && typeof dirigirMode !== 'undefined' && dirigirMode) {
    if (statusLabel) statusLabel.textContent = 'No se puede activar Unir mientras Dirigir está activo.';
    return;
  }
  joinMode = !joinMode;
  joinBtn.setAttribute('aria-pressed', String(joinMode));
  joinBtn.classList.toggle('active', joinMode);
  console.debug && console.debug('Join mode toggled', joinMode);
  // show status if present
  if (statusLabel) statusLabel.textContent = joinMode ? 'Modo unir activado' : 'Modo unir desactivado';
  // clear selection if toggled off
  if (!joinMode && joinFirst) {
    const n = nodes.get(joinFirst);
    n && n.circle && n.circle.classList.remove('node-selected');
    joinFirst = null;
  }
});

function handleJoinClick(id) {
  console.debug && console.debug('handleJoinClick', id, joinMode, joinFirst);
  if (!joinMode) return;
  // if first not set, set and highlight
  if (!joinFirst) {
    joinFirst = id;
    const n = nodes.get(id);
    if (n) n.circle.classList.add('node-selected');
    if (statusLabel) statusLabel.textContent = `Seleccionado ${id}. Elige otro nodo para unir.`;
    return;
  }

  // if clicking same node, don't create a self-edge: keep selection and show message
  if (joinFirst === id) {
    if (statusLabel) statusLabel.textContent = 'No puedes unir un nodo consigo mismo; elige otro nodo.';
    return;
  }

  // If edge exists, remove it (toggle); otherwise create it
  const key = pairKey(joinFirst, id);
  if (edges.has(key)) {
    const removed = removeEdge(joinFirst, id);
    if (removed) {
      statusLabel && (statusLabel.textContent = `Desconectados ${joinFirst} ↔ ${id}`);
    }
  } else {
    createEdge(joinFirst, id);
    statusLabel && (statusLabel.textContent = `Unidos ${joinFirst} ↔ ${id}`);
  }
  const f = nodes.get(joinFirst);
  f && f.circle && f.circle.classList.remove('node-selected');
  joinFirst = null; // keep joinMode enabled for subsequent unions
}

function handleDirClick(id) {
  console.debug && console.debug('handleDirClick', id, dirigirMode, dirigirFirst);
  if (!dirigirMode) return;
  if (!dirigirFirst) {
    dirigirFirst = id;
    const n = nodes.get(id);
    if (n) n.circle.classList.add('node-selected');
    if (statusLabel) statusLabel.textContent = `Seleccionado para dirigir ${id}. Elige el nodo destino.`;
    return;
  }

  // prevent self-direction
  if (dirigirFirst === id) {
    if (statusLabel) statusLabel.textContent = 'No puedes dirigir un nodo hacia sí mismo; elige otro nodo.';
    return;
  }

  // attempt to set direction from dirigirFirst -> id
  setEdgeDirection(dirigirFirst, id);
  const f = nodes.get(dirigirFirst);
  f && f.circle && f.circle.classList.remove('node-selected');
  dirigirFirst = null; // keep dirigirMode enabled
}

function pairKey(a, b) {
  return [a, b].sort().join('-');
}

function createEdge(a, b) {
  if (a === b) return;
  const key = pairKey(a, b);
  if (edges.has(key)) return; // already exists
  const na = nodes.get(a);
  const nb = nodes.get(b);
  if (!na || !nb) return;

  const line = document.createElementNS(SVG_NS, 'line');
  line.classList.add('edge-line');
  line.setAttribute('x1', na.x);
  line.setAttribute('y1', na.y);
  line.setAttribute('x2', nb.x);
  line.setAttribute('y2', nb.y);
  line.setAttribute('stroke', 'rgba(15,23,42,0.3)');
  line.setAttribute('stroke-width', '2');
  edgeLayer.appendChild(line);

  const label = document.createElementNS(SVG_NS, 'text');
  label.classList.add('edge-weight');
  edgeLabelLayer.appendChild(label);

  // compute weight (distance)
  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  const dist = Math.hypot(dx, dy);
  const weight = Math.round(dist * 100) / 100;

  // orient: null for undirected, or { from, to }
  edges.set(key, { a, b, line, label, weight, orient: null });
  // register for both nodes
  if (!nodeEdges.has(a)) nodeEdges.set(a, new Set());
  if (!nodeEdges.has(b)) nodeEdges.set(b, new Set());
  nodeEdges.get(a).add(key);
  nodeEdges.get(b).add(key);

  updateEdgeVisual(key);
}

// Remove an existing edge between a and b (if present)
function removeEdge(a, b) {
  const key = pairKey(a, b);
  const e = edges.get(key);
  if (!e) return false;
  try { e.line.remove(); } catch (err) {}
  try { e.label.remove(); } catch (err) {}
  edges.delete(key);
  const sa = nodeEdges.get(a);
  const sb = nodeEdges.get(b);
  sa && sa.delete(key);
  sb && sb.delete(key);
  if (sa && sa.size === 0) nodeEdges.delete(a);
  if (sb && sb.size === 0) nodeEdges.delete(b);
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
  return true;
}

function setEdgeDirection(from, to) {
  if (from === to) return;
  const key = pairKey(from, to);
  if (!edges.has(key)) {
    // create edge then set orientation
    createEdge(from, to);
  }
  const e = edges.get(key);
  if (!e) return;
  // If currently directed opposite, prevent reversing
  if (e.orient && e.orient.from === to && e.orient.to === from) {
    if (statusLabel) statusLabel.textContent = `No se puede dirigir ${from} → ${to} porque ya está dirigido ${to} → ${from}`;
    return;
  }
  // Toggle: if already directed from->to, unset (becomes bidirectional)
  if (e.orient && e.orient.from === from && e.orient.to === to) {
    e.orient = null;
    if (statusLabel) statusLabel.textContent = `Dirección eliminada entre ${from} y ${to} (ahora bidireccional)`;
  } else {
    e.orient = { from, to };
    if (statusLabel) statusLabel.textContent = `Dirigido ${from} → ${to}`;
  }
  updateEdgeVisual(key);
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
}

// Adjust getNeighbors to account for directed edges
function getNeighbors(nodeId) {
  const set = nodeEdges.get(nodeId);
  if (!set) return [];
  const out = [];
  set.forEach((key) => {
    const e = edges.get(key);
    if (!e) return;
    // If undirected, both ways allowed
    if (!e.orient) {
      const neighbor = e.a === nodeId ? e.b : e.a;
      out.push({ id: neighbor, weight: e.weight });
    } else {
      // directed: only allow travel in the directed direction
      if (e.orient.from === nodeId) {
        out.push({ id: e.orient.to, weight: e.weight });
      }
    }
  });
  return out;
}

function updateEdgeVisual(key) {
  const e = edges.get(key);
  if (!e) return;
  // If edge is oriented, draw the line from orient.from -> orient.to so marker-end points correctly
  let na = nodes.get(e.a);
  let nb = nodes.get(e.b);
  if (e.orient) {
    const nf = nodes.get(e.orient.from);
    const nt = nodes.get(e.orient.to);
    if (!nf || !nt) return;
    na = nf; nb = nt;
  }
  if (!na || !nb) return;
  e.line.setAttribute('x1', na.x);
  e.line.setAttribute('y1', na.y);
  e.line.setAttribute('x2', nb.x);
  e.line.setAttribute('y2', nb.y);
  // clear previous markers
  e.line.removeAttribute('marker-start');
  e.line.removeAttribute('marker-end');
  // recompute weight
  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  const dist = Math.hypot(dx, dy);
  e.weight = Math.round(dist * 100) / 100;
  e.label.textContent = e.weight.toFixed(2);
  // place label at midpoint slightly offset
  const midX = (na.x + nb.x) / 2;
  const midY = (na.y + nb.y) / 2;
  e.label.setAttribute('x', midX);
  e.label.setAttribute('y', midY - 8);
  // show direction marker if edge is oriented
  if (e.orient) {
    // since we draw the line from orient.from -> orient.to, marker-end is the to-end
    e.line.setAttribute('marker-end', 'url(#edge-arrow)');
    e.line.classList.add('edge-directed');
  } else {
    e.line.classList.remove('edge-directed');
  }
}

// Populate workspace with example graph data (NODE_DATA, EDGE_DATA) fetched from graph-no-modify.js
async function populateExampleFromSource(sourceUrl = 'graph-no-modify.js') {
  try {
    const res = await fetch(sourceUrl);
    if (!res.ok) throw new Error(`Failed to fetch ${sourceUrl}: ${res.statusText}`);
    const text = await res.text();
    const nodeMatch = text.match(/const\s+NODE_DATA\s*=\s*(\{[\s\S]*?\});/m);
    const edgeMatch = text.match(/const\s+EDGE_DATA\s*=\s*(\[[\s\S]*?\]);/m);
    if (!nodeMatch || !edgeMatch) throw new Error('Could not parse NODE_DATA or EDGE_DATA from source');
    const nodeObj = (new Function(`return ${nodeMatch[1]}`))();
    const edgeArr = (new Function(`return ${edgeMatch[1]}`))();
    populateExample(nodeObj, edgeArr);
    if (statusLabel) statusLabel.textContent = 'Ejemplo importado correctamente.';
  } catch (err) {
    console.error('populateExampleFromSource error', err);
    if (statusLabel) statusLabel.textContent = `Error al importar ejemplo: ${err.message}`;
  }
}

function populateExample(nodeData, edgeData) {
  // clear existing
  nodes.forEach((n) => n.group.remove());
  nodes.clear();
  nodeCounter = 0;
  clearAllEdges();
  clearHandles();

  // create nodes (preserve order and ids)
  Object.entries(nodeData).forEach(([id, pos]) => {
    createNodeFromData(id, pos.x, pos.y, pos.label ? pos.label.replace(/^Nodo\s*/i, '') : id.slice(1));
  });

  // set nodeCounter to max id present
  nodes.forEach((v, k) => {
    const num = parseInt(k.slice(1), 10) || 0; if (num > nodeCounter) nodeCounter = num;
  });

  // create edges — preserve directionality from example and unify bidirectional weights
  const processedPairs = new Set();
  edgeData.forEach((edge) => {
    const pair = pairKey(edge.from, edge.to);
    if (processedPairs.has(pair)) return;

    // detect reverse edge in data
    const reverse = edgeData.find((e) => e.from === edge.to && e.to === edge.from);
    if (reverse) {
      // unify weights (average if both present)
      const w1 = typeof edge.weight === 'number' ? edge.weight : null;
      const w2 = typeof reverse.weight === 'number' ? reverse.weight : null;
      const unified = Math.round((( (w1 ?? w2 ?? 0) + (w2 ?? w1 ?? 0) ) / 2) * 100) / 100;
      createEdge(edge.from, edge.to);
      const key = pairKey(edge.from, edge.to);
      const e = edges.get(key);
      if (e) {
        e.weight = unified;
        e.label.textContent = e.weight.toFixed(2);
        updateEdgeVisual(key);
      }
      processedPairs.add(pair);
    } else {
      // single directed edge in example
      createEdge(edge.from, edge.to);
      const key = pairKey(edge.from, edge.to);
      const e = edges.get(key);
      if (e) {
        if (typeof edge.weight === 'number') {
          e.weight = edge.weight;
          e.label.textContent = e.weight.toFixed(2);
        }
        // mark orientation from 'from' -> 'to'
        e.orient = { from: edge.from, to: edge.to };
        updateEdgeVisual(key);
      }
    }
  });

  // focus on canvas
  svg.focus && svg.focus();
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
}

function updateEdgesForNode(nodeId) {
  const set = nodeEdges.get(nodeId);
  if (set) {
    set.forEach((key) => updateEdgeVisual(key));
  }
  // also update handles anchored to this node (if any)
  updateAnchorsForNode(nodeId);
  // keep route visualization up to date when nodes/edges move
  if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
}

// clear edges helper
function clearAllEdges() {
  edges.forEach((val, key) => {
    val.line.remove();
    val.label.remove();
  });
  edges.clear();
  nodeEdges.clear();
}

// Create A* helpers and route visualization helpers
// Heuristic (Euclidean distance in SVG units)
const heuristic = (a, b) => {
  const na = nodes.get(a);
  const nb = nodes.get(b);
  if (!na || !nb) return 0;
  const dx = na.x - nb.x;
  const dy = na.y - nb.y;
  return Math.hypot(dx, dy);
};

function astarPath(startId, targetId) {
  if (!nodes.has(startId) || !nodes.has(targetId)) return null;
  const openSet = new Set([startId]);
  const cameFrom = {};
  const gScore = {};
  const fScore = {};
  nodes.forEach((n, id) => {
    gScore[id] = Infinity;
    fScore[id] = Infinity;
  });
  gScore[startId] = 0;
  fScore[startId] = heuristic(startId, targetId);

  while (openSet.size) {
    let current = null;
    let best = Infinity;
    openSet.forEach((id) => {
      if (fScore[id] < best) {
        best = fScore[id];
        current = id;
      }
    });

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

    getNeighbors(current).forEach(({ id: neighbor, weight }) => {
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

function highlightNodes(path = []) {
  nodes.forEach((n) => n.circle.classList.remove('node-start', 'node-destination', 'node-path'));
  if (!path || !path.length) return;
  nodes.get(path[0])?.circle?.classList.add('node-start');
  nodes.get(path[path.length - 1])?.circle?.classList.add('node-destination');
  path.forEach((id) => nodes.get(id)?.circle?.classList.add('node-path'));
}

function highlightRouteEdges(path = []) {
  edges.forEach((e) => e.line.classList && e.line.classList.remove('edge-highlight'));
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = pairKey(path[i], path[i + 1]);
    edges.get(key)?.line?.classList.add('edge-highlight');
  }
}

function updateRouteVisualization() {
  console.debug && console.debug('updateRouteVisualization', { originAnchor, destinationAnchor, edges: edges.size });
  if (!originAnchor || !destinationAnchor) {
    routeLine.setAttribute('points', '');
    statusLabel && (statusLabel.textContent = 'Origen o destino no definidos.');
    originLabel && (originLabel.textContent = originAnchor || '--');
    destinationLabel && (destinationLabel.textContent = destinationAnchor || '--');
    distanceLabel && (distanceLabel.textContent = '0.00 u');
    highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }
  if (originAnchor === destinationAnchor) {
    routeLine.setAttribute('points', '');
    statusLabel && (statusLabel.textContent = 'Origen y destino deben ser distintos.');
    originLabel && (originLabel.textContent = originAnchor);
    destinationLabel && (destinationLabel.textContent = destinationAnchor);
    distanceLabel && (distanceLabel.textContent = '0.00 u');
    highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }

  const path = astarPath(originAnchor, destinationAnchor);
  if (!path) {
    routeLine.setAttribute('points', '');
    statusLabel && (statusLabel.textContent = 'No hay una ruta válida entre los nodos seleccionados.');
    originLabel && (originLabel.textContent = originAnchor);
    destinationLabel && (destinationLabel.textContent = destinationAnchor);
    distanceLabel && (distanceLabel.textContent = '0.00 u');
    highlightNodes([]);
    highlightRouteEdges([]);
    return;
  }

  const pointsAttr = path.map((id) => {
    const n = nodes.get(id);
    return `${n.x},${n.y}`;
  }).join(' ');
  routeLine.setAttribute('points', pointsAttr);

  // total weight
  let total = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    const k = pairKey(path[i], path[i + 1]);
    total += edges.get(k)?.weight ?? 0;
  }
  // Keep distance displayed in the side panel; remove the verbose route status message
  if (statusLabel) statusLabel.textContent = '';
  // Update UI labels
  originLabel && (originLabel.textContent = originAnchor);
  destinationLabel && (destinationLabel.textContent = destinationAnchor);
  distanceLabel && (distanceLabel.textContent = `${total.toFixed(2)} u`);
  highlightNodes(path);
  highlightRouteEdges(path);
}

// Create or reset origin/destination handles anchored to originAnchor/destinationAnchor
function createOrResetHandles() {
  // Ensure we have anchors (fallback to first two nodes)
  const ids = Array.from(nodes.keys());
  if (ids.length < 2) return;
  if (!originAnchor) originAnchor = ids[0];
  if (!destinationAnchor) destinationAnchor = ids[1];

  const na = nodes.get(originAnchor);
  const nb = nodes.get(destinationAnchor);
  if (!na || !nb) return;

  console.debug && console.debug('createOrResetHandles anchors:', originAnchor, destinationAnchor, 'nodes:', Array.from(nodes.keys()));

  if (!originHandleEl) {
    originHandleEl = document.createElementNS(SVG_NS, 'circle');
    originHandleEl.classList.add('handle', 'handle-origin');
    originHandleEl.setAttribute('r', 14);
    originHandleEl.setAttribute('tabindex', '0');
    originHandleEl.setAttribute('role', 'button');
    originHandleEl.setAttribute('aria-label', 'Origen');
    // ensure visible styling even if CSS hasn't loaded
    originHandleEl.setAttribute('stroke', '#0ea5e9');
    originHandleEl.setAttribute('stroke-width', '2');
    originHandleEl.setAttribute('fill', 'rgba(14,165,233,0.12)');
    svg.appendChild(originHandleEl);

    originHandleEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      activeHandleType = 'origin';
      activeHandlePointerId = ev.pointerId;
      originHandleEl.setPointerCapture && originHandleEl.setPointerCapture(ev.pointerId);
      originHandleEl.classList.add('dragging');
    });

    originHandleEl.addEventListener('pointerup', (ev) => {
      if (!activeHandleType) return;
      const p = getSvgPoint(ev);
      const nearest = findNearestNode(p);
      // only snap if nearest is reasonably close
      if (nearest) {
        const nn = nodes.get(nearest);
        const dx = nn.x - p.x;
        const dy = nn.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= SNAP_RADIUS) {
          // If dropped on the node currently used by destination, swap anchors
          if (nearest === destinationAnchor) {
            const prevOrigin = originAnchor;
            originAnchor = destinationAnchor;
            destinationAnchor = prevOrigin;
            if (statusLabel) statusLabel.textContent = `Origen y destino intercambiados: ${originAnchor} ↔ ${destinationAnchor}`;
            console.debug && console.debug('handles swapped', originAnchor, destinationAnchor);
          } else {
            originAnchor = nearest;
            if (statusLabel) statusLabel.textContent = `Origen anclado en ${originAnchor}`;
          }
        } else {
          if (statusLabel) statusLabel.textContent = 'Origen no anclado — vuelve al nodo anterior.';
        }
      }
      // always snap handle back to the anchored node's exact position
      const na = nodes.get(originAnchor);
      if (na) {
        originHandleEl.setAttribute('cx', na.x);
        originHandleEl.setAttribute('cy', na.y);
        console.debug && console.debug('origin snapped to', originAnchor, na.x, na.y);
      }
      // ensure the other handle follows if anchors swapped
      if (destinationHandleEl) {
        const nb = nodes.get(destinationAnchor);
        if (nb) {
          destinationHandleEl.setAttribute('cx', nb.x);
          destinationHandleEl.setAttribute('cy', nb.y);
        }
      }
      originHandleEl.classList.remove('dragging');
      activeHandleType = null;
      try { originHandleEl.releasePointerCapture && originHandleEl.releasePointerCapture(ev.pointerId); } catch (err) {}
      if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
    });
  }

  if (!destinationHandleEl) {
    destinationHandleEl = document.createElementNS(SVG_NS, 'circle');
    destinationHandleEl.classList.add('handle', 'handle-destination');
    destinationHandleEl.setAttribute('r', 14);
    destinationHandleEl.setAttribute('tabindex', '0');
    destinationHandleEl.setAttribute('role', 'button');
    destinationHandleEl.setAttribute('aria-label', 'Destino');
    svg.appendChild(destinationHandleEl);

    destinationHandleEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      activeHandleType = 'destination';
      activeHandlePointerId = ev.pointerId;
      destinationHandleEl.setPointerCapture && destinationHandleEl.setPointerCapture(ev.pointerId);
      destinationHandleEl.classList.add('dragging');
    });

    destinationHandleEl.addEventListener('pointerup', (ev) => {
      if (!activeHandleType) return;
      const p = getSvgPoint(ev);
      const nearest = findNearestNode(p);
      if (nearest) {
        const nn = nodes.get(nearest);
        const dx = nn.x - p.x;
        const dy = nn.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= SNAP_RADIUS) {
          // If dropped on the node currently used by origin, swap anchors
          if (nearest === originAnchor) {
            const prevDest = destinationAnchor;
            destinationAnchor = originAnchor;
            originAnchor = prevDest;
            if (statusLabel) statusLabel.textContent = `Origen y destino intercambiados: ${originAnchor} ↔ ${destinationAnchor}`;
            console.debug && console.debug('handles swapped', originAnchor, destinationAnchor);
          } else {
            destinationAnchor = nearest;
            if (statusLabel) statusLabel.textContent = `Destino anclado en ${destinationAnchor}`;
          }
        } else {
          if (statusLabel) statusLabel.textContent = 'Destino no anclado — vuelve al nodo anterior.';
        }
      }
      const nb = nodes.get(destinationAnchor);
      if (nb) {
        destinationHandleEl.setAttribute('cx', nb.x);
        destinationHandleEl.setAttribute('cy', nb.y);
        console.debug && console.debug('destination snapped to', destinationAnchor, nb.x, nb.y);
      }
      // ensure origin handle follows if anchors swapped
      if (originHandleEl) {
        const na2 = nodes.get(originAnchor);
        if (na2) {
          originHandleEl.setAttribute('cx', na2.x);
          originHandleEl.setAttribute('cy', na2.y);
        }
      }
      destinationHandleEl.classList.remove('dragging');
      activeHandleType = null;
      try { destinationHandleEl.releasePointerCapture && destinationHandleEl.releasePointerCapture(ev.pointerId); } catch (err) {}
      if (typeof updateRouteVisualization === 'function') updateRouteVisualization();
    });
  }

  // set initial positions from anchors
  if (originAnchor) {
    const na2 = nodes.get(originAnchor);
    if (na2) {
      originHandleEl.setAttribute('cx', na2.x);
      originHandleEl.setAttribute('cy', na2.y);
      console.debug && console.debug('origin positioned at', na2.x, na2.y);
    } else {
      console.warn && console.warn('originAnchor not found in nodes:', originAnchor);
    }
  }
  if (destinationAnchor) {
    const nb2 = nodes.get(destinationAnchor);
    if (nb2) {
      destinationHandleEl.setAttribute('cx', nb2.x);
      destinationHandleEl.setAttribute('cy', nb2.y);
      console.debug && console.debug('destination positioned at', nb2.x, nb2.y);
    } else {
      console.warn && console.warn('destinationAnchor not found in nodes:', destinationAnchor);
    }
  }

  // Ensure anchors are linked for live updates
  updateAnchorsForNode(originAnchor);
  updateAnchorsForNode(destinationAnchor);
}

// Update handle positions if a node moves
function updateAnchorsForNode(nodeId) {
  const n = nodes.get(nodeId);
  if (!n) return;
  if (originAnchor === nodeId && originHandleEl) {
    originHandleEl.setAttribute('cx', n.x);
    originHandleEl.setAttribute('cy', n.y);
  }
  if (destinationAnchor === nodeId && destinationHandleEl) {
    destinationHandleEl.setAttribute('cx', n.x);
    destinationHandleEl.setAttribute('cy', n.y);
  }
}

// Remove handles (used on clear)
function clearHandles() {
  originHandleEl && originHandleEl.remove();
  destinationHandleEl && destinationHandleEl.remove();
  originHandleEl = null; destinationHandleEl = null; originAnchor = null; destinationAnchor = null; activeHandleType = null; activeHandlePointerId = null;
}




