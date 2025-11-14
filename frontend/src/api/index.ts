import axios from 'axios';
import {
  Document,
  UploadResponse,
  AskQueryRequest,
  AskQueryResponse,
  SummaryRequest,
  SummaryResponse,
  Chat,
} from '../types';

// Configure axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  timeout: 30000,
});

// Add request interceptor for authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('docassist-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for token refresh and error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login
      localStorage.removeItem('docassist-token');
      localStorage.removeItem('docassist-user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Document APIs
export const documentApi = {
  // Upload document
  uploadDocument: async (file: File, tags?: string[]): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('filename', file.name);
    formData.append('content_type', file.type);

    if (tags && tags.length > 0) {
      formData.append('tags', JSON.stringify(tags));
    }

    const response = await api.post<{ document_id: string }>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return {
      documentId: response.data.document_id,
      status: 'success',
    };
  },

  // List documents
  listDocuments: async (): Promise<Document[]> => {
    const response = await api.get<any[]>('/documents');

    return response.data.map(doc => ({
      id: doc.id,
      filename: doc.filename,
      originalName: doc.filename,
      type: getDocumentTypeFromFilename(doc.filename),
      size: 0, // Size not provided in list endpoint
      uploadDate: new Date(), // Created date not provided in list
      status: doc.status,
      tags: doc.tags?.map((tag: any) => tag.name) || [],
      pageCount: doc.page_count,
      url: `/api/document/${doc.id}/file`,
    }));
  },

  // Get document by ID
  getDocument: async (documentId: string): Promise<Document> => {
    const response = await api.get<any>(`/document/${documentId}`);

    const meta = response.data.meta;
    return {
      id: meta.id,
      filename: meta.filename,
      originalName: meta.filename,
      type: getDocumentTypeFromFilename(meta.filename),
      size: meta.bytes,
      uploadDate: meta.created_at ? new Date(meta.created_at) : new Date(),
      status: meta.status,
      tags: [], // Tags not included in detail view
      pageCount: meta.page_count,
      url: `/api/document/${documentId}/file`,
    };
  },

  // Delete document
  deleteDocument: async (documentId: string): Promise<void> => {
    await api.delete(`/document/${documentId}`);
  },

  // Update document tags - Note: Backend doesn't have this endpoint yet
  updateDocumentTags: async (documentId: string, tags: string[]): Promise<void> => {
    // TODO: Implement when backend supports tag updates
    console.warn('Tag updates not implemented in backend yet');
  },

  // Get document file URL
  getDocumentFileUrl: (documentId: string): string => {
    return `${api.defaults.baseURL}/document/${documentId}/file`;
  },
};

// Helper function to determine document type from filename
const getDocumentTypeFromFilename = (filename: string): Document['type'] => {
  const ext = filename.toLowerCase().split('.').pop();
  switch (ext) {
    case 'pdf':
      return 'pdf';
    case 'docx':
    case 'doc':
      return 'docx';
    case 'pptx':
    case 'ppt':
      return 'pptx';
    case 'mp3':
    case 'wav':
    case 'ogg':
      return 'audio';
    case 'mp4':
    case 'avi':
    case 'mov':
      return 'video';
    default:
      return 'pdf'; // Default fallback
  }
};

// Chat/QA APIs
export const chatApi = {
  // Ask question
  askQuestion: async (request: AskQueryRequest): Promise<AskQueryResponse> => {
    // Transform frontend request to backend format
    const backendRequest = {
      chat_id: request.chatId,
      query: request.query,
      document_ids: request.documentIds?.map(id => id),
      page_ranges: request.pageRange ? [{
        document_id: request.documentIds?.[0] || '', // For now, apply to first document
        from: request.pageRange[0],
        to: request.pageRange[1],
      }] : undefined,
      k: request.maxCitations || 3,
      with_rerank: true,
    };

    const response = await api.post<any>('/ask', backendRequest);

    // Transform backend response to frontend format
    return {
      answer: response.data.answer,
      citations: response.data.citations.map((citation: any) => ({
        documentId: citation.document_id,
        documentName: '', // Will be filled by component
        page: citation.page,
        offset: citation.offsets?.[0]?.start,
        snippet: '', // Will be filled by component
        score: 0.8, // Default score
      })),
      chatId: response.data.chat_id,
    };
  },

  // List chats - Note: Backend doesn't have chat management endpoints yet
  listChats: async (): Promise<Chat[]> => {
    // TODO: Implement when backend supports chat management
    console.warn('Chat listing not implemented in backend yet');
    return [];
  },

  // Get chat by ID - Note: Backend doesn't have chat retrieval endpoints yet
  getChat: async (chatId: string): Promise<Chat> => {
    // TODO: Implement when backend supports chat retrieval
    throw new Error('Chat retrieval not implemented in backend yet');
  },

  // Create chat - Note: Backend creates chats automatically on first message
  createChat: async (documentIds: string[], title?: string): Promise<Chat> => {
    // Backend creates chats automatically, so we return a placeholder
    const chatId = `chat-${Date.now()}`;
    return {
      id: chatId,
      title: title || 'New Chat',
      documentIds,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  // Delete chat - Note: Backend doesn't have chat deletion endpoints yet
  deleteChat: async (chatId: string): Promise<void> => {
    // TODO: Implement when backend supports chat deletion
    console.warn('Chat deletion not implemented in backend yet');
  },
};

// Summary APIs
export const summaryApi = {
  // Generate summary
  generateSummary: async (request: SummaryRequest): Promise<SummaryResponse> => {
    // Transform frontend request to backend format
    const backendRequest = {
      document_ids: request.documentIds.map(id => id),
      mode: request.detailLevel === 'detailed' ? 'detailed' : 'brief',
      target_tokens: request.detailLevel === 'detailed' ? 800 : 400,
    };

    const response = await api.post<any>('/summarise', backendRequest);

    // Transform backend response to frontend format
    return {
      summary: response.data.summary,
      citations: response.data.citations.map((citation: any) => ({
        documentId: citation.document_id,
        documentName: '', // Will be filled by component
        page: citation.page,
        offset: citation.offsets?.[0]?.start,
        snippet: '', // Will be filled by component
        score: 0.8, // Default score
      })),
    };
  },
};



// Auth APIs
export const authApi = {
  login: async (username: string, password: string) => {
    const response = await api.post('/auth/login', new URLSearchParams({
      username,
      password,
    }), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    const { access_token, token_type } = response.data;
    localStorage.setItem('docassist-token', access_token);
    // Get user info
    const userResponse = await api.get('/auth/me');
    localStorage.setItem('docassist-user', JSON.stringify(userResponse.data));
    return { token: access_token, user: userResponse.data };
  },
  register: async (userData: { username: string; email: string; password: string; full_name?: string }) => {
    const response = await api.post('/auth/register', userData);
    const user = response.data;
    // Auto-login after registration
    return await authApi.login(userData.username, userData.password);
  },
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  logout: () => {
    localStorage.removeItem('docassist-token');
    localStorage.removeItem('docassist-user');
  },
};

// Error handling utility
export const handleApiError = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
};
