// components/Table.jsx
import React from 'react';

function colorBgForRow(pen_color) {
    if (!pen_color) return undefined;
    if (pen_color === 'red') return { background: '#fff0f0' };    // light red
    if (pen_color === 'black') return { background: '#f8f9fa' };  // light grey
    return undefined;
}

function Table({ metadata, data }) {
    if (!Array.isArray(data) || data.length === 0 || !metadata?.columns) return <div>No table data</div>;

    // Include extra meta columns if any rows have them
    const extraCols = ['pen_color', 'ownership_type', 'confidence', 'page', 'notes'];
    const presentExtras = extraCols.filter(c => data.some(r => typeof r[c] !== 'undefined' && r[c] !== null));

    const columns = [...metadata.columns, ...presentExtras];

    return (
        <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
                <tr>
                    {columns.map((col, i) => (
                        <th key={i} style={{ border: '1px solid #ddd', padding: 8, background: '#f4f4f4', textTransform: 'uppercase', fontSize: 12 }}>{col}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {data.map((row, rowIndex) => (
                    <tr key={rowIndex} style={colorBgForRow(row.pen_color)}>
                        {columns.map((col, colIndex) => (
                            <td key={colIndex} style={{ border: '1px solid #ddd', padding: 8, fontSize: 13 }}>
                                {(typeof row[col] === 'number') ? row[col] : (row[col] || '')}
                                {col === 'confidence' && row.confidence ? <div style={{ fontSize: 11, color: '#666' }}>{(row.confidence * 100).toFixed(0)}%</div> : null}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default Table;
