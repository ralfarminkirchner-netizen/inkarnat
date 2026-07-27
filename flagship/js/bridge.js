/**
 * INKARNAT Bridge — read-only ecosystem scan (ADHS OS / local services)
 */
(function (global) {
  'use strict';

  const KNOWN = [
    { name: 'ADHS App-Link Farm', port: 8795, path: '/', kind: 'vault-organs' },
    { name: 'LOOPTiSCH', port: 8777, path: '/', kind: 'instrument' },
    { name: 'KiNTEGRiTY Passage', port: 8840, path: '/', kind: 'integrity' },
    { name: 'Klebensfroh Welt', port: 8765, path: '/', kind: 'craft' },
    { name: 'Signature-of-Style', port: 8766, path: '/', kind: 'style' },
    { name: 'Moonfingers Living', port: 8771, path: '/', kind: 'universe' },
    { name: 'Hermes / misc 8787', port: 8787, path: '/', kind: 'hermes' },
    { name: 'Hermes / misc 8788', port: 8788, path: '/', kind: 'hermes' },
  ];

  async function probe(port, path) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 450);
    try {
      const res = await fetch(`http://127.0.0.1:${port}${path || '/'}`, {
        method: 'GET',
        mode: 'no-cors',
        signal: ctrl.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      // no-cors → opaque; treat as likely up
      return { up: true, opaque: res.type === 'opaque', status: res.status };
    } catch (e) {
      clearTimeout(timer);
      return { up: false, error: String(e.message || e) };
    }
  }

  async function scanLocal() {
    const results = [];
    for (const k of KNOWN) {
      const r = await probe(k.port, k.path);
      results.push({
        ...k,
        up: r.up,
        detail: r.up ? 'erreichbar (lokal)' : 'still',
        url: `http://127.0.0.1:${k.port}${k.path}`,
      });
    }
    return results;
  }

  function vaultHints() {
    // browser cannot read FS; server injects if available
    return (
      global.__INKARNAT_BRIDGE__ || {
        vaultSlim: null,
        thunderbolt: null,
        hermesHome: null,
        note: 'Server-Bridge liefert Pfad-Hints beim /api/bridge',
      }
    );
  }

  async function fetchServerBridge() {
    try {
      const res = await fetch('/api/bridge', { cache: 'no-store' });
      if (!res.ok) throw new Error('bridge ' + res.status);
      const data = await res.json();
      global.__INKARNAT_BRIDGE__ = data;
      return data;
    } catch (e) {
      return { error: String(e.message || e), services: [] };
    }
  }

  global.InkarnatBridge = {
    KNOWN,
    scanLocal,
    vaultHints,
    fetchServerBridge,
    async fullScan() {
      const [local, server] = await Promise.all([scanLocal(), fetchServerBridge()]);
      return {
        at: new Date().toISOString(),
        local,
        server,
      };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
