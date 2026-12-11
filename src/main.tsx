import React from 'react';
import { createRoot } from 'react-dom/client';
import '@pluginwoman/t-ds';
import './app.css';
import { HomePage } from './components/new-home/HomePage';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HomePage />
  </React.StrictMode>,
);
