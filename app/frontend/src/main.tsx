import React from 'react';
import { createRoot } from 'react-dom/client';
import StandalonePracticalApp from './standalone/StandalonePracticalApp';
import './standalone.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Could not find the practical preview root element.');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <StandalonePracticalApp />
  </React.StrictMode>,
);
