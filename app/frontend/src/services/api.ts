export interface ChatLearningContext {
  [key: string]: unknown;
}

interface ChatMessage {
  sender: 'user' | 'assistant';
  text: string;
}

interface ChatResponse {
  success: boolean;
  error?: string;
  data?: {
    reply?: string;
  };
}

export const chatApi = {
  async sendMessage(
    _message: string,
    _history: ChatMessage[],
    _assistant: string,
    _responseType: string,
    _parentId: string | null,
    _learningContext: ChatLearningContext,
  ): Promise<ChatResponse> {
    return {
      success: false,
      error: 'HortBot chat is unavailable in standalone preview mode.',
    };
  },
};
