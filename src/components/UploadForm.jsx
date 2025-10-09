// components/UploadForm.jsx
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../scss/styles.scss';

function UploadForm() {
    const [imageDataUrls, setImageDataUrls] = useState([]);
    const navigate = useNavigate();
    const fileInputRef = useRef();

    const [progress, setProgress] = useState('');  // For streaming updates

    const handleFiles = (event) => {
        setImageDataUrls([]);
        const files = event.target.files || event.dataTransfer?.files;
        if (!files?.length) return;

        let processed = 0;
        const urls = [];

        Array.from(files).forEach((file) => {
            if (!(file.type.startsWith("image/") || file.type.includes("pdf"))) {
                processed++;
                if (processed === files.length) setImageDataUrls(urls);
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                urls.push(e.target.result);
                processed++;
                if (processed === files.length) {
                    setImageDataUrls(urls);
                }
            };
            reader.readAsDataURL(file);
        });
    };

    // const submitForm = async (event) => {
    //     event.preventDefault();
    //     if (!imageDataUrls.length) { alert("Please select at least one image."); return; }
    //     if (!window.confirm("Do you really want to submit the form?")) return;

    //     const payload = { scan: imageDataUrls };
    //     try {
    //         const response = await fetch("/backside/documents.PHP", {
    //             method: "POST",
    //             headers: { "Content-Type": "application/json" },
    //             body: JSON.stringify(payload),
    //         });
    //         if (!response.ok) { const err = (await response.json()).error; alert(err?.message || 'Failed'); return; }
    //         // Read stream
    //         const reader = response.body.getReader();
    //         const decoder = new TextDecoder();
    //         let fullData = '';

    //         while (true) {
    //             const { done, value } = await reader.read();
    //             if (done) break;
    //             const chunk = decoder.decode(value);
    //             fullData += chunk;
    //             try {
    //                 const partial = JSON.parse(fullData);
    //                 setProgress(partial.summary || 'Processing...');  // Show summary or metadata
    //             } catch { setProgress('Processing...'); }
    //         }

    //         const data = JSON.parse(fullData);
    //         alert('Document created successfully!');
    //         navigate(`/document/${data._id}`);
    //     } catch (err) {
    //         console.error(err);
    //         alert('Upload failed: ' + err.message);
    //     }
    // };

    const submitForm = async (event) => {
        event.preventDefault();
        if (!imageDataUrls.length) { alert("Please select at least one image."); return; }
        if (!window.confirm("Do you really want to submit the form?")) return;

        const payload = { scan: imageDataUrls };
        try {
            setProgress('Processing...');  // Show initial progress
            const response = await fetch("/backside/documents.PHP", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                const err = await response.json();
                alert(err?.message || 'Failed');
                return;
            }

            const data = await response.json();  // Directly parse as JSON
            setProgress('');  // Clear progress
            alert('Document created successfully!');
            navigate(`/document/${data._id}`);
        } catch (err) {
            console.error(err);
            alert('Upload failed: ' + err.message);
            setProgress('');  // Clear on error
        }
    };

    return (
        <div className="panel">
            <h2>Upload Scans --- Progress: {progress} </h2>
            <form onSubmit={submitForm} style={{ marginTop: 12 }}>
                <div className="upload">
                    <label className="drop" htmlFor="file-input" onDrop={(e) => { e.preventDefault(); handleFiles(e); }} onDragOver={(e) => e.preventDefault()}>
                        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Drag & drop files here</div>
                        <div style={{ color: 'var(--muted)', fontSize: 13 }}>Images or PDFs (multi-page supported)</div>
                        <input id="file-input" ref={fileInputRef} type="file" accept="image/*,application/pdf" multiple style={{ display: 'none' }} onChange={handleFiles} />
                        <div style={{ marginTop: 12 }}>
                            <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>Choose files</button>
                        </div>

                        {imageDataUrls.length > 0 && (
                            <div className="thumb-row">
                                {imageDataUrls.map((u, i) => (<img key={i} src={u} className="thumb" alt={`preview-${i}`} />))}
                            </div>
                        )}
                    </label>

                    <div style={{ width: 220 }}>
                        <div style={{ marginBottom: 12 }}><strong>Options</strong></div>
                        <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                            Option inputs (language, OCR level) can be added here.
                        </div>
                        <div style={{ marginTop: 12 }}>
                            <button type="submit" className="btn">Submit & Save</button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}

export default UploadForm;
