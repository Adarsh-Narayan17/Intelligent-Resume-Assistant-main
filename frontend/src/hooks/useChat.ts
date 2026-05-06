import { useState, useCallback } from 'react';
import axios from 'axios';
import { apiUrl } from '../config/api';

export interface AgentResponse {
  answer: string;
  confidence: number;
  source: 'resume' | 'inference';
  missing_data: string[];
}

export interface ChatMessage {
  id: string;                      
  role: 'user' | 'assistant';
  content: string;                 
  agentData?: AgentResponse;       
  timestamp: Date;
  isLoading?: boolean;            
  error?: string;                  
}

interface UseChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => void;
}

// ── Hook ──

export function useChat(sessionId: string | null): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!sessionId || !text.trim()) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text.trim(),
        timestamp: new Date(),
      };

      // Placeholder for the assistant's response while we wait.
      const loadingMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        isLoading: true,
      };

      // Append both immediately for optimistic UI.
      setMessages((prev) => [...prev, userMessage, loadingMessage]);
      setIsLoading(true);

      try {
        const { data } = await axios.post<AgentResponse>(apiUrl('/api/resume/chat'), {
          sessionId,
          message: text.trim(),
        });

        // Replace the loading placeholder with the real response.
        setMessages((prev) =>
          prev.map((m) =>
            m.id === loadingMessage.id
              ? {
                  ...m,
                  content: data.answer,
                  agentData: data,
                  isLoading: false,
                }
              : m
          )
        );
      } catch (err: unknown) {
        const errorText =
          axios.isAxiosError(err)
            ? err.response?.data?.error ?? err.message
            : 'An unexpected error occurred.';

        // Show the error in the loading placeholder bubble.
        setMessages((prev) =>
          prev.map((m) =>
            m.id === loadingMessage.id
              ? { ...m, isLoading: false, error: errorText }
              : m
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, isLoading, sendMessage, clearMessages };
}
