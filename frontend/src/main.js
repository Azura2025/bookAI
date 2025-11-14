// Test React loading with dynamic imports
console.log('React app starting...');

const initApp = async () => {
  console.log('Initializing React app...');
  const rootElement = document.getElementById('root');

  if (!rootElement) {
    console.error('Root element not found!');
    rootElement.innerHTML = '<h1>Root element not found!</h1>';
    return;
  }

  try {
    // Update status
    rootElement.innerHTML = '<h2>Loading React...</h2>';

    // Dynamic imports
    const React = await import('react');
    const ReactDOM = await import('react-dom/client');
    const App = await import('./App');

    const root = ReactDOM.createRoot(rootElement);
    root.render(
      React.createElement(React.StrictMode, null,
        React.createElement(App.default, null)
      )
    );
    console.log('React app rendered successfully!');
  } catch (error) {
    console.error('Error rendering React app:', error);
    // Fallback
    rootElement.innerHTML = `
      <div style="padding: 20px; font-family: Arial, sans-serif; background: #ffebee; border: 1px solid #f44336;">
        <h1 style="color: #d32f2f;">React Loading Failed</h1>
        <p>Error: ${error.message}</p>
        <p>But JavaScript execution is working!</p>
      </div>
    `;
  }
};

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
