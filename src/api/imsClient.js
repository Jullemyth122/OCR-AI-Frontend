// src/api/imsClient.js
const BASE = import.meta.env.VITE_IMS_BASE || '/backside'; // dev proxy -> legacy server

async function safeTextParse(res) {
    const text = await res.text();
    try {
        return JSON.parse(text);
    } catch {
        // Not JSON — return raw text (HTML or plaintext)
        return text;
    }
}

function dictPagesToArray(obj) {
    // Convert {"1": {...}, "2": {...}, "overview": {...}} -> [obj["1"], obj["2"], ...]
    if (!obj || typeof obj !== 'object') return null;
    const pageKeys = Object.keys(obj).filter(k => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b));
    if (!pageKeys.length) return null;
    return pageKeys.map(k => obj[k]);
}

/**
 * Call IMS legacy endpoint and normalize response
 * endpointPath: '/document', '/document/texts', '/document/description' (without .PHP)
 * payload: object
 * opts: { apiKey }
 */
export async function callIMS(endpointPath, payload = {}, opts = {}) {
    const url = `${BASE}${endpointPath}.PHP`;
    const res = await fetch(url, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...(opts.apiKey ? { Authorization: `Bearer ${opts.apiKey}` } : {})
        },
        body: JSON.stringify(payload)
    });

    const parsed = await safeTextParse(res);

    // case: returned raw HTML/text
    if (typeof parsed === 'string') {
        return {
            ok: res.ok,
            metadata: null,
            summary: null,
            textHtmlPages: [parsed],
            error: res.ok ? null : { message: parsed, status: res.status }
        };
    }

    // case: object with error field
    if (parsed?.error) {
        return {
            ok: false,
            metadata: parsed.metadata || null,
            summary: parsed.summary || parsed.description || null,
            textHtmlPages: Array.isArray(parsed.text) ? parsed.text : (parsed.text ? [parsed.text] : []),
            error: parsed.error
        };
    }

    // Normalize text field (array or numeric-keyed object)
    let textHtmlPages = [];
    if (Array.isArray(parsed.text)) {
        textHtmlPages = parsed.text;
    } else if (parsed.text && typeof parsed.text === 'object') {
        const arr = dictPagesToArray(parsed.text);
        textHtmlPages = arr || Object.values(parsed.text);
    } else if (parsed.text) {
        textHtmlPages = [parsed.text];
    }

    // If server returned top-level numeric keys instead of `text`
    if (!textHtmlPages.length) {
        const arr = dictPagesToArray(parsed);
        if (arr) textHtmlPages = arr;
    }

    return {
        ok: res.ok,
        metadata: parsed.metadata || null,
        summary: parsed.summary || parsed.description || null,
        textHtmlPages,
        error: parsed.error || null
    };
}
