import React from 'react';
import ReactDOM from 'react-dom/client';
import '@pastel-studio/react/styles.css';
import './touch.css';
import { TouchApp } from './TouchApp';

// The phone and tablet design as a page of its own (touch.html), because the touch mode belongs on a document's
// root: the documentation shows it in frames of a device's size. The hash is the screen it opens on: #album.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <TouchApp start={window.location.hash.slice(1)} />
  </React.StrictMode>
);
