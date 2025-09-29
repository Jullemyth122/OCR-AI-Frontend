// components/DocumentView.jsx
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import '../scss/styles.scss';

function DocumentView() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    const [doc, setDoc] = useState(() => location.state?.doc || null);
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState(() => (location.state?.doc?.title || ''));
    const outputRef = useRef(null);

    const docTextToHtml = (text) => (Array.isArray(text) ? text.join('\n') : (text || ''));

    useEffect(() => {
        if (!doc) return setTitle('');
        setTitle(doc.title || '');
    }, [doc]);

    useEffect(() => {
        // if navigation passed doc, set it
        const passed = location.state?.doc;
        if (passed) {
            setDoc(passed);
            return;
        }
    }, [id, location.state, navigate]);

    // update iframe when doc changes
    useEffect(() => {
        if (!doc) return;
        const html = docTextToHtml(doc.text);
        const iframe = outputRef.current;
        if (!iframe) return;
        const onLoad = () => {
            try {
                const body = iframe.contentWindow?.document?.body;
                if (body) iframe.style.height = body.scrollHeight + 'px';
            } catch (e) { }
        };
        iframe.addEventListener('load', onLoad);
        if (/<[a-z][\s\S]*>/i.test(html)) {
            iframe.style.display = 'block';
            // timestamp comment to force reload if same html used many times
            iframe.srcdoc = html + `\n<!-- ts:${Date.now()} -->`;
            // fallback
            const t = setTimeout(onLoad, 250);
            return () => { iframe.removeEventListener('load', onLoad); clearTimeout(t); };
        } else {
            iframe.style.display = 'none';
            iframe.srcdoc = '';
        }
    }, [doc]);

    const handleUpdate = async () => {
        try {
            const response = await fetch('/backside/documents', {
                method: 'PUT',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, title }),
            });
            if (!response.ok) throw new Error('Update failed');
            const updated = await response.json();
            setEditing(false);
            setDoc(updated);
            setTitle(updated.title || '');
        } catch (err) {
            alert('Error updating: ' + err.message);
        }
    };

    const renderDescription = (d) => {
        if (!d) return <em>No description</em>;
        if (Array.isArray(d)) {
            return d.map((entry, i) => (
                <div key={i} className="meta__section">
                    {entry.description && <div><strong>Summary</strong><div style={{ marginTop: 8 }}>{entry.description}</div></div>}
                    {entry.keywords && Array.isArray(entry.keywords) && (
                        <div style={{ marginTop: 10 }}>
                            <strong>Keywords</strong>
                            <div className="tags" style={{ marginTop: 8 }}>
                                {entry.keywords.map((k, j) => (<span key={j} className="tag">{k}</span>))}
                            </div>
                        </div>
                    )}
                    {entry.createdAt && <div style={{ marginTop: 10 }}><small>Created: {new Date(entry.createdAt).toLocaleString()}</small></div>}
                </div>
            ));
        }
        return <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(d, null, 2)}</pre>;
    };

    if (!doc) return <div className="panel">Loading document…</div>;

    return (
        <div>
            <div className="panel" style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h2 style={{ margin: 0 }}>{doc.title || 'Untitled'}</h2>
                        <div style={{ color: 'var(--muted)', fontSize: 13 }}>{doc.scan?.length ? `${doc.scan.length} page(s)` : ''}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        {editing ? (
                            <>
                                <button className="btn" onClick={handleUpdate}>Save</button>
                                <button className="btn secondary" onClick={() => setEditing(false)}>Cancel</button>
                            </>
                        ) : (
                            <button className="btn" onClick={() => setEditing(true)}>Edit Title</button>
                        )}
                    </div>
                </div>
            </div>

            <div className="panel preview-wrap">
                <div className="preview">
                    <iframe ref={outputRef} title="document-preview" className="iframe" style={{ display: 'none' }} />
                    {!((Array.isArray(doc.text) ? doc.text.join('\n') : doc.text || '').match(/<[a-z][\s\S]*>/i)) && (
                        <pre style={{ whiteSpace: 'pre-wrap', padding: 12, borderRadius: 8 }}>{Array.isArray(doc.text) ? doc.text.join('\n') : (doc.text || 'No text available')}</pre>
                    )}
                </div>

                <aside className="meta">
                    <div className="meta__section">
                        <strong>Details</strong>
                        <div style={{ marginTop: 8 }}>
                            <div><strong>Title</strong><div style={{ color: 'var(--muted)' }}>{doc.title || 'Untitled'}</div></div>
                            <div style={{ marginTop: 8 }}><strong>ID</strong><div style={{ color: 'var(--muted)' }}>{doc._id}</div></div>
                        </div>
                    </div>

                    <div className="meta__section">
                        <strong>OCR Summary</strong>
                        <div style={{ marginTop: 8 }}>
                            {renderDescription(doc.description)}
                        </div>
                    </div>

                    <div className="meta__section">
                        <strong>Actions</strong>
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <a className="btn" href={`#download-${doc._id}`} onClick={(e) => {
                                e.preventDefault();
                                // download current iframe html
                                const htmlContent = (document.querySelector('iframe[title="document-preview"]')?.srcdoc) || '';
                                const blob = new Blob([htmlContent], { type: 'text/html' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url; a.download = `${(doc.title || 'document').replace(/\s+/g, '_')}.html`; a.click(); a.remove();
                                URL.revokeObjectURL(url);
                            }}>Download</a>

                            <button className="btn secondary" onClick={() => { if (window.confirm('Delete this document?')) { fetch('/backside/documents', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: doc._id }) }).then(() => navigate('/')); } }}>Delete</button>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}

export default DocumentView;
