import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Paper,
  Button,
  Chip,
  useTheme,
  useMediaQuery,
  CircularProgress,
} from '@mui/material';
import {
  Search,
  ZoomIn,
  ZoomOut,
  NavigateBefore,
  NavigateNext,
  Download,
  ArrowBack,
} from '@mui/icons-material';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { useDocumentStore } from '../stores/useDocumentStore';
import { useUserStore } from '../stores/useUserStore';

// PDF.js imports
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export const DocumentViewer: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { documentId } = useParams<{ documentId: string }>();
  const [searchParams] = useSearchParams();

  const { user, isAuthenticated } = useUserStore();
  const { getDocumentById } = useDocumentStore();

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [document, setDocument] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // PDF-specific state
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [searchTerm, setSearchTerm] = useState('');

  // Highlight parameters from URL
  const highlightPage = searchParams.get('page');
  const highlightText = searchParams.get('highlight');

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated, navigate]);

  // Load document
  useEffect(() => {
    if (documentId) {
      const doc = getDocumentById(documentId);
      if (doc) {
        setDocument(doc);
        setLoading(false);

        // Set initial page if specified in URL
        if (highlightPage) {
          setPageNumber(parseInt(highlightPage, 10));
        }
      } else {
        setError('Document not found');
        setLoading(false);
      }
    }
  }, [documentId, getDocumentById, highlightPage]);

  const handleDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (numPages || 1)) {
      setPageNumber(newPage);
    }
  };

  const handleZoom = (zoomIn: boolean) => {
    setScale(prevScale => {
      const newScale = zoomIn ? prevScale + 0.25 : prevScale - 0.25;
      return Math.max(0.5, Math.min(3.0, newScale));
    });
  };

  const handleDownload = () => {
    if (document?.url) {
      // In a real implementation, this would download the file
      const link = document.createElement('a');
      link.href = document.url;
      link.download = document.originalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderPDFViewer = () => (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* PDF Controls */}
      <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', gap: 1, alignItems: 'center' }}>
        <IconButton onClick={() => handlePageChange(pageNumber - 1)} disabled={pageNumber <= 1}>
          <NavigateBefore />
        </IconButton>

        <TextField
          size="small"
          value={pageNumber}
          onChange={(e) => {
            const page = parseInt(e.target.value, 10);
            if (!isNaN(page)) {
              handlePageChange(page);
            }
          }}
          sx={{ width: 80 }}
          inputProps={{ style: { textAlign: 'center' } }}
        />

        <Typography variant="body2" color="text.secondary">
          of {numPages}
        </Typography>

        <IconButton onClick={() => handlePageChange(pageNumber + 1)} disabled={pageNumber >= (numPages || 1)}>
          <NavigateNext />
        </IconButton>

        <Box sx={{ mx: 2, height: 24, width: 1, bgcolor: 'divider' }} />

        <IconButton onClick={() => handleZoom(false)} disabled={scale <= 0.5}>
          <ZoomOut />
        </IconButton>

        <Typography variant="body2" sx={{ minWidth: 60, textAlign: 'center' }}>
          {Math.round(scale * 100)}%
        </Typography>

        <IconButton onClick={() => handleZoom(true)} disabled={scale >= 3.0}>
          <ZoomIn />
        </IconButton>
      </Box>

      {/* PDF Content */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2, display: 'flex', justifyContent: 'center' }}>
        <Document
          file={document.url}
          onLoadSuccess={handleDocumentLoadSuccess}
          onLoadError={(error) => setError(`Failed to load PDF: ${error.message}`)}
          loading={
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
              <CircularProgress />
            </Box>
          }
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            renderTextLayer={true}
            renderAnnotationLayer={true}
          />
        </Document>
      </Box>
    </Box>
  );

  const renderImageViewer = () => (
    <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
      <Box
        component="img"
        src={document.url}
        alt={document.originalName}
        sx={{
          maxWidth: '100%',
          maxHeight: '70vh',
          objectFit: 'contain',
          borderRadius: 1,
          boxShadow: theme.shadows[4],
        }}
        onError={() => setError('Failed to load image')}
      />
    </Box>
  );

  const renderAudioPlayer = () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Box
        sx={{
          p: 3,
          borderRadius: 2,
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Typography variant="h6" sx={{ mb: 2 }}>
          {document.originalName}
        </Typography>

        <Box
          component="audio"
          controls
          src={document.url}
          sx={{ width: '100%', maxWidth: 400 }}
          onError={() => setError('Failed to load audio')}
        />

        {document.duration && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Duration: {Math.floor(document.duration / 60)}:{(document.duration % 60).toString().padStart(2, '0')}
          </Typography>
        )}
      </Box>
    </Box>
  );

  const renderVideoPlayer = () => (
    <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
      <Box
        component="video"
        controls
        src={document.url}
        sx={{
          maxWidth: '100%',
          maxHeight: '70vh',
          borderRadius: 1,
          boxShadow: theme.shadows[4],
        }}
        onError={() => setError('Failed to load video')}
      />
    </Box>
  );

  const renderContent = () => {
    if (!document) return null;

    switch (document.type) {
      case 'pdf':
        return renderPDFViewer();
      case 'audio':
        return renderAudioPlayer();
      case 'video':
        return renderVideoPlayer();
      default:
        // Assume image for other types
        return renderImageViewer();
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !document) {
    return (
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          variant={isMobile ? 'temporary' : 'permanent'}
        />

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Navbar onMenuClick={() => setSidebarOpen(true)} />

          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Paper sx={{ p: 4, textAlign: 'center', maxWidth: 400 }}>
              <Typography variant="h6" color="error" sx={{ mb: 2 }}>
                {error || 'Document not found'}
              </Typography>
              <Button variant="outlined" onClick={() => navigate('/dashboard')}>
                Back to Dashboard
              </Button>
            </Paper>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        variant={isMobile ? 'temporary' : 'permanent'}
      />

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Header */}
        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={() => navigate('/dashboard')}>
            <ArrowBack />
          </IconButton>

          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {document.originalName}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              <Chip
                label={document.type.toUpperCase()}
                size="small"
                color="primary"
                variant="outlined"
              />
              <Chip
                label={document.status}
                size="small"
                color={document.status === 'ready' ? 'success' : 'warning'}
              />
              {document.pageCount && (
                <Chip
                  label={`${document.pageCount} pages`}
                  size="small"
                  variant="outlined"
                />
              )}
            </Box>
          </Box>

          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={handleDownload}
          >
            Download
          </Button>
        </Box>

        {/* Search Bar */}
        {document.type === 'pdf' && (
          <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
            <TextField
              fullWidth
              placeholder="Search in document..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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
        )}

        {/* Document Content */}
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          {renderContent()}
        </Box>
      </Box>
    </Box>
  );
};
