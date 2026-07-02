import React, { useState, useEffect } from 'react';

export function NetworkGraph({ nodes = [], links = [], onNodeClick, selectedNodeId, connections = [] }) {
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
      [centerNode.id]: { x: cx, y: cy, ...centerNode }
    };

    surrounding.forEach((node, index) => {
      // Lay out in different radial distances based on node type to avoid overlaps
      let radius = 110;
      if (node.type === 'compound') radius = 135;
      else if (node.type === 'ingredient') radius = 100;
      else if (node.type === 'cocktail') radius = 120;

      // Distribute evenly in a circle
      const angle = (index * 2 * Math.PI) / surrounding.length;
      newCoords[node.id] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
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

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
      {/* Background radial guides */}
      <circle cx={cx} cy={cy} r="100" className="stroke-zinc-200/20 dark:stroke-zinc-800/30 fill-none" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r="135" className="stroke-zinc-200/20 dark:stroke-zinc-800/30 fill-none" strokeDasharray="3 3" />

      {/* Draw link lines */}
      {links.map((link, idx) => {
        const source = coords[link.source];
        const target = coords[link.target];
        if (!source || !target) return null;
        return (
          <g key={idx}>
            <line
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke="currentColor"
              className="text-zinc-300 dark:text-zinc-800/80 transition-all duration-300"
              strokeWidth="2"
              opacity="0.8"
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
                    className="fill-zinc-800 dark:fill-zinc-950 stroke-zinc-700/30 dark:stroke-zinc-800"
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
        
        let colorClass = 'fill-node-cocktail';
        let strokeClass = 'stroke-node-cocktail/30';
        if (node.type === 'ingredient') {
          colorClass = 'fill-node-ingredient';
          strokeClass = 'stroke-node-ingredient/30';
        } else if (node.type === 'compound') {
          colorClass = 'fill-node-compound';
          strokeClass = 'stroke-node-compound/30';
        }

        const size = isFocal ? 14 : 9;

        return (
          <g
            key={node.id}
            transform={`translate(${node.x}, ${node.y})`}
            onClick={() => onNodeClick && onNodeClick(node)}
            className="cursor-pointer group select-none"
          >
            {/* Pulsing halo */}
            <circle
              r={size + 6}
              className={`${isSelected ? 'opacity-30' : 'opacity-0'} ${strokeClass} transition-all duration-300 group-hover:opacity-40`}
              fill="currentColor"
            />
            {/* Core Circle */}
            <circle
              r={size}
              className={`${colorClass} transition-all duration-300 group-hover:scale-115`}
              stroke={isSelected ? "#ffffff" : "rgba(255,255,255,0.2)"}
              strokeWidth={isSelected ? "2" : "1"}
            />
            {/* Node Label Text */}
            <text
              y={size + 14}
              textAnchor="middle"
              className="text-[8px] font-bold fill-ink dark:fill-zinc-300 pointer-events-none drop-shadow-sm select-none"
            >
              {node.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default NetworkGraph;
