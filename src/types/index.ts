export interface ConversationNode {
  id: string;
  parentId: string | null;
  userMessage: string;
  aiResponse: string;
  label: string;
  createdAt: number;
  isLoading?: boolean;
}

export interface TreeState {
  nodes: Record<string, ConversationNode>;
  activeNodeId: string | null;
  rootId: string | null;
}
