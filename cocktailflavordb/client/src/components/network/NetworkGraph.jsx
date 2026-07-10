import React, { useState, useEffect } from 'react';

export function NetworkGraph({ nodes = [], links = [], onNodeClick, onNodeDoubleClick, selectedNodeId, connections = [] }) {
  const width = 500;
  const height = 340;
  const cx = width / 2;
  const cy = height / 2;

  const [coords, setCoords] = useState({});

  useEffect(() => {
    if (!nodes || nodes.length === 0) return;

    const centerNode = nodes[0];
    const surrounding = nodes.slice(1);
    const newCoords = {
      [centerNode.id]: { x: cx, y: cy, angle: 0, ...centerNode }
    };

    surrounding.forEach((node, index) => {
      // Determine base radius by node type to establish multi-layered spacing
      let baseRadius = 110;
      if (node.type === 'compound') baseRadius = 145;
      else if (node.type === 'ingredient') baseRadius = 105;
      else if (node.type === 'cocktail') baseRadius = 125;

      // Stagger radius by alternating index to prevent text label collisions
      const staggerFactor = index % 2 === 0 ? 0.92 : 1.28;
      const radius = baseRadius * staggerFactor;

      // Distribute evenly in a circle
      const angle = (index * 2 * Math.PI) / surrounding.length;
      newCoords[node.id] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        angle,
        ...node
      };
    });

    setCoords(newCoords);
  }, [nodes]);

  // Helper to find match score percentage for a link (if present in connections)
  const getLinkText = (targetNode) => {
    if (!targetNode) return '';
    const match = connections.find(c => c.name.toLowerCase() === targetNode.name.toLowerCase());
    if (match && match.relationship && match.relationship.includes('%')) {
      return match.relationship;
    }
    return '';
  };

  const hasSelection = !!selectedNodeId;

  // Helper to check if a node is the selected node or directly connected to it
  const isNodeHighlighted = (nodeId) => {
    if (!hasSelection) return true;
    if (nodeId === selectedNodeId) return true;
    
    // Direct link check
    return links.some(link => {
      const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
      const targetId = typeof link.target === 'object' ? link.target.id : link.target;
      return (sourceId === selectedNodeId && targetId === nodeId) ||
             (sourceId === nodeId && targetId === selectedNodeId);
    });
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none overflow-visible">
      {/* Background radial guides */}
      <circle cx={cx} cy={cy} r="95" className="stroke-zinc-200/20 dark:stroke-zinc-800/30 fill-none" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r="135" className="stroke-zinc-200/20 dark:stroke-zinc-800/30 fill-none" strokeDasharray="3 3" />

      {/* Draw link lines */}
      {links.map((link, idx) => {
        const source = coords[link.source];
        const target = coords[link.target];
        if (!source || !target) return null;

        const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
        const targetId = typeof link.target === 'object' ? link.target.id : link.target;

        const isLinkSelected = hasSelection && (sourceId === selectedNodeId || targetId === selectedNodeId);
        
        const opacity = hasSelection
          ? (isLinkSelected ? 0.95 : 0.08)
          : 0.5;

        const strokeColor = isLinkSelected
          ? '#ef4444' // accent-coral highlight
          : 'currentColor';

        const strokeWidth = isLinkSelected ? '2.5' : '1.2';

        return (
          <g key={idx} style={{ opacity, transition: 'all 0.3s ease' }}>
            <line
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke={strokeColor}
              className={isLinkSelected ? '' : 'text-zinc-300 dark:text-zinc-800/70'}
              strokeWidth={strokeWidth}
            />
            
            {/* Draw percentage badge on the line */}
            {(() => {
              const text = getLinkText(target);
              if (!text) return null;
              const midX = (source.x + target.x) / 2;
              const midY = (source.y + target.y) / 2;
              return (
                <g transform={`translate(${midX}, ${midY})`} className="pointer-events-none">
                  <rect
                    x="-14"
                    y="-7"
                    width="28"
                    height="14"
                    rx="4"
                    className="fill-zinc-850 dark:fill-zinc-950 stroke-zinc-700/35 dark:stroke-zinc-800"
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    y="3"
                    className="text-[7px] font-black fill-zinc-200 dark:fill-zinc-400"
                  >
                    {text}
                  </text>
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Draw node elements */}
      {Object.values(coords).map((node) => {
        const isSelected = selectedNodeId === node.id;
        const isFocal = node.id === nodes[0]?.id;
        const isHighlighted = isNodeHighlighted(node.id);
        
        let colorClass = 'fill-node-cocktail';
        let strokeClass = 'stroke-node-cocktail/30';
        if (node.type === 'ingredient') {
          colorClass = 'fill-node-ingredient';
          strokeClass = 'stroke-node-ingredient/30';
        } else if (node.type === 'compound') {
          colorClass = 'fill-node-compound';
          strokeClass = 'stroke-node-compound/30';
        }

        const size = isFocal ? 13 : 8.5;
        const opacity = hasSelection ? (isHighlighted ? 1 : 0.18) : 1;

        // Label collision positioning calculation
        const angle = node.angle || 0;
        const normalizedAngle = (angle + 2 * Math.PI) % (2 * Math.PI);
        const isUpperHalf = normalizedAngle > Math.PI && normalizedAngle < 2 * Math.PI;

        // Shorten long labels to keep text neat
        const maxLen = 13;
        const displayName = node.name.length > maxLen
          ? node.name.substring(0, maxLen - 2) + '..'
          : node.name;

        return (
          <g
            key={node.id}
            transform={`translate(${node.x}, ${node.y})`}
            onClick={(e) => {
              e.stopPropagation();
              onNodeClick && onNodeClick(node);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onNodeDoubleClick && onNodeDoubleClick(node);
            }}
            className="cursor-pointer group select-none"
            style={{ opacity, transition: 'all 0.3s ease' }}
          >
            {/* SVG Tooltip */}
            <title>{node.name} ({node.type})</title>

            {/* Pulsing selection halo */}
            <circle
              r={size + 6}
              className={`${isSelected ? 'opacity-35 animate-pulse' : 'opacity-0'} ${strokeClass} transition-all duration-300 group-hover:opacity-40`}
              fill="currentColor"
            />
            {/* Core Circle */}
            <circle
              r={size}
              className={`${colorClass} transition-all duration-350 group-hover:scale-110`}
              stroke={isSelected ? "#ffffff" : "rgba(255,255,255,0.25)"}
              strokeWidth={isSelected ? "2" : "1"}
            />
            {/* Node Label Text */}
            <text
              y={isUpperHalf ? -(size + 7) : size + 13}
              textAnchor="middle"
              className="text-[8px] font-black fill-ink dark:fill-zinc-300 pointer-events-none drop-shadow-xs select-none uppercase tracking-wide"
            >
              {displayName}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default NetworkGraph;
