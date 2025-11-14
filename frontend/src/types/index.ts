// User types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: Date;
}

// Document types
export type DocumentType = 'pdf' | 'docx' | 'pptx' | 'audio' | 'video';

export interface Document {
  id: string;
  filename: string;
  originalName: string;
  type: DocumentType;
  size: number;
  uploadDate: Date;
  status: 'uploading' | 'processing' | 'ready' | 'error';
  tags: string[];
  pageCount?: number;
  duration?: number; // for audio/video
  thumbnail?: string;
  url: string;
}

// Chat types
export interface Citation {
  documentId: string;
  documentName: string;
  page?: number;
  offset?: number;
  snippet: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  timestamp: Date;
  isLoading?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  documentIds: string[];
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

// API types
export interface UploadResponse {
  documentId: string;
  status: 'success' | 'error';
  message?: string;
}

export interface AskQueryRequest {
  query: string;
  documentIds: string[];
  pageRange?: [number, number];
  maxCitations?: number;
  chatId?: string;
}

export interface AskQueryResponse {
  answer: string;
  citations: Citation[];
  chatId: string;
}

export interface SummaryRequest {
  documentIds: string[];
  detailLevel: 'brief' | 'detailed';
  pageRange?: [number, number];
}

export interface SummaryResponse {
  summary: string;
  citations: Citation[];
}

// UI types
export interface UploadProgress {
  fileId: string;
  filename: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
}

// Filter types
export interface DocumentFilters {
  tags: string[];
  types: DocumentType[];
  dateRange?: [Date, Date];
  search?: string;
}
