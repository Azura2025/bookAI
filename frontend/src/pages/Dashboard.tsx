import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  TextField,
  InputAdornment,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Drawer,
  useTheme,
  useMediaQuery,
  Alert,
} from '@mui/material';
import {
  CloudUpload,
  Search,
  FilterList,
  ViewModule,
  ViewList,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { DocumentCard } from '../components/DocumentCard';
import { UploadModal } from '../components/UploadModal';
import { useDocumentStore } from '../stores/useDocumentStore';
import { useUserStore } from '../stores/useUserStore';
import { DocumentType } from '../types';

export const Dashboard: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const { user, isAuthenticated } = useUserStore();
  const {
    documents,
    uploads,
    getFilteredDocuments,
    setFilters,
    clearFilters,
    deleteDocument,
    selectedDocuments,
    setSelectedDocuments,
  } = useDocumentStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<DocumentType[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  // Update filters when search or filters change
  useEffect(() => {
    setFilters({
      search: searchQuery,
      types: selectedTypes,
      tags: selectedTags,
    });
  }, [searchQuery, selectedTypes, selectedTags, setFilters]);

  const filteredDocuments = getFilteredDocuments();

  // Get all available tags from documents
  const availableTags = Array.from(
    new Set(documents.flatMap(doc => doc.tags))
  ).sort();

  const handleTypeFilterChange = (event: SelectChangeEvent<DocumentType[]>) => {
    const value = event.target.value as DocumentType[];
    setSelectedTypes(value);
  };

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleDocumentSelect = (documentId: string) => {
    setSelectedDocuments(
      selectedDocuments.includes(documentId)
        ? selectedDocuments.filter(id => id !== documentId)
        : [...selectedDocuments, documentId]
    );
  };

  const handleDocumentView = (documentId: string) => {
    navigate(`/viewer/${documentId}`);
  };

  const handleDocumentDelete = async (documentId: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await deleteDocument(documentId);
      } catch (error) {
        console.error('Failed to delete document:', error);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDocuments.length === 0) return;

    if (window.confirm(`Delete ${selectedDocuments.length} selected documents?`)) {
      try {
        await Promise.all(selectedDocuments.map(id => deleteDocument(id)));
        setSelectedDocuments([]);
      } catch (error) {
        console.error('Failed to delete documents:', error);
      }
    }
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        variant={isMobile ? 'temporary' : 'permanent'}
      />

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <Container maxWidth="xl" sx={{ py: 3 }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
              <Typography variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
                Welcome back, {user?.name?.split(' ')[0] || 'User'}!
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage your documents and start chatting with them.
              </Typography>
            </Box>

            {/* Upload Success Messages */}
            {uploads.some(upload => upload.status === 'completed') && (
              <Alert severity="success" sx={{ mb: 3 }}>
                Documents uploaded successfully! They are now ready for analysis.
              </Alert>
            )}

            {/* Upload Error Messages */}
            {uploads.some(upload => upload.status === 'error') && (
              <Alert severity="error" sx={{ mb: 3 }}>
                Some documents failed to upload. Please try again.
              </Alert>
            )}

            {/* Action Bar */}
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 2,
                alignItems: 'center',
                mb: 3,
                p: 2,
                backgroundColor: theme.palette.background.paper,
                borderRadius: 2,
                border: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Button
                variant="contained"
                startIcon={<CloudUpload />}
                onClick={() => setUploadModalOpen(true)}
                sx={{ minWidth: 'auto' }}
              >
                Upload Document
              </Button>

              {selectedDocuments.length > 0 && (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={handleBulkDelete}
                >
                  Delete Selected ({selectedDocuments.length})
                </Button>
              )}

              <Box sx={{ flex: 1, minWidth: 200 }}>
                <TextField
                  fullWidth
                  placeholder="Search documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                  }}
                  size="small"
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Type</InputLabel>
                  <Select
                    multiple
                    value={selectedTypes}
                    onChange={handleTypeFilterChange}
                    renderValue={(selected) => `${selected.length} selected`}
                  >
                    <MenuItem value="pdf">PDF</MenuItem>
                    <MenuItem value="docx">Word</MenuItem>
                    <MenuItem value="pptx">PowerPoint</MenuItem>
                    <MenuItem value="audio">Audio</MenuItem>
                    <MenuItem value="video">Video</MenuItem>
                  </Select>
                </FormControl>

                <Button
                  variant={viewMode === 'grid' ? 'contained' : 'outlined'}
                  size="small"
                  onClick={() => setViewMode('grid')}
                  sx={{ minWidth: 'auto', px: 1 }}
                >
                  <ViewModule />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'contained' : 'outlined'}
                  size="small"
                  onClick={() => setViewMode('list')}
                  sx={{ minWidth: 'auto', px: 1 }}
                >
                  <ViewList />
                </Button>
              </Box>
            </Box>

            {/* Tag Filters */}
            {availableTags.length > 0 && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                  Filter by tags:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {availableTags.map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      onClick={() => handleTagToggle(tag)}
                      color={selectedTags.includes(tag) ? 'primary' : 'default'}
                      variant={selectedTags.includes(tag) ? 'filled' : 'outlined'}
                      size="small"
                    />
                  ))}
                  {selectedTags.length > 0 && (
                    <Chip
                      label="Clear all"
                      onClick={() => setSelectedTags([])}
                      color="secondary"
                      variant="outlined"
                      size="small"
                    />
                  )}
                </Box>
              </Box>
            )}

            {/* Documents Grid/List */}
            {filteredDocuments.length === 0 ? (
              <Box
                sx={{
                  textAlign: 'center',
                  py: 8,
                  color: 'text.secondary',
                }}
              >
                <CloudUpload sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
                <Typography variant="h6" sx={{ mb: 1 }}>
                  {documents.length === 0 ? 'No documents uploaded yet' : 'No documents match your filters'}
                </Typography>
                <Typography variant="body1">
                  {documents.length === 0
                    ? 'Upload your first document to get started with AI-powered analysis.'
                    : 'Try adjusting your search or filter criteria.'
                  }
                </Typography>
                {documents.length === 0 && (
                  <Button
                    variant="contained"
                    startIcon={<CloudUpload />}
                    onClick={() => setUploadModalOpen(true)}
                    sx={{ mt: 3 }}
                  >
                    Upload Document
                  </Button>
                )}
              </Box>
            ) : (
              <Grid container spacing={3}>
                {filteredDocuments.map((document) => (
                  <Grid
                    item
                    xs={12}
                    sm={viewMode === 'list' ? 12 : 6}
                    md={viewMode === 'list' ? 12 : 4}
                    lg={viewMode === 'list' ? 12 : 3}
                    key={document.id}
                  >
                    <DocumentCard
                      document={document}
                      selected={selectedDocuments.includes(document.id)}
                      onSelect={() => handleDocumentSelect(document.id)}
                      onView={() => handleDocumentView(document.id)}
                      onDelete={() => handleDocumentDelete(document.id)}
                    />
                  </Grid>
                ))}
              </Grid>
            )}

            {/* Stats Footer */}
            <Box sx={{ mt: 4, pt: 3, borderTop: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="body2" color="text.secondary">
                {filteredDocuments.length} of {documents.length} documents
                {selectedDocuments.length > 0 && ` • ${selectedDocuments.length} selected`}
              </Typography>
            </Box>
          </Container>
        </Box>
      </Box>

      {/* Upload Modal */}
      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
      />
    </Box>
  );
};
