// Simple test without React
console.log('TypeScript module is loading!');

const rootElement = document.getElementById('root');
if (rootElement) {
  rootElement.innerHTML = `
    <div style="padding: 20px; font-family: Arial, sans-serif; background: #f0f0f0;">
      <h1 style="color: #1e40af;">DocAssist Test</h1>
      <p>TypeScript is working! Module system is functioning.</p>
      <button onclick="alert('Button clicked!')">Test Button</button>
    </div>
  `;
  console.log('DOM updated successfully!');
} else {
  console.error('Root element not found!');
}
