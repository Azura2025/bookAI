import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  IconButton,
  Chip,
  Box,
  Menu,
  MenuItem,
  useTheme,
} from '@mui/material';
import {
  Description,
  PictureAsPdf,
  Slideshow,
  Audiotrack,
  VideoFile,
  MoreVert,
  Delete,
  Edit,
  Visibility,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { Document } from '../types';

interface DocumentCardProps {
  document: Document;
  selected?: boolean;
  onSelect?: () => void;
  onView?: () => void;
  onDelete?: () => void;
  onEditTags?: () => void;
}

const getDocumentIcon = (type: Document['type']) => {
  switch (type) {
    case 'pdf':
      return PictureAsPdf;
    case 'pptx':
      return Slideshow;
    case 'audio':
      return Audiotrack;
    case 'video':
      return VideoFile;
    default:
      return Description;
  }
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  selected = false,
  onSelect,
  onView,
  onDelete,
  onEditTags,
}) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const Icon = getDocumentIcon(document.type);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleAction = (action: () => void) => {
    action();
    handleMenuClose();
  };

  return (
    <Card
      sx={{
        height: '100%',
        cursor: onSelect ? 'pointer' : 'default',
        border: selected ? `2px solid ${theme.palette.primary.main}` : undefined,
        backgroundColor: selected ? theme.palette.primary.main + '08' : undefined,
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: theme.shadows[4],
        },
      }}
      onClick={onSelect}
    >
      <CardContent sx={{ pb: 1 }}>
        {/* File Icon and Type */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 1,
              backgroundColor: theme.palette.primary.main + '10',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mr: 2,
            }}
          >
            <Icon sx={{ fontSize: 24, color: theme.palette.primary.main }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 600,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {document.originalName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {document.type.toUpperCase()} • {formatFileSize(document.size)}
            </Typography>
          </Box>
        </Box>

        {/* Status and Date */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Chip
              label={document.status}
              size="small"
              color={
                document.status === 'ready'
                  ? 'success'
                  : document.status === 'processing'
                  ? 'warning'
                  : document.status === 'error'
                  ? 'error'
                  : 'default'
              }
              sx={{ textTransform: 'capitalize' }}
            />
          </Box>

          <Typography variant="body2" color="text.secondary">
            Uploaded {format(document.uploadDate, 'MMM d, yyyy')}
          </Typography>

          {/* Page count for documents */}
          {document.pageCount && (
            <Typography variant="body2" color="text.secondary">
              {document.pageCount} pages
            </Typography>
          )}

          {/* Duration for audio/video */}
          {document.duration && (
            <Typography variant="body2" color="text.secondary">
              {Math.floor(document.duration / 60)}:{(document.duration % 60).toString().padStart(2, '0')}
            </Typography>
          )}
        </Box>

        {/* Tags */}
        {document.tags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
            {document.tags.slice(0, 3).map((tag) => (
              <Chip
                key={tag}
                label={tag}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', height: 24 }}
              />
            ))}
            {document.tags.length > 3 && (
              <Chip
                label={`+${document.tags.length - 3} more`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', height: 24 }}
              />
            )}
          </Box>
        )}
      </CardContent>

      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Box>
          {onView && (
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); onView(); }}>
              <Visibility fontSize="small" />
            </IconButton>
          )}
        </Box>

        <IconButton size="small" onClick={handleMenuOpen}>
          <MoreVert fontSize="small" />
        </IconButton>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          {onEditTags && (
            <MenuItem onClick={() => handleAction(onEditTags)}>
              <Edit fontSize="small" sx={{ mr: 1 }} />
              Edit Tags
            </MenuItem>
          )}
          {onDelete && (
            <MenuItem onClick={() => handleAction(onDelete)} sx={{ color: 'error.main' }}>
              <Delete fontSize="small" sx={{ mr: 1 }} />
              Delete
            </MenuItem>
          )}
        </Menu>
      </CardActions>
    </Card>
  );
};
