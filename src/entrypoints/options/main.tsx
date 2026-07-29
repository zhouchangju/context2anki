import { createRoot } from 'react-dom/client';
import { OptionsApp } from './options-app';
import './options.css';

const root = document.getElementById('root');
if (!root) throw new Error('Options root not found');
createRoot(root).render(<OptionsApp />);
