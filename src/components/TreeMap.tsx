import { useEffect, useCallback, useState, useRef } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  NodeProps,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { ConversationNode } from '../types';

// ─── Layout helpers ──────────────────────────────────────────────────────────

const NODE_W = 160;
const NODE_H = 56;
const H_GAP = 60;
const V_GAP = 100;

function buildLayout(
  nodes: Record<string, ConversationNode>
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const childrenMap: Record<string, string[]> = {};

  Object.values(nodes).forEach((n) => {
    if (n.parentId) {
      childrenMap[n.parentId] = childrenMap[n.parentId] ?? [];
      childrenMap[n.parentId].push(n.id);
    }
  });

  // BFS layout
  const roots = Object.values(nodes).filter((n) => !n.parentId);
  const queue: Array<{ id: string; depth: number; siblingIndex: number; siblingCount: number; parentX: number }> = roots.map(
    (r, i) => ({ id: r.id, depth: 0, siblingIndex: i, siblingCount: roots.length, parentX: 0 })
  );

  const depthCounters: Record<number, number> = {};

  while (queue.length) {
    const { id, depth } = queue.shift()!;
    depthCounters[depth] = (depthCounters[depth] ?? 0);
    const x = depthCounters[depth] * (NODE_W + H_GAP);
    const y = depth * (NODE_H + V_GAP);
    positions[id] = { x, y };
    depthCounters[depth]++;

    const children = childrenMap[id] ?? [];
    children.forEach((cid, i) => {
      queue.push({ id: cid, depth: depth + 1, siblingIndex: i, siblingCount: children.length, parentX: x });
    });
  }

  return positions;
}

// ─── Custom Node ─────────────────────────────────────────────────────────────

interface CustomNodeData {
  label: string;
  isActive: boolean;
  isLoading: boolean;
  onSelect: () => void;
  onBranch: () => void;
  onRename: (label: string) => void;
}

function ConversationNodeComponent({ data }: NodeProps<CustomNodeData>) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(data.label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commitRename = () => {
    const trimmed = draft.trim();
    if (trimmed) data.onRename(trimmed);
    setEditing(false);
  };

  return (
    <div
      onDoubleClick={() => { setDraft(data.label); setEditing(true); }}
      onClick={data.onSelect}
      className={`
        relative flex flex-col justify-center px-3 py-2 rounded-xl cursor-pointer select-none
        border transition-all duration-200 shadow-lg
        ${data.isActive
          ? 'bg-accent border-accent text-white shadow-accent/30'
          : 'bg-dark-600 border-dark-500 text-gray-300 hover:border-accent/50'}
      `}
      style={{ width: NODE_W, minHeight: NODE_H }}
    >
      <Handle type="target" position={Position.Top} className="!bg-dark-500 !border-dark-400" />

      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditing(false); }}
          className="bg-transparent text-xs outline-none w-full text-white"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="text-xs font-medium truncate leading-tight">{data.label}</span>
      )}

      {data.isLoading && (
        <span className="text-[10px] text-gray-400 mt-0.5">thinking…</span>
      )}

      {!data.isLoading && !editing && (
        <button
          onClick={(e) => { e.stopPropagation(); data.onBranch(); }}
          className={`
            mt-1 text-[10px] font-medium transition-colors
            ${data.isActive ? 'text-white/70 hover:text-white' : 'text-accent/70 hover:text-accent'}
          `}
        >
          ⎇ Branch
        </button>
      )}

      <Handle type="source" position={Position.Bottom} className="!bg-dark-500 !border-dark-400" />
    </div>
  );
}

const nodeTypes = { conversationNode: ConversationNodeComponent };

// ─── Inner component (needs ReactFlowProvider context) ────────────────────────

interface InnerProps {
  conversationNodes: Record<string, ConversationNode>;
  activeNodeId: string | null;
  onSelectNode: (id: string) => void;
  onBranchNode: (id: string) => void;
  onRenameNode: (id: string, label: string) => void;
}

function TreeMapInner({ conversationNodes, activeNodeId, onSelectNode, onBranchNode, onRenameNode }: InnerProps) {
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState([]);
  const { fitView, setCenter } = useReactFlow();

  const buildGraph = useCallback(() => {
    const positions = buildLayout(conversationNodes);
    const nodes: Node[] = Object.values(conversationNodes).map((cn) => ({
      id: cn.id,
      type: 'conversationNode',
      position: positions[cn.id] ?? { x: 0, y: 0 },
      data: {
        label: cn.label,
        isActive: cn.id === activeNodeId,
        isLoading: cn.isLoading ?? false,
        onSelect: () => onSelectNode(cn.id),
        onBranch: () => onBranchNode(cn.id),
        onRename: (label: string) => onRenameNode(cn.id, label),
      } as CustomNodeData,
    }));

    const edges: Edge[] = Object.values(conversationNodes)
      .filter((cn) => cn.parentId)
      .map((cn) => ({
        id: `e-${cn.parentId}-${cn.id}`,
        source: cn.parentId!,
        target: cn.id,
        style: { stroke: '#7c6af7', strokeWidth: 1.5, opacity: 0.6 },
        animated: cn.isLoading,
      }));

    setRfNodes(nodes);
    setRfEdges(edges);
  }, [conversationNodes, activeNodeId, onSelectNode, onBranchNode, onRenameNode, setRfNodes, setRfEdges]);

  useEffect(() => {
    buildGraph();
  }, [buildGraph]);

  // Center on active node
  useEffect(() => {
    if (!activeNodeId) return;
    const positions = buildLayout(conversationNodes);
    const pos = positions[activeNodeId];
    if (pos) {
      setTimeout(() => {
        setCenter(pos.x + NODE_W / 2, pos.y + NODE_H / 2, { zoom: 1, duration: 500 });
      }, 100);
    }
  }, [activeNodeId, conversationNodes, setCenter]);

  useEffect(() => {
    if (Object.keys(conversationNodes).length === 1) {
      setTimeout(() => fitView({ padding: 0.3, duration: 400 }), 150);
    }
  }, [Object.keys(conversationNodes).length]);

  return (
    <ReactFlow
      nodes={rfNodes}
      edges={rfEdges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      minZoom={0.2}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
    >
      <Background color="#26262b" gap={20} size={1} />
      <Controls className="!bg-dark-700 !border-dark-500 !rounded-xl overflow-hidden" />
      <MiniMap
        nodeColor={(n) => (n.data?.isActive ? '#7c6af7' : '#313138')}
        maskColor="rgba(13,13,15,0.7)"
        className="!bg-dark-800 !border-dark-600 !rounded-xl"
      />
    </ReactFlow>
  );
}

// ─── Public export (wraps with provider) ─────────────────────────────────────

export function TreeMap(props: InnerProps) {
  return (
    <ReactFlowProvider>
      <TreeMapInner {...props} />
    </ReactFlowProvider>
  );
}
