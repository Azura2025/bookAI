import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Divider,
  Avatar,
  TextField,
  Button,
  Alert,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Person,
  Palette,
  Security,
  Notifications,
  Storage,
} from '@mui/icons-material';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { useUserStore } from '../stores/useUserStore';
import { useTheme as useThemeContext } from '../theme/ThemeProvider';

export const SettingsPage: React.FC = () => {
  const theme = useTheme();
  const { mode, toggleTheme } = useThemeContext();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const { user, isAuthenticated } = useUserStore();

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [retentionEnabled, setRetentionEnabled] = useState(true);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleProfileUpdate = async () => {
    setSaving(true);
    try {
      // Profile updates through Clerk would require additional setup
      // For now, this is disabled
      setMessage({ type: 'info', text: 'Profile updates coming soon' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setProfileData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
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

        <Container maxWidth="md" sx={{ py: 4 }}>
          <Typography variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
            Settings
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Manage your account preferences and application settings.
          </Typography>

          {message && (
            <Alert severity={message.type} sx={{ mb: 3 }}>
              {message.text}
            </Alert>
          )}

          {/* Account Settings */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Person sx={{ mr: 2, color: theme.palette.primary.main }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Account Information
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Avatar
                sx={{
                  width: 64,
                  height: 64,
                  mr: 3,
                  bgcolor: theme.palette.primary.main,
                }}
              >
                {user?.name?.charAt(0) || 'U'}
              </Avatar>
              <Box>
                <Typography variant="h6">{user?.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                label="Full Name"
                value={profileData.name}
                onChange={handleInputChange('name')}
                sx={{ flex: 1, minWidth: 200 }}
              />
              <TextField
                label="Email"
                type="email"
                value={profileData.email}
                onChange={handleInputChange('email')}
                sx={{ flex: 1, minWidth: 200 }}
                disabled // Email changes might require verification
              />
            </Box>

            <Box sx={{ mt: 3 }}>
              <Button
                variant="contained"
                onClick={handleProfileUpdate}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Box>
          </Paper>

          {/* Appearance Settings */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Palette sx={{ mr: 2, color: theme.palette.primary.main }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Appearance
              </Typography>
            </Box>

            <FormControlLabel
              control={
                <Switch
                  checked={mode === 'dark'}
                  onChange={toggleTheme}
                  color="primary"
                />
              }
              label="Dark mode"
            />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 4 }}>
              Toggle between light and dark themes
            </Typography>
          </Paper>

          {/* Privacy & Security */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Security sx={{ mr: 2, color: theme.palette.primary.main }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Privacy & Security
              </Typography>
            </Box>

            <FormControlLabel
              control={
                <Switch
                  checked={retentionEnabled}
                  onChange={(e) => setRetentionEnabled(e.target.checked)}
                  color="primary"
                />
              }
              label="Enable data retention"
            />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 4, mb: 2 }}>
              Allow DocAssist to retain your documents for improved AI responses
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Your documents are encrypted and never shared with third parties.
              You can delete your data at any time.
            </Typography>

            <Divider sx={{ my: 3 }} />

            <Box>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 500 }}>
                Danger Zone
              </Typography>
              <Button variant="outlined" color="error">
                Delete Account
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
                Permanently delete your account and all associated data
              </Typography>
            </Box>
          </Paper>

          {/* Notifications (Placeholder) */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Notifications sx={{ mr: 2, color: theme.palette.primary.main }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Notifications
              </Typography>
            </Box>

            <Typography variant="body2" color="text.secondary">
              Notification preferences will be available in a future update.
            </Typography>
          </Paper>

          {/* Storage (Placeholder) */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Storage sx={{ mr: 2, color: theme.palette.primary.main }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Storage & Usage
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">Documents uploaded</Typography>
              <Typography variant="body2">0 MB of 100 MB</Typography>
            </Box>

            <Box sx={{
              height: 8,
              bgcolor: theme.palette.grey[200],
              borderRadius: 4,
              overflow: 'hidden'
            }}>
              <Box sx={{
                width: '10%',
                height: '100%',
                bgcolor: theme.palette.primary.main,
                borderRadius: 4,
              }} />
            </Box>

            <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
              Free plan: 100 MB storage limit
            </Typography>
          </Paper>

          {/* Version Info */}
          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              DocAssist v1.0.0 • Built with React & Material-UI
            </Typography>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};
