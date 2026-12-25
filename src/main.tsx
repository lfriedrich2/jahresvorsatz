import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './responsive.css';
import './activityBulk.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
