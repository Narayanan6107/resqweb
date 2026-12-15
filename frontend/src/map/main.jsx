import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../app/App.css';
import OutageMap from './OutageMap.jsx';
import { mockOutages } from './mockOutages.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <main className="page map-demo">
      <h1>Coimbatore outage map</h1>
      <OutageMap outages={mockOutages} />
    </main>
  </StrictMode>,
);
