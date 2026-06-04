// ══════════════════════════════════════════════════════════════════════════════
// WIDGET SYSTEM v3.0 - Advanced Features
// ══════════════════════════════════════════════════════════════════════════════

class AdvancedWidgetSystem {
    constructor(supabaseClient) {
        this.sb = supabaseClient;
        this.userWidgets = {};
        this.pageHtmlCache = {};
        this.currentEditingUser = null;
        this.livePreviewElement = null;
        this.isDraggingFromPreview = false;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // PAGE HTML MANAGEMENT (persistent across pages)
    // ────────────────────────────────────────────────────────────────────────────

    async getPageHtml(pageId) {
        if (!this.sb) return '';
        try {
            const { data, error } = await this.sb
                .from('page_html')
                .select('html_content')
                .eq('page_id', pageId)
                .maybeSingle();

            if (error && error.code !== 'PGRST116') throw error;

            if (data) {
                this.pageHtmlCache[pageId] = data.html_content;
                return data.html_content;
            }
            return '';
        } catch (e) {
            console.error('Failed to load page HTML:', e);
            return '';
        }
    }

    async savePageHtml(pageId, htmlContent, currentUser) {
        if (!this.sb) return false;
        try {
            const now = new Date().toISOString();
            const { error } = await this.sb
                .from('page_html')
                .upsert({
                    page_id: pageId,
                    html_content: htmlContent,
                    saved_by: currentUser,
                    saved_at: now
                }, { onConflict: 'page_id' });

            if (error) throw error;

            this.pageHtmlCache[pageId] = htmlContent;

            // Also update the actual page HTML
            this.applyPageHtmlToPage(pageId, htmlContent);

            return true;
        } catch (e) {
            console.error('Failed to save page HTML:', e);
            return false;
        }
    }

    applyPageHtmlToPage(pageId, htmlContent) {
        // Update the page with the saved HTML
        const pageElement = document.querySelector('[data-page-id="' + pageId + '"]');
        if (pageElement) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = htmlContent;
            pageElement.innerHTML = htmlContent;
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // WIDGET MANAGEMENT WITH PRIVACY
    // ────────────────────────────────────────────────────────────────────────────

    async saveWidget(userId, widget) {
        if (!this.sb) return false;
        try {
            const now = new Date().toISOString();
            const { error } = await this.sb
                .from('user_widgets')
                .upsert({
                    id: widget.id || `${userId}_${Date.now()}`,
                    user_id: userId,
                    widget_type: widget.type || 'custom',
                    title: widget.title,
                    content: widget.content,
                    customHtml: widget.customHtml || null,
                    is_public: widget.is_public || false,
                    is_private: widget.is_private || false,
                    position: { x: widget.x || 10, y: widget.y || 10 },
                    size: { width: widget.width || 200, height: widget.height || 150 },
                    metadata: widget.metadata || {},
                    created_at: widget.created_at || now,
                    updated_at: now,
                    updated_by: getCurrentUser?.() || 'anonymous'
                }, {
                    onConflict: 'id'
                });

            if (error) throw error;
            return true;
        } catch (e) {
            console.error('Failed to save widget:', e);
            return false;
        }
    }

    async loadUserWidgets(userId) {
        if (!this.sb) return [];
        try {
            const { data, error } = await this.sb
                .from('user_widgets')
                .select('*')
                .eq('user_id', userId);

            if (error) throw error;

            this.userWidgets[userId] = data || [];
            return data || [];
        } catch (e) {
            console.error('Failed to load widgets:', e);
            return [];
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // LIVE PREVIEW WITH DRAG-FROM-EDITOR
    // ────────────────────────────────────────────────────────────────────────────

    createLivePreview(htmlContent, previewContainerId) {
        const container = document.getElementById(previewContainerId);
        if (!container) return null;

        // Clear existing preview
        container.innerHTML = '';

        // Create preview frame
        const preview = document.createElement('div');
        preview.className = 'live-preview-frame';
        preview.style.cssText = `
      background: rgba(0, 5, 2, 0.97);
      border: 2px solid #00ff41;
      padding: 20px;
      min-height: 300px;
      position: relative;
      overflow: auto;
      box-shadow: 0 0 20px rgba(0, 255, 65, 0.2);
    `;

        try {
            // Create a temporary container for the HTML
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = htmlContent;

            // Move elements to preview with drag capability
            const elements = tempDiv.querySelectorAll('*');
            elements.forEach(el => {
                el.style.position = 'absolute';
                el.draggable = true;
                el.className = (el.className || '') + ' preview-draggable';

                el.addEventListener('dragstart', (e) => this.handlePreviewDragStart(e, el));
                el.addEventListener('dragend', (e) => this.handlePreviewDragEnd(e, el, preview));
                el.addEventListener('dragover', (e) => e.preventDefault());
            });

            // Append elements to preview
            preview.appendChild(tempDiv);
            container.appendChild(preview);

            this.livePreviewElement = preview;
            return preview;
        } catch (e) {
            console.error('Failed to create preview:', e);
            preview.innerHTML = '<p style="color: #ff003c;">Invalid HTML</p>';
            container.appendChild(preview);
            return preview;
        }
    }

    handlePreviewDragStart(e, element) {
        this.isDraggingFromPreview = true;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('element-html', element.outerHTML);
    }

    handlePreviewDragEnd(e, element, previewContainer) {
        const rect = previewContainer.getBoundingClientRect();
        const x = Math.max(0, e.clientX - rect.left);
        const y = Math.max(0, e.clientY - rect.top);

        element.style.left = x + 'px';
        element.style.top = y + 'px';

        this.isDraggingFromPreview = false;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // ADVANCED HTML EDITOR WITH INLINE WIDGET EDITOR
    // ────────────────────────────────────────────────────────────────────────────

    ensureAdvancedEditorModal() {
        if (document.getElementById('advanced-editor-modal')) return;

        const overlay = document.createElement('div');
        overlay.id = 'advanced-editor-modal';
        overlay.className = 'advanced-editor-modal';
        overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.95);
      z-index: 10000;
      display: none;
      flex-direction: column;
      border: 2px solid #00ff41;
    `;

        const header = document.createElement('div');
        header.style.cssText = `
      background: rgba(0, 255, 65, .05);
      border-bottom: 1px solid #00cc33;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #00ff41;
      font-size: 13px;
      letter-spacing: 2px;
    `;
        header.innerHTML = `
      <span>🛠️ ADVANCED EDITOR (HTML + WIDGETS)</span>
      <button id="advanced-editor-close" style="background: none; border: none; color: #00ff41; cursor: pointer; font-size: 16px;">✕</button>
    `;

        const body = document.createElement('div');
        body.style.cssText = `
      display: flex;
      flex: 1;
      overflow: hidden;
    `;

        // LEFT PANEL - HTML Editor
        const leftPanel = document.createElement('div');
        leftPanel.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      border-right: 1px solid #00cc33;
      padding: 20px;
      overflow-y: auto;
      color: #00ff41;
    `;

        leftPanel.innerHTML = `
      <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px;">📄 PAGE HTML:</label>
      <textarea id="advanced-html-content" placeholder="Paste your HTML here..." style="flex: 1; padding: 12px; background: #000; color: #00ff41; border: 1px solid #00cc33; font-family: monospace; font-size: 11px; margin-bottom: 15px; resize: none;"></textarea>
      
      <div style="display: flex; gap: 10px; margin-bottom: 15px;">
        <button id="advanced-format-btn" style="flex: 1; padding: 10px; background: #00ff41; color: #000; border: none; cursor: pointer; font-weight: bold;">✨ FORMAT</button>
        <button id="advanced-save-html-btn" style="flex: 1; padding: 10px; background: #0a7a1f; color: #00ff41; border: 1px solid #00ff41; cursor: pointer;">💾 SAVE HTML</button>
      </div>

      <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px;">👁️ LIVE PREVIEW:</label>
      <div id="advanced-preview-container" style="flex: 1; overflow: auto; border: 1px solid #00cc33;"></div>
    `;

        // RIGHT PANEL - Widget Editor
        const rightPanel = document.createElement('div');
        rightPanel.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 20px;
      overflow-y: auto;
      color: #00ff41;
      background: rgba(0, 20, 10, 0.5);
    `;

        rightPanel.innerHTML = `
      <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px;">👤 EDIT WIDGETS FOR USER:</label>
      <input id="advanced-user-input" type="text" placeholder="Enter user ID..." style="width: 100%; padding: 8px; background: #000; color: #00ff41; border: 1px solid #00cc33; margin-bottom: 15px; font-family: monospace;">
      
      <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px;">🏷️ WIDGET TITLE:</label>
      <input id="advanced-widget-title" type="text" placeholder="Widget title..." style="width: 100%; padding: 8px; background: #000; color: #00ff41; border: 1px solid #00cc33; margin-bottom: 15px; font-family: monospace;">
      
      <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px;">📝 WIDGET HTML:</label>
      <textarea id="advanced-widget-html" placeholder="<button>Click Me</button>" style="flex: 1; padding: 12px; background: #000; color: #00ff41; border: 1px solid #00cc33; font-family: monospace; font-size: 11px; margin-bottom: 15px; resize: none;"></textarea>
      
      <div style="display: flex; gap: 8px; margin-bottom: 15px;">
        <label style="flex: 1; display: flex; align-items: center; gap: 8px; cursor: pointer; color: #00ff41;">
          <input type="checkbox" id="advanced-widget-public" style="cursor: pointer;"/>
          <span style="font-size: 11px;">PUBLIC</span>
        </label>
        <label style="flex: 1; display: flex; align-items: center; gap: 8px; cursor: pointer; color: #00ff41;">
          <input type="checkbox" id="advanced-widget-private" style="cursor: pointer;"/>
          <span style="font-size: 11px;">PRIVATE</span>
        </label>
      </div>
      
      <div style="display: flex; gap: 10px;">
        <button id="advanced-widget-save-btn" style="flex: 1; padding: 10px; background: #00ff41; color: #000; border: none; cursor: pointer; font-weight: bold;">💾 SAVE WIDGET</button>
        <button id="advanced-widget-delete-btn" style="flex: 1; padding: 10px; background: #ff003c; color: #fff; border: none; cursor: pointer; font-weight: bold;">🗑️ DELETE</button>
      </div>

      <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #00cc33;">
        <label style="font-size: 11px; color: #00cc33; margin-bottom: 8px; display: block;">📋 USER'S WIDGETS:</label>
        <div id="advanced-widgets-list" style="font-size: 10px; color: #00cc33; max-height: 200px; overflow-y: auto;"></div>
      </div>
    `;

        body.appendChild(leftPanel);
        body.appendChild(rightPanel);
        overlay.appendChild(header);
        overlay.appendChild(body);
        document.body.appendChild(overlay);

        // Event listeners
        document.getElementById('advanced-editor-close').onclick = () => this.closeAdvancedEditor();
        document.getElementById('advanced-format-btn').onclick = () => this.formatHtml();
        document.getElementById('advanced-save-html-btn').onclick = () => this.saveHtmlContent();
        document.getElementById('advanced-widget-save-btn').onclick = () => this.saveWidgetFromEditor();
        document.getElementById('advanced-widget-delete-btn').onclick = () => this.deleteWidgetFromEditor();
        document.getElementById('advanced-user-input').addEventListener('change', () => this.loadUserWidgetsInEditor());
        document.getElementById('advanced-html-content').addEventListener('input', () => this.updateLivePreview());
    }

    openAdvancedEditor(pageId) {
        this.ensureAdvancedEditorModal();
        const modal = document.getElementById('advanced-editor-modal');
        modal.dataset.pageId = pageId;
        modal.classList.add('open');

        // Load page HTML
        this.getPageHtml(pageId).then(html => {
            document.getElementById('advanced-html-content').value = html;
            this.updateLivePreview();
        });
    }

    updateLivePreview() {
        const htmlContent = document.getElementById('advanced-html-content').value;
        this.createLivePreview(htmlContent, 'advanced-preview-container');
    }

    formatHtml() {
        const textarea = document.getElementById('advanced-html-content');
        try {
            const html = textarea.value;
            const formatted = html.replace(/></g, '>\n<');
            textarea.value = formatted;
            this.updateLivePreview();
        } catch (e) {
            console.error('Format error:', e);
        }
    }

    async saveHtmlContent() {
        const pageId = document.getElementById('advanced-editor-modal').dataset.pageId;
        const htmlContent = document.getElementById('advanced-html-content').value.trim();

        if (!htmlContent) {
            alert('HTML content is empty');
            return;
        }

        const btn = document.getElementById('advanced-save-html-btn');
        btn.textContent = 'SAVING...';
        btn.disabled = true;

        try {
            const success = await this.savePageHtml(pageId, htmlContent, getCurrentUser?.() || 'anonymous');
            if (success) {
                btn.textContent = '✓ SAVED!';
                setTimeout(() => {
                    btn.textContent = '💾 SAVE HTML';
                    btn.disabled = false;
                }, 1500);
            }
        } catch (e) {
            console.error('Save error:', e);
            btn.textContent = '✗ ERROR';
            btn.disabled = false;
        }
    }

    async loadUserWidgetsInEditor() {
        const userId = document.getElementById('advanced-user-input').value.trim();
        if (!userId) return;

        await this.loadUserWidgets(userId);
        const widgets = this.userWidgets[userId] || [];

        const listDiv = document.getElementById('advanced-widgets-list');
        listDiv.innerHTML = widgets.map(w => `
      <div style="padding: 8px; border-bottom: 1px solid #00cc33; cursor: pointer;" onclick="window.editWidgetInline('${w.id}', '${userId}')">
        <div style="color: #00ff41; font-weight: bold;">${w.title}</div>
        <div style="font-size: 9px; opacity: 0.7;">${w.is_public ? '🌍 PUBLIC' : '🔒 PRIVATE'}</div>
      </div>
    `).join('');
    }

    async saveWidgetFromEditor() {
        const userId = document.getElementById('advanced-user-input').value.trim();
        const title = document.getElementById('advanced-widget-title').value.trim();
        const html = document.getElementById('advanced-widget-html').value.trim();
        const isPublic = document.getElementById('advanced-widget-public').checked;
        const isPrivate = document.getElementById('advanced-widget-private').checked;

        if (!userId || !title) {
            alert('User ID and Title are required');
            return;
        }

        const widget = {
            id: `${userId}_${Date.now()}`,
            title: title,
            content: '',
            customHtml: html,
            is_public: isPublic,
            is_private: isPrivate,
            x: 10,
            y: 10,
            width: 200,
            height: 150
        };

        const btn = document.getElementById('advanced-widget-save-btn');
        btn.textContent = 'SAVING...';
        btn.disabled = true;

        try {
            const success = await this.saveWidget(userId, widget);
            if (success) {
                btn.textContent = '✓ SAVED!';
                this.loadUserWidgetsInEditor();
                setTimeout(() => {
                    btn.textContent = '💾 SAVE WIDGET';
                    btn.disabled = false;
                }, 1500);
            }
        } catch (e) {
            console.error('Save error:', e);
            btn.textContent = '✗ ERROR';
            btn.disabled = false;
        }
    }

    async deleteWidgetFromEditor() {
        const userId = document.getElementById('advanced-user-input').value.trim();
        if (!userId) {
            alert('Select a user first');
            return;
        }

        if (!confirm('Delete this widget?')) return;

        // Implement delete logic
        this.loadUserWidgetsInEditor();
    }

    closeAdvancedEditor() {
        const modal = document.getElementById('advanced-editor-modal');
        if (modal) {
            modal.classList.remove('open');
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // UTILITY
    // ────────────────────────────────────────────────────────────────────────────

    async applyPageHtmlOnLoad(pageId) {
        const html = await this.getPageHtml(pageId);
        if (html) {
            this.applyPageHtmlToPage(pageId, html);
        }
    }
}

// ════════════════════════════════════════════════════════════════════════════
// EXPORT
// ════════════════════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AdvancedWidgetSystem;
}

// Global helper function
window.editWidgetInline = function (widgetId, userId) {
    console.log('Edit widget:', widgetId, 'for user:', userId);
    // Implementation here
};