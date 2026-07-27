/**
 * INKARNAT Views — fractal bodies of one grammar
 * Ring · Flow · Matrix · Board · Archetypen (stylized)
 */
(function (global) {
  'use strict';

  const E = () => global.InkarnatEngine;

  function ringLayout(w, h, organs) {
    const cx = w * 0.5;
    const cy = h * 0.48;
    const R = Math.min(w, h) * 0.34;
    return organs.map((o, i) => {
      const a = -Math.PI / 2 + (i / organs.length) * Math.PI * 2;
      return {
        id: o.id,
        x: cx + Math.cos(a) * R,
        y: cy + Math.sin(a) * R,
        a,
        r: 28 + o.capacity * 14,
      };
    });
  }

  function flowLayout(w, h, organs) {
    const map = {
      mandate: [0.18, 0.22],
      builder: [0.38, 0.18],
      review: [0.42, 0.45],
      security: [0.58, 0.22],
      repair: [0.62, 0.48],
      verifier: [0.48, 0.72],
      governance: [0.78, 0.38],
      human: [0.82, 0.68],
    };
    return organs.map((o) => {
      const p = map[o.id] || [0.5, 0.5];
      return { id: o.id, x: w * p[0], y: h * p[1], r: 32 + o.capacity * 10 };
    });
  }

  function boardLayout(w, h, organs) {
    const map = {
      mandate: [0.14, 0.18],
      builder: [0.42, 0.16],
      review: [0.7, 0.18],
      security: [0.16, 0.48],
      repair: [0.42, 0.48],
      verifier: [0.7, 0.48],
      governance: [0.28, 0.78],
      human: [0.72, 0.78],
    };
    return organs.map((o) => {
      const p = map[o.id] || [0.5, 0.5];
      return { id: o.id, x: w * p[0], y: h * p[1], r: 26 + o.capacity * 8 };
    });
  }

  /** 2×4 shrine grid for archetypes */
  function archetypeLayout(w, h, organs) {
    const cols = 4;
    const rows = 2;
    const padX = w * 0.07;
    const padY = h * 0.12;
    const cellW = (w - padX * 2) / cols;
    const cellH = (h - padY * 2) / rows;
    return organs.map((o, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        id: o.id,
        x: padX + cellW * (col + 0.5),
        y: padY + cellH * (row + 0.5),
        r: Math.min(cellW, cellH) * 0.28,
        cellW,
        cellH,
      };
    });
  }

  class ParticleField {
    constructor() {
      this.parts = [];
    }
    ensure(n) {
      while (this.parts.length < n) {
        this.parts.push({
          e: 0,
          t: Math.random(),
          speed: 0.15 + Math.random() * 0.35,
          kind: 'work',
          size: 1.5 + Math.random() * 2,
        });
      }
      if (this.parts.length > n) this.parts.length = n;
    }
    step(dt, edges, layoutById) {
      this.parts.forEach((p, i) => {
        const e = edges[i % Math.max(1, edges.length)];
        if (!e) return;
        p.e = i % edges.length;
        p.kind = e.kind;
        p.t += dt * p.speed * (0.6 + e.w);
        if (p.t > 1) p.t -= 1;
        const a = layoutById[e.from];
        const b = layoutById[e.to];
        if (!a || !b) return;
        const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.15;
        const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.15;
        const t = p.t;
        const u = 1 - t;
        p.x = u * u * a.x + 2 * u * t * mx + t * t * b.x;
        p.y = u * u * a.y + 2 * u * t * my + t * t * b.y;
      });
    }
  }

  const particles = new ParticleField();

  function edgeColor(kind, alpha) {
    const C = E().COLORS;
    const map = {
      work: C.work,
      evidence: C.evidence,
      uncertainty: C.uncertainty,
      governance: C.governance,
      human: C.human,
    };
    const hex = map[kind] || '#c9a227';
    const a = alpha == null ? 0.55 : alpha;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawTempleVoid(ctx, w, h, t) {
    ctx.save();
    // deep temple brown-black
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#0a0706');
    base.addColorStop(0.45, '#120a0c');
    base.addColorStop(1, '#08060a');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // warm nebula / incense haze
    const g1 = ctx.createRadialGradient(w * 0.3, h * 0.35, 20, w * 0.3, h * 0.35, Math.max(w, h) * 0.55);
    g1.addColorStop(0, 'rgba(180, 90, 40, 0.14)');
    g1.addColorStop(0.5, 'rgba(120, 40, 80, 0.06)');
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.7, h * 0.55, 10, w * 0.7, h * 0.55, Math.max(w, h) * 0.5);
    g2.addColorStop(0, 'rgba(80, 40, 140, 0.12)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // gold dust stars
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 110; i++) {
      const x = ((i * 97 + t * 3) % w);
      const y = ((i * 53) % h) + Math.sin(t * 0.03 + i) * 1.5;
      const s = (i % 5) * 0.28 + 0.35;
      ctx.fillStyle = i % 13 === 0 ? '#f0c14a' : i % 9 === 0 ? '#e8a0bf' : i % 7 === 0 ? '#9b7bff' : '#e8d4b0';
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;

    // faint mandala ring
    ctx.strokeStyle = 'rgba(240,193,74,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, Math.min(w, h) * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawEdges(ctx, edges, layoutById, pulse) {
    edges.forEach((e, i) => {
      const a = layoutById[e.from];
      const b = layoutById[e.to];
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.15;
      const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.15;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.strokeStyle = edgeColor(e.kind, 0.28 + e.w * 0.42);
      ctx.lineWidth = 1.2 + e.w * 3.2;
      ctx.shadowColor = edgeColor(e.kind, 0.55);
      ctx.shadowBlur = 8 + Math.sin(pulse + i) * 4;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
  }

  function drawOrganNode(ctx, o, L, selected, t, videoMode) {
    const x = L.x;
    const y = L.y;
    const r = L.r;
    const pulse = 1 + Math.sin(t * 2 + o.n) * 0.04 * o.load;

    const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.2 * pulse);
    aura.addColorStop(0, hexAlpha(o.color, (videoMode ? 0.12 : 0.28) * o.health));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (!videoMode) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      const body = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      body.addColorStop(0, '#2a1c14');
      body.addColorStop(1, '#100a08');
      ctx.fillStyle = body;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = selected ? 3.5 : videoMode ? 2.4 : 1.6;
    ctx.strokeStyle = selected ? '#ffe7a8' : o.color;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = selected ? 22 : videoMode ? 14 : 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // load arc
    ctx.beginPath();
    ctx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.load);
    ctx.strokeStyle = o.load > o.capacity ? '#e85d4c' : o.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.capacity);
    ctx.strokeStyle = 'rgba(255,230,180,0.22)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // labels only when no video skin (video node has HTML caption)
    if (!videoMode) {
      ctx.fillStyle = '#f3e6d4';
      ctx.font = '600 11px Outfit, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = o.short || o.name;
      ctx.fillText(label.length > 12 ? label.slice(0, 11) + '…' : label, x, y - 6);
      if (o.archetype) {
        ctx.fillStyle = hexAlpha(o.color, 0.95);
        ctx.font = '600 9px Outfit, system-ui, sans-serif';
        ctx.fillText(o.archetype.name.split(' ')[0], x, y + 8);
      } else {
        ctx.fillStyle = 'rgba(230,210,180,0.65)';
        ctx.font = '10px Outfit, system-ui, sans-serif';
        ctx.fillText('S' + o.autonomy, x, y + 10);
      }
    }

    if (!o.enabled) {
      ctx.fillStyle = 'rgba(10,7,6,0.7)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e85d4c';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OFF', x, y);
    }
  }

  function hexAlpha(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawParticles(ctx, parts) {
    parts.forEach((p) => {
      if (p.x == null) return;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = edgeColor(p.kind, 0.88);
      ctx.shadowColor = edgeColor(p.kind, 1);
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawRingExtras(ctx, w, h, t, metrics) {
    const cx = w * 0.5;
    const cy = h * 0.48;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * (0.12 + i * 0.08), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240,193,74,${0.03 + i * 0.015})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const R = 36 + metrics.coherence * 20;
    const grd = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    grd.addColorStop(0, `rgba(240,193,74,${0.4 + metrics.coherence * 0.25})`);
    grd.addColorStop(0.55, 'rgba(155,123,255,0.12)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f3e6d4';
    ctx.font = '700 22px Cormorant Garamond, serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(metrics.coherence * 100) + '%', cx, cy - 4);
    ctx.font = '11px Outfit, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(230,200,160,0.75)';
    ctx.fillText('KOHÄRENZ', cx, cy + 14);

    if (metrics.humanLoad != null) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + R + 10);
      ctx.lineTo(cx - 80 - metrics.humanLoad * 40, h - 30);
      ctx.lineTo(cx + 80 + metrics.humanLoad * 40, h - 30);
      ctx.closePath();
      ctx.fillStyle = `rgba(232,93,76,${0.07 + metrics.humanLoad * 0.1})`;
      ctx.fill();
      ctx.fillStyle = 'rgba(232,93,76,0.75)';
      ctx.font = '10px Outfit, sans-serif';
      ctx.fillText('HUMAN AUTHORITY FIELD', cx, h - 16);
    }
  }

  function drawMatrix(ctx, w, h, project) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const R = Math.min(w, h) * 0.32;
    const N = project.organs.length;

    for (let ring = 1; ring <= 3; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
        const rr = (R * ring) / 3;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(240,193,74,0.12)';
      ctx.stroke();
    }

    project.organs.forEach((o, i) => {
      const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.strokeStyle = 'rgba(240,193,74,0.12)';
      ctx.stroke();

      const lx = cx + Math.cos(a) * (R + 34);
      const ly = cy + Math.sin(a) * (R + 34);
      ctx.fillStyle = o.color;
      ctx.font = '600 11px Outfit, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const an = o.archetype ? o.archetype.name.split(' ')[0] : o.short;
      ctx.fillText(o.n + '. ' + an, lx, ly - 8);
      ctx.fillStyle = 'rgba(230,200,160,0.6)';
      ctx.font = '10px Outfit, sans-serif';
      ctx.fillText('Stufe ' + o.autonomy, lx, ly + 8);
    });

    ctx.beginPath();
    project.organs.forEach((o, i) => {
      const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      const v = (o.autonomy / 3) * o.capacity * (o.enabled ? 1 : 0.2);
      const rr = R * clamp01(v);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(240,193,74,0.12)';
    ctx.fill();
    ctx.strokeStyle = '#f0c14a';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#f0c14a';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;

    project.organs.forEach((o, i) => {
      const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      const v = (o.autonomy / 3) * o.capacity * (o.enabled ? 1 : 0.2);
      const rr = R * clamp01(v);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 5, 0, Math.PI * 2);
      ctx.fillStyle = o.color;
      ctx.fill();
    });

    ctx.fillStyle = '#f3e6d4';
    ctx.font = '600 18px Cormorant Garamond, serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUTONOMIE-MATRIX', cx, cy - 8);
    ctx.font = '12px Outfit, sans-serif';
    ctx.fillStyle = 'rgba(230,200,160,0.7)';
    ctx.fillText('8 Achsen · fraktale Grammatik', cx, cy + 12);
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBoardTraces(ctx, edges, layoutById) {
    edges.forEach((e) => {
      const a = layoutById[e.from];
      const b = layoutById[e.to];
      if (!a || !b) return;
      const midX = (a.x + b.x) / 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(midX, a.y);
      ctx.lineTo(midX, b.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = edgeColor(e.kind, 0.55);
      ctx.lineWidth = 2 + e.w * 2;
      ctx.shadowColor = edgeColor(e.kind, 0.8);
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(midX, (a.y + b.y) / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = edgeColor(e.kind, 0.9);
      ctx.fill();
    });
  }

  function drawBoardChip(ctx, o, L, selected) {
    const w = 96;
    const h = 56;
    const x = L.x - w / 2;
    const y = L.y - h / 2;
    ctx.save();
    ctx.fillStyle = selected ? '#2a1c14' : '#1a1210';
    ctx.strokeStyle = o.color;
    ctx.lineWidth = selected ? 2.5 : 1.2;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = selected ? 16 : 6;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#a08050';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(x - 4, y + 10 + i * 8, 4, 3);
      ctx.fillRect(x + w, y + 10 + i * 8, 4, 3);
    }

    ctx.fillStyle = '#f3e6d4';
    ctx.font = '700 10px IBM Plex Mono, monospace';
    ctx.textAlign = 'center';
    const title = o.archetype ? o.archetype.name.split(' ')[0] : (o.short || o.name);
    ctx.fillText(title.slice(0, 12), L.x, L.y - 8);
    ctx.fillStyle = o.color;
    ctx.font = '9px IBM Plex Mono, monospace';
    ctx.fillText(Math.round(o.load * 100) + '%L  ' + Math.round(o.capacity * 100) + '%C', L.x, L.y + 8);
    ctx.fillStyle = 'rgba(230,200,160,0.55)';
    ctx.font = '8px Outfit, sans-serif';
    ctx.fillText(o.short || o.name, L.x, L.y + 20);
    ctx.restore();
  }

  // ——— Stylized archetype glyphs (modern geometric, not kitsch) ———
  function drawGlyph(ctx, glyph, x, y, s, color, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = hexAlpha(color, 0.15);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;

    switch (glyph) {
      case 'tusk': // Ganesha — crescent + crown dot
        ctx.beginPath();
        ctx.arc(0, 4, s * 0.42, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-s * 0.15, -s * 0.15);
        ctx.quadraticCurveTo(s * 0.35, s * 0.05, s * 0.1, s * 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -s * 0.35, s * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // ears
        ctx.beginPath();
        ctx.ellipse(-s * 0.38, -s * 0.05, s * 0.18, s * 0.28, -0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(s * 0.38, -s * 0.05, s * 0.18, s * 0.28, 0.4, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'anvil': // Vishvakarma
        ctx.beginPath();
        ctx.moveTo(-s * 0.4, -s * 0.1);
        ctx.lineTo(s * 0.4, -s * 0.1);
        ctx.lineTo(s * 0.28, s * 0.15);
        ctx.lineTo(-s * 0.28, s * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, s * 0.15);
        ctx.lineTo(0, s * 0.4);
        ctx.moveTo(-s * 0.2, s * 0.4);
        ctx.lineTo(s * 0.2, s * 0.4);
        ctx.stroke();
        // compass
        ctx.beginPath();
        ctx.arc(0, -s * 0.32, s * 0.18, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'veena': // Saraswati — lotus + wave
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 === 0 ? s * 0.38 : s * 0.2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r + s * 0.05;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-s * 0.45, s * 0.35);
        ctx.quadraticCurveTo(0, s * 0.15, s * 0.45, s * 0.35);
        ctx.stroke();
        break;
      case 'trident': // Durga
        ctx.beginPath();
        ctx.moveTo(0, s * 0.45);
        ctx.lineTo(0, -s * 0.15);
        ctx.moveTo(0, -s * 0.15);
        ctx.lineTo(-s * 0.22, -s * 0.42);
        ctx.moveTo(0, -s * 0.15);
        ctx.lineTo(s * 0.22, -s * 0.42);
        ctx.moveTo(0, -s * 0.15);
        ctx.lineTo(0, -s * 0.48);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, s * 0.1, s * 0.12, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'dance': // Nataraja — ring + figure
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -s * 0.08, s * 0.1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, s * 0.02);
        ctx.lineTo(-s * 0.25, s * 0.28);
        ctx.moveTo(0, s * 0.02);
        ctx.lineTo(s * 0.22, s * 0.3);
        ctx.moveTo(-s * 0.28, -s * 0.05);
        ctx.lineTo(s * 0.3, s * 0.05);
        ctx.stroke();
        // flame ticks on ring
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48);
          ctx.lineTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
          ctx.stroke();
        }
        break;
      case 'scales': // Agni / verification
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.4);
        ctx.lineTo(0, s * 0.35);
        ctx.moveTo(-s * 0.35, -s * 0.15);
        ctx.lineTo(s * 0.35, -s * 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-s * 0.35, 0, s * 0.16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * 0.35, 0, s * 0.16, 0, Math.PI * 2);
        ctx.stroke();
        // flame tip
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.4);
        ctx.quadraticCurveTo(-s * 0.1, -s * 0.55, 0, -s * 0.62);
        ctx.quadraticCurveTo(s * 0.1, -s * 0.55, 0, -s * 0.4);
        ctx.fill();
        ctx.stroke();
        break;
      case 'disc': // Vishnu — chakra + lotus base
        ctx.beginPath();
        ctx.arc(0, -s * 0.08, s * 0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -s * 0.08, s * 0.14, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * s * 0.14, Math.sin(a) * s * 0.14 - s * 0.08);
          ctx.lineTo(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32 - s * 0.08);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(0, s * 0.32, s * 0.28, s * 0.1, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'gate': // Human / Dvarapala
        ctx.beginPath();
        ctx.moveTo(-s * 0.32, s * 0.42);
        ctx.lineTo(-s * 0.32, -s * 0.15);
        ctx.quadraticCurveTo(-s * 0.32, -s * 0.45, 0, -s * 0.48);
        ctx.quadraticCurveTo(s * 0.32, -s * 0.45, s * 0.32, -s * 0.15);
        ctx.lineTo(s * 0.32, s * 0.42);
        ctx.stroke();
        // figure
        ctx.beginPath();
        ctx.arc(0, -s * 0.05, s * 0.1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, s * 0.05);
        ctx.lineTo(0, s * 0.28);
        ctx.moveTo(-s * 0.14, s * 0.14);
        ctx.lineTo(s * 0.14, s * 0.14);
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
  }

  function drawArchetypeCard(ctx, o, L, selected, t) {
    const w = L.cellW * 0.88;
    const h = L.cellH * 0.86;
    const x = L.x - w / 2;
    const y = L.y - h / 2;

    // pedestal card
    ctx.save();
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, selected ? '#2a1a12' : '#1a120e');
    bg.addColorStop(1, '#0e0a08');
    ctx.fillStyle = bg;
    ctx.strokeStyle = selected ? '#ffe7a8' : hexAlpha(o.color, 0.65);
    ctx.lineWidth = selected ? 2.2 : 1.2;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = selected ? 22 : 10;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // mandala halo behind glyph
    const gx = L.x;
    const gy = L.y - h * 0.08;
    const gs = Math.min(w, h) * 0.28;
    const halo = ctx.createRadialGradient(gx, gy, 4, gx, gy, gs * 1.6);
    halo.addColorStop(0, hexAlpha(o.color, 0.35));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(gx, gy, gs * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // orbit ring
    ctx.strokeStyle = hexAlpha(o.color, 0.35 + Math.sin(t * 2 + o.n) * 0.1);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, gs * 1.15, 0, Math.PI * 2);
    ctx.stroke();

    if (o.archetype) {
      drawGlyph(ctx, o.archetype.glyph, gx, gy, gs, o.color, t);
    }

    // labels
    ctx.textAlign = 'center';
    ctx.fillStyle = o.color;
    ctx.font = '600 10px Outfit, system-ui, sans-serif';
    ctx.fillText(String(o.n).padStart(2, '0') + ' · ' + (o.short || o.name), L.x, y + h - 36);

    ctx.fillStyle = '#f3e6d4';
    ctx.font = '600 16px Cormorant Garamond, serif';
    const aname = o.archetype ? o.archetype.name : o.name;
    ctx.fillText(aname, L.x, y + h - 18);

    ctx.fillStyle = 'rgba(232,160,191,0.85)';
    ctx.font = '10px Outfit, system-ui, sans-serif';
    const ep = o.archetype ? o.archetype.epithet : o.sub;
    ctx.fillText(ep, L.x, y + h - 6);

    // load pip
    ctx.fillStyle = hexAlpha(o.color, 0.9);
    ctx.fillRect(x + 12, y + 12, (w - 24) * o.load, 3);

    if (!o.enabled) {
      ctx.fillStyle = 'rgba(10,7,6,0.7)';
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawArchetypeFlows(ctx, edges, layoutById, t) {
    edges.forEach((e, i) => {
      const a = layoutById[e.from];
      const b = layoutById[e.to];
      if (!a || !b) return;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 20;
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.strokeStyle = edgeColor(e.kind, 0.18 + e.w * 0.2);
      ctx.lineWidth = 1 + e.w;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -t * 20 - i * 3;
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  function hitTest(layout, x, y) {
    let best = null;
    let bestD = 1e9;
    layout.forEach((L) => {
      let thr = (L.r || 40) + 12;
      if (L.cellW) thr = Math.min(L.cellW, L.cellH) * 0.42;
      const d = Math.hypot(L.x - x, L.y - y);
      if (d < thr && d < bestD) {
        bestD = d;
        best = L.id;
      }
    });
    return best;
  }

  const Views = {
    particles,
    layoutFor(project, w, h) {
      if (project.view === 'flow') return flowLayout(w, h, project.organs);
      if (project.view === 'board') return boardLayout(w, h, project.organs);
      if (project.view === 'matrix') return ringLayout(w, h, project.organs);
      if (project.view === 'archetype') return archetypeLayout(w, h, project.organs);
      return ringLayout(w, h, project.organs);
    },
    hitTest,
    render(ctx, project, w, h, dt) {
      const t = project.sim.t;
      drawTempleVoid(ctx, w, h, t);
      const edges = E().edgesOf(project);
      const layout = this.layoutFor(project, w, h);
      const byId = {};
      layout.forEach((L) => {
        byId[L.id] = L;
      });

      if (project.view === 'matrix') {
        drawMatrix(ctx, w, h, project);
        return { layout, byId };
      }

      if (project.view === 'archetype') {
        // title
        ctx.fillStyle = 'rgba(240,193,74,0.85)';
        ctx.font = '600 12px Outfit, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('INKARNATION · ARCHETYPEN', w * 0.5, 28);
        ctx.fillStyle = 'rgba(230,200,160,0.55)';
        ctx.font = '11px Outfit, sans-serif';
        ctx.fillText('Dieselbe Grammatik · andere Haut · fraktale Kohärenz', w * 0.5, 46);

        drawArchetypeFlows(ctx, edges, byId, t);
        particles.ensure(Math.min(70, edges.length * 6));
        particles.step(dt * (project.sim.running ? project.sim.speed : 0.12), edges, byId);
        drawParticles(ctx, particles.parts);
        project.organs.forEach((o) => {
          drawArchetypeCard(ctx, o, byId[o.id], project.selectedOrganId === o.id, t);
        });

        // center balance / coherence jewel
        ctx.fillStyle = 'rgba(240,193,74,0.9)';
        ctx.font = '700 14px Cormorant Garamond, serif';
        ctx.fillText(Math.round(project.metrics.coherence * 100) + '% Kohärenz', w * 0.5, h - 22);
        return { layout, byId };
      }

      if (project.view === 'board') {
        ctx.fillStyle = 'rgba(26,18,14,0.7)';
        roundRect(ctx, w * 0.04, h * 0.06, w * 0.92, h * 0.84, 16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(201,162,39,0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        drawBoardTraces(ctx, edges, byId);
        particles.ensure(Math.min(90, edges.length * 8));
        particles.step(dt * project.sim.speed, edges, byId);
        drawParticles(ctx, particles.parts);
        project.organs.forEach((o) => {
          drawBoardChip(ctx, o, byId[o.id], project.selectedOrganId === o.id);
        });
        if (project.metrics.bottleneck) {
          ctx.fillStyle = 'rgba(224,122,58,0.18)';
          roundRect(ctx, w * 0.5 - 130, 18, 260, 28, 8);
          ctx.fill();
          ctx.fillStyle = '#e07a3a';
          ctx.font = '11px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            'BOTTLENECK · ' + project.metrics.bottleneck.name + ' ~' + project.metrics.bottleneck.wait + '/s',
            w * 0.5,
            36
          );
        }
        return { layout, byId };
      }

      if (project.view === 'ring') {
        drawRingExtras(ctx, w, h, t, project.metrics);
      }

      drawEdges(ctx, edges, byId, t);
      particles.ensure(Math.min(110, edges.length * 9));
      particles.step(dt * (project.sim.running ? project.sim.speed : 0.15), edges, byId);
      drawParticles(ctx, particles.parts);

      project.organs.forEach((o) => {
        // ring + flow: hollow nodes so circular video DOM layers show through
        const videoMode = project.view === 'ring' || project.view === 'flow';
        drawOrganNode(ctx, o, byId[o.id], project.selectedOrganId === o.id, t, videoMode);
      });

      if (project.metrics.bottleneck && project.view === 'flow') {
        const bn = byId[project.metrics.bottleneck.id];
        if (bn) {
          ctx.strokeStyle = 'rgba(224,122,58,0.75)';
          ctx.setLineDash([6, 4]);
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bn.x - 50, bn.y - 50, 100, 100);
          ctx.setLineDash([]);
          ctx.fillStyle = '#e07a3a';
          ctx.font = '10px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('BOTTLENECK', bn.x, bn.y - 56);
        }
      }

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(ctx, 16, 16, 120, 28, 8);
      ctx.fill();
      ctx.fillStyle = project.variant === 'B' ? '#5ecf9a' : '#f0c14a';
      ctx.font = '700 12px Outfit, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('VARIANTE ' + project.variant, 28, 34);

      return { layout, byId };
    },
  };

  global.InkarnatViews = Views;
})(typeof window !== 'undefined' ? window : globalThis);
