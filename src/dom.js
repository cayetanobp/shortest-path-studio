export const SVG_NS = 'http://www.w3.org/2000/svg';

export const VIEWBOX = { minX: 0, minY: 0, width: 420, height: 360 };

export const clampToViewBox = (x, y) => ({
  x: Math.max(VIEWBOX.minX, Math.min(VIEWBOX.width, x)),
  y: Math.max(VIEWBOX.minY, Math.min(VIEWBOX.height, y)),
});

export function getSvgPoint(svg, event) {
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(svg.getScreenCTM().inverse());
}

export function createSvgLayers(svgId = 'graph') {
  const svg = document.getElementById(svgId);
  if (!svg) throw new Error(`SVG element with id=${svgId} not found`);
  svg.innerHTML = ''; // start clean
  svg.setAttribute('viewBox', `${VIEWBOX.minX} ${VIEWBOX.minY} ${VIEWBOX.width} ${VIEWBOX.height}`);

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

  // Layers
  const nodeLayer = document.createElementNS(SVG_NS, 'g');
  nodeLayer.classList.add('nodes');
  svg.appendChild(nodeLayer);

  const edgeLayer = document.createElementNS(SVG_NS, 'g');
  edgeLayer.classList.add('edges');
  svg.insertBefore(edgeLayer, nodeLayer);

  const edgeLabelLayer = document.createElementNS(SVG_NS, 'g');
  edgeLabelLayer.classList.add('edge-labels');
  svg.appendChild(edgeLabelLayer);

  // Route polyline
  const routeLine = document.createElementNS(SVG_NS, 'polyline');
  routeLine.classList.add('route-line');
  routeLine.setAttribute('fill', 'none');
  routeLine.setAttribute('stroke', 'rgba(59,130,246,0.9)');
  routeLine.setAttribute('stroke-width', '4');
  routeLine.setAttribute('stroke-linecap', 'round');
  routeLine.setAttribute('stroke-linejoin', 'round');
  svg.insertBefore(routeLine, nodeLayer);

  svg.setAttribute('aria-label', 'Lienzo de nodos - añade nodos con el botón');

  return { svg, nodeLayer, edgeLayer, edgeLabelLayer, routeLine };
}
