import React from 'react';
import {
  Chip,
  Tooltip,
  Box,
  Typography,
  useTheme,
} from '@mui/material';
import { Citation } from '../types';

interface CitationBadgeProps {
  citation: Citation;
  onClick?: () => void;
}

export const CitationBadge: React.FC<CitationBadgeProps> = ({ citation, onClick }) => {
  const theme = useTheme();

  const getDocumentColor = (docId: string) => {
    // Simple hash function to assign colors based on document ID
    const colors = [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      '#10B981', // emerald
      '#F59E0B', // amber
      '#EF4444', // red
      '#8B5CF6', // violet
      '#06B6D4', // cyan
    ];
    const hash = docId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const color = getDocumentColor(citation.documentId);

  return (
    <Tooltip
      title={
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {citation.documentName}
          </Typography>
          <Typography variant="caption" display="block">
            Page {citation.page || 'N/A'} • Score: {(citation.score * 100).toFixed(1)}%
          </Typography>
          {citation.snippet && (
            <Typography variant="caption" display="block" sx={{ mt: 1, fontStyle: 'italic' }}>
              "{citation.snippet.substring(0, 100)}{citation.snippet.length > 100 ? '...' : ''}"
            </Typography>
          )}
        </Box>
      }
      arrow
    >
      <Chip
        label={`[${citation.page || '?'}]`}
        size="small"
        onClick={onClick}
        sx={{
          backgroundColor: color + '20',
          color: color,
          border: `1px solid ${color}40`,
          fontSize: '0.75rem',
          fontWeight: 600,
          cursor: onClick ? 'pointer' : 'default',
          '&:hover': {
            backgroundColor: color + '30',
            transform: 'scale(1.05)',
          },
          transition: 'all 0.2s ease-in-out',
        }}
      />
    </Tooltip>
  );
};
