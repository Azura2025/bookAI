import React from 'react';
import {
  Box,
  Typography,
  Avatar,
  CircularProgress,
  Paper,
  useTheme,
} from '@mui/material';
import { ChatMessage as ChatMessageType } from '../types';
import { CitationBadge } from './CitationBadge';

interface ChatMessageProps {
  message: ChatMessageType;
  onCitationClick?: (citation: any) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onCitationClick }) => {
  const theme = useTheme();

  if (message.isLoading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2 }}>
        <Avatar
          sx={{
            bgcolor: theme.palette.primary.main,
            width: 32,
            height: 32,
          }}
        >
          AI
        </Avatar>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={16} />
          <Typography variant="body2" color="text.secondary">
            Thinking...
          </Typography>
        </Box>
      </Box>
    );
  }

  const isUser = message.role === 'user';

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 2,
        p: 2,
        alignItems: 'flex-start',
        backgroundColor: isUser ? 'transparent' : theme.palette.grey[50],
        borderRadius: 2,
        mb: 1,
      }}
    >
      {/* Avatar */}
      <Avatar
        sx={{
          width: 32,
          height: 32,
          bgcolor: isUser ? theme.palette.primary.main : theme.palette.secondary.main,
        }}
      >
        {isUser ? 'U' : 'AI'}
      </Avatar>

      {/* Message Content */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {isUser ? 'You' : 'DocAssist AI'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {message.timestamp.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Typography>
        </Box>

        {/* Message Text */}
        <Typography
          variant="body1"
          sx={{
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {message.content}
        </Typography>

        {/* Citations */}
        {message.citations && message.citations.length > 0 && (
          <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {message.citations.map((citation, index) => (
              <CitationBadge
                key={index}
                citation={citation}
                onClick={() => onCitationClick?.(citation)}
              />
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};
