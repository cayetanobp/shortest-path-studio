export const state = {
  // DOM references
  svg: null,
  nodeLayer: null,
  edgeLayer: null,
  edgeLabelLayer: null,
  routeLine: null,

  // UI labels (optional in page)
  statusLabel: null,
  originLabel: null,
  destinationLabel: null,
  distanceLabel: null,

  // structures
  nodeCounter: 0,
  nodes: new Map(), // id -> {id,x,y,group,circle,text}
  edges: new Map(), // key -> {a,b,line,label,weight,orient}
  nodeEdges: new Map(), // nodeId -> Set(pairKey)

  // interaction state
  activeNode: null,
  activePointerId: null,
  pendingEvent: null,

  // join/dir state
  joinMode: false,
  joinFirst: null,
  dirigirMode: false,
  dirigirFirst: null,

  // handles
  originHandleEl: null,
  destinationHandleEl: null,
  originAnchor: null,
  destinationAnchor: null,
  activeHandleType: null,
  activeHandlePointerId: null,

  SNAP_RADIUS: 28,
};
