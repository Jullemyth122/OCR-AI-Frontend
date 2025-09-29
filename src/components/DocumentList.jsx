// components/DocumentList.jsx
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../scss/styles.scss';

export default function DocumentList() {
    const [docs, setDocs] = useState([]);
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(null);
    const previewRef = useRef(null);

    useEffect(() => {
        fetch('/backside/documents.PHP')
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(data => setDocs(Array.isArray(data) ? data : []))
            .catch(err => {
                console.error('Failed to load documents', err);
                alert('Failed to load documents');
            });
    }, []);

    useEffect(() => {
        if (!selected) return;
        const doc = docs.find(d => d._id === selected);
        if (!doc) return;
        const html = Array.isArray(doc.text) ? doc.text.join('\n') : (doc.text || '');
        if (/<[a-z][\s\S]*>/i.test(html) && previewRef.current) {
            previewRef.current.srcdoc = html;
            previewRef.current.style.display = 'block';
            previewRef.current.onload = () => {
                try {
                    const body = previewRef.current.contentWindow?.document?.body;
                    if (body) previewRef.current.style.height = body.scrollHeight + 'px';
                } catch (e) { /* ignore cross-origin */ }
            };
        } else if (previewRef.current) {
            previewRef.current.style.display = 'none';
        }
    }, [selected, docs]);

    const filtered = docs.filter(d =>
        (d.title || 'Untitled').toLowerCase().includes(query.toLowerCase())
        || (Array.isArray(d.text) ? d.text.join(' ') : (d.text || '')).toLowerCase().includes(query.toLowerCase())
    );

    return (
        <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ width: 360 }}>
                <div className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Documents</h3>
                        <small style={{ color: 'var(--muted)' }}>{docs.length}</small>
                    </div>

                    <div style={{ marginTop: 12 }} className="search">
                        <input className="input" placeholder="Search title or text..." value={query} onChange={e => setQuery(e.target.value)} />
                        <button className="btn secondary" onClick={() => setQuery('')}>Clear</button>
                    </div>

                    <div className="list" style={{ marginTop: 12 }}>
                        {filtered.length === 0 && <div style={{ color: 'var(--muted)' }}>No documents yet.</div>}
                        {filtered.map(d => (
                            <div key={d._id} className="card" role="article" aria-label={d.title}>
                                <div style={{ width: 44, height: 44, borderRadius: 8, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151', fontWeight: 700 }}>
                                    {(d.title || 'U').slice(0, 1).toUpperCase()}
                                </div>
                                <div className="card__meta">
                                    <div className="card__title">{d.title || 'Untitled'}</div>
                                    <div className="card__sub">{d.description && Array.isArray(d.description) ? (d.description[0].description?.slice(0, 80) || '') : ''}</div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <Link to={`/document/${d._id}`} state={{ doc: d }} className="btn" style={{ fontSize: 12, padding: '6px 10px' }}>Open</Link>
                                    <button className="btn secondary" onClick={() => setSelected(d._id)} style={{ fontSize: 12, padding: '6px 8px' }}>Preview</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div style={{ flex: 1 }}>
                <div className="panel">
                    <h4 style={{ margin: 0 }}>Preview</h4>
                    <div style={{ marginTop: 12 }}>
                        <div className="preview">
                            <iframe ref={previewRef} title="doc-preview" className="iframe" style={{ display: 'none' }} />
                            <div style={{ color: 'var(--muted)', paddingTop: 8 }}>
                                Select a document from the list and click <strong>Preview</strong> to see the rendered HTML here.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
