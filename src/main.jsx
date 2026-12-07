import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { installStaleBuildRecovery } from './utils/staleBuild';

installStaleBuildRecovery();

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
