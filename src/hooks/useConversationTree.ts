import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ConversationNode, TreeState } from '../types';

// Mock LLM — swap this function body for a real API call later
async function fetchAIResponse(
  _userMessage: string,
  _history: ConversationNode[]
): Promise<string> {
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));
  const replies = [
    "That's an interesting perspective. Let me think through this carefully...",
    "Great question! Here's how I'd approach it: start by breaking the problem into smaller parts.",
    "I can help with that. The key insight here is understanding the underlying structure.",
    "Absolutely. There are a few ways to tackle this — the most elegant being a recursive approach.",
    "Let me elaborate on that. The core concept revolves around state management and immutability.",
  ];
  return replies[Math.floor(Math.random() * replies.length)];
}

export function useConversationTree() {
  const [state, setState] = useState<TreeState>({
    nodes: {},
    activeNodeId: null,
    rootId: null,
  });

  // Returns the ordered path of nodes from root → given node
  const getPathToNode = useCallback(
    (nodeId: string, nodes: Record<string, ConversationNode>): ConversationNode[] => {
      const path: ConversationNode[] = [];
      let current: ConversationNode | undefined = nodes[nodeId];
      while (current) {
        path.unshift(current);
        current = current.parentId ? nodes[current.parentId] : undefined;
      }
      return path;
    },
    []
  );

  const activePath = state.activeNodeId
    ? getPathToNode(state.activeNodeId, state.nodes)
    : [];

  const sendMessage = useCallback(
    async (userMessage: string, parentId: string | null) => {
      const newId = uuidv4();
      const placeholder: ConversationNode = {
        id: newId,
        parentId,
        userMessage,
        aiResponse: '',
        label: userMessage.slice(0, 28) + (userMessage.length > 28 ? '…' : ''),
        createdAt: Date.now(),
        isLoading: true,
      };

      setState((prev) => ({
        nodes: { ...prev.nodes, [newId]: placeholder },
        activeNodeId: newId,
        rootId: prev.rootId ?? newId,
      }));

      const history = parentId
        ? getPathToNode(parentId, state.nodes)
        : [];

      const aiResponse = await fetchAIResponse(userMessage, history);

      setState((prev) => ({
        ...prev,
        nodes: {
          ...prev.nodes,
          [newId]: { ...prev.nodes[newId], aiResponse, isLoading: false },
        },
      }));
    },
    [state.nodes, getPathToNode]
  );

  const setActiveNode = useCallback((nodeId: string) => {
    setState((prev) => ({ ...prev, activeNodeId: nodeId }));
  }, []);

  const renameNode = useCallback((nodeId: string, label: string) => {
    setState((prev) => ({
      ...prev,
      nodes: {
        ...prev.nodes,
        [nodeId]: { ...prev.nodes[nodeId], label },
      },
    }));
  }, []);

  return {
    state,
    activePath,
    sendMessage,
    setActiveNode,
    renameNode,
    getPathToNode,
  };
}
