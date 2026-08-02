/**
 * INKARNAT App — UI bindings + transport + missions
 */
(function () {
  'use strict';

  const E = window.InkarnatEngine;
  const V = window.InkarnatViews;
  const B = window.InkarnatBridge;

  const state = {
    project: null,
    layout: null,
    lastTs: 0,
    ab: null,
    inspectorMode: 'organ', // organ | system | bridge
    spark: [],
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function exec(tool, args) {
    const r = E.exec_tool(state.project, tool, args || {});
    refreshChrome();
    if (tool === 'morph_to_b' || tool === 'morph_to_a' || tool === 'set_variant') {
      state.ab = E.compareAB(state.project);
    }
    return r;
  }

  function resizeCanvas() {
    const cv = $('#stage');
    const wrap = cv.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    cv.width = Math.floor(w * dpr);
    cv.height = Math.floor(h * dpr);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h, ctx };
  }

  let frameSize = { w: 800, h: 600, ctx: null };
  const nodeVidMap = new Map(); // organId -> {el, video, src}

  function faceForOrgan(organId) {
    const P = window.InkarnatPantheon;
    if (!P) return null;
    if (!P.catalog) return null;
    if (P.faceForOrgan) return P.faceForOrgan(organId, state.project);
    const skins = state.project.organSkins || {};
    const skinId = skins[organId];
    if (skinId) {
      const s = P.byId(skinId);
      if (s) return s;
    }
    return P.byOrgan(organId) || null;
  }

  function syncNodeVideos(layout, w, h) {
    const layer = document.getElementById('nodeVideos');
    if (!layer || !layout || !state.project) return;

    const view = state.project.view;
    const show =
      (view === 'ring' || view === 'flow') &&
      !document.querySelector('.stage-wrap')?.classList.contains('pantheon-on');

    layer.style.display = show ? 'block' : 'none';
    if (!show) {
      layer.querySelectorAll('video').forEach((v) => v.pause());
      return;
    }

    const P = window.InkarnatPantheon;
    if (P && !P.catalog) {
      P.load().then(() => syncNodeVideos(layout, w, h));
      return;
    }

    const byId = {};
    layout.forEach((L) => {
      byId[L.id] = L;
    });

    const seen = new Set();
    state.project.organs.forEach((o) => {
      const L = byId[o.id];
      if (!L) return;
      const face = faceForOrgan(o.id);
      if (!face) return;
      const mediaSrc = face.video || face.emblem || face.thumb;
      if (!mediaSrc) return;
      seen.add(o.id);

      let entry = nodeVidMap.get(o.id);
      if (!entry) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'node-vid';
        el.dataset.organ = o.id;
        const mediaWrap = document.createElement('div');
        mediaWrap.className = 'node-vid-media';
        const label = document.createElement('div');
        label.className = 'node-vid-label';
        const nameEl = document.createElement('strong');
        nameEl.className = 'node-vid-name';
        const subEl = document.createElement('span');
        subEl.className = 'node-vid-sub';
        label.appendChild(nameEl);
        label.appendChild(subEl);
        el.appendChild(mediaWrap);
        el.appendChild(label);
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          exec('select_organ', { id: o.id });
          state.inspectorMode = 'organ';
          refreshChrome();
        });
        layer.appendChild(el);
        entry = { el, mediaWrap, nameEl, subEl, src: '', kind: '' };
        nodeVidMap.set(o.id, entry);
      }

      // larger circles; label sits outside below
      const diam = Math.max(72, Math.min(128, (L.r || 40) * 2.15));
      const labelH = 36;
      entry.el.style.width = diam + 'px';
      entry.el.style.height = diam + labelH + 'px';
      entry.el.style.left = L.x - diam / 2 + 'px';
      entry.el.style.top = L.y - diam / 2 + 'px';
      entry.el.style.setProperty('--deity', face.color || o.color);
      entry.el.style.setProperty('--diam', diam + 'px');
      entry.el.classList.toggle('selected', state.project.selectedOrganId === o.id);
      entry.el.classList.toggle('off', !o.enabled);
      entry.el.setAttribute('aria-label', (face.name || o.name) + ' · ' + (o.short || o.name));

      // FULL names — never truncate with ellipsis mid-word
      const fullName = (face.name || o.archetype?.name || o.name || '').trim();
      entry.nameEl.textContent = fullName;
      entry.subEl.textContent = (o.short || o.name) + ' · S' + o.autonomy;

      const kind = face.video ? 'video' : 'img';
      const src = face.video || face.emblem || face.thumb;
      if (entry.src !== src || entry.kind !== kind) {
        entry.src = src;
        entry.kind = kind;
        entry.mediaWrap.innerHTML = '';
        if (kind === 'video') {
          const v = document.createElement('video');
          v.loop = true;
          v.muted = true;
          v.defaultMuted = true;
          v.playsInline = true;
          v.autoplay = true;
          v.preload = 'auto';
          // no poster freeze — play motion immediately
          v.setAttribute('playsinline', '');
          v.setAttribute('webkit-playsinline', '');
          v.setAttribute('muted', '');
          v.src = face.video + (face.video.includes('?') ? '&' : '?') + 'v=3';
          entry.mediaWrap.appendChild(v);
          const tryPlay = () => v.play().catch(() => {});
          v.addEventListener('loadeddata', tryPlay, { once: true });
          v.addEventListener('canplay', tryPlay, { once: true });
          tryPlay();
          entry.video = v;
        } else {
          const img = document.createElement('img');
          img.src = src;
          img.alt = fullName;
          entry.mediaWrap.appendChild(img);
          entry.video = null;
        }
      } else if (entry.video && entry.video.paused) {
        entry.video.play().catch(() => {});
      }
    });

    nodeVidMap.forEach((entry, id) => {
      if (!seen.has(id)) {
        if (entry.video) entry.video.pause();
        entry.el.remove();
        nodeVidMap.delete(id);
      }
    });
  }

  function loop(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    const p = state.project;
    E.tick(p, dt);

    // sparkline history
    if (p.sim.running) {
      state.spark.push(p.metrics.coherence);
      if (state.spark.length > 120) state.spark.shift();
    }

    const { w, h, ctx } = frameSize;
    if (ctx) {
      const hit = V.render(ctx, p, w, h, dt);
      state.layout = hit.layout;
      // position circular videos in ring/flow nodes (~12fps)
      if (Math.floor(ts / 80) !== Math.floor((ts - dt * 1000) / 80)) {
        syncNodeVideos(hit.layout, w, h);
      }
    }
    drawTimeline();
    // light UI metric refresh ~4Hz
    if (Math.floor(ts / 250) !== Math.floor((ts - dt * 1000) / 250)) {
      updateLiveMetrics();
    }
    requestAnimationFrame(loop);
  }

  function drawTimeline() {
    const cv = $('#timelineCv');
    if (!cv) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (cv.width !== Math.floor(w * dpr)) {
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(0, 0, w, h);
    const data = state.spark;
    if (data.length < 2) return;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - 8 - v * (h - 16);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#f0c14a';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#f0c14a';
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // playhead
    const t = (state.project.sim.t % 30) / 30;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(t * w, 0, 1, h);
  }

  function updateLiveMetrics() {
    const m = state.project.metrics;
    const set = (id, text, cls) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      if (cls) el.className = 'val ' + cls;
    };
    set('mCoh', Math.round(m.coherence * 100) + '%', m.coherence >= 0.7 ? 'good' : 'warn');
    set('mSuc', Math.round(m.success * 100) + '%');
    set('mBand', Math.round(m.bandLo * 100) + '–' + Math.round(m.bandHi * 100) + '%');
    set('mHum', Math.round(m.humanLoad * 100) + '%', m.humanLoad > 0.55 ? 'warn' : 'good');
    set(
      'mBn',
      m.bottleneck ? m.bottleneck.name + ' ~' + m.bottleneck.wait + '/s' : '—',
      m.bottleneck && m.bottleneck.score > 0.55 ? 'warn' : ''
    );
    const bar = $('#cohBar');
    if (bar) bar.style.width = Math.round(m.coherence * 100) + '%';

    const st = state.project.ratify.status;
    const pill = $('#ratifyPill');
    if (pill) {
      pill.textContent =
        st === 'ratified' ? 'Ratifiziert' : st === 'ready' ? 'Bereit' : st === 'blocked' ? 'Blockiert' : 'Ausstehend';
      pill.className = 'pill ' + (st === 'ratified' || st === 'ready' ? 'ok' : st === 'blocked' ? 'bad' : 'warn');
    }
    const chipCoh = $('#chipCoh');
    if (chipCoh) chipCoh.innerHTML = 'Kohärenz <b>' + Math.round(m.coherence * 100) + '%</b>';
    const chipVar = $('#chipVar');
    if (chipVar) chipVar.innerHTML = 'Variante <b>' + state.project.variant + '</b>';

    // AB strip
    if (!state.ab) state.ab = E.compareAB(state.project);
    const ab = state.ab;
    const elA = $('#abA');
    const elB = $('#abB');
    const elD = $('#abD');
    if (elA) elA.textContent = Math.round(ab.A.success * 100) + '%';
    if (elB) elB.textContent = Math.round(ab.B.success * 100) + '%';
    if (elD) {
      const d = Math.round(ab.delta.success * 100);
      elD.textContent = (d >= 0 ? '+' : '') + d + ' pp · HL ' + Math.round(ab.delta.humanLoad * 100) + ' pp';
    }

    // play button glyph
    const play = $('#btnPlay');
    if (play) play.textContent = state.project.sim.running ? '❚❚' : '▶';
  }

  function refreshChrome() {
    renderOrganList();
    renderInspector();
    renderLifecycle();
    renderLog();
    state.ab = E.compareAB(state.project);
    updateLiveMetrics();
    $$('.tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.view === state.project.view);
    });
    $$('.speed-group button').forEach((b) => {
      b.classList.toggle('active', +b.dataset.speed === state.project.sim.speed);
    });
    syncPantheon();
  }

  function syncPantheon() {
    const P = window.InkarnatPantheon;
    const wrap = document.querySelector('.stage-wrap');
    const isArch = state.project.view === 'archetype';
    if (wrap) wrap.classList.toggle('pantheon-on', isArch);
    if (!P) return;
    // always keep catalog warm so organ skins work outside shrine
    const ensure = P.catalog ? Promise.resolve(P.catalog) : P.load();
    ensure.then(() => {
      const layer = document.getElementById('pantheonLayer');
      if (isArch) {
        try {
          const q = new URLSearchParams(location.search);
          const d = q.get('deity');
          if (d && P.byId(d) && !P._openedOnce) {
            P.selectedId = d;
            P.mode = 'focus';
            P._openedOnce = true;
          }
        } catch (_) {}
        // pass organ skins into render
        P.projectSkins = state.project.organSkins || {};
        P.getProject = () => state.project;
        if (!layer || layer.hidden || !layer.dataset.mounted) P.show(true);
      } else if (!layer || !layer.hidden) {
        P.show(false);
      }
    });
  }

  function renderOrganList() {
    const box = $('#organList');
    if (!box) return;
    box.innerHTML = state.project.organs
      .map((o) => {
        const active = o.id === state.project.selectedOrganId ? 'active' : '';
        const arch = o.archetype ? o.archetype.name : '';
        return `<button class="organ-item ${active}" data-id="${o.id}">
          <i class="organ-dot" style="color:${o.color};background:${o.color}"></i>
          <div>
            <strong>${o.n}. ${o.short || o.name}</strong>
            ${arch ? `<span class="arch-name">${arch}</span>` : ''}
            <span class="sub">${o.sub}</span>
          </div>
          <div class="organ-meta">S${o.autonomy}<br>${Math.round(o.load * 100)}%</div>
        </button>`;
      })
      .join('');
    box.querySelectorAll('.organ-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        exec('select_organ', { id: btn.dataset.id });
        state.inspectorMode = 'organ';
        refreshChrome();
      });
    });
  }

  function renderLifecycle() {
    const box = $('#lifecycle');
    if (!box) return;
    box.innerHTML = E.LIFECYCLE.map((s, i) => {
      const cls =
        i === state.project.lifecycleIndex ? 'active' : i < state.project.lifecycleIndex ? 'done' : '';
      return `<button data-i="${i}" class="${cls}" title="${s.desc}">${i + 1}<br>${s.label.slice(0, 6)}</button>`;
    }).join('');
    box.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => exec('set_lifecycle', { index: +b.dataset.i }));
    });
  }

  function renderLog() {
    const box = $('#log');
    if (!box) return;
    box.innerHTML = state.project.log
      .slice(0, 12)
      .map((l) => `<div class="${l.kind || ''}">▸ ${l.msg}</div>`)
      .join('');
  }

  function selectedOrgan() {
    return state.project.organs.find((o) => o.id === state.project.selectedOrganId);
  }

  function renderInspector() {
    const body = $('#inspBody');
    const head = $('#inspHead');
    if (!body || !head) return;

    if (state.inspectorMode === 'bridge') {
      const staticMode = B.mode === 'static';
      head.innerHTML = staticMode
        ? `<h2>Ökosystem-Bridge</h2><p>Statische Pages-Ansicht · Bridge deaktiviert · keine Netzwerk-Scans.</p>`
        : `<h2>Ökosystem-Bridge</h2><p>Read-only Scan lokaler ADHS-OS / Instrument-Ports. Keine Writes.</p>`;
      const br = state.project.bridge;
      const services = (br.scan && br.scan.local) || [];
      const server = (br.scan && br.scan.server) || {};
      body.innerHTML = `
        <div class="panel">
          <h3>Lokale Dienste <button class="btn ghost" id="btnRescan" style="padding:2px 8px" ${staticMode ? 'disabled' : ''}>${staticMode ? 'Pages-Modus' : 'Rescan'}</button></h3>
          <div id="bridgeList">${
            services.length
              ? services
                  .map(
                    (s) => `<div class="bridge-item">
                      <span>${s.name} <small style="color:var(--mute)">:${s.port}</small></span>
                      ${
                        s.up
                          ? `<a class="up" href="${s.url}" target="_blank" rel="noopener">online ↗</a>`
                          : `<span class="down">${s.detail || 'still'}</span>`
                      }
                    </div>`
                  )
                  .join('')
              : '<div class="bridge-item"><span>Noch nicht gescannt</span></div>'
          }</div>
        </div>
        <div class="panel">
          <h3>Server-Hints</h3>
          <div class="metric-row"><span>Vault slim</span><span class="val">${server.vaultSlim ? 'ja' : '—'}</span></div>
          <div class="metric-row"><span>ThunderBolt</span><span class="val">${server.thunderbolt ? 'mounted' : '—'}</span></div>
          <div class="metric-row"><span>Hermes home</span><span class="val">${server.hermesHome ? 'ja' : '—'}</span></div>
          <p style="font-size:11px;color:var(--mute);line-height:1.45;margin:8px 0 0">
            ${server.note || 'INKARNAT schreibt nicht ins Vault. Anbindung = Orientierung, nicht Souveränität.'}
          </p>
        </div>
        <div class="panel">
          <h3>Prinzip</h3>
          <p style="font-size:12px;color:var(--mute);line-height:1.5;margin:0">
            <b style="color:var(--text)">Autonomie ≠ Autorität.</b>
            Autonomie = Raum für selbstbestimmtes Handeln in klaren Grenzen.
            Autorität = Recht, verbindlich zu entscheiden. Ratifikation bleibt menschlich.
          </p>
        </div>`;
      if (!staticMode) $('#btnRescan')?.addEventListener('click', () => runBridgeScan());
      return;
    }

    if (state.inspectorMode === 'system') {
      head.innerHTML = `<h2>${escapeHtml(state.project.name)}</h2><p>Mandat · Evidenz · Gaps · Ratifikation · Missionen</p>`;
      const m = state.project.mandate;
      const ev = state.project.evidence;
      const gaps = state.project.gaps;
      const ab = state.ab || E.compareAB(state.project);
      body.innerHTML = `
        <div class="panel">
          <h3>Ergebnis</h3>
          <div class="metric-row"><span>Kohärenz</span><span class="val" id="mCoh">${Math.round(state.project.metrics.coherence * 100)}%</span></div>
          <div class="bar"><i id="cohBar" style="width:${Math.round(state.project.metrics.coherence * 100)}%"></i></div>
          <div class="metric-row"><span>Erfolgsschätzung</span><span class="val" id="mSuc">${Math.round(state.project.metrics.success * 100)}%</span></div>
          <div class="metric-row"><span>Plausible Spanne</span><span class="val" id="mBand">${Math.round(state.project.metrics.bandLo * 100)}–${Math.round(state.project.metrics.bandHi * 100)}%</span></div>
          <div class="metric-row"><span>Human Load</span><span class="val" id="mHum">${Math.round(state.project.metrics.humanLoad * 100)}%</span></div>
          <div class="metric-row"><span>Bottleneck</span><span class="val" id="mBn">—</span></div>
          <div class="compare" style="margin-top:10px">
            <div class="box"><h4>Variante A</h4><div class="big a">${Math.round(ab.A.success * 100)}%</div></div>
            <div class="box"><h4>Variante B</h4><div class="big b">${Math.round(ab.B.success * 100)}%</div></div>
          </div>
        </div>
        <div class="panel">
          <h3>Missionen (1-Tap)</h3>
          <div class="missions">
            <button data-mission="morph"><strong>Morph B</strong><span>Verifier-Pfad stärken</span></button>
            <button data-mission="stress"><strong>Stress-Test</strong><span>Builder+Review last</span></button>
            <button data-mission="balance"><strong>Balancieren</strong><span>Kapazität glätten</span></button>
            <button data-mission="advance"><strong>Lifecycle +</strong><span>Nächste Stufe</span></button>
            <button data-mission="heal"><strong>Heilung</strong><span>Bottleneck entlasten</span></button>
            <button data-mission="baseline"><strong>Baseline A</strong><span>Zurück zur A-Topologie</span></button>
          </div>
        </div>
        <div class="panel">
          <h3>Mandat <button class="btn ghost" id="btnSaveMandate" style="padding:2px 8px">Speichern</button></h3>
          <label class="field">Zweck</label>
          <textarea id="mPurpose" rows="2">${escapeHtml(m.purpose)}</textarea>
          <label class="field">Erlaubt</label>
          <textarea id="mAllowed" rows="2">${escapeHtml(m.allowed)}</textarea>
          <label class="field">Nicht erlaubt</label>
          <textarea id="mForbidden" rows="2">${escapeHtml(m.forbidden)}</textarea>
        </div>
        <div class="panel">
          <h3>Capability Gaps (${gaps.length})</h3>
          ${
            gaps.length
              ? gaps
                  .map(
                    (g) => `<div class="gap">
                      <strong>⚠ ${escapeHtml(g.title)}</strong>
                      <small>${escapeHtml(g.detail)}</small>
                      <div class="btn-row"><button class="btn ghost" data-resolve="${g.id}">Schließen</button></div>
                    </div>`
                  )
                  .join('')
              : '<p style="font-size:12px;color:var(--mute);margin:0">Keine offenen Gaps.</p>'
          }
        </div>
        <div class="panel">
          <h3>Evidenz (${ev.filter((e) => e.ok).length}/${ev.length})</h3>
          ${ev
            .map(
              (e) => `<div class="evi" data-evi="${e.id}">
                <i class="dot ${e.ok ? 'ok' : 'no'}"></i>
                <div style="flex:1">${escapeHtml(e.title)}</div>
                <span class="tag">${escapeHtml(e.tag)}</span>
              </div>`
            )
            .join('')}
        </div>
        <div class="panel">
          <h3>Ratifikation</h3>
          <div class="metric-row"><span>Status</span><span class="val">${escapeHtml(state.project.ratify.status)}</span></div>
          <p style="font-size:12px;color:var(--mute);margin:0 0 8px">${escapeHtml(state.project.ratify.note || '')}</p>
          <div class="btn-row">
            <button class="btn primary" id="btnRatify">Zur Ratifikation vorlegen</button>
            <button class="btn ghost" id="btnUndo">Undo</button>
          </div>
        </div>
        <div class="panel">
          <h3>Ereignis-Log</h3>
          <div class="log" id="log"></div>
        </div>`;
      wireSystemInspector();
      renderLog();
      updateLiveMetrics();
      return;
    }

    // organ mode
    const o = selectedOrgan();
    if (!o) return;
    const arch = o.archetype;
    const deity =
      (window.InkarnatPantheon &&
        window.InkarnatPantheon.catalog &&
        window.InkarnatPantheon.byOrgan(o.id)) ||
      null;
    // optional override skin from project
    const skinId = state.project.organSkins && state.project.organSkins[o.id];
    const skin =
      skinId && window.InkarnatPantheon
        ? window.InkarnatPantheon.byId(skinId)
        : null;
    const face = skin || deity;

    head.innerHTML = arch
      ? `<div class="epithet">${escapeHtml(arch.epithet)} · Organ ${o.n}</div>
         <h2>${escapeHtml((face && face.name) || arch.name)}</h2>
         <p>${escapeHtml(o.name)} — ${escapeHtml(o.role)}</p>`
      : `<h2>${o.n}. ${escapeHtml(o.name)}</h2><p>${escapeHtml(o.role)} · ${escapeHtml(o.sub)}</p>`;

    const videoBlock = face && (face.video || face.emblem || face.thumb)
      ? `<div class="panel organ-video-panel" style="padding:0;overflow:hidden">
          <div class="organ-video-wrap" style="--deity:${face.color || o.color};${face.thumb ? `background-image:url('${face.thumb}')` : ''}">
            ${
              face.video
                ? `<video id="organVideo" src="${face.video}?v=4" loop muted playsinline autoplay preload="auto"></video>`
                : `<img id="organEmblem" src="${face.emblem || face.thumb}" alt="${escapeHtml(face.name || '')}" />`
            }
          </div>
          <div style="padding:10px 12px">
            <div class="metric-row" style="margin:0"><span>${escapeHtml(face.epithet || '')}</span>
            <span class="val" style="color:${face.color || o.color}">${escapeHtml(face.mantra || '')}</span></div>
          </div>
        </div>`
      : '';

    const skinPicker = window.InkarnatPantheon
      ? (() => {
          const P = window.InkarnatPantheon;
          const packs = P.packs();
          const opts = P.allSkins();
          const packOpts = packs
            .map(
              (p) =>
                `<option value="PACK:${p.id}">◆ Ganzes Haus: ${escapeHtml(p.label)}</option>`
            )
            .join('');
          const skinOpts = opts
            .map(
              (d) =>
                `<option value="${d.id}" ${skinId === d.id ? 'selected' : ''}>${escapeHtml(d.pack || '')} · ${escapeHtml(d.name)} · ${escapeHtml(d.epithet || '')}</option>`
            )
            .join('');
          return `<div class="panel">
            <h3>Inkarnation (Haut / Haus)</h3>
            <label class="field">Haus (alle 8 Organe) oder einzelne Haut</label>
            <select id="skinSelect" style="width:100%;background:#100c0a;border:1px solid var(--line);border-radius:8px;padding:8px;color:var(--text)">
              <option value="">— Default dieses Organs —</option>
              ${packOpts}
              <option disabled>── Einzelhäute ──</option>
              ${skinOpts}
            </select>
            <p style="font-size:11px;color:var(--mute);margin:8px 0 0;line-height:1.4">
              Häuser: Abstrakt · Gottheiten · Technisch · Wissenschaft · Kunst · Spiel · Garten.
              Einzelhäute: Shiva / Ishvara / Shakti / Krishna und Pack-Embleme.
            </p>
          </div>`;
        })()
      : '';

    body.innerHTML = `
      ${videoBlock}
      ${
        arch
          ? `<div class="panel">
        <h3>Metaphor · Funktion</h3>
        <p class="lore-box">${escapeHtml((face && face.note) || arch.lore)}</p>
        <div class="mantra">${escapeHtml((face && face.mantra) || arch.mantra)}</div>
      </div>`
          : ''
      }
      ${skinPicker}
      <div class="panel">
        <h3>Live</h3>
        <div class="metric-row"><span>Last</span><span class="val">${Math.round(o.load * 100)}%</span></div>
        <div class="bar"><i style="width:${Math.round(o.load * 100)}%;background:${o.load > o.capacity ? 'var(--human)' : o.color}"></i></div>
        <div class="metric-row"><span>Gesundheit</span><span class="val ${o.health > 0.7 ? 'good' : 'warn'}">${Math.round(o.health * 100)}%</span></div>
        <div class="metric-row"><span>Latenz</span><span class="val">${Math.round(o.latencyMs)} ms</span></div>
        <div class="metric-row"><span>Throughput</span><span class="val">${Math.round(o.throughput)} /s</span></div>
        <div class="metric-row"><span>Status</span><span class="val">${o.enabled ? 'online' : 'OFFLINE'}</span></div>
      </div>
      <div class="panel">
        <h3>Greifen</h3>
        <label class="field">Autonomie-Stufe: <b id="autLabel">S${o.autonomy}</b> — ${E.AUTONOMY_LABELS[o.autonomy]}</label>
        <input type="range" id="rngAut" min="0" max="3" step="1" value="${o.autonomy}" />
        <label class="field">Kapazität: <b id="capLabel">${Math.round(o.capacity * 100)}%</b></label>
        <input type="range" id="rngCap" min="20" max="98" step="1" value="${Math.round(o.capacity * 100)}" />
        <div class="btn-row">
          <button class="btn" id="btnToggle">${o.enabled ? 'Organ offline' : 'Organ online'}</button>
          <button class="btn" id="btnHeal">Heilen / entlasten</button>
        </div>
      </div>
      <div class="panel">
        <h3>System-Kern</h3>
        <div class="metric-row"><span>Kohärenz</span><span class="val" id="mCoh">${Math.round(state.project.metrics.coherence * 100)}%</span></div>
        <div class="bar"><i id="cohBar" style="width:${Math.round(state.project.metrics.coherence * 100)}%"></i></div>
        <div class="metric-row"><span>Erfolg</span><span class="val" id="mSuc">${Math.round(state.project.metrics.success * 100)}%</span></div>
        <div class="btn-row">
          <button class="btn primary" id="btnToSystem">Mandat & Ratifikation</button>
          <button class="btn ghost" id="btnToBridge">Bridge</button>
          <button class="btn ghost" id="btnArchView">Video-Shrine</button>
        </div>
      </div>
      <div class="panel">
        <h3>Fraktale Kohärenz</h3>
        <p style="font-size:12px;color:var(--mute);line-height:1.5;margin:0">
          ${organBlurb(o.id)} Video-Haut steckt im Organ — nicht daneben.
        </p>
      </div>
      <div class="panel">
        <h3>Log</h3>
        <div class="log" id="log"></div>
      </div>`;

    // play organ video
    const ov = $('#organVideo');
    if (ov) {
      ov.muted = true;
      ov.defaultMuted = true;
      const tryPlay = () => ov.play().catch(() => {});
      ov.addEventListener('loadeddata', tryPlay, { once: true });
      ov.addEventListener('canplay', tryPlay, { once: true });
      tryPlay();
    }
    $('#skinSelect')?.addEventListener('change', (e) => {
      if (!state.project.organSkins) state.project.organSkins = {};
      const v = e.target.value;
      if (!v) {
        delete state.project.organSkins[o.id];
      } else if (v.startsWith('PACK:')) {
        const packId = v.slice(5);
        window.InkarnatPantheon.applyPack(packId, state.project);
        window.dispatchEvent(new CustomEvent('inkarnat:pack-applied', { detail: { pack: packId } }));
      } else {
        state.project.organSkins[o.id] = v;
        E.pushLog(state.project, `Haut ${o.short}: ${v}`, 'morph');
      }
      state.inspectorMode = 'organ';
      // rebuild ring media
      nodeVidMap.forEach((en) => {
        if (en.video) en.video.pause();
        en.el.remove();
      });
      nodeVidMap.clear();
      refreshChrome();
      if (window.InkarnatPantheon && state.project.view === 'archetype') {
        window.InkarnatPantheon.projectSkins = state.project.organSkins;
        window.InkarnatPantheon.renderStage?.();
      }
    });

    $('#rngAut').addEventListener('input', (e) => {
      exec('set_autonomy', { id: o.id, level: +e.target.value });
      state.inspectorMode = 'organ';
      refreshChrome();
    });
    $('#rngCap').addEventListener('input', (e) => {
      exec('set_capacity', { id: o.id, value: +e.target.value / 100 });
      state.inspectorMode = 'organ';
      refreshChrome();
    });
    $('#btnToggle').addEventListener('click', () => {
      exec('toggle_organ', { id: o.id });
      state.inspectorMode = 'organ';
      refreshChrome();
    });
    $('#btnHeal').addEventListener('click', () => {
      exec('heal_organ', { id: o.id });
      state.inspectorMode = 'organ';
      refreshChrome();
      toast((face && face.name) || (arch && arch.name) || o.short + ' entlastet');
    });
    $('#btnToSystem').addEventListener('click', () => {
      state.inspectorMode = 'system';
      refreshChrome();
    });
    $('#btnToBridge').addEventListener('click', () => {
      state.inspectorMode = 'bridge';
      refreshChrome();
      runBridgeScan();
    });
    $('#btnArchView')?.addEventListener('click', () => {
      exec('set_view', { view: 'archetype' });
      refreshChrome();
    });
    renderLog();
  }

  function wireSystemInspector() {
    $('#btnSaveMandate')?.addEventListener('click', () => {
      exec('set_mandate', {
        purpose: $('#mPurpose').value,
        allowed: $('#mAllowed').value,
        forbidden: $('#mForbidden').value,
      });
      toast('Mandat gespeichert');
      state.inspectorMode = 'system';
      refreshChrome();
    });
    $$('[data-resolve]').forEach((b) => {
      b.addEventListener('click', () => {
        exec('resolve_gap', { id: b.dataset.resolve });
        state.inspectorMode = 'system';
        refreshChrome();
        toast('Gap geschlossen');
      });
    });
    $$('[data-evi]').forEach((el) => {
      el.addEventListener('click', () => {
        exec('toggle_evidence', { id: el.dataset.evi });
        state.inspectorMode = 'system';
        refreshChrome();
      });
    });
    $('#btnRatify')?.addEventListener('click', () => {
      const r = exec('ratify', {});
      state.inspectorMode = 'system';
      refreshChrome();
      if (r && r.ok === false) toast('Blockiert: ' + r.reason);
      else toast('Ratifiziert — Siegel gesetzt');
    });
    $('#btnUndo')?.addEventListener('click', () => {
      exec('undo', {});
      state.inspectorMode = 'system';
      refreshChrome();
    });
    $$('[data-mission]').forEach((b) => {
      b.addEventListener('click', () => runMission(b.dataset.mission));
    });
  }

  function runMission(id) {
    switch (id) {
      case 'morph':
        exec('morph_to_b', {});
        toast('Morph B — Verifikation gestärkt');
        break;
      case 'stress':
        exec('stress_test', {});
        toast('Stress-Test läuft');
        break;
      case 'balance':
        exec('balance_system', {});
        toast('System balanciert');
        break;
      case 'advance':
        exec('advance_lifecycle', {});
        toast('Lifecycle vor');
        break;
      case 'heal': {
        const bn = state.project.metrics.bottleneck;
        if (bn) exec('heal_organ', { id: bn.id });
        else exec('balance_system', {});
        toast('Heilung');
        break;
      }
      case 'baseline':
        exec('morph_to_a', {});
        toast('Baseline A');
        break;
    }
    state.inspectorMode = 'system';
    refreshChrome();
  }

  function organBlurb(id) {
    const map = {
      mandate:
        'Ohne Mandat (Ishvara/Sinnfeld) ist Autonomie nur Drift. Hier liegt Zweck und Erlaubnis — nicht die Schwelle.',
      builder:
        'Der Builder materialisiert. Hohe Last hier ohne Review/Verifier erzeugt elegante Halluzinationen.',
      review:
        'Review ist Erkenntnis, nicht Governance. Wenn alles durch Review muss, wird Review zum Flaschenhals.',
      security:
        'Security schützt Grenzen. Zu viel Isolation erstickt Evidenz; zu wenig macht Ratifikation wertlos.',
      repair:
        'Shiva (ohne Nataraja): ehrliche Rekonstitution. Systeme ohne Repair-Pfad verstecken Verfall in Workarounds.',
      verifier:
        'Unabhängige Verifikation bricht Selbstbetrug. Morph B stärkt genau diesen Pfad.',
      governance:
        'Governance regelt Orbit und Macht — sie ersetzt nicht die Schwelle.',
      human:
        'Ganesha IST die Schwelle. Human Gate = Autorität. Autonomie der anderen Organe endet hier, wenn es verbindlich wird.',
    };
    return map[id] || '';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function runBridgeScan() {
    const staticMode = B.mode === 'static';
    toast(staticMode ? 'Pages-Modus: Bridge deaktiviert' : 'Bridge-Scan…');
    try {
      const scan = await B.fullScan();
      state.project.bridge.scan = scan;
      state.project.bridge.lastScan = scan.at;
      E.pushLog(
        state.project,
        staticMode ? 'Pages-Modus: Bridge deaktiviert' : 'Bridge-Scan: ' + scan.local.filter((x) => x.up).length + ' online',
        'sys'
      );
      if (state.inspectorMode === 'bridge') refreshChrome();
      toast(staticMode ? 'Statische Workbench aktiv' : 'Scan fertig');
    } catch (e) {
      toast('Scan fehlgeschlagen');
    }
  }

  function bindGlobal() {
    $$('.tab').forEach((t) => {
      t.addEventListener('click', () => {
        exec('set_view', { view: t.dataset.view });
        refreshChrome();
      });
    });
    $('#btnPlay').addEventListener('click', () => {
      if (state.project.sim.running) exec('sim_pause', {});
      else exec('sim_play', {});
      refreshChrome();
    });
    $$('.speed-group button').forEach((b) => {
      b.addEventListener('click', () => {
        exec('sim_speed', { speed: +b.dataset.speed });
        refreshChrome();
      });
    });
    $('#btnSystem').addEventListener('click', () => {
      state.inspectorMode = 'system';
      refreshChrome();
    });
    $('#btnBridge').addEventListener('click', () => {
      state.inspectorMode = 'bridge';
      refreshChrome();
      runBridgeScan();
    });
    $('#btnMorph').addEventListener('click', () => {
      if (state.project.variant === 'A') {
        exec('morph_to_b', {});
        toast('Morph → B');
      } else {
        exec('morph_to_a', {});
        toast('Morph → A');
      }
      refreshChrome();
    });

    const cv = $('#stage');
    cv.addEventListener('pointerdown', (ev) => {
      const rect = cv.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      if (!state.layout) return;
      const id = V.hitTest(state.layout, x, y);
      if (id) {
        exec('select_organ', { id });
        state.inspectorMode = 'organ';
        refreshChrome();
      }
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.target.matches('input,textarea')) return;
      if (ev.key === ' ') {
        ev.preventDefault();
        $('#btnPlay').click();
      }
      if (ev.key === '1') {
        exec('set_view', { view: 'archetype' });
        refreshChrome();
      }
      if (ev.key === '2') {
        exec('set_view', { view: 'ring' });
        refreshChrome();
      }
      if (ev.key === '3') {
        exec('set_view', { view: 'flow' });
        refreshChrome();
      }
      if (ev.key === '4') {
        exec('set_view', { view: 'matrix' });
        refreshChrome();
      }
      if (ev.key === '5') {
        exec('set_view', { view: 'board' });
        refreshChrome();
      }
      if (ev.key === 'm' || ev.key === 'M') $('#btnMorph').click();
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'z') {
        exec('undo', {});
        refreshChrome();
      }
    });

    window.addEventListener('resize', () => {
      frameSize = resizeCanvas();
    });
  }

  function boot() {
    state.project = E.create('Kundenservice-Assistent');
    E.recompute(state.project);
    E.pushLog(state.project, 'INKARNAT online — Serious Autonomy Architecture', 'sys');
    state.ab = E.compareAB(state.project);
    state.inspectorMode = 'system';
    // deep links: ?view=flow|ring|matrix|board&variant=B&mission=morph
    try {
      const q = new URLSearchParams(location.search);
      const v = q.get('view');
      if (v && ['ring', 'flow', 'matrix', 'board', 'archetype'].includes(v)) state.project.view = v;
      if (q.get('variant') === 'B') {
        state.project.variant = 'B';
        E.recompute(state.project);
      }
      if (q.get('panel') === 'bridge') state.inspectorMode = 'bridge';
      if (q.get('panel') === 'organ') state.inspectorMode = 'organ';
    } catch (_) {}
    frameSize = resizeCanvas();
    bindGlobal();
    refreshChrome();
    requestAnimationFrame(loop);
    // deferred bridge
    setTimeout(runBridgeScan, 600);
    try {
      const q2 = new URLSearchParams(location.search);
      if (q2.get('mission') === 'morph') setTimeout(() => runMission('morph'), 400);
    } catch (_) {}

    // expose for console / future agents
    window.INK = {
      project: () => state.project,
      exec,
      compare: () => E.compareAB(state.project),
      engine: E,
      pantheon: () => window.InkarnatPantheon,
    };

    window.addEventListener('inkarnat:pantheon-select', (ev) => {
      const d = ev.detail;
      if (d?.organId) {
        exec('select_organ', { id: d.organId });
        state.inspectorMode = 'organ';
        refreshChrome();
        toast((d.name || 'Haut') + ' am Organ');
      } else {
        toast((d?.name || 'Gottheit') + ' · ' + (d?.epithet || '') + ' — noch auf Organ legen');
      }
    });

    window.addEventListener('inkarnat:pack-applied', () => {
      // force node video rebuild + inspector
      nodeVidMap.forEach((e) => {
        if (e.video) e.video.pause();
        e.el.remove();
      });
      nodeVidMap.clear();
      if (state.layout) syncNodeVideos(state.layout, frameSize.w, frameSize.h);
      refreshChrome();
      toast('Pack: ' + (state.project.activePack || window.InkarnatPantheon?.activePack || ''));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
