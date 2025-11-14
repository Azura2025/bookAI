import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  IconButton,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Chip,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Send,
  Add,
  Delete,
  Description,
  Chat as ChatIcon,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { ChatMessage } from '../components/ChatMessage';
import { PageRangeSlider } from '../components/PageRangeSlider';
import { useChatStore } from '../stores/useChatStore';
import { useDocumentStore } from '../stores/useDocumentStore';
import { useUserStore } from '../stores/useUserStore';

export const ChatPage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { chatId } = useParams<{ chatId: string }>();

  const { user, isAuthenticated } = useUserStore();
  const { documents, selectedDocuments, setSelectedDocuments } = useDocumentStore();
  const {
    chats,
    currentChatId,
    isLoading,
    pageRange,
    maxCitations,
    sendMessage,
    selectChat,
    createChat,
    deleteChat,
    setPageRange,
    setMaxCitations,
    getCurrentChat,
    getChatMessages,
  } = useChatStore();

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [messageInput, setMessageInput] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(selectedDocuments);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated, navigate]);

  // Select chat based on URL parameter
  useEffect(() => {
    if (chatId && chatId !== currentChatId) {
      selectChat(chatId);
    }
  }, [chatId, currentChatId, selectChat]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [getCurrentChat()?.messages]);

  // Update selected documents when global selection changes
  useEffect(() => {
    setSelectedDocIds(selectedDocuments);
  }, [selectedDocuments]);

  const currentChat = getCurrentChat();
  const messages = currentChat ? getChatMessages(currentChat.id) : [];

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !currentChat) return;

    const messageToSend = messageInput.trim();
    setMessageInput('');

    await sendMessage(messageToSend);
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleNewChat = async () => {
    const newChatId = await createChat(selectedDocIds);
    navigate(`/chat/${newChatId}`);
  };

  const handleDeleteChat = async (chatId: string) => {
    if (window.confirm('Are you sure you want to delete this chat?')) {
      await deleteChat(chatId);
      if (currentChatId === chatId) {
        navigate('/chat');
      }
    }
  };

  const handleDocumentSelection = (docId: string) => {
    setSelectedDocIds(prev =>
      prev.includes(docId)
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const handleCitationClick = (citation: any) => {
    // Navigate to document viewer with citation highlight
    navigate(`/viewer/${citation.documentId}?page=${citation.page}&highlight=${encodeURIComponent(citation.snippet)}`);
  };

  const availableDocuments = documents.filter(doc => doc.status === 'ready');

  if (!isAuthenticated) {
    return null;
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

        <Box sx={{ flex: 1, display: 'flex' }}>
          {/* Left Panel - Chat List */}
          <Box
            sx={{
              width: isMobile ? '100%' : 300,
              borderRight: `1px solid ${theme.palette.divider}`,
              display: isMobile && !currentChat ? 'block' : isMobile ? 'none' : 'block',
            }}
          >
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Add />}
                onClick={handleNewChat}
                disabled={selectedDocIds.length === 0}
              >
                New Chat
              </Button>
            </Box>

            <List sx={{ overflow: 'auto', maxHeight: 'calc(100vh - 140px)' }}>
              {chats.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <ChatIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="body2" color="text.secondary">
                    No chats yet. Create your first chat to get started.
                  </Typography>
                </Box>
              ) : (
                chats.map((chat) => (
                  <ListItem key={chat.id} disablePadding>
                    <ListItemButton
                      selected={currentChatId === chat.id}
                      onClick={() => navigate(`/chat/${chat.id}`)}
                      sx={{
                        py: 1.5,
                        px: 2,
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>
                            {chat.title}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Typography component="span" variant="caption" color="text.secondary">
                              {chat.documentIds.length} docs • {chat.messages.length} messages
                            </Typography>
                          </Box>
                        }
                      />
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                        sx={{ ml: 1 }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </ListItemButton>
                  </ListItem>
                ))
              )}
            </List>
          </Box>

          {/* Main Panel - Chat */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {currentChat ? (
              <>
                {/* Chat Header */}
                <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {currentChat.title}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                    {currentChat.documentIds.map((docId) => {
                      const doc = documents.find(d => d.id === docId);
                      return doc ? (
                        <Chip
                          key={docId}
                          label={doc.originalName}
                          size="small"
                          variant="outlined"
                          icon={<Description />}
                        />
                      ) : null;
                    })}
                  </Box>
                </Box>

                {/* Messages */}
                <Box sx={{ flex: 1, overflow: 'auto', p: 0 }}>
                  {messages.length === 0 ? (
                    <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                      <ChatIcon sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
                      <Typography variant="h6" sx={{ mb: 1 }}>
                        Start a conversation
                      </Typography>
                      <Typography variant="body2">
                        Ask questions about your documents and get AI-powered answers with citations.
                      </Typography>
                    </Box>
                  ) : (
                    messages.map((message) => (
                      <ChatMessage
                        key={message.id}
                        message={message}
                        onCitationClick={handleCitationClick}
                      />
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </Box>

                {/* Input */}
                <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth
                      multiline
                      maxRows={4}
                      placeholder="Ask a question about your documents..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      disabled={isLoading}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2,
                        },
                      }}
                    />
                    <IconButton
                      color="primary"
                      onClick={handleSendMessage}
                      disabled={!messageInput.trim() || isLoading}
                      sx={{ alignSelf: 'flex-end' }}
                    >
                      <Send />
                    </IconButton>
                  </Box>
                </Box>
              </>
            ) : (
              <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                <ChatIcon sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
                <Typography variant="h6" sx={{ mb: 1 }}>
                  Select a chat or create a new one
                </Typography>
                <Typography variant="body2">
                  Choose documents from the right panel and start chatting.
                </Typography>
              </Box>
            )}
          </Box>

          {/* Right Panel - Controls */}
          <Box
            sx={{
              width: isMobile ? '100%' : 320,
              borderLeft: `1px solid ${theme.palette.divider}`,
              display: isMobile && currentChat ? 'none' : 'block',
            }}
          >
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Document Selection
              </Typography>
            </Box>

            <Box sx={{ p: 2, overflow: 'auto', maxHeight: 'calc(100vh - 200px)' }}>
              {/* Document List */}
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                Available Documents ({availableDocuments.length})
              </Typography>

              <List dense>
                {availableDocuments.map((doc) => (
                  <ListItem key={doc.id} disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      onClick={() => handleDocumentSelection(doc.id)}
                      selected={selectedDocIds.includes(doc.id)}
                      sx={{
                        borderRadius: 1,
                        py: 1,
                        '&.Mui-selected': {
                          backgroundColor: theme.palette.primary.main + '20',
                        },
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>
                            {doc.originalName}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {doc.type.toUpperCase()} • {doc.pageCount ? `${doc.pageCount} pages` : 'Ready'}
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>

              {availableDocuments.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  No documents available. Upload some documents first.
                </Typography>
              )}

              <Divider sx={{ my: 2 }} />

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

              <Divider sx={{ my: 2 }} />

              {/* Max Citations */}
              <FormControl fullWidth size="small">
                <InputLabel>Max Citations</InputLabel>
                <Select
                  value={maxCitations}
                  label="Max Citations"
                  onChange={(e) => setMaxCitations(Number(e.target.value))}
                >
                  <MenuItem value={1}>1 citation</MenuItem>
                  <MenuItem value={3}>3 citations</MenuItem>
                  <MenuItem value={5}>5 citations</MenuItem>
                  <MenuItem value={10}>10 citations</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
