import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Avatar,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  CloudUpload,
  Chat,
  Description,
  Analytics,
  Security,
  Speed,
  CheckCircle,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

const features = [
  {
    icon: CloudUpload,
    title: 'Multi-Format Upload',
    description: 'Upload PDFs, Word docs, PowerPoint, audio, and video files with automatic processing.',
  },
  {
    icon: Chat,
    title: 'AI-Powered Chat',
    description: 'Ask questions about your documents and get instant answers with citations.',
  },
  {
    icon: Description,
    title: 'Document Analysis',
    description: 'Extract insights, summaries, and key information from complex documents.',
  },
  {
    icon: Analytics,
    title: 'Smart Summaries',
    description: 'Generate detailed or brief summaries with customizable depth and focus.',
  },
  {
    icon: Security,
    title: 'Secure & Private',
    description: 'Your documents stay private with enterprise-grade security and encryption.',
  },
  {
    icon: Speed,
    title: 'Lightning Fast',
    description: 'Get answers in seconds with optimized AI processing and smart caching.',
  },
];

const testimonials = [
  {
    name: 'Sarah Johnson',
    role: 'Product Manager',
    avatar: 'SJ',
    content: 'DocAssist has revolutionized how our team works with documentation. The AI chat feature saves hours every week.',
  },
  {
    name: 'Michael Chen',
    role: 'Research Analyst',
    avatar: 'MC',
    content: 'The citation feature is incredible. I can quickly verify information sources and share accurate insights.',
  },
  {
    name: 'Emily Davis',
    role: 'Legal Counsel',
    avatar: 'ED',
    content: 'Perfect for legal document review. The AI understands context and provides relevant case citations.',
  },
];

export const LandingPage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/login');
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: 'background.default' }}>
      <Navbar />

      {/* Hero Section */}
      <Box
        sx={{
          backgroundColor: 'background.paper',
          py: { xs: 8, md: 12 },
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.5rem', md: '3.5rem' },
                  fontWeight: 600,
                  mb: 2,
                  lineHeight: 1.2,
                  color: 'text.primary',
                }}
              >
                Chat with Your
                <Box component="span" sx={{ color: 'primary.main' }}>
                  {' '}Documents
                </Box>
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  fontSize: { xs: '1.25rem', md: '1.5rem' },
                  mb: 4,
                  color: 'text.secondary',
                  lineHeight: 1.4,
                }}
              >
                Upload documents and ask questions. Get instant answers with citations,
                summaries, and insights powered by advanced AI.
              </Typography>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleGetStarted}
                  sx={{
                    px: 4,
                    py: 1.5,
                    fontSize: '1rem',
                    fontWeight: 600,
                    borderRadius: 2,
                  }}
                >
                  Try for Free
                </Button>

                <Button
                  variant="outlined"
                  size="large"
                  sx={{
                    px: 4,
                    py: 1.5,
                    fontSize: '1rem',
                    borderRadius: 2,
                  }}
                >
                  Watch Demo
                </Button>
              </Box>

              {/* Trust indicators */}
              <Box sx={{ mt: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                <CheckCircle sx={{ color: 'success.main' }} />
                <Typography variant="body2" color="text.secondary">
                  No credit card required • Free forever plan available
                </Typography>
              </Box>
            </Grid>

            {/* Hero Image/Illustration Placeholder */}
            <Grid item xs={12} md={6}>
              <Box
                sx={{
                  height: { xs: 300, md: 400 },
                  backgroundColor: theme.palette.primary.main + '10',
                  borderRadius: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: `2px dashed ${theme.palette.primary.main}30`,
                }}
              >
                <Box sx={{ textAlign: 'center' }}>
                  <CloudUpload
                    sx={{
                      fontSize: 64,
                      color: theme.palette.primary.main,
                      mb: 2,
                      opacity: 0.7,
                    }}
                  />
                  <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                    Document Upload Area
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                    Drag & drop or click to upload
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: { xs: 8, md: 12 }, backgroundColor: 'background.default' }}>
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{
              textAlign: 'center',
              mb: 2,
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 600,
            }}
          >
            Everything you need to work with documents
          </Typography>

          <Typography
            variant="h6"
            sx={{
              textAlign: 'center',
              mb: 6,
              color: 'text.secondary',
              maxWidth: 600,
              mx: 'auto',
            }}
          >
            Powerful AI features designed to make document analysis faster and more accurate
          </Typography>

          <Grid container spacing={4}>
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <Card
                    sx={{
                      height: '100%',
                      transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: theme.shadows[8],
                      },
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: 2,
                          backgroundColor: theme.palette.primary.main + '10',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          mb: 2,
                        }}
                      >
                        <Icon sx={{ fontSize: 28, color: 'primary.main' }} />
                      </Box>

                      <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                        {feature.title}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {feature.description}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* Testimonials Section */}
      <Box sx={{ py: { xs: 8, md: 12 }, backgroundColor: 'background.paper' }}>
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{
              textAlign: 'center',
              mb: 2,
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 600,
            }}
          >
            Loved by professionals worldwide
          </Typography>

          <Typography
            variant="h6"
            sx={{
              textAlign: 'center',
              mb: 6,
              color: 'text.secondary',
              maxWidth: 600,
              mx: 'auto',
            }}
          >
            See what our users say about transforming their document workflow
          </Typography>

          <Grid container spacing={4}>
            {testimonials.map((testimonial, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Card sx={{ height: '100%' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="body1" sx={{ mb: 3, fontStyle: 'italic' }}>
                      "{testimonial.content}"
                    </Typography>

                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar
                        sx={{
                          width: 40,
                          height: 40,
                          mr: 2,
                          bgcolor: theme.palette.primary.main,
                        }}
                      >
                        {testimonial.avatar}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {testimonial.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {testimonial.role}
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box
        sx={{
          py: { xs: 8, md: 12 },
          backgroundColor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h2"
            sx={{
              textAlign: 'center',
              mb: 2,
              fontSize: { xs: '2rem', md: '2.5rem' },
              fontWeight: 600,
            }}
          >
            Ready to transform your document workflow?
          </Typography>

          <Typography
            variant="h5"
            sx={{
              textAlign: 'center',
              mb: 4,
              opacity: 0.9,
            }}
          >
            Join thousands of professionals using DocAssist to work smarter with documents
          </Typography>

          <Box sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleGetStarted}
              sx={{
                px: 6,
                py: 2,
                fontSize: '1.125rem',
                fontWeight: 600,
                backgroundColor: 'common.white',
                color: 'primary.main',
                '&:hover': {
                  backgroundColor: 'grey.100',
                },
              }}
            >
              Get Started Free
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          py: 4,
          backgroundColor: 'background.paper',
          borderTop: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            © 2024 DocAssist. All rights reserved. Built with AI for document intelligence.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};
