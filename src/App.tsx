import { useState } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { TreeMap } from './components/TreeMap';
import { useConversationTree } from './hooks/useConversationTree';

export default function App() {
  const { state, activePath, sendMessage, setActiveNode, renameNode } = useConversationTree();
  const [branchSourceId, setBranchSourceId] = useState<string | null>(null);

  const handleSend = (message: string, parentId: string | null) => {
    sendMessage(message, parentId);
    setBranchSourceId(null);
  };

  const handleBranchFromChat = (nodeId: string) => {
    setBranchSourceId(nodeId);
  };

  const handleBranchFromTree = (nodeId: string) => {
    setActiveNode(nodeId);
    setBranchSourceId(nodeId);
  };

  return (
    <div className="flex h-screen w-screen bg-dark-900 text-white overflow-hidden">
      {/* Left: Chat */}
      <div className="w-[420px] min-w-[320px] flex-shrink-0 border-r border-dark-600 flex flex-col">
        <div className="px-4 py-3 border-b border-dark-600 bg-dark-700 flex items-center gap-2">
          <span className="text-lg">🌿</span>
          <h1 className="text-sm font-semibold text-gray-200 tracking-wide">Conversation Tree</h1>
        </div>
        <div className="flex-1 overflow-hidden">
          <ChatPanel
            activePath={activePath}
            activeNodeId={state.activeNodeId}
            onSend={handleSend}
            onBranch={handleBranchFromChat}
          />
        </div>
      </div>

      {/* Right: Tree */}
      <div className="flex-1 flex flex-col">
        <div className="px-4 py-3 border-b border-dark-600 bg-dark-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">🗺️</span>
            <h2 className="text-sm font-semibold text-gray-200 tracking-wide">Tree Map</h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span>Double-click a node to rename</span>
            <span className="w-px h-3 bg-dark-500" />
            <span>{Object.keys(state.nodes).length} node{Object.keys(state.nodes).length !== 1 ? 's' : ''}</span>
          </div>
        </div>
        <div className="flex-1">
          <TreeMap
            conversationNodes={state.nodes}
            activeNodeId={state.activeNodeId}
            onSelectNode={setActiveNode}
            onBranchNode={handleBranchFromTree}
            onRenameNode={renameNode}
          />
        </div>
      </div>
    </div>
  );
}
