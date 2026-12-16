import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './style.css';
import { InstallerPortal } from './features/installer/InstallerPortal';

createRoot(document.getElementById('root')!).render(<React.StrictMode>{window.location.pathname === '/install' ? <InstallerPortal /> : <App />}</React.StrictMode>);
