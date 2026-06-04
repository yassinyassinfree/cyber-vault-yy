// ══════════════════════════════════════════════════════════════════════════════
// CLOCK CUSTOMIZER v2.0 - Multi-user persistent clock configuration
// ══════════════════════════════════════════════════════════════════════════════

class ClockCustomizer {
    constructor(supabaseClient) {
        this.sb = supabaseClient;
        this.clockConfigs = {};
        this.updateIntervals = {};
    }

    // ────────────────────────────────────────────────────────────────────────────
    // LOAD & SAVE CONFIGS
    // ────────────────────────────────────────────────────────────────────────────

    async loadClockConfig(targetUserId) {
        if (!this.sb) return null;
        try {
            const { data, error } = await this.sb
                .from('clock_configs')
                .select('*')
                .eq('target_user_id', targetUserId)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error && error.code !== 'PGRST116') throw error;

            if (data) {
                this.clockConfigs[targetUserId] = data;
            }
            return data || this.getDefaultConfig();
        } catch (e) {
            console.error('Failed to load clock config:', e);
            return this.getDefaultConfig();
        }
    }

    async saveClockConfig(targetUserId, config, currentUserId) {
        if (!this.sb) return false;
        try {
            const now = new Date().toISOString();
            const { error } = await this.sb
                .from('clock_configs')
                .upsert({
                    id: config.id || `clock_${targetUserId}_${Date.now()}`,
                    user_id: currentUserId,
                    target_user_id: targetUserId,
                    format_12h: config.format_12h ?? true,
                    format: config.format || 'HH:MM:SS',
                    timezone: config.timezone || 'UTC',
                    show_date: config.show_date ?? true,
                    show_seconds: config.show_seconds ?? true,
                    theme: config.theme || 'green',
                    position: config.position || { x: 0, y: 0 },
                    customHtml: config.customHtml || null,
                    metadata: config.metadata || {},
                    updated_at: now,
                    updated_by: currentUserId
                }, {
                    onConflict: 'id'
                });

            if (error) throw error;

            this.clockConfigs[targetUserId] = { ...config, updated_at: now, updated_by: currentUserId };
            return true;
        } catch (e) {
            console.error('Failed to save clock config:', e);
            return false;
        }
    }

    getDefaultConfig() {
        return {
            format_12h: true,
            format: 'HH:MM:SS',
            timezone: 'UTC',
            show_date: true,
            show_seconds: true,
            theme: 'green',
            position: { x: 10, y: 10 },
            customHtml: null,
            metadata: {}
        };
    }

    // ────────────────────────────────────────────────────────────────────────────
    // RENDER CLOCK
    // ────────────────────────────────────────────────────────────────────────────

    renderClock(targetUserId, containerId) {
        const config = this.clockConfigs[targetUserId] || this.getDefaultConfig();
        const container = document.getElementById(containerId);

        if (!container) return;

        const clockEl = document.createElement('div');
        clockEl.id = `clock_${targetUserId}`;
        clockEl.className = 'digital-clock';
        clockEl.style.cssText = `
      font-family: 'VT323', monospace;
      font-size: 24px;
      padding: 10px 15px;
      border: 1px solid var(--${config.theme === 'red' ? 'r' : config.theme === 'yellow' ? 'y' : 'g'});
      background: rgba(0, 5, 2, 0.95);
      color: var(--${config.theme === 'red' ? 'r' : config.theme === 'yellow' ? 'y' : 'g'});
      letter-spacing: 3px;
      text-shadow: 0 0 10px var(--${config.theme === 'red' ? 'r' : config.theme === 'yellow' ? 'y' : 'g'});
      user-select: none;
      cursor: pointer;
      display: inline-block;
      min-width: 250px;
      text-align: center;
    `;

        clockEl.onclick = () => this.openClockEditor(targetUserId, containerId);

        container.appendChild(clockEl);

        // Start the update interval
        this.updateClock(targetUserId);
    }

    updateClock(targetUserId) {
        // Clear existing interval
        if (this.updateIntervals[targetUserId]) {
            clearInterval(this.updateIntervals[targetUserId]);
        }

        const config = this.clockConfigs[targetUserId] || this.getDefaultConfig();
        const clockEl = document.getElementById(`clock_${targetUserId}`);

        if (!clockEl) return;

        // Update immediately
        this.setClockTime(targetUserId, clockEl, config);

        // Update every 100ms for smooth updates
        this.updateIntervals[targetUserId] = setInterval(() => {
            this.setClockTime(targetUserId, clockEl, config);
        }, 100);
    }

    setClockTime(targetUserId, clockEl, config) {
        const now = new Date();
        let timeString = '';

        if (config.customHtml) {
            clockEl.innerHTML = config.customHtml;
            return;
        }

        // Format time based on config
        if (config.format_12h) {
            const hours = now.getHours() % 12 || 12;
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const ampm = now.getHours() >= 12 ? 'PM' : 'AM';

            timeString = `${String(hours).padStart(2, '0')}:${minutes}`;
            if (config.show_seconds) timeString += `:${seconds}`;
            if (config.format_12h) timeString += ` ${ampm}`;
        } else {
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');

            timeString = `${hours}:${minutes}`;
            if (config.show_seconds) timeString += `:${seconds}`;
        }

        if (config.show_date) {
            const dateString = now.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            timeString += `<div style="font-size: 12px; margin-top: 5px; opacity: 0.8;">${dateString}</div>`;
        }

        clockEl.innerHTML = timeString;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // CLOCK EDITOR MODAL
    // ────────────────────────────────────────────────────────────────────────────

    openClockEditor(targetUserId, containerId) {
        this.ensureEditorModal();

        const modal = document.getElementById('clock-editor-modal');
        const config = this.clockConfigs[targetUserId] || this.getDefaultConfig();

        // Populate form with current config
        document.getElementById('clock-format-select').value = config.format_12h ? '12h' : '24h';
        document.getElementById('clock-theme-select').value = config.theme || 'green';
        document.getElementById('clock-show-date').checked = config.show_date ?? true;
        document.getElementById('clock-show-seconds').checked = config.show_seconds ?? true;
        document.getElementById('clock-custom-html').value = config.customHtml || '';

        // Store user ID for saving
        modal.dataset.targetUserId = targetUserId;
        modal.dataset.containerId = containerId;

        modal.classList.add('open');
    }

    ensureEditorModal() {
        if (document.getElementById('clock-editor-modal')) return;

        const overlay = document.createElement('div');
        overlay.id = 'clock-editor-modal';
        overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.95);
      z-index: 10001;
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
      <span>⏰ CLOCK CUSTOMIZER</span>
      <button id="clock-editor-close" style="background: none; border: none; color: #00ff41; cursor: pointer; font-size: 16px;">✕</button>
    `;

        const body = document.createElement('div');
        body.style.cssText = `
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      color: #00ff41;
      max-width: 500px;
      margin: 0 auto;
    `;

        // Format selector
        const formatGroup = document.createElement('div');
        formatGroup.style.marginBottom = '20px';
        formatGroup.innerHTML = `
      <label style="display: block; margin-bottom: 8px; font-size: 11px; color: #00cc33;">TIME FORMAT:</label>
      <select id="clock-format-select" style="width: 100%; padding: 8px; background: #000; color: #00ff41; border: 1px solid #00cc33; cursor: pointer;">
        <option value="12h">12-Hour Format (12:34:56 PM)</option>
        <option value="24h">24-Hour Format (12:34:56)</option>
      </select>
    `;

        // Theme selector
        const themeGroup = document.createElement('div');
        themeGroup.style.marginBottom = '20px';
        themeGroup.innerHTML = `
      <label style="display: block; margin-bottom: 8px; font-size: 11px; color: #00cc33;">THEME COLOR:</label>
      <select id="clock-theme-select" style="width: 100%; padding: 8px; background: #000; color: #00ff41; border: 1px solid #00cc33; cursor: pointer;">
        <option value="green">🟢 Green</option>
        <option value="red">🔴 Red</option>
        <option value="yellow">🟡 Yellow</option>
      </select>
    `;

        // Checkboxes
        const optionsGroup = document.createElement('div');
        optionsGroup.style.marginBottom = '20px';
        optionsGroup.innerHTML = `
      <div style="margin-bottom: 12px;">
        <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; color: #00ff41; font-size: 12px;">
          <input type="checkbox" id="clock-show-date" style="cursor: pointer;" />
          <span>Show Date</span>
        </label>
      </div>
      <div>
        <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; color: #00ff41; font-size: 12px;">
          <input type="checkbox" id="clock-show-seconds" style="cursor: pointer;" />
          <span>Show Seconds</span>
        </label>
      </div>
    `;

        // Custom HTML
        const htmlGroup = document.createElement('div');
        htmlGroup.style.marginBottom = '20px';
        htmlGroup.innerHTML = `
      <label style="display: block; margin-bottom: 8px; font-size: 11px; color: #00cc33;">CUSTOM HTML (optional):</label>
      <textarea id="clock-custom-html" placeholder="<div style='color: lime;'>Custom Clock</div>" style="width: 100%; height: 100px; padding: 8px; background: #000; color: #00ff41; border: 1px solid #00cc33; font-family: monospace; resize: vertical;"></textarea>
      <div style="font-size: 9px; color: #00cc33; margin-top: 5px;">This will override the formatted time display</div>
    `;

        // Buttons
        const buttonsGroup = document.createElement('div');
        buttonsGroup.style.cssText = `
      display: flex;
      gap: 10px;
      margin-top: 20px;
    `;
        buttonsGroup.innerHTML = `
      <button id="clock-save-btn" style="flex: 1; padding: 10px; background: #00ff41; color: #000; border: none; cursor: pointer; font-weight: bold;">💾 SAVE</button>
      <button id="clock-cancel-btn" style="flex: 1; padding: 10px; background: #ff003c; color: #fff; border: none; cursor: pointer; font-weight: bold;">✕ CANCEL</button>
    `;

        body.appendChild(formatGroup);
        body.appendChild(themeGroup);
        body.appendChild(optionsGroup);
        body.appendChild(htmlGroup);
        body.appendChild(buttonsGroup);

        overlay.appendChild(header);
        overlay.appendChild(body);
        document.body.appendChild(overlay);

        // Event listeners
        document.getElementById('clock-editor-close').onclick = () => this.closeClockEditor();
        document.getElementById('clock-cancel-btn').onclick = () => this.closeClockEditor();
        document.getElementById('clock-save-btn').onclick = () => this.saveClockConfig_();
    }

    async saveClockConfig_() {
        const modal = document.getElementById('clock-editor-modal');
        const targetUserId = modal.dataset.targetUserId;
        const containerId = modal.dataset.containerId;

        const config = {
            format_12h: document.getElementById('clock-format-select').value === '12h',
            theme: document.getElementById('clock-theme-select').value,
            show_date: document.getElementById('clock-show-date').checked,
            show_seconds: document.getElementById('clock-show-seconds').checked,
            customHtml: document.getElementById('clock-custom-html').value || null
        };

        const saveBtn = document.getElementById('clock-save-btn');
        saveBtn.textContent = 'SAVING...';
        saveBtn.disabled = true;

        try {
            const currentUser = getCurrentUser?.() || 'anonymous';
            const success = await this.saveClockConfig(targetUserId, config, currentUser);

            if (success) {
                saveBtn.textContent = '✓ SAVED!';

                // Re-render the clock
                setTimeout(() => {
                    this.updateClock(targetUserId);
                    this.closeClockEditor();
                }, 600);
            } else {
                throw new Error('Save failed');
            }
        } catch (e) {
            console.error('Error saving config:', e);
            saveBtn.textContent = '✕ FAILED';
            saveBtn.disabled = false;
        }
    }

    closeClockEditor() {
        const modal = document.getElementById('clock-editor-modal');
        if (modal) {
            modal.classList.remove('open');
        }
    }

    // ────────────────────────────────────────────────────────────────────────────
    // UTILITY
    // ────────────────────────────────────────────────────────────────────────────

    async initialize(targetUserId, containerId) {
        await this.loadClockConfig(targetUserId);
        this.renderClock(targetUserId, containerId);
    }

    destroy(targetUserId) {
        if (this.updateIntervals[targetUserId]) {
            clearInterval(this.updateIntervals[targetUserId]);
            delete this.updateIntervals[targetUserId];
        }
    }
}

// ════════════════════════════════════════════════════════════════════════════
// EXPORT
// ════════════════════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ClockCustomizer;
}