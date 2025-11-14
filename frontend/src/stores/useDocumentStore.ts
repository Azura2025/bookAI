import { create } from 'zustand';
import { Document, DocumentType, UploadProgress, DocumentFilters } from '../types';
import { documentApi } from '../api';

interface DocumentState {
  documents: Document[];
  selectedDocuments: string[];
  filters: DocumentFilters;
  uploads: UploadProgress[];
  isLoading: boolean;

  // Actions
  fetchDocuments: () => Promise<void>;
  uploadDocument: (file: File) => Promise<void>;
  deleteDocument: (documentId: string) => Promise<void>;
  updateDocumentTags: (documentId: string, tags: string[]) => void;
  setSelectedDocuments: (documentIds: string[]) => void;
  setFilters: (filters: DocumentFilters) => void;
  clearFilters: () => void;
  getFilteredDocuments: () => Document[];
  getDocumentById: (id: string) => Document | undefined;
}

// Mock documents for development
const mockDocuments: Document[] = [
  {
    id: '1',
    filename: 'annual_report_2024.pdf',
    originalName: 'Annual Report 2024.pdf',
    type: 'pdf',
    size: 2048576, // 2MB
    uploadDate: new Date('2024-11-10'),
    status: 'ready',
    tags: ['finance', 'annual', '2024'],
    pageCount: 45,
    url: '/api/documents/1',
  },
  {
    id: '2',
    filename: 'product_manual.docx',
    originalName: 'Product Manual.docx',
    type: 'docx',
    size: 1024000, // 1MB
    uploadDate: new Date('2024-11-08'),
    status: 'ready',
    tags: ['product', 'manual'],
    pageCount: 32,
    url: '/api/documents/2',
  },
  {
    id: '3',
    filename: 'presentation_q4.pptx',
    originalName: 'Q4 Presentation.pptx',
    type: 'pptx',
    size: 5120000, // 5MB
    uploadDate: new Date('2024-11-05'),
    status: 'ready',
    tags: ['presentation', 'q4', '2024'],
    pageCount: 15,
    url: '/api/documents/3',
  },
  {
    id: '4',
    filename: 'interview_recording.mp3',
    originalName: 'Interview Recording.mp3',
    type: 'audio',
    size: 25600000, // 25MB
    uploadDate: new Date('2024-11-03'),
    status: 'ready',
    tags: ['interview', 'audio'],
    duration: 1800, // 30 minutes
    url: '/api/documents/4',
  },
];

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: mockDocuments,
  selectedDocuments: [],
  filters: {
    tags: [],
    types: [],
  },
  uploads: [],
  isLoading: false,

  fetchDocuments: async () => {
    set({ isLoading: true });
    try {
      const documents = await documentApi.listDocuments();
      set({ documents, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  uploadDocument: async (file: File, tags?: string[]) => {
    const fileId = `upload-${Date.now()}`;
    const uploadProgress: UploadProgress = {
      fileId,
      filename: file.name,
      progress: 0,
      status: 'uploading',
    };

    set(state => ({ uploads: [...state.uploads, uploadProgress] }));

    try {
      // Start upload and track progress (simplified - real progress would come from backend)
      set(state => ({
        uploads: state.uploads.map(upload =>
          upload.fileId === fileId
            ? { ...upload, progress: 50 }
            : upload
        )
      }));

      const response = await documentApi.uploadDocument(file, tags);

      // Mark as processing
      set(state => ({
        uploads: state.uploads.map(upload =>
          upload.fileId === fileId
            ? { ...upload, status: 'processing', progress: 75 }
            : upload
        )
      }));

      // Wait a bit for backend processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Refresh documents list to get the uploaded document
      await get().fetchDocuments();

      // Mark as completed
      set(state => ({
        uploads: state.uploads.map(upload =>
          upload.fileId === fileId
            ? { ...upload, status: 'completed', progress: 100 }
            : upload
        )
      }));

      // Remove from uploads after delay
      setTimeout(() => {
        set(state => ({
          uploads: state.uploads.filter(upload => upload.fileId !== fileId)
        }));
      }, 3000);

    } catch (error) {
      set(state => ({
        uploads: state.uploads.map(upload =>
          upload.fileId === fileId
            ? { ...upload, status: 'error', error: 'Upload failed' }
            : upload
        )
      }));
      throw error;
    }
  },

  deleteDocument: async (documentId: string) => {
    try {
      await documentApi.deleteDocument(documentId);

      set(state => ({
        documents: state.documents.filter(doc => doc.id !== documentId),
        selectedDocuments: state.selectedDocuments.filter(id => id !== documentId)
      }));
    } catch (error) {
      throw error;
    }
  },

  updateDocumentTags: (documentId: string, tags: string[]) => {
    set(state => ({
      documents: state.documents.map(doc =>
        doc.id === documentId ? { ...doc, tags } : doc
      )
    }));
  },

  setSelectedDocuments: (documentIds: string[]) => {
    set({ selectedDocuments: documentIds });
  },

  setFilters: (filters: DocumentFilters) => {
    set({ filters });
  },

  clearFilters: () => {
    set({
      filters: {
        tags: [],
        types: [],
      }
    });
  },

  getFilteredDocuments: () => {
    const { documents, filters } = get();

    return documents.filter(doc => {
      // Tag filter
      if (filters.tags.length > 0) {
        const hasMatchingTag = filters.tags.some(tag =>
          doc.tags.includes(tag)
        );
        if (!hasMatchingTag) return false;
      }

      // Type filter
      if (filters.types.length > 0 && !filters.types.includes(doc.type)) {
        return false;
      }

      // Date range filter
      if (filters.dateRange) {
        const [start, end] = filters.dateRange;
        if (doc.uploadDate < start || doc.uploadDate > end) {
          return false;
        }
      }

      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        if (!doc.originalName.toLowerCase().includes(searchLower) &&
            !doc.tags.some(tag => tag.toLowerCase().includes(searchLower))) {
          return false;
        }
      }

      return true;
    });
  },

  getDocumentById: (id: string) => {
    return get().documents.find(doc => doc.id === id);
  },
}));
