import { SVG_NS, clampToViewBox, getSvgPoint } from './dom.js';
import { state } from './store.js';
import { findNearestNode } from './nodes.js';

export function createOrResetHandles() {
  const ids = Array.from(state.nodes.keys());
  if (ids.length < 2) return;
  if (!state.originAnchor) state.originAnchor = ids[0];
  if (!state.destinationAnchor) state.destinationAnchor = ids[1];

  const na = state.nodes.get(state.originAnchor);
  const nb = state.nodes.get(state.destinationAnchor);
  if (!na || !nb) return;

  if (!state.originHandleEl) {
    state.originHandleEl = document.createElementNS(SVG_NS, 'circle');
    state.originHandleEl.classList.add('handle', 'handle-origin');
    state.originHandleEl.setAttribute('r', 14);
    state.originHandleEl.setAttribute('tabindex', '0');
    state.originHandleEl.setAttribute('role', 'button');
    state.originHandleEl.setAttribute('aria-label', 'Origen');
    state.originHandleEl.setAttribute('stroke', '#0ea5e9');
    state.originHandleEl.setAttribute('stroke-width', '2');
    state.originHandleEl.setAttribute('fill', 'rgba(14,165,233,0.12)');
    state.svg.appendChild(state.originHandleEl);

    state.originHandleEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      state.activeHandleType = 'origin';
      state.activeHandlePointerId = ev.pointerId;
      state.originHandleEl.setPointerCapture && state.originHandleEl.setPointerCapture(ev.pointerId);
      state.originHandleEl.classList.add('dragging');
    });

    state.originHandleEl.addEventListener('pointerup', (ev) => {
      if (!state.activeHandleType) return;
      const p = getSvgPoint(state.svg, ev);
      const nearest = findNearestNode(p);
      if (nearest) {
        const nn = state.nodes.get(nearest);
        const dx = nn.x - p.x;
        const dy = nn.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= state.SNAP_RADIUS) {
          if (nearest === state.destinationAnchor) {
            const prevOrigin = state.originAnchor;
            state.originAnchor = state.destinationAnchor;
            state.destinationAnchor = prevOrigin;
            if (state.statusLabel) state.statusLabel.textContent = `Origen y destino intercambiados: ${state.originAnchor} ↔ ${state.destinationAnchor}`;
          } else {
            state.originAnchor = nearest;
            if (state.statusLabel) state.statusLabel.textContent = `Origen anclado en ${state.originAnchor}`;
          }
        } else {
          if (state.statusLabel) state.statusLabel.textContent = 'Origen no anclado — vuelve al nodo anterior.';
        }
      }
      const na2 = state.nodes.get(state.originAnchor);
      if (na2) {
        state.originHandleEl.setAttribute('cx', na2.x);
        state.originHandleEl.setAttribute('cy', na2.y);
      }
      if (state.destinationHandleEl) {
        const nb2 = state.nodes.get(state.destinationAnchor);
        if (nb2) {
          state.destinationHandleEl.setAttribute('cx', nb2.x);
          state.destinationHandleEl.setAttribute('cy', nb2.y);
        }
      }
      state.originHandleEl.classList.remove('dragging');
      state.activeHandleType = null;
      try { state.originHandleEl.releasePointerCapture && state.originHandleEl.releasePointerCapture(ev.pointerId); } catch (err) {}
      state.updateRouteVisualization && state.updateRouteVisualization();
    });
  }

  if (!state.destinationHandleEl) {
    state.destinationHandleEl = document.createElementNS(SVG_NS, 'circle');
    state.destinationHandleEl.classList.add('handle', 'handle-destination');
    state.destinationHandleEl.setAttribute('r', 14);
    state.destinationHandleEl.setAttribute('tabindex', '0');
    state.destinationHandleEl.setAttribute('role', 'button');
    state.destinationHandleEl.setAttribute('aria-label', 'Destino');
    state.svg.appendChild(state.destinationHandleEl);

    state.destinationHandleEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      state.activeHandleType = 'destination';
      state.activeHandlePointerId = ev.pointerId;
      state.destinationHandleEl.setPointerCapture && state.destinationHandleEl.setPointerCapture(ev.pointerId);
      state.destinationHandleEl.classList.add('dragging');
    });

    state.destinationHandleEl.addEventListener('pointerup', (ev) => {
      if (!state.activeHandleType) return;
      const p = getSvgPoint(state.svg, ev);
      const nearest = findNearestNode(p);
      if (nearest) {
        const nn = state.nodes.get(nearest);
        const dx = nn.x - p.x;
        const dy = nn.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= state.SNAP_RADIUS) {
          if (nearest === state.originAnchor) {
            const prevDest = state.destinationAnchor;
            state.destinationAnchor = state.originAnchor;
            state.originAnchor = prevDest;
            if (state.statusLabel) state.statusLabel.textContent = `Origen y destino intercambiados: ${state.originAnchor} ↔ ${state.destinationAnchor}`;
          } else {
            state.destinationAnchor = nearest;
            if (state.statusLabel) state.statusLabel.textContent = `Destino anclado en ${state.destinationAnchor}`;
          }
        } else {
          if (state.statusLabel) state.statusLabel.textContent = 'Destino no anclado — vuelve al nodo anterior.';
        }
      }
      const nb2 = state.nodes.get(state.destinationAnchor);
      if (nb2) {
        state.destinationHandleEl.setAttribute('cx', nb2.x);
        state.destinationHandleEl.setAttribute('cy', nb2.y);
      }
      if (state.originHandleEl) {
        const na2 = state.nodes.get(state.originAnchor);
        if (na2) {
          state.originHandleEl.setAttribute('cx', na2.x);
          state.originHandleEl.setAttribute('cy', na2.y);
        }
      }
      state.destinationHandleEl.classList.remove('dragging');
      state.activeHandleType = null;
      try { state.destinationHandleEl.releasePointerCapture && state.destinationHandleEl.releasePointerCapture(ev.pointerId); } catch (err) {}
      state.updateRouteVisualization && state.updateRouteVisualization();
    });
  }

  // set initial positions
  if (state.originAnchor) {
    const na2 = state.nodes.get(state.originAnchor);
    if (na2) {
      state.originHandleEl.setAttribute('cx', na2.x);
      state.originHandleEl.setAttribute('cy', na2.y);
    }
  }
  if (state.destinationAnchor) {
    const nb2 = state.nodes.get(state.destinationAnchor);
    if (nb2) {
      state.destinationHandleEl.setAttribute('cx', nb2.x);
      state.destinationHandleEl.setAttribute('cy', nb2.y);
    }
  }

  // Ensure anchors are linked for live updates
  updateAnchorsForNode(state.originAnchor);
  updateAnchorsForNode(state.destinationAnchor);
}

export function updateAnchorsForNode(nodeId) {
  const n = state.nodes.get(nodeId);
  if (!n) return;
  if (state.originAnchor === nodeId && state.originHandleEl) {
    state.originHandleEl.setAttribute('cx', n.x);
    state.originHandleEl.setAttribute('cy', n.y);
  }
  if (state.destinationAnchor === nodeId && state.destinationHandleEl) {
    state.destinationHandleEl.setAttribute('cx', n.x);
    state.destinationHandleEl.setAttribute('cy', n.y);
  }
}

export function clearHandles() {
  state.originHandleEl && state.originHandleEl.remove();
  state.destinationHandleEl && state.destinationHandleEl.remove();
  state.originHandleEl = null; state.destinationHandleEl = null; state.originAnchor = null; state.destinationAnchor = null; state.activeHandleType = null; state.activeHandlePointerId = null;
}
