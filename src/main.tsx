import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ToastProvider } from './components/Toast';
import './style.css';
import { InstallerPortal } from './features/installer/InstallerPortal';

createRoot(document.getElementById('root')!).render(<React.StrictMode><ToastProvider>{window.location.pathname === '/install' ? <InstallerPortal /> : <App />}</ToastProvider></React.StrictMode>);
