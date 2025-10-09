// components/DocumentView.jsx
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Table from './Table.jsx';  // New import
import '../scss/styles.scss';

function DocumentView() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [filterOwnership, setFilterOwnership] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');  // NEW: State for search term
    const [currentPage, setCurrentPage] = useState(1);  // NEW: State for current page
    const [rowsPerPage] = useState(10);  // NEW: Rows per page (adjustable)
    const [selectedField, setSelectedField] = useState('all');  // NEW: State for selected search field

    const [doc, setDoc] = useState(() => location.state?.doc || null);
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState(() => (location.state?.doc?.title || ''));
    const [parsedText, setParsedText] = useState(null);  // New: Parsed JSON
    const outputRef = useRef(null);

    // inside DocumentView.jsx (replace the existing parsing useEffect)
    useEffect(() => {
        if (!doc) return setTitle('');
        setTitle(doc.title || '');

        // Prefer structured_data field (server-saved) — it's the canonical source for tabular results
        if (doc.structured_data && Object.keys(doc.structured_data).length) {
            setParsedText(doc.structured_data);
            return;
        }

        // Fallback: parse JSON stored in doc.text (legacy)
        try {
            const text = Array.isArray(doc.text) ? doc.text.join('\n') : (doc.text || '');
            if (text.trim().startsWith('{')) {
                const json = JSON.parse(text);
                setParsedText(json);
            } else {
                setParsedText(null);
            }
        } catch (e) {
            setParsedText(null);
        }
    }, [doc]);

    useEffect(() => {
        // if navigation passed doc, set it
        const passed = location.state?.doc;
        if (passed) {
            setDoc(passed);
            return;
        }
    }, [id, location.state, navigate]);

    // update iframe when doc changes (fallback for HTML)
    useEffect(() => {
        if (!doc || parsedText) return;  // Skip if parsed as JSON
        const html = Array.isArray(doc.text) ? doc.text.join('\n') : (doc.text || '');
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
            iframe.srcdoc = html + `\n<!-- ts:${Date.now()} -->`;
            const t = setTimeout(onLoad, 250);
            return () => { iframe.removeEventListener('load', onLoad); clearTimeout(t); };
        } else {
            iframe.style.display = 'none';
            iframe.srcdoc = '';
        }
    }, [doc, parsedText]);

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

    const allRows = parsedText?.data || [];
    const filteredByOwnership = filterOwnership === 'all' ? allRows : allRows.filter(r => (r.ownership_type || '').toLowerCase() === filterOwnership);
    
    // NEW: Search filtering (case-insensitive search across all fields or selected field)
    const searchedRows = filteredByOwnership.filter(row => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        if (selectedField === 'all') {
            return Object.values(row).some(value => String(value).toLowerCase().includes(term));
        } else {
            const value = row[selectedField];
            return String(value).toLowerCase().includes(term);
        }
    });

    // NEW: Pagination logic
    const totalRows = searchedRows.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const indexOfLastRow = currentPage * rowsPerPage;
    const indexOfFirstRow = indexOfLastRow - rowsPerPage;
    const currentRows = searchedRows.slice(indexOfFirstRow, indexOfLastRow);

    // NEW: Change page handler
    const paginate = (pageNumber) => setCurrentPage(pageNumber);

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
                    {parsedText ? (  // Render table if parsed
                        <>
                            {parsedText.summary && <div style={{ marginBottom: 16 }}>{parsedText.summary}</div>}

                            <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
                                <div style={{ fontSize: 13, color: 'var(--muted)' }}>Filter by ownership</div>
                                <button className={`btn ${filterOwnership === 'all' ? '' : 'secondary'}`} onClick={() => setFilterOwnership('all')}>All</button>
                                <button className={`btn ${filterOwnership === 'usufruct' ? '' : 'secondary'}`} onClick={() => setFilterOwnership('usufruct')}>Usufruct</button>
                                <button className={`btn ${filterOwnership === 'rental' ? '' : 'secondary'}`} onClick={() => setFilterOwnership('rental')}>Rental</button>
                            </div>

                            {/* NEW: Search input with field selector */}
                            <div style={{ marginBottom: 12, display: 'flex', gap: 8 }}>
                                <select 
                                    value={selectedField} 
                                    onChange={(e) => {
                                        setSelectedField(e.target.value);
                                        setCurrentPage(1);  // Reset page
                                    }}
                                    style={{ padding: 8 }}
                                >
                                    <option value="all">All Fields</option>
                                    {parsedText.metadata?.columns?.map((col) => (
                                        <option key={col} value={col}>{col}</option>
                                    ))}
                                </select>
                                <input 
                                    type="text" 
                                    placeholder="Search by name, cause, etc..." 
                                    value={searchTerm} 
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1);  // Reset to first page on search
                                    }} 
                                    style={{ padding: 8, flex: 1 }}
                                />
                            </div>

                            <Table metadata={parsedText.metadata} data={currentRows} />

                            {/* NEW: Pagination controls */}
                            {totalPages > 1 && (
                                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16, gap: 8 }}>
                                    <button 
                                        className="btn secondary" 
                                        onClick={() => paginate(currentPage - 1)} 
                                        disabled={currentPage === 1}
                                    >
                                        Previous
                                    </button>
                                    <span>Page {currentPage} of {totalPages}</span>
                                    <button 
                                        className="btn secondary" 
                                        onClick={() => paginate(currentPage + 1)} 
                                        disabled={currentPage === totalPages}
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <iframe ref={outputRef} title="document-preview" className="iframe" style={{ display: 'none' }} />
                            {!((Array.isArray(doc.text) ? doc.text.join('\n') : doc.text || '').match(/<[a-z][\s\S]*>/i)) && (
                                <pre style={{ whiteSpace: 'pre-wrap', padding: 12, borderRadius: 8 }}>{Array.isArray(doc.text) ? doc.text.join('\n') : (doc.text || 'No text available')}</pre>
                            )}
                        </>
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
                                let content = (document.querySelector('iframe[title="document-preview"]')?.srcdoc) || '';
                                if (parsedText) {
                                    // For JSON, download as JSON
                                    content = JSON.stringify(parsedText, null, 2);
                                    const blob = new Blob([content], { type: 'application/json' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url; a.download = `${(doc.title || 'document').replace(/\s+/g, '_')}.json`; a.click(); a.remove();
                                    URL.revokeObjectURL(url);
                                } else {
                                    // Existing HTML download
                                    const blob = new Blob([content], { type: 'text/html' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url; a.download = `${(doc.title || 'document').replace(/\s+/g, '_')}.html`; a.click(); a.remove();
                                    URL.revokeObjectURL(url);
                                }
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