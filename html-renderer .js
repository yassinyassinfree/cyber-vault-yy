// ══════════════════════════════════════════════════════════════════════════════
// HTML RENDERER v2.0 - Proper HTML parsing and rendering
// ══════════════════════════════════════════════════════════════════════════════

class HtmlRenderer {
    constructor() {
        this.renderedElements = {};
        this.eventBindings = [];
    }

    // ────────────────────────────────────────────────────────────────────────────
    // RENDER HTML PROPERLY (NOT AS TEXT)
    // ────────────────────────────────────────────────────────────────────────────

    renderHtmlContent(htmlString, containerId) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.warn(`Container #${containerId} not found`);
            return null;
        }

        try {
            // Clear previous content
            container.innerHTML = '';

            // Create a temporary wrapper
            const wrapper = document.createElement('div');

            // Set innerHTML to parse the HTML
            wrapper.innerHTML = htmlString;

            // Clone and append to preserve events
            const clonedContent = wrapper.cloneNode(true);

            // Move all children to container
            while (clonedContent.firstChild) {
                const child = clonedContent.firstChild;
                container.appendChild(child);
            }

            // Bind any data attributes or onclick handlers
            this.bindElementEvents(container);

            this.renderedElements[containerId] = {
                html: htmlString,
                container: container,
                timestamp: new Date().toISOString()
            };

            return container;
        } catch (e) {
            console.error('Failed to render HTML:', e);
            container.innerHTML = `<div style="color: #ff003c; padding: 10px; border: 1px solid #ff003c;">❌ Invalid HTML: ${e.message}</div>`;
            return null;
        }
    }

    bindElementEvents(container) {
        // Bind click handlers from data-onclick attributes
        container.querySelectorAll('[data-onclick]').forEach(el => {
            const funcName = el.getAttribute('data-onclick');
            if (window[funcName] && typeof window[funcName] === 'function') {
                el.addEventListener('click', (e) => {
                    e.preventDefault();
                    window[funcName](e);
                });
            }
        });

        // Bind change handlers
        container.querySelectorAll('[data-onchange]').forEach(el => {
            const funcName = el.getAttribute('data-onchange');
            if (window[funcName] && typeof window[funcName] === 'function') {
                el.addEventListener('change', (e) => {
                    window[funcName](e);
                });
            }
        });

        // Bind submit handlers
        container.querySelectorAll('form[data-onsubmit]').forEach(el => {
            const funcName = el.getAttribute('data-onsubmit');
            if (window[funcName] && typeof window[funcName] === 'function') {
                el.addEventListener('submit', (e) => {
                    e.preventDefault();
                    window[funcName](e);
                });
            }
        });
    }

    // ────────────────────────────────────────────────────────────────────────────
    // RENDER WITH PREVIEW (for editor)
    // ────────────────────────────────────────────────────────────────────────────

    renderPreview(htmlString, previewContainerId) {
        const container = document.getElementById(previewContainerId);
        if (!container) return null;

        try {
            container.innerHTML = '';

            const preview = document.createElement('div');
            preview.className = 'html-preview';
            preview.style.cssText = `
        background: rgba(0, 5, 2, 0.97);
        border: 1px solid #00ff41;
        padding: 20px;
        min-height: 200px;
        border-radius: 4px;
        overflow: auto;
        max-height: 400px;
      `;

            // Parse and render
            const wrapper = document.createElement('div');
            wrapper.innerHTML = htmlString;

            const clone = wrapper.cloneNode(true);
            preview.appendChild(clone);

            container.appendChild(preview);

            return preview;
        } catch (e) {
            console.error('Preview render failed:', e);
            container.innerHTML = `<div style="color: #ff003c;">Invalid HTML</div>`;
            return null;
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // GET RENDERED HTML
    // ────────────────────────────────────────────────────────────────────────────

    getRenderedHtml(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return '';
        return container.innerHTML;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // SANITIZE HTML (prevent XSS)
    // ────────────────────────────────────────────────────────────────────────────

    sanitizeHtml(htmlString) {
        const div = document.createElement('div');
        div.textContent = htmlString;
        return div.innerHTML;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // VALIDATE HTML
    // ────────────────────────────────────────────────────────────────────────────

    validateHtml(htmlString) {
        try {
            const div = document.createElement('div');
            div.innerHTML = htmlString;
            return { valid: true, error: null };
        } catch (e) {
            return { valid: false, error: e.message };
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // FORMAT HTML
    // ────────────────────────────────────────────────────────────────────────────

    formatHtml(htmlString) {
        try {
            // Simple formatting: add newlines after closing tags
            let formatted = htmlString;
            formatted = formatted.replace(/></g, '>\n<');
            formatted = formatted.replace(/(<[^>]+>)/g, (match) => {
                return match;
            });
            return formatted;
        } catch (e) {
            return htmlString;
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // MINIFY HTML
    // ────────────────────────────────────────────────────────────────────────────

    minifyHtml(htmlString) {
        return htmlString
            .replace(/\s+/g, ' ')
            .replace(/>\s+</g, '><')
            .trim();
    }

    // ────────────────────────────────────────────────────────────────────────────
    // EXTRACT ELEMENTS
    // ────────────────────────────────────────────────────────────────────────────

    extractElements(htmlString) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = htmlString;

        const elements = [];
        wrapper.querySelectorAll('*').forEach(el => {
            elements.push({
                tag: el.tagName.toLowerCase(),
                class: el.className,
                id: el.id,
                text: el.textContent.substring(0, 50)
            });
        });

        return elements;
    }
}

// ════════════════════════════════════════════════════════════════════════════
// EXPORT
// ════════════════════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
    module.exports = HtmlRenderer;
}