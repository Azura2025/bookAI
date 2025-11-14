import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
  Chip,
  useTheme,
} from '@mui/material';
import {
  Dashboard,
  Chat,
  Description,
  Collections,
  AutoStories,
  Slideshow,
  Audiotrack,
  Settings,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useChatStore } from '../stores/useChatStore';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  variant?: 'permanent' | 'temporary';
}

const navigationItems = [
  { path: '/dashboard', label: 'Dashboard', icon: Dashboard },
  { path: '/chat', label: 'Chat', icon: Chat },
  { path: '/viewer', label: 'Document Viewer', icon: Description },
  { path: '/summary', label: 'Summary', icon: AutoStories },
  { path: '/collections', label: 'Collections', icon: Collections },
  { path: '/flashcards', label: 'Flashcards', icon: AutoStories },
  { path: '/mindmap', label: 'Mind Map', icon: Collections },
  { path: '/presentation', label: 'Presentation', icon: Slideshow },
  { path: '/audio', label: 'Audio', icon: Audiotrack },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  onClose,
  variant = 'permanent'
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { chats, currentChatId } = useChatStore();

  const handleNavigation = (path: string) => {
    navigate(path);
    if (variant === 'temporary') {
      onClose();
    }
  };

  const drawerContent = (
    <Box sx={{ width: 280, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          DocAssist
        </Typography>
        <Typography variant="body2" color="text.secondary">
          AI-Powered Document Assistant
        </Typography>
      </Box>

      {/* Navigation */}
      <List sx={{ flex: 1, overflow: 'auto' }}>
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                selected={isActive}
                sx={{
                  mx: 1,
                  my: 0.5,
                  borderRadius: 1,
                  '&.Mui-selected': {
                    backgroundColor: theme.palette.primary.main + '20',
                    '&:hover': {
                      backgroundColor: theme.palette.primary.main + '30',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Icon
                    sx={{
                      color: isActive ? theme.palette.primary.main : theme.palette.text.secondary
                    }}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                  }}
                />
                {item.path === '/chat' && chats.length > 0 && (
                  <Chip
                    label={chats.length}
                    size="small"
                    sx={{
                      ml: 1,
                      height: 18,
                      fontSize: '0.7rem',
                      backgroundColor: theme.palette.primary.main + '20',
                      color: theme.palette.primary.main,
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      {/* Recent Chats Section */}
      {chats.length > 0 && (
        <>
          <Divider />
          <Box sx={{ p: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
              Recent Chats
            </Typography>
            <List dense>
              {chats.slice(0, 3).map((chat) => (
                <ListItem key={chat.id} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    onClick={() => handleNavigation(`/chat/${chat.id}`)}
                    selected={currentChatId === chat.id}
                    sx={{
                      borderRadius: 1,
                      py: 0.5,
                      px: 1,
                      '&.Mui-selected': {
                        backgroundColor: theme.palette.primary.main + '20',
                      },
                    }}
                  >
                    <ListItemText
                      primary={chat.title}
                      primaryTypographyProps={{
                        fontSize: '0.8rem',
                        noWrap: true,
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        </>
      )}

      {/* Footer */}
      <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}`, mt: 'auto' }}>
        <Typography variant="caption" color="text.secondary">
          © 2024 DocAssist
        </Typography>
      </Box>
    </Box>
  );

  if (variant === 'temporary') {
    return (
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile.
        }}
        sx={{
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 280,
          },
        }}
      >
        {drawerContent}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 280,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 280,
          boxSizing: 'border-box',
          borderRight: `1px solid ${theme.palette.divider}`,
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};
