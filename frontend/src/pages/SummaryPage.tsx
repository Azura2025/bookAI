import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  List,
  ListItem,
  ListItemText,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Description,
  AutoStories,
  Summarize,
} from '@mui/icons-material';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { PageRangeSlider } from '../components/PageRangeSlider';
import { CitationBadge } from '../components/CitationBadge';
import { useDocumentStore } from '../stores/useDocumentStore';
import { useUserStore } from '../stores/useUserStore';
import { summaryApi } from '../api';

export const SummaryPage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const { user, isAuthenticated } = useUserStore();
  const { documents, selectedDocuments, setSelectedDocuments } = useDocumentStore();

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(selectedDocuments);
  const [detailLevel, setDetailLevel] = useState<'brief' | 'detailed'>('brief');
  const [pageRange, setPageRange] = useState<[number, number]>([1, 100]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [citations, setCitations] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Update selected documents when global selection changes
  useEffect(() => {
    setSelectedDocIds(selectedDocuments);
  }, [selectedDocuments]);

  const availableDocuments = documents.filter(doc => doc.status === 'ready');

  const handleDocumentSelection = (docId: string) => {
    setSelectedDocIds(prev =>
      prev.includes(docId)
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const handleGenerateSummary = async () => {
    if (selectedDocIds.length === 0) {
      setError('Please select at least one document');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setSummary(null);
    setCitations([]);

    try {
      const response = await summaryApi.generateSummary({
        documentIds: selectedDocIds,
        detailLevel,
        pageRange,
      });

      setSummary(response.summary);
      setCitations(response.citations);
    } catch (err) {
      setError('Failed to generate summary. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCitationClick = (citation: any) => {
    // Navigate to document viewer with citation highlight
    window.open(`/viewer/${citation.documentId}?page=${citation.page}&highlight=${encodeURIComponent(citation.snippet)}`, '_blank');
  };

  if (!isAuthenticated) {
    return null;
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

        <Container maxWidth="xl" sx={{ py: 3, flex: 1 }}>
          <Typography variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
            Document Summarization
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Generate AI-powered summaries of your documents with citations and key insights.
          </Typography>

          <Box sx={{ display: 'flex', gap: 4, height: 'calc(100vh - 200px)' }}>
            {/* Left Panel - Controls */}
            <Box sx={{ width: isMobile ? '100%' : 320 }}>
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                  Document Selection
                </Typography>

                <List sx={{ maxHeight: 300, overflow: 'auto' }}>
                  {availableDocuments.map((doc) => (
                    <ListItem key={doc.id} disablePadding sx={{ mb: 0.5 }}>
                      <Button
                        fullWidth
                        variant={selectedDocIds.includes(doc.id) ? 'contained' : 'outlined'}
                        onClick={() => handleDocumentSelection(doc.id)}
                        sx={{
                          justifyContent: 'flex-start',
                          py: 1.5,
                          textTransform: 'none',
                        }}
                        startIcon={<Description />}
                      >
                        <Box sx={{ textAlign: 'left' }}>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {doc.originalName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {doc.type.toUpperCase()} • {doc.pageCount ? `${doc.pageCount} pages` : 'Ready'}
                          </Typography>
                        </Box>
                      </Button>
                    </ListItem>
                  ))}
                </List>

                {availableDocuments.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                    No documents available. Upload some documents first.
                  </Typography>
                )}
              </Paper>

              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                  Summary Settings
                </Typography>

                {/* Detail Level */}
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Detail Level</InputLabel>
                  <Select
                    value={detailLevel}
                    label="Detail Level"
                    onChange={(e) => setDetailLevel(e.target.value as 'brief' | 'detailed')}
                  >
                    <MenuItem value="brief">Brief Summary</MenuItem>
                    <MenuItem value="detailed">Detailed Summary</MenuItem>
                  </Select>
                </FormControl>

                {/* Page Range */}
                <Typography variant="body2" sx={{ fontWeight: 500, mb: 2 }}>
                  Page Range
                </Typography>
                <PageRangeSlider
                  min={1}
                  max={100}
                  value={pageRange}
                  onChange={setPageRange}
                />

                {/* Generate Button */}
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={handleGenerateSummary}
                  disabled={selectedDocIds.length === 0 || isGenerating}
                  startIcon={isGenerating ? <CircularProgress size={20} /> : <Summarize />}
                  sx={{ mt: 3 }}
                >
                  {isGenerating ? 'Generating...' : 'Generate Summary'}
                </Button>

                {selectedDocIds.length === 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Select documents to generate a summary
                  </Typography>
                )}
              </Paper>
            </Box>

            {/* Right Panel - Results */}
            <Box sx={{ flex: 1 }}>
              <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                  Summary Results
                </Typography>

                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}

                {!summary && !isGenerating && (
                  <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <Box>
                      <AutoStories sx={{ fontSize: 64, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
                      <Typography variant="h6" color="text.secondary">
                        No summary generated yet
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Select documents and click "Generate Summary" to get started
                      </Typography>
                    </Box>
                  </Box>
                )}

                {isGenerating && (
                  <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <CircularProgress size={48} sx={{ mb: 2 }} />
                      <Typography variant="h6">Generating Summary...</Typography>
                      <Typography variant="body2" color="text.secondary">
                        This may take a few moments
                      </Typography>
                    </Box>
                  </Box>
                )}

                {summary && (
                  <Box sx={{ flex: 1, overflow: 'auto' }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      {detailLevel === 'brief' ? 'Brief' : 'Detailed'} Summary
                    </Typography>

                    <Typography variant="body1" sx={{ mb: 3, lineHeight: 1.6 }}>
                      {summary}
                    </Typography>

                    {citations.length > 0 && (
                      <Box>
                        <Typography variant="h6" sx={{ mb: 2 }}>
                          Citations ({citations.length})
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {citations.map((citation, index) => (
                            <CitationBadge
                              key={index}
                              citation={citation}
                              onClick={() => handleCitationClick(citation)}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}

                    {/* Selected Documents Info */}
                    <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
                      <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                        Based on {selectedDocIds.length} document{selectedDocIds.length !== 1 ? 's' : ''}:
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {selectedDocIds.map((docId) => {
                          const doc = documents.find(d => d.id === docId);
                          return doc ? (
                            <Chip
                              key={docId}
                              label={doc.originalName}
                              size="small"
                              variant="outlined"
                              icon={<Description fontSize="small" />}
                            />
                          ) : null;
                        })}
                      </Box>
                    </Box>
                  </Box>
                )}
              </Paper>
            </Box>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};
