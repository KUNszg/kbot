'use client';

import { useEffect, useState } from 'react';
import { useReducedMotionSafe } from './useReducedMotionSafe';
import { FiPause, FiPlay } from 'react-icons/fi';
import {
  FLOWS,
  MAP_HEIGHT,
  MAP_WIDTH,
  NODE_HEIGHT,
  NODE_WIDTH,
  NODES,
  type FlowStep,
  type MapNode,
  type NodeId
} from './flows';

const STEP_DURATION_MS = 2600;
const PACKET_DURATION_S = 1.3;
const PACKET_OFFSETS = [0, 0.43, 0.86];
const MODULES_REFRESH_MS = 15000;

const NODE_COLORS: Record<MapNode['kind'], { stroke: string; label: string }> = {
  external: { stroke: '#9ca3af', label: 'Outside service' },
  service: { stroke: '#9146FF', label: 'Part of KsyncBot' },
  store: { stroke: '#3987e5', label: 'Storage and queues' }
};

const NODE_IDS = Object.keys(NODES) as NodeId[];

function getPath({ from, to }: FlowStep): string {
  const a = NODES[from];
  const b = NODES[to];

  if (a.x === b.x) {
    const direction = Math.sign(b.y - a.y);
    return `M${a.x},${a.y + (direction * NODE_HEIGHT) / 2} L${b.x},${b.y - (direction * NODE_HEIGHT) / 2}`;
  }

  const direction = Math.sign(b.x - a.x);
  const startX = a.x + (direction * NODE_WIDTH) / 2;
  const endX = b.x - (direction * NODE_WIDTH) / 2;
  const middleX = (startX + endX) / 2;
  return `M${startX},${a.y} C${middleX},${a.y} ${middleX},${b.y} ${endX},${b.y}`;
}

// Connections used in both directions are drawn once
const ALL_CONNECTIONS = [
  ...new Map(
    FLOWS.flatMap(flow => flow.steps).map(step => [[step.from, step.to].sort().join(), step])
  ).values()
];

export default function ArchitectureMap() {
  const reduceMotion = useReducedMotionSafe();
  const [flowIndex, setFlowIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<NodeId | null>(null);
  const [onlineModules, setOnlineModules] = useState<Record<string, boolean>>({});

  const flow = FLOWS[flowIndex];
  const step = flow.steps[stepIndex];
  const isPlaying = !paused && !reduceMotion;

  useEffect(() => {
    if (!isPlaying) return;
    const timeout = setTimeout(
      () => setStepIndex((stepIndex + 1) % flow.steps.length),
      STEP_DURATION_MS
    );
    return () => clearTimeout(timeout);
  }, [isPlaying, stepIndex, flow]);

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const response = await fetch('/api/modules');
        const data = await response.json();
        if (!Array.isArray(data.modules)) return;
        setOnlineModules(
          Object.fromEntries(
            data.modules.map((m: { name: string; online: boolean }) => [m.name, m.online])
          )
        );
      } catch (error) {
        console.error('Error fetching module status:', error);
      }
    };

    fetchModules();
    const interval = setInterval(fetchModules, MODULES_REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  const selectFlow = (index: number) => {
    setFlowIndex(index);
    setStepIndex(0);
  };

  const selectStep = (index: number) => {
    setStepIndex(index);
    setPaused(true);
  };

  const nodesInFlow = new Set(flow.steps.flatMap(({ from, to }) => [from, to]));
  const describedNode = hoveredNode ?? step.to;

  return (
    <div className="rounded-xl border border-gray-700 bg-gray-900 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-4 border-b border-gray-700">
        {FLOWS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={index === flowIndex}
            onClick={() => selectFlow(index)}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              index === flowIndex
                ? 'bg-[#9146FF] text-white'
                : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
        {!reduceMotion && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            className="ml-auto p-2.5 rounded-lg text-gray-300 hover:bg-gray-800 hover:text-white cursor-pointer transition-colors"
          >
            {paused ? <FiPlay /> : <FiPause />}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="overflow-x-auto p-4">
            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              className="w-full min-w-[720px]"
              role="img"
              aria-label={`Map of KsyncBot services showing the ${flow.label} flow. Its steps are listed next to the map.`}
            >
              {ALL_CONNECTIONS.map(connection => (
                <path
                  key={`${connection.from}-${connection.to}`}
                  d={getPath(connection)}
                  fill="none"
                  stroke="#283242"
                  strokeWidth={1.5}
                />
              ))}

              {flow.steps.map((item, index) => (
                <path
                  key={`${flow.id}-${index}`}
                  d={getPath(item)}
                  fill="none"
                  stroke="#9146FF"
                  strokeWidth={index === stepIndex ? 3 : 2}
                  strokeOpacity={index === stepIndex ? 1 : index < stepIndex ? 0.55 : 0.25}
                  className="transition-all duration-500"
                />
              ))}

              {isPlaying && (
                <g key={`${flow.id}-${stepIndex}`}>
                  {PACKET_OFFSETS.map(offset => (
                    <circle key={offset} r={5} fill="#ffffff">
                      <animateMotion
                        dur={`${PACKET_DURATION_S}s`}
                        begin={`-${offset}s`}
                        repeatCount="indefinite"
                        path={getPath(step)}
                      />
                    </circle>
                  ))}
                </g>
              )}

              {NODE_IDS.map(id => {
                const node = NODES[id];
                const isActive = id === step.from || id === step.to;
                const online = node.module ? onlineModules[node.module] : undefined;

                return (
                  <g
                    key={id}
                    transform={`translate(${node.x - NODE_WIDTH / 2},${node.y - NODE_HEIGHT / 2})`}
                    onMouseEnter={() => setHoveredNode(id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    opacity={nodesInFlow.has(id) || id === hoveredNode ? 1 : 0.4}
                    className="transition-opacity duration-500"
                  >
                    <rect
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      rx={10}
                      fill={isActive ? '#2a1b4a' : '#1f2937'}
                      stroke={NODE_COLORS[node.kind].stroke}
                      strokeWidth={isActive ? 2.5 : 1.25}
                      className="transition-all duration-500"
                    />
                    <text x={14} y={28} fill="#ffffff" fontSize={17} fontWeight={600}>
                      {node.label}
                    </text>
                    <text x={14} y={48} fill="#c3cad5" fontSize={14.5}>
                      {node.caption}
                    </text>
                    {online !== undefined && (
                      <circle
                        cx={NODE_WIDTH - 14}
                        cy={14}
                        r={4.5}
                        fill={online ? '#22c55e' : 'none'}
                        stroke={online ? '#22c55e' : '#9ca3af'}
                        strokeWidth={1.5}
                      >
                        <title>{online ? 'Online' : 'Offline'}</title>
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 px-5 pb-4 text-xs text-gray-300">
            {Object.values(NODE_COLORS).map(({ stroke, label }) => (
              <span key={label} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded border-2" style={{ borderColor: stroke }} />
                {label}
              </span>
            ))}
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
              Online now
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-gray-400" />
              Offline
            </span>
          </div>
        </div>

        <div className="border-t xl:border-t-0 xl:border-l border-gray-700 p-5">
          <p className="text-white font-semibold mb-4">{flow.summary}</p>
          <ol className="space-y-1">
            {flow.steps.map((item, index) => (
              <li key={index}>
                <button
                  type="button"
                  aria-current={index === stepIndex ? 'step' : undefined}
                  onClick={() => selectStep(index)}
                  className={`w-full flex gap-3 text-left text-sm rounded-lg p-2.5 cursor-pointer transition-colors ${
                    index === stepIndex
                      ? 'bg-[#9146FF]/20 text-white'
                      : 'text-gray-300 hover:bg-gray-800'
                  }`}
                >
                  <span className="font-mono text-gray-400">{index + 1}</span>
                  <span>{item.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-5 pt-4 border-t border-gray-700 text-sm min-h-24">
            <p className="text-white font-semibold">{NODES[describedNode].label}</p>
            <p className="text-gray-300 mt-1">{NODES[describedNode].description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
