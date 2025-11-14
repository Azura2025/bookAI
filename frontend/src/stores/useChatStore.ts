import { create } from 'zustand';
import { Chat, ChatMessage, AskQueryRequest, AskQueryResponse } from '../types';
import { chatApi } from '../api';

interface ChatState {
  chats: Chat[];
  currentChatId: string | null;
  isLoading: boolean;
  pageRange: [number, number];
  maxCitations: number;

  // Actions
  fetchChats: () => Promise<void>;
  createChat: (documentIds: string[], title?: string) => Promise<string>;
  selectChat: (chatId: string) => void;
  deleteChat: (chatId: string) => Promise<void>;
  sendMessage: (message: string) => Promise<void>;
  setPageRange: (range: [number, number]) => void;
  setMaxCitations: (count: number) => void;
  getCurrentChat: () => Chat | undefined;
  getChatMessages: (chatId: string) => ChatMessage[];
}

// Mock chat data for development
const mockChats: Chat[] = [
  {
    id: 'chat-1',
    title: 'Annual Report Analysis',
    documentIds: ['1'],
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'What are the key financial highlights from this annual report?',
        timestamp: new Date('2024-11-10T10:00:00'),
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content: 'Based on the annual report, here are the key financial highlights:\n\n• Revenue grew by 15% to $2.4B\n• Net profit increased by 22% to $340M\n• Operating margin improved to 18.5%\n• Cash flow from operations was $420M\n\nThe company showed strong performance across all major segments, with particular strength in the technology division.',
        citations: [
          {
            documentId: '1',
            documentName: 'Annual Report 2024.pdf',
            page: 5,
            snippet: 'Financial Summary: Revenue $2.4B (+15%), Net Profit $340M (+22%)',
            score: 0.95,
          },
        ],
        timestamp: new Date('2024-11-10T10:00:05'),
      },
    ],
    createdAt: new Date('2024-11-10T09:45:00'),
    updatedAt: new Date('2024-11-10T10:00:05'),
  },
  {
    id: 'chat-2',
    title: 'Product Manual Questions',
    documentIds: ['2'],
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        content: 'How do I set up the initial configuration?',
        timestamp: new Date('2024-11-08T14:30:00'),
      },
      {
        id: 'msg-4',
        role: 'assistant',
        content: 'To set up the initial configuration:\n\n1. Power on the device\n2. Connect to your network\n3. Open the setup wizard\n4. Follow the on-screen instructions\n\nThe setup process typically takes 5-10 minutes and requires administrator privileges.',
        citations: [
          {
            documentId: '2',
            documentName: 'Product Manual.docx',
            page: 12,
            snippet: 'Initial Setup: Power on device, connect to network, run setup wizard',
            score: 0.88,
          },
        ],
        timestamp: new Date('2024-11-08T14:30:03'),
      },
    ],
    createdAt: new Date('2024-11-08T14:20:00'),
    updatedAt: new Date('2024-11-08T14:30:03'),
  },
];

export const useChatStore = create<ChatState>((set, get) => ({
  chats: mockChats,
  currentChatId: null,
  isLoading: false,
  pageRange: [1, 100],
  maxCitations: 3,

  fetchChats: async () => {
    set({ isLoading: true });
    try {
      // Mock API call - replace with actual API
      await new Promise(resolve => setTimeout(resolve, 500));
      // In real implementation, fetch from API
      set({ isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createChat: async (documentIds: string[], title?: string) => {
    const chatId = `chat-${Date.now()}`;
    const newChat: Chat = {
      id: chatId,
      title: title || `Chat ${get().chats.length + 1}`,
      documentIds,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    set(state => ({
      chats: [newChat, ...state.chats],
      currentChatId: chatId
    }));

    return chatId;
  },

  selectChat: (chatId: string) => {
    set({ currentChatId: chatId });
  },

  deleteChat: async (chatId: string) => {
    try {
      // Mock API call - replace with actual API
      await new Promise(resolve => setTimeout(resolve, 300));

      set(state => ({
        chats: state.chats.filter(chat => chat.id !== chatId),
        currentChatId: state.currentChatId === chatId ? null : state.currentChatId
      }));
    } catch (error) {
      throw error;
    }
  },

  sendMessage: async (message: string) => {
    const { currentChatId, chats, pageRange, maxCitations } = get();

    if (!currentChatId) return;

    const currentChat = chats.find(chat => chat.id === currentChatId);
    if (!currentChat) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    // Add loading assistant message
    const assistantMessageId = `msg-${Date.now() + 1}`;
    const loadingMessage: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isLoading: true,
    };

    set(state => ({
      chats: state.chats.map(chat =>
        chat.id === currentChatId
          ? {
              ...chat,
              messages: [...chat.messages, userMessage, loadingMessage],
              updatedAt: new Date(),
            }
          : chat
      ),
      isLoading: true,
    }));

    try {
      const request: AskQueryRequest = {
        query: message,
        documentIds: currentChat.documentIds,
        pageRange,
        maxCitations,
        chatId: currentChatId,
      };

      const response = await chatApi.askQuestion(request);

      const finalAssistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: response.answer,
        citations: response.citations,
        timestamp: new Date(),
      };

      set(state => ({
        chats: state.chats.map(chat =>
          chat.id === currentChatId
            ? {
                ...chat,
                messages: chat.messages.map(msg =>
                  msg.id === assistantMessageId ? finalAssistantMessage : msg
                ),
                updatedAt: new Date(),
              }
            : chat
        ),
        isLoading: false,
      }));

    } catch (error) {
      // Handle error - replace loading message with error message
      const errorMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: 'Sorry, I encountered an error processing your request. Please try again.',
        timestamp: new Date(),
      };

      set(state => ({
        chats: state.chats.map(chat =>
          chat.id === currentChatId
            ? {
                ...chat,
                messages: chat.messages.map(msg =>
                  msg.id === assistantMessageId ? errorMessage : msg
                ),
              }
            : chat
        ),
        isLoading: false,
      }));
      throw error;
    }
  },

  setPageRange: (range: [number, number]) => {
    set({ pageRange: range });
  },

  setMaxCitations: (count: number) => {
    set({ maxCitations: count });
  },

  getCurrentChat: () => {
    const { currentChatId, chats } = get();
    return currentChatId ? chats.find(chat => chat.id === currentChatId) : undefined;
  },

  getChatMessages: (chatId: string) => {
    const chat = get().chats.find(c => c.id === chatId);
    return chat?.messages || [];
  },
}));
