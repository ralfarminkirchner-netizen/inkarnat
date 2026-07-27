/**
 * INKARNAT Pantheon + Metaphor Packs
 * Same 8 organs · many home-doors (deities, tech, science, art, play, garden, abstract)
 */
(function (global) {
  'use strict';

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const Pantheon = {
    catalog: null,
    packsDoc: null,
    activePack: 'deities',
    selectedId: 'ganesha',
    mode: 'grid',
    rate: 1,
    muted: true,
    reducedMotion: false,
    projectSkins: {},
    getProject: null,

    async load() {
      try {
        const [catRes, packRes] = await Promise.all([
          fetch('assets/pantheon/catalog.json?v=' + Date.now(), { cache: 'no-store' }),
          fetch('assets/pantheon/packs.json?v=' + Date.now(), { cache: 'no-store' }),
        ]);
        this.catalog = await catRes.json();
        this.packsDoc = await packRes.json();
      } catch (e) {
        console.warn('pantheon load', e);
        this.catalog = { core: [], extended: [], reels: [] };
        this.packsDoc = { packs: [], skins: [] };
      }
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return this.catalog;
    },

    packs() {
      return this.packsDoc?.packs || [];
    },

    skins() {
      return this.packsDoc?.skins || [];
    },

    byOrgan(organId, packId) {
      const pack = packId || this.activePack;
      // deities: prefer catalog.core (has videos)
      if (pack === 'deities') {
        return (this.catalog?.core || []).find((d) => d.organId === organId) || null;
      }
      return (
        this.skins().find((s) => s.pack === pack && s.organId === organId) || null
      );
    },

    byId(id) {
      if (!id) return null;
      const core = this.catalog?.core || [];
      const ext = this.catalog?.extended || [];
      const fromCat = [...core, ...ext].find((d) => d.id === id || d.aliasOf === id);
      if (fromCat) return fromCat;
      return this.skins().find((s) => s.id === id) || null;
    },

    /** Resolve face for organ: project skin override → pack default → deities core */
    faceForOrgan(organId, project) {
      const skins = (project && project.organSkins) || this.projectSkins || {};
      const skinId = skins[organId];
      if (skinId) {
        const s = this.byId(skinId);
        if (s) return s;
      }
      const packFace = this.byOrgan(organId, this.activePack);
      if (packFace) return packFace;
      return this.byOrgan(organId, 'deities');
    },

    allWithVideo() {
      const core = this.catalog?.core || [];
      const ext = (this.catalog?.extended || []).filter((d) => d.video);
      const featured = ext.filter((d) => d.featured);
      const rest = ext.filter((d) => !d.featured);
      const seen = new Set();
      const out = [];
      [...featured, ...core, ...rest].forEach((d) => {
        const key = d.video || d.id;
        if (seen.has(key)) return;
        seen.add(key);
        out.push(d);
      });
      return out;
    },

    /** All selectable skins (packs + extended deities) */
    allSkins() {
      const list = [];
      const seen = new Set();
      // current pack first
      this.skins()
        .filter((s) => s.pack === this.activePack)
        .forEach((s) => {
          if (seen.has(s.id)) return;
          seen.add(s.id);
          list.push(s);
        });
      // featured extras
      (this.catalog?.extended || []).forEach((d) => {
        if (seen.has(d.id)) return;
        seen.add(d.id);
        list.push(d);
      });
      // other packs
      this.skins().forEach((s) => {
        if (seen.has(s.id)) return;
        seen.add(s.id);
        list.push(s);
      });
      return list;
    },

    applyPack(packId, project) {
      this.activePack = packId;
      if (!project) project = this.getProject?.();
      if (!project) return;
      if (!project.organSkins) project.organSkins = {};
      const organs = ['mandate', 'builder', 'review', 'security', 'repair', 'verifier', 'governance', 'human'];
      organs.forEach((oid) => {
        const face = this.byOrgan(oid, packId);
        if (!face) return;
        // store id used by faceForOrgan / byId
        project.organSkins[oid] = face.id;
      });
      project.activePack = packId;
      this.projectSkins = project.organSkins;
      if (global.InkarnatEngine) {
        global.InkarnatEngine.pushLog(project, 'Pack → ' + packId, 'morph');
      }
    },

    mount(root) {
      if (!root || !this.catalog) return;
      root.innerHTML = '';
      root.classList.add('pantheon-root');

      const bar = document.createElement('div');
      bar.className = 'pantheon-bar';
      bar.innerHTML = `
        <div class="pantheon-title">
          <span class="eyebrow">INKARNATION · METAPHER-PACKS</span>
          <strong>Häuser</strong>
          <em>eine Grammatik · viele Türen</em>
        </div>
        <div class="pantheon-controls">
          <button type="button" data-mode="grid" class="pc active">Grid</button>
          <button type="button" data-mode="focus" class="pc">Focus</button>
          <button type="button" data-mode="reel" class="pc">Circle Reel</button>
          <button type="button" data-rate="0.5" class="pc rate">0.5×</button>
          <button type="button" data-rate="1" class="pc rate active">1×</button>
          <button type="button" data-rate="1.25" class="pc rate">1.25×</button>
        </div>`;
      root.appendChild(bar);

      const packStrip = document.createElement('div');
      packStrip.className = 'pack-strip';
      packStrip.innerHTML = this.packs()
        .map(
          (p) =>
            `<button type="button" class="pack-chip ${p.id === this.activePack ? 'active' : ''}" data-pack="${p.id}" title="${escapeHtml(p.desc)}">
              <strong>${escapeHtml(p.label)}</strong>
              <span>${escapeHtml(p.desc)}</span>
            </button>`
        )
        .join('');
      root.appendChild(packStrip);

      const stage = document.createElement('div');
      stage.className = 'pantheon-stage';
      stage.id = 'pantheonStage';
      root.appendChild(stage);

      bar.querySelectorAll('[data-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          this.mode = b.dataset.mode;
          bar.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('active', x === b));
          this.renderStage();
        });
      });
      bar.querySelectorAll('[data-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          this.rate = +b.dataset.rate;
          bar.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('active', x === b));
          this.applyRate();
        });
      });
      packStrip.querySelectorAll('[data-pack]').forEach((b) => {
        b.addEventListener('click', () => {
          const pid = b.dataset.pack;
          const project = this.getProject?.() || global.INK?.project?.();
          this.applyPack(pid, project);
          packStrip.querySelectorAll('[data-pack]').forEach((x) =>
            x.classList.toggle('active', x.dataset.pack === pid)
          );
          this.mode = 'grid';
          this.renderStage();
          // notify app to refresh ring videos + inspector
          try {
            window.dispatchEvent(new CustomEvent('inkarnat:pack-applied', { detail: { pack: pid } }));
          } catch (_) {}
        });
      });

      this.renderStage();
    },

    makeCard(deity, opts) {
      opts = opts || {};
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'deity-card' + (deity.id === this.selectedId ? ' selected' : '');
      card.dataset.id = deity.id;
      card.dataset.organ = deity.organId || '';
      card.style.setProperty('--deity', deity.color || '#f0c14a');

      const media = document.createElement('div');
      media.className = 'deity-media';

      if (deity.video && !this.reducedMotion) {
        const v = document.createElement('video');
        v.src = deity.video + (deity.video.includes('?') ? '&' : '?') + 'v=4';
        v.loop = true;
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.autoplay = true;
        v.preload = 'auto';
        v.playbackRate = this.rate;
        // no still poster — motion language only
        v.setAttribute('playsinline', '');
        v.setAttribute('muted', '');
        const tryPlay = () => v.play().catch(() => {});
        v.addEventListener('loadeddata', tryPlay, { once: true });
        v.addEventListener('canplay', tryPlay, { once: true });
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((en) => {
              if (en.isIntersecting) tryPlay();
              else v.pause();
            });
          },
          { threshold: 0.2 }
        );
        io.observe(v);
        media.appendChild(v);
        tryPlay();
      } else if (deity.video && this.reducedMotion) {
        // still fallback only for reduced-motion users
        const img = document.createElement('img');
        img.src = deity.thumb || deity.emblem || '';
        img.alt = deity.name;
        media.appendChild(img);
      } else if (deity.thumb || deity.emblem) {
        const img = document.createElement('img');
        img.src = deity.thumb || deity.emblem;
        img.alt = deity.name;
        media.appendChild(img);
      } else {
        media.innerHTML = `<div class="deity-fallback">${escapeHtml((deity.glyph || deity.name || '?')[0])}</div>`;
      }

      const meta = document.createElement('div');
      meta.className = 'deity-meta';
      meta.innerHTML = `
        <span class="deity-fn">${escapeHtml(deity.function || deity.pack || '')}</span>
        <strong>${escapeHtml(deity.name)}</strong>
        <span class="deity-ep">${escapeHtml(deity.epithet || '')}</span>
        <span class="deity-mantra">${escapeHtml(deity.mantra || '')}</span>`;

      card.appendChild(media);
      card.appendChild(meta);
      card.addEventListener('click', () => {
        this.selectedId = deity.id;
        this.mode = 'focus';
        document.querySelectorAll('.pantheon-bar [data-mode]').forEach((x) =>
          x.classList.toggle('active', x.dataset.mode === 'focus')
        );
        this.renderStage();
        if (deity.organId) {
          try {
            window.dispatchEvent(new CustomEvent('inkarnat:pantheon-select', { detail: deity }));
          } catch (_) {}
        }
      });
      return card;
    },

    renderStage() {
      const stage = document.getElementById('pantheonStage');
      if (!stage) return;
      stage.querySelectorAll('video').forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      stage.innerHTML = '';
      if (this.mode === 'reel') return this.renderReel(stage);
      if (this.mode === 'focus') return this.renderFocus(stage);
      this.renderGrid(stage);
    },

    renderGrid(stage) {
      stage.className = 'pantheon-stage grid';
      const project = this.getProject?.() || global.INK?.project?.();
      const skins = (project && project.organSkins) || this.projectSkins || {};

      const packInfo = this.packs().find((p) => p.id === this.activePack);
      const h1 = document.createElement('div');
      h1.className = 'pantheon-section-label featured-label';
      h1.textContent =
        'Aktives Haus: ' +
        (packInfo?.label || this.activePack) +
        ' — 8 Organe mit dieser Metaphorik (Klick auf Pack oben wechselt alles)';
      stage.appendChild(h1);

      const core = document.createElement('div');
      core.className = 'deity-grid core';
      const organOrder = [
        'mandate',
        'builder',
        'review',
        'security',
        'repair',
        'verifier',
        'governance',
        'human',
      ];
      organOrder.forEach((oid) => {
        // respect per-organ override if set, else pack default
        let face;
        if (skins[oid]) face = this.byId(skins[oid]);
        if (!face) face = this.byOrgan(oid, this.activePack);
        if (!face) face = this.byOrgan(oid, 'deities');
        if (!face) return;
        const card = this.makeCard(
          {
            ...face,
            organId: oid,
            function: face.function || oid,
          },
          { preload: face.video ? 'auto' : 'metadata' }
        );
        core.appendChild(card);
      });
      stage.appendChild(core);

      // extras only when deities-related
      const featured = (this.catalog.extended || []).filter((d) => d.featured && d.video);
      if (featured.length && this.activePack === 'deities') {
        const h0 = document.createElement('div');
        h0.className = 'pantheon-section-label';
        h0.textContent = '★ Extra-Häute (Ishvara, Shakti, Krishna…) — auf Organ legbar';
        stage.appendChild(h0);
        const feat = document.createElement('div');
        feat.className = 'deity-grid featured';
        featured.forEach((d) => feat.appendChild(this.makeCard(d, { preload: 'auto' })));
        stage.appendChild(feat);
      }

      // show other packs as compact preview row
      const h2 = document.createElement('div');
      h2.className = 'pantheon-section-label';
      h2.textContent = 'Andere Häuser (Vorschau Mandat-Haut) — Pack oben wählen zum Übernehmen';
      stage.appendChild(h2);
      const prev = document.createElement('div');
      prev.className = 'deity-grid ext';
      this.packs().forEach((p) => {
        if (p.id === this.activePack) return;
        const face = this.byOrgan('mandate', p.id);
        if (!face) return;
        const card = this.makeCard({
          ...face,
          name: p.label,
          epithet: face.name,
          function: p.desc,
          mantra: 'Klick Pack oben → ganzes System umkleiden',
        });
        card.addEventListener(
          'click',
          (e) => {
            e.stopPropagation();
            const project = this.getProject?.() || global.INK?.project?.();
            this.applyPack(p.id, project);
            document.querySelectorAll('.pack-chip').forEach((x) =>
              x.classList.toggle('active', x.dataset.pack === p.id)
            );
            this.renderStage();
            try {
              window.dispatchEvent(new CustomEvent('inkarnat:pack-applied', { detail: { pack: p.id } }));
            } catch (_) {}
          },
          true
        );
        prev.appendChild(card);
      });
      stage.appendChild(prev);
    },

    renderFocus(stage) {
      stage.className = 'pantheon-stage focus';
      const d = this.byId(this.selectedId) || this.byOrgan('mandate', this.activePack);
      if (!d) return;

      const wrap = document.createElement('div');
      wrap.className = 'focus-wrap';
      wrap.style.setProperty('--deity', d.color || '#f0c14a');

      const vidBox = document.createElement('div');
      vidBox.className = 'focus-video';
      if (d.thumb || d.emblem) {
        vidBox.style.backgroundImage = `url(${d.thumb || d.emblem})`;
        vidBox.style.backgroundSize = 'cover';
        vidBox.style.backgroundPosition = 'center';
      }
      if (d.video) {
        const v = document.createElement('video');
        v.src = d.video + (d.video.includes('?') ? '&' : '?') + 'v=4';
        v.loop = true;
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.autoplay = true;
        v.preload = 'auto';
        v.playbackRate = this.rate;
        v.setAttribute('playsinline', '');
        v.setAttribute('muted', '');
        // motion only — no still poster freeze
        const tryPlay = () => v.play().catch(() => {});
        v.addEventListener('loadeddata', tryPlay, { once: true });
        v.addEventListener('canplay', tryPlay, { once: true });
        tryPlay();
        vidBox.appendChild(v);
      } else if (d.emblem || d.thumb) {
        const img = document.createElement('img');
        img.src = d.emblem || d.thumb;
        img.alt = d.name;
        vidBox.appendChild(img);
      }
      wrap.appendChild(vidBox);

      const info = document.createElement('div');
      info.className = 'focus-info';
      const organOpts = (global.INK?.project?.()?.organs || [])
        .map(
          (o) =>
            `<option value="${o.id}">${o.n}. ${escapeHtml(o.short || o.name)} ← diese Haut</option>`
        )
        .join('');
      info.innerHTML = `
        <div class="eyebrow">${escapeHtml(d.pack || d.function || '')}</div>
        <h2>${escapeHtml(d.name)}</h2>
        <p class="epithet">${escapeHtml(d.epithet || '')}</p>
        <p class="mantra-lg">${escapeHtml(d.mantra || '')}</p>
        <p class="lore">${escapeHtml(d.note || 'Metapher-Haut für ein Organ — Funktion bleibt, Bild wechselt.')}</p>
        <div class="panel" style="margin:0 0 12px;padding:10px">
          <label class="field">Auf Organ legen</label>
          <select id="bindOrgan" style="width:100%;background:#100c0a;border:1px solid var(--line);border-radius:8px;padding:8px;color:var(--text)">
            <option value="">— Organ wählen —</option>
            ${organOpts}
          </select>
        </div>
        <div class="focus-actions">
          <button type="button" class="btn primary" data-back>Grid</button>
          <button type="button" class="btn" data-next>Weiter →</button>
        </div>`;
      wrap.appendChild(info);
      stage.appendChild(wrap);

      info.querySelector('#bindOrgan')?.addEventListener('change', (e) => {
        const oid = e.target.value;
        if (!oid || !global.INK) return;
        const p = global.INK.project();
        if (!p.organSkins) p.organSkins = {};
        p.organSkins[oid] = d.id;
        global.InkarnatEngine.pushLog(p, `${d.name} → ${oid}`, 'morph');
        global.INK.exec('select_organ', { id: oid });
        window.dispatchEvent(
          new CustomEvent('inkarnat:pantheon-select', { detail: { ...d, organId: oid } })
        );
        this.projectSkins = p.organSkins;
        this.mode = 'grid';
        this.renderStage();
        window.dispatchEvent(new CustomEvent('inkarnat:pack-applied', { detail: {} }));
      });
      info.querySelector('[data-back]')?.addEventListener('click', () => {
        this.mode = 'grid';
        this.renderStage();
      });
      info.querySelector('[data-next]')?.addEventListener('click', () => {
        const all = this.allSkins();
        const i = Math.max(0, all.findIndex((x) => x.id === d.id));
        this.selectedId = all[(i + 1) % all.length].id;
        this.renderStage();
      });
    },

    renderReel(stage) {
      stage.className = 'pantheon-stage reel';
      const reel = (this.catalog.reels || [])[0];
      const box = document.createElement('div');
      box.className = 'reel-box';
      if (reel?.video) {
        const v = document.createElement('video');
        v.src = reel.video;
        v.loop = true;
        v.muted = true;
        v.playsInline = true;
        v.autoplay = true;
        v.controls = true;
        v.playbackRate = this.rate;
        v.play().catch(() => {});
        box.appendChild(v);
      }
      const cap = document.createElement('div');
      cap.className = 'reel-cap';
      cap.innerHTML = `<strong>Pantheon Circle</strong><span>Deities-Reel · andere Packs nutzen Embleme in den Kreisen</span>`;
      stage.appendChild(box);
      stage.appendChild(cap);
    },

    applyRate() {
      document.querySelectorAll('.pantheon-root video').forEach((v) => {
        v.playbackRate = this.rate;
      });
    },

    show(visible) {
      const el = document.getElementById('pantheonLayer');
      if (!el) return;
      el.hidden = !visible;
      el.setAttribute('aria-hidden', visible ? 'false' : 'true');
      if (visible) {
        if (!el.dataset.mounted) {
          this.mount(el);
          el.dataset.mounted = '1';
        } else {
          // refresh pack chip state
          el.querySelectorAll('.pack-chip').forEach((x) =>
            x.classList.toggle('active', x.dataset.pack === this.activePack)
          );
          this.renderStage();
          el.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
        }
      } else {
        el.querySelectorAll('video').forEach((v) => v.pause());
      }
    },
  };

  global.InkarnatPantheon = Pantheon;
})(typeof window !== 'undefined' ? window : globalThis);
