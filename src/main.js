import { initUI } from './ui.js';
import * as edges from './edges.js';
import * as handles from './handles.js';
import * as nodes from './nodes.js';
import * as astar from './astar.js';
import { state } from './store.js';

// Initialize UI, SVG and controls
const ui = initUI();

// wire cross references to avoid circular imports
state.updateEdgeVisual = edges.updateEdgeVisual;
state.updateEdgesForNode = edges.updateEdgesForNode;
state.clearAllEdges = edges.clearAllEdges;
state.getNeighbors = edges.getNeighbors;
state.highlightNodes = nodes.highlightNodes;
state.updateRouteVisualization = astar.updateRouteVisualization;
state.updateAnchorsForNode = handles.updateAnchorsForNode;

// allow edges module to use handles update function
edges.setUpdateAnchorsForNode(handles.updateAnchorsForNode);

console.info('Nodo playground modular listo: pulsa "Añadir nodo" para crear nodos movibles');

export default { state, ui };
