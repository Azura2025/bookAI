import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  IconButton,
  useTheme,
} from '@mui/material';
import {
  CloudUpload,
  CheckCircle,
  Error,
  Close,
  InsertDriveFile,
} from '@mui/icons-material';
import { useDocumentStore } from '../stores/useDocumentStore';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({ open, onClose }) => {
  const theme = useTheme();
  const { uploadDocument, uploads } = useDocumentStore();
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const acceptedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'video/mp4',
    'video/avi',
    'video/mov',
  ];

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      handleFiles(droppedFiles);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      handleFiles(selectedFiles);
    }
  };

  const handleFiles = (fileList: File[]) => {
    const validFiles = fileList.filter(file => acceptedTypes.includes(file.type));
    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    for (const file of files) {
      await uploadDocument(file);
    }
    setFiles([]);
    onClose();
  };

  const getFileIcon = (file: File) => {
    const type = file.type;
    if (type.includes('pdf')) return <InsertDriveFile sx={{ color: '#DC2626' }} />;
    if (type.includes('word')) return <InsertDriveFile sx={{ color: '#2563EB' }} />;
    if (type.includes('presentation')) return <InsertDriveFile sx={{ color: '#DC2626' }} />;
    if (type.includes('audio')) return <InsertDriveFile sx={{ color: '#7C3AED' }} />;
    if (type.includes('video')) return <InsertDriveFile sx={{ color: '#059669' }} />;
    return <InsertDriveFile />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getUploadStatus = (filename: string) => {
    return uploads.find(upload => upload.filename === filename);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Typography component="div" variant="h6" sx={{ fontWeight: 600 }}>
          Upload Documents
        </Typography>
        <Typography component="div" variant="body2" color="text.secondary">
          Upload PDFs, Word documents, PowerPoint presentations, audio, or video files
        </Typography>
      </DialogTitle>

      <DialogContent>
        {/* Upload Area */}
        <Box
          sx={{
            border: `2px dashed ${dragActive ? theme.palette.primary.main : theme.palette.divider}`,
            borderRadius: 2,
            p: 4,
            textAlign: 'center',
            backgroundColor: dragActive ? theme.palette.primary.main + '08' : 'transparent',
            transition: 'all 0.2s ease-in-out',
            cursor: 'pointer',
            mb: 3,
          }}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <CloudUpload
            sx={{
              fontSize: 48,
              color: dragActive ? theme.palette.primary.main : theme.palette.text.secondary,
              mb: 2,
            }}
          />
          <Typography variant="h6" sx={{ mb: 1 }}>
            Drag & drop files here
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            or click to browse files
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Supported formats: PDF, DOCX, PPTX, MP3, WAV, MP4, AVI, MOV
          </Typography>

          <input
            id="file-input"
            type="file"
            multiple
            accept={acceptedTypes.join(',')}
            onChange={handleFileInput}
            style={{ display: 'none' }}
          />
        </Box>

        {/* File List */}
        {files.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Files to Upload ({files.length})
            </Typography>

            <List>
              {files.map((file, index) => {
                const upload = getUploadStatus(file.name);
                return (
                  <ListItem
                    key={index}
                    sx={{
                      border: `1px solid ${theme.palette.divider}`,
                      borderRadius: 1,
                      mb: 1,
                      backgroundColor: theme.palette.background.paper,
                    }}
                  >
                    <ListItemIcon>
                      {getFileIcon(file)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography component="span" variant="body1" sx={{ fontWeight: 500 }}>
                            {file.name}
                          </Typography>
                          {upload && (
                            <Chip
                              label={upload.status}
                              size="small"
                              color={
                                upload.status === 'completed'
                                  ? 'success'
                                  : upload.status === 'error'
                                  ? 'error'
                                  : 'primary'
                              }
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            {formatFileSize(file.size)} • {file.type}
                          </Typography>
                          {upload && upload.status === 'uploading' && (
                            <LinearProgress
                              variant="determinate"
                              value={upload.progress}
                              sx={{ mt: 1, height: 4, borderRadius: 2 }}
                            />
                          )}
                        </Box>
                      }
                    />
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      disabled={upload?.status === 'uploading'}
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </ListItem>
                );
              })}
            </List>
          </Box>
        )}

        {/* Upload Progress */}
        {uploads.length > 0 && (
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Upload Progress
            </Typography>
            {uploads.map((upload) => (
              <Box key={upload.fileId} sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">{upload.filename}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {upload.status === 'completed' && <CheckCircle sx={{ color: 'success.main' }} />}
                    {upload.status === 'error' && <Error sx={{ color: 'error.main' }} />}
                    <Typography variant="caption" color="text.secondary">
                      {upload.status}
                    </Typography>
                  </Box>
                </Box>
                <LinearProgress
                  variant={upload.status === 'uploading' ? 'determinate' : 'indeterminate'}
                  value={upload.status === 'uploading' ? upload.progress : undefined}
                  color={upload.status === 'error' ? 'error' : 'primary'}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={onClose} variant="outlined">
          Cancel
        </Button>
        <Button
          onClick={handleUpload}
          variant="contained"
          disabled={files.length === 0}
        >
          Upload {files.length > 0 && `(${files.length})`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
