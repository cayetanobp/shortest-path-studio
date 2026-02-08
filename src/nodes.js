import { SVG_NS } from './dom.js';
import { clampToViewBox } from './dom.js';
import { state } from './store.js';

// Robust measure: try getBBox, fallback to computed text length and font-size if not available
function measureTextBBox(text) {
  try {
    const bbox = text.getBBox();
    // Some browsers may return bbox with zero width before rendered; fall back if that's the case
    if (bbox && bbox.width > 0) return bbox;
  } catch (err) {
    // ignore and fall back below
  }
  const width = text.getComputedTextLength ? text.getComputedTextLength() : 0;
  const fontSize = parseFloat(window.getComputedStyle(text).fontSize) || 12;
  // y reference: text's y attribute is baseline; approximate height from fontSize
  const x = (parseFloat(text.getAttribute('x')) || 0) - width / 2;
  const y = (parseFloat(text.getAttribute('y')) || 0) - fontSize;
  return { x, y, width, height: fontSize };
}

function updateLabelRectForText(text, paddingX = 8, paddingY = 6) {
  const labelGroup = text.parentNode;
  if (!labelGroup) return;
  let rect = labelGroup.querySelector('rect');
  const bbox = measureTextBBox(text);
  const rx = bbox.x - paddingX / 2;
  const ry = bbox.y - paddingY / 2;
  const rw = Math.max(0.1, bbox.width + paddingX);
  const rh = Math.max(0.1, (bbox.height ?? paddingY) + paddingY);
  if (!rect) {
    rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', rx);
    rect.setAttribute('y', ry);
    rect.setAttribute('width', rw);
    rect.setAttribute('height', rh);
    rect.setAttribute('rx', '5');
    rect.setAttribute('fill', 'rgba(255,255,255,0.9)');
    rect.setAttribute('stroke', 'rgba(15,23,42,0.06)');
    rect.setAttribute('stroke-width', '1');
    rect.setAttribute('pointer-events', 'none');
    labelGroup.insertBefore(rect, text);
  } else {
    try {
      rect.setAttribute('x', rx);
      rect.setAttribute('y', ry);
      rect.setAttribute('width', rw);
      rect.setAttribute('height', rh);
    } catch (err) {
      // ignore errors updating rect
    }
  }
}

export function findNearestNode({ x, y }) {
  let closest = null;
  let minDist = Infinity;
  state.nodes.forEach((n, id) => {
    const dx = n.x - x;
    const dy = n.y - y;
    const d = dx * dx + dy * dy;
    if (d < minDist) {
      minDist = d;
      closest = id;
    }
  });
  return closest;
}

export function createNodeAt(x, y) {
  state.nodeCounter += 1;
  const id = `N${state.nodeCounter}`;
  return createNodeInternal(id, x, y, String(state.nodeCounter));
}

export function createNodeFromData(id, x, y, labelText) {
  const num = parseInt(id.slice(1), 10) || 0;
  state.nodeCounter = Math.max(state.nodeCounter, num);
  return createNodeInternal(id, x, y, labelText ?? id.slice(1));
}

function createNodeInternal(id, x, y, labelText) {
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
  text.textContent = labelText;

  labelGroup.appendChild(text);
  gx.appendChild(circle);
  gx.appendChild(labelGroup);

  state.nodeLayer.appendChild(gx);

  // create or update a rect that sits behind the text label (robust across browsers)
  updateLabelRectForText(text, 8, 6);

  // store
  state.nodes.set(id, { id, x, y, group: gx, circle, text });

  // pointer handling
  gx.style.touchAction = 'none';
  gx.setAttribute('tabindex', '0');
  gx._down = null;
  gx._moved = false;

  gx.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    state.activeNode = id;
    state.activePointerId = ev.pointerId;
    gx._down = { x: ev.clientX, y: ev.clientY };
    gx._moved = false;
    gx.setPointerCapture(ev.pointerId);
  });

  gx.addEventListener('pointerup', (ev) => {
    if (!gx._moved) {
      if (state.dirigirMode) {
        // delegate to ui handler (set on state by ui.init)
        state.handleDirClick && state.handleDirClick(id);
      } else {
        state.handleJoinClick && state.handleJoinClick(id);
      }
    }
    gx._moved = false;
    try { gx.releasePointerCapture && gx.releasePointerCapture(ev.pointerId); } catch (err) {}
  });

  gx.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 10 : 2;
    let n = state.nodes.get(id);
    if (!n) return;
    if (ev.key === 'ArrowUp') { n.y = clampToViewBox(n.x, n.y - step).y; }
    else if (ev.key === 'ArrowDown') { n.y = clampToViewBox(n.x, n.y + step).y; }
    else if (ev.key === 'ArrowLeft') { n.x = clampToViewBox(n.x - step, n.y).x; }
    else if (ev.key === 'ArrowRight') { n.x = clampToViewBox(n.x + step, n.y).x; }
    else return;
    updateNodePosition(n);
    n.group._moved = true;
    n.moved = true;
    state.updateEdgesForNode && state.updateEdgesForNode(n.id);
    ev.preventDefault();
  });

  return id;
}

export function updateNodePosition(node) {
  const { id, x, y, circle, text } = node;
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  if (text) {
    text.setAttribute('x', x);
    text.setAttribute('y', y - 14);
    // create or update the background rect so it stays "unida" al texto
    updateLabelRectForText(text, 8, 6);
  }
}

export function clearAllNodes() {
  state.nodes.forEach((n) => n.group.remove());
  state.nodes.clear();
  state.nodeCounter = 0;
}

export function highlightNodes(path = []) {
  state.nodes.forEach((n) => n.circle.classList.remove('node-start', 'node-destination', 'node-path'));
  if (!path || !path.length) return;
  state.nodes.get(path[0])?.circle?.classList.add('node-start');
  state.nodes.get(path[path.length - 1])?.circle?.classList.add('node-destination');
  path.forEach((id) => state.nodes.get(id)?.circle?.classList.add('node-path'));
}
