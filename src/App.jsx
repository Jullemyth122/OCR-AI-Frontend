// App.jsx
import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';

import './scss/styles.scss';

import UploadForm from './components/UploadForm.jsx';
import DocumentList from './components/DocumentList.jsx';
import DocumentView from './components/DocumentView.jsx';

function Header() {
  return (
    <header className="header" role="banner">
      <div className="header__brand">
        <div className="logo">OCR</div>
        <div>
          <div className="header__title">OCR Manager</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Scan → Extract → Manage</div>
        </div>
      </div>

      <nav className="header__actions" aria-label="Main">
        <Link to="/" className="btn secondary" aria-label="Documents">Documents</Link>
        <Link to="/upload" className="btn">Upload</Link>
      </nav>
    </header>
  );
}

function App() {
  return (
    <div className="app">
      <Header />
      <div className="layout">
        <aside className="sidebar panel">
          <h3 style={{ margin: 0 }}>Quick Actions</h3>
          <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
            <Link to="/upload" className="btn">New Upload</Link>
            <a href="#" onClick={(e) => { e.preventDefault(); window.location.reload(); }} className="btn secondary">Refresh</a>
          </div>
        </aside>

        <main className="main">
          <Routes>
            <Route path="/" element={<DocumentList />} />
            <Route path="/upload" element={<UploadForm />} />
            <Route path="/document/:id" element={<DocumentView />} />
            <Route path="*" element={<div className="panel">No route matched. <Link to="/">Back to Documents</Link></div>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
