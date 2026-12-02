import SalesBrochureEditor from './components/SalesBrochureEditor';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { PublicSigningApp } from './components/PublicSigningApp.tsx';
import './index.css';

const signingMatch = window.location.pathname.match(/^\/sign\/([^/]+)\/?$/);
const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    {signingMatch ? <PublicSigningApp token={decodeURIComponent(signingMatch[1])} /> : /^\/sales-brochure\/?$/.test(window.location.pathname) ? <AuthGate><SalesBrochureEditor /></AuthGate> : <AuthGate><App /></AuthGate>}
  </StrictMode>,
);
