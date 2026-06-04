/* ══════════════════════════════════════════════════════════════
   CIPHERVAULT :: NOTIFICATION SERVICE v2.0
   BYPASS_LABS // background push + in-page feed
   ══════════════════════════════════════════════════════════════ */
; (function (G) {
    'use strict';

    const SB_URL = 'https://xmfownefhcqwmsxyzhfb.supabase.co';
    const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtZm93bmVmaGNxd21zeHl6aGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4MzY1NTMsImV4cCI6MjA4NjQxMjU1M30.oL8By7ee4UFJVNgzHY2qpPSjiO0ncbSFYewj72xs1eI';
    const SEEN_KEY = 'cv_last_seen_broadcast';
    const POLL_MS = 30000;

    let swReg = null;

    async function registerSW() {
        if (!('serviceWorker' in navigator)) return null;
        try {
            swReg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
            await navigator.serviceWorker.ready;
            return swReg;
        } catch (e) { return null; }
    }

    async function requestPermission() {
        if (!('Notification' in window)) return 'unsupported';
        if (Notification.permission === 'granted') return 'granted';
        if (Notification.permission === 'denied') return 'denied';
        return Notification.requestPermission();
    }

    function hasPermission() { return typeof Notification !== 'undefined' && Notification.permission === 'granted'; }

    async function showNotification(title, body, opts = {}) {
        if (!hasPermission()) return;
        const payload = { title, body, icon: opts.icon || '🔐', tag: opts.tag || ('cv-' + Date.now()), url: opts.url || './' };
        if (swReg && swReg.active) {
            try { swReg.active.postMessage({ type: 'SHOW_NOTIFICATION', payload }); return; } catch (_) { }
        }
        new Notification(title, { body, tag: payload.tag });
    }

    async function _fetch(url) {
        const r = await fetch(url, { headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY } });
        if (!r.ok) return [];
        return r.json();
    }

    async function getAllBroadcasts(limit = 20) {
        try { return await _fetch(`${SB_URL}/rest/v1/broadcasts?order=created_at.desc&limit=${limit}`); }
        catch (e) { return []; }
    }

    async function fetchSince(since) {
        try {
            let q = `${SB_URL}/rest/v1/broadcasts?order=created_at.desc&limit=25`;
            if (since) q += `&created_at=gt.${encodeURIComponent(since)}`;
            return await _fetch(q);
        } catch (e) { return []; }
    }

    async function sendBroadcast(message, url = '', icon = '⚡') {
        try {
            const r = await fetch(`${SB_URL}/rest/v1/broadcasts`, {
                method: 'POST',
                headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
                body: JSON.stringify({ message, url, icon, created_at: new Date().toISOString() })
            });
            return r.ok;
        } catch (e) { return false; }
    }

    async function pollBroadcasts() {
        const since = localStorage.getItem(SEEN_KEY) || '';
        const items = await fetchSince(since);
        if (!items.length) return;
        localStorage.setItem(SEEN_KEY, items[0].created_at);
        G.dispatchEvent(new CustomEvent('cv:broadcasts', { detail: items }));
        if (hasPermission()) {
            for (const b of items.slice(0, 3)) {
                await showNotification('⚡ CIPHERVAULT', b.message || 'System update.', { tag: 'cv-bc-' + (b.id || Date.now()), url: b.url || './' });
                await new Promise(r => setTimeout(r, 400));
            }
        }
    }

    async function init() {
        await registerSW();
        await pollBroadcasts();
        setInterval(pollBroadcasts, POLL_MS);
    }

    const helpers = {
        newUnblockerMsg: n => `🔓 NEW UNBLOCK LINK: "${n}"`,
        newGameMsg: n => `🎮 NEW GAME ADDED: "${n}"`,
        newCodeMsg: n => `💀 NEW CODE SNIPPET: "${n}"`,
        newSoundMsg: n => `🔊 NEW SOUND: "${n}"`,
    };

    G.CipherNotif = { init, requestPermission, hasPermission, showNotification, sendBroadcast, getAllBroadcasts, helpers };
    G.notificationService = { addNotification: n => sendBroadcast(n.message || '', n.url || '', '💀') };
    G.NotificationService = { createCodeNotification: t => ({ message: helpers.newCodeMsg(t), url: './codes.html' }) };

})(window);