import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ConversationNode } from '../types';

interface Props {
  activePath: ConversationNode[];
  activeNodeId: string | null;
  onSend: (message: string, parentId: string | null) => void;
  onBranch: (nodeId: string) => void;
}

export function ChatPanel({ activePath, activeNodeId, onSend, onBranch }: Props) {
  const [input, setInput] = useState('');
  const [branchFromId, setBranchFromId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeNode = activePath[activePath.length - 1] ?? null;
  const isLoading = activeNode?.isLoading ?? false;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activePath]);

  // When active node changes, reset branch target
  useEffect(() => {
    setBranchFromId(null);
  }, [activeNodeId]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    const parentId = branchFromId ?? activeNodeId;
    onSend(trimmed, parentId);
    setInput('');
    setBranchFromId(null);
  };

  const handleBranchClick = (nodeId: string) => {
    setBranchFromId(nodeId);
    onBranch(nodeId);
  };

  const branchLabel = branchFromId
    ? activePath.find((n) => n.id === branchFromId)?.label
    : null;

  const pathLabel = activePath.length
    ? activePath.map((n) => n.label).join(' › ')
    : 'No conversation yet';

  return (
    <div className="flex flex-col h-full bg-dark-800">
      {/* Header */}
      <div className="px-4 py-3 border-b border-dark-600 bg-dark-700">
        <p className="text-xs text-gray-500 uppercase tracking-widest mb-0.5">Current Path</p>
        <p className="text-sm text-gray-300 truncate">{pathLabel}</p>
      </div>

      {/* Branch indicator */}
      <AnimatePresence>
        {branchFromId && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-4 mt-3 px-3 py-2 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-between"
          >
            <span className="text-xs text-accent">
              Branching from: <span className="font-semibold">"{branchLabel}"</span>
            </span>
            <button
              onClick={() => setBranchFromId(null)}
              className="text-xs text-gray-500 hover:text-gray-300 ml-3"
            >
              ✕ Cancel
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <AnimatePresence initial={false}>
          {activePath.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-center text-gray-600 pt-20"
            >
              <div className="text-5xl mb-4">🌿</div>
              <p className="text-lg font-medium text-gray-400">Start a conversation</p>
              <p className="text-sm mt-1">Type a message below to grow your first branch.</p>
            </motion.div>
          )}

          {activePath.map((node) => (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-2"
            >
              {/* User bubble */}
              <div className="flex justify-end">
                <div className="max-w-[75%] bg-accent text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm shadow">
                  {node.userMessage}
                </div>
              </div>

              {/* AI bubble */}
              <div className="flex justify-start items-end gap-2">
                <div className="max-w-[75%] bg-dark-600 text-gray-200 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm shadow relative group">
                  {node.isLoading ? (
                    <span className="flex gap-1 items-center h-5">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                    </span>
                  ) : (
                    <>
                      {node.aiResponse}
                      <button
                        onClick={() => handleBranchClick(node.id)}
                        className="absolute -bottom-6 left-0 text-xs text-accent opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hover:underline"
                      >
                        ⎇ Branch from here
                      </button>
                    </>
                  )}
                </div>
              </div>
              {/* spacer for branch button */}
              {!node.isLoading && <div className="h-4" />}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-4 border-t border-dark-600 bg-dark-700">
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={branchFromId ? 'Type to branch from selected node…' : 'Send a message…'}
            rows={1}
            className="flex-1 resize-none bg-dark-600 text-gray-200 placeholder-gray-600 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-accent/50 transition"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl px-4 py-3 text-sm font-medium transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
