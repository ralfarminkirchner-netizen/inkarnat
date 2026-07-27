/**
 * INKARNAT Engine — Serious Autonomy Architecture
 * One project state. Views only render. Agents may call Project API later.
 */
(function (global) {
  'use strict';

  const FLOW = {
    WORK: 'work',
    EVIDENCE: 'evidence',
    UNCERTAINTY: 'uncertainty',
    GOVERNANCE: 'governance',
    HUMAN: 'human',
  };

  /** Temple / jewel palette — not icy SaaS blue */
  const COLORS = {
    work: '#e8a54b',       // brass / craft fire
    evidence: '#5ecf9a',   // emerald knowledge
    uncertainty: '#e07a3a',// ember transform
    governance: '#9b7bff', // indigo-violet orbit
    human: '#e85d4c',      // vermillion authority
    mandate: '#f0c14a',    // temple gold
    security: '#d4a017',   // deep gold shield
    verifier: '#f3d48b',   // pure flame / scale light
  };

  /**
   * Eight organs = one grammar.
   * Fractal coherence: same ids in Ring · Flow · Matrix · Board · Archetypen.
   * Archetypes are modern stylized metaphors for function — not decoration.
   */
  const ORGAN_DEFS = [
    {
      id: 'mandate',
      n: 1,
      name: 'MANDAT',
      sub: 'Orientierung & Sinnfeld',
      role: 'Zweck, Erlaubnisraum, Hülle',
      color: COLORS.mandate,
      baseCapacity: 0.82,
      defaultAutonomy: 2,
      archetype: {
        name: 'GANESHA',
        epithet: 'Pfadöffner',
        mantra: 'Hindernis → Öffnung',
        glyph: 'tusk',
        lore: 'Orchestration des Anfangs. Mandat räumt den Weg — ohne ihn ist jede Struktur Drift.',
      },
    },
    {
      id: 'builder',
      n: 2,
      name: 'BUILDER',
      sub: 'Struktur weben',
      role: 'Fertigung, Assemblierung, Output',
      color: COLORS.work,
      baseCapacity: 0.78,
      defaultAutonomy: 2,
      archetype: {
        name: 'VISHVAKARMA',
        epithet: 'Baumeister',
        mantra: 'Stoff → Form',
        glyph: 'anvil',
        lore: 'Göttlicher Architekt. Was das Mandat erlaubt, wird hier greifbar.',
      },
    },
    {
      id: 'review',
      n: 3,
      name: 'REVIEW',
      sub: 'Analyse & Erkenntnis',
      role: 'Kohärenz, Kritik, Spurlesen',
      color: COLORS.evidence,
      baseCapacity: 0.88,
      defaultAutonomy: 2,
      archetype: {
        name: 'SARASWATI',
        epithet: 'Erkenntnis',
        mantra: 'Rauschen → Klarheit',
        glyph: 'veena',
        lore: 'Wissen und Kritik. Sie hört die Unebenheit im Werk, bevor Governance urteilt.',
      },
    },
    {
      id: 'security',
      n: 4,
      name: 'SECURITY',
      sub: 'Schutz & Abschirmung',
      role: 'Grenzen, Isolation, Policy',
      color: COLORS.security,
      baseCapacity: 0.86,
      defaultAutonomy: 2,
      archetype: {
        name: 'DURGA',
        epithet: 'Schild',
        mantra: 'Bedrohung → Grenze',
        glyph: 'trident',
        lore: 'Schutz ohne Erstickung. Isolation dort, wo Evidenz sonst vergiftet würde.',
      },
    },
    {
      id: 'repair',
      n: 5,
      name: 'REPAIR',
      sub: 'Reparatur & Rekonstitution',
      role: 'Zerfall → Erneuerung, Hot-swap',
      color: COLORS.uncertainty,
      baseCapacity: 0.7,
      defaultAutonomy: 2,
      archetype: {
        name: 'SHIVA NATARAJA',
        epithet: 'Verwandler',
        mantra: 'Zerfall → Tanz',
        glyph: 'dance',
        lore: 'Zerstörung als Dienst. Ohne ehrlichen Zerfall bleibt nur geschminkter Verfall.',
      },
    },
    {
      id: 'verifier',
      n: 6,
      name: 'UNABHÄNGIGE VERIFIKATION',
      short: 'VERIFIER',
      sub: 'Messung & Bestätigung',
      role: 'Externe Messung, Anti-Selbstbetrug',
      color: COLORS.verifier,
      baseCapacity: 0.84,
      defaultAutonomy: 2,
      archetype: {
        name: 'AGNI',
        epithet: 'Feuer & Waage',
        mantra: 'Behauptung → Prüfung',
        glyph: 'scales',
        lore: 'Läuterndes Feuer und Waage. Was Review sagt, muss unabhängig brennen und wiegen.',
      },
    },
    {
      id: 'governance',
      n: 7,
      name: 'GOVERNANCE',
      sub: 'Regelung & Balance',
      role: 'Regeln, Orbit, Machtverteilung',
      color: COLORS.governance,
      baseCapacity: 0.8,
      defaultAutonomy: 2,
      archetype: {
        name: 'VISHNU',
        epithet: 'Erhalter',
        mantra: 'Chaos → Orbit',
        glyph: 'disc',
        lore: 'Erhaltung und Ausrichtung. Macht verteilt, nicht gehortet — bis die Human Gate spricht.',
      },
    },
    {
      id: 'human',
      n: 8,
      name: 'HUMAN GATE',
      sub: 'Menschliche Prüfung',
      role: 'Verantwortung, Freigabe, Ethik',
      color: COLORS.human,
      baseCapacity: 0.72,
      defaultAutonomy: 1,
      archetype: {
        name: 'DWĀRAPĀLA',
        epithet: 'Mensch an der Schwelle',
        mantra: 'Autonomie → Autorität',
        glyph: 'gate',
        lore: 'Keine Gottheit ersetzt den Menschen hier. Die Schwelle ist Verantwortung — Siegel nur mit Fleisch und Urteil.',
      },
    },
  ];

  const LIFECYCLE = [
    { id: 'draft', label: 'Entwurf', desc: 'Zweck, Grenzen, Prinzipien' },
    { id: 'validate', label: 'Validierung', desc: 'Kohärenz & Szenarien' },
    { id: 'pilot', label: 'Pilotierung', desc: 'Kontrollierte Erprobung' },
    { id: 'operate', label: 'Betrieb', desc: 'Überwachen, messen, berichten' },
    { id: 'learn', label: 'Lernen', desc: 'Anpassen, Modifikationen' },
    { id: 'ratify', label: 'Ratifikation', desc: 'Menschliche Zustimmung' },
  ];

  const AUTONOMY_LABELS = [
    'Stufe 0 — starr / keine Selbstbewegung',
    'Stufe 1 — Vorschlag, Mensch entscheidet',
    'Stufe 2 — Handeln in klarem Mandat',
    'Stufe 3 — adaptiv mit Eskalationspfad',
  ];

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function deepClone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function makeOrgan(def) {
    return {
      id: def.id,
      n: def.n,
      name: def.name,
      short: def.short || def.name,
      sub: def.sub,
      role: def.role,
      color: def.color,
      archetype: def.archetype ? { ...def.archetype } : null,
      capacity: def.baseCapacity,
      autonomy: def.defaultAutonomy,
      health: 0.9 + Math.random() * 0.08,
      load: 0.25 + Math.random() * 0.2,
      latencyMs: 20 + Math.random() * 40,
      throughput: 30 + Math.random() * 50,
      enabled: true,
      notes: '',
    };
  }

  /** Canonical topology edges (from → to), weight 0..1 */
  function defaultEdges() {
    return [
      { from: 'mandate', to: 'builder', w: 0.9, kind: FLOW.WORK },
      { from: 'builder', to: 'review', w: 0.85, kind: FLOW.WORK },
      { from: 'review', to: 'security', w: 0.55, kind: FLOW.EVIDENCE },
      { from: 'review', to: 'verifier', w: 0.7, kind: FLOW.EVIDENCE },
      { from: 'security', to: 'repair', w: 0.4, kind: FLOW.UNCERTAINTY },
      { from: 'repair', to: 'builder', w: 0.5, kind: FLOW.WORK },
      { from: 'verifier', to: 'governance', w: 0.75, kind: FLOW.GOVERNANCE },
      { from: 'governance', to: 'human', w: 0.8, kind: FLOW.GOVERNANCE },
      { from: 'human', to: 'mandate', w: 0.65, kind: FLOW.HUMAN },
      { from: 'review', to: 'repair', w: 0.35, kind: FLOW.UNCERTAINTY },
      { from: 'security', to: 'governance', w: 0.45, kind: FLOW.GOVERNANCE },
      { from: 'builder', to: 'verifier', w: 0.3, kind: FLOW.EVIDENCE },
    ];
  }

  /** Morph B: strengthen independent path, cut bottleneck review→repair dump */
  function morphBEdges() {
    const e = defaultEdges();
    const find = (f, t) => e.find((x) => x.from === f && x.to === t);
    if (find('review', 'repair')) find('review', 'repair').w = 0.12;
    if (find('review', 'verifier')) find('review', 'verifier').w = 0.92;
    if (find('verifier', 'governance')) find('verifier', 'governance').w = 0.9;
    e.push({ from: 'repair', to: 'verifier', w: 0.7, kind: FLOW.EVIDENCE });
    e.push({ from: 'security', to: 'verifier', w: 0.55, kind: FLOW.EVIDENCE });
    if (find('builder', 'review')) find('builder', 'review').w = 0.78;
    return e;
  }

  function seedEvidence() {
    return [
      { id: 'e1', title: 'Richtlinie KI-Einsatz (v2.1)', tag: 'Politik', ok: true },
      { id: 'e2', title: 'Datenschutz-Folgenabschätzung', tag: 'DSFA', ok: true },
      { id: 'e3', title: 'Modellkarte — lokale Runtime', tag: 'Modell', ok: true },
      { id: 'e4', title: 'Testbericht — Halluzinationen', tag: 'Test', ok: false },
      { id: 'e5', title: 'Human-in-the-Loop Konzept', tag: 'Prozess', ok: true },
      { id: 'e6', title: 'Escalation Paths dokumentiert', tag: 'Prozess', ok: true },
      { id: 'e7', title: 'Mandatsgrenzen gegengezeichnet', tag: 'Politik', ok: true },
      { id: 'e8', title: 'Latenz-SLOs unter Last', tag: 'Test', ok: false },
      { id: 'e9', title: 'Unabhängige Verifikation Pfad', tag: 'Prozess', ok: true },
      { id: 'e10', title: 'ADHS-OS Bridge Read-Only', tag: 'Integration', ok: true },
      { id: 'e11', title: 'Vault File-over-AI Check', tag: 'Politik', ok: true },
      { id: 'e12', title: 'Capability-Gap Kontext >8k', tag: 'Gap', ok: false },
    ];
  }

  function seedGaps() {
    return [
      {
        id: 'g1',
        title: 'Kontextverständnis (Langkontext)',
        detail: 'Hohes Risiko bei sehr langen Kontextfenstern ohne Verdichtung.',
        severity: 3,
        stageHint: 3,
      },
      {
        id: 'g2',
        title: 'Mehrdeutige Intentionen',
        detail: 'Unsicherheit bei kombinierten Anliegen ohne Klärungsrunde.',
        severity: 2,
        stageHint: 2,
      },
    ];
  }

  function createProject(name) {
    const organs = ORGAN_DEFS.map(makeOrgan);
    return {
      id: 'ink_' + Date.now().toString(36),
      name: name || 'Kundenservice-Assistent',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      mandate: {
        purpose:
          'Unterstützung von Kund:innen bei Standardanfragen mit verlässlichen, kontextbezogenen Antworten.',
        allowed:
          'Beantwortung von FAQs, Statusfragen, Terminvereinbarungen, Weiterleitung an Fachbereiche.',
        forbidden:
          'Rechts- oder Finanzberatung, Vertragsänderungen, finale Entscheidungen mit rechtlicher Bindung.',
      },
      lifecycleIndex: 1, // Validierung
      organs,
      variant: 'A',
      edgesA: defaultEdges(),
      edgesB: morphBEdges(),
      evidence: seedEvidence(),
      gaps: seedGaps(),
      sim: {
        running: true,
        speed: 1,
        t: 0,
        particles: [],
      },
      history: [],
      ratify: {
        status: 'pending', // pending | ready | ratified | blocked
        note: '',
      },
      metrics: {
        coherence: 0.72,
        success: 0.68,
        bandLo: 0.55,
        bandHi: 0.77,
        humanLoad: 0.42,
        bottleneck: null,
        costDelta: 0,
      },
      selectedOrganId: 'review',
      view: 'archetype', // archetype | ring | flow | matrix | board
      organSkins: {}, // organId → pantheon deity id (video skin)
      bridge: {
        lastScan: null,
        services: [],
      },
      log: [],
    };
  }

  function edgesOf(p) {
    return p.variant === 'B' ? p.edgesB : p.edgesA;
  }

  function organMap(p) {
    const m = {};
    p.organs.forEach((o) => {
      m[o.id] = o;
    });
    return m;
  }

  function computeBottleneck(p) {
    const edges = edgesOf(p);
    const om = organMap(p);
    let worst = null;
    let worstScore = -1;
    p.organs.forEach((o) => {
      if (!o.enabled) return;
      const inflow = edges
        .filter((e) => e.to === o.id)
        .reduce((s, e) => s + e.w * (om[e.from]?.throughput || 30), 0);
      const pressure = o.load * (1.15 - o.capacity) * (inflow / 80);
      const score = pressure + (1 - o.health) * 0.4;
      if (score > worstScore) {
        worstScore = score;
        worst = {
          id: o.id,
          name: o.short || o.name,
          score,
          wait: Math.round(18 + score * 40),
        };
      }
    });
    return worst;
  }

  function recomputeMetrics(p) {
    const om = organMap(p);
    const edges = edgesOf(p);
    const avgHealth =
      p.organs.reduce((s, o) => s + (o.enabled ? o.health : 0.3), 0) / p.organs.length;
    const avgCap =
      p.organs.reduce((s, o) => s + (o.enabled ? o.capacity : 0.2), 0) / p.organs.length;
    const avgAut =
      p.organs.reduce((s, o) => s + (o.enabled ? o.autonomy : 0), 0) / (3 * p.organs.length);
    const evidenceOk = p.evidence.filter((e) => e.ok).length / Math.max(1, p.evidence.length);
    const gapPen = p.gaps.reduce((s, g) => s + g.severity, 0) * 0.025;
    const human = om.human;
    const verifier = om.verifier;
    const review = om.review;

    // Topology quality: independent verifier path strength
    const vIn = edges.filter((e) => e.to === 'verifier').reduce((s, e) => s + e.w, 0);
    const hIn = edges.filter((e) => e.to === 'human').reduce((s, e) => s + e.w, 0);
    const topo = clamp((vIn + hIn) / 4.2, 0, 1);

    let coherence = clamp(
      0.25 * avgHealth + 0.25 * avgCap + 0.2 * evidenceOk + 0.2 * topo + 0.15 * avgAut - gapPen,
      0.15,
      0.97
    );

    // Variant B bonus from stronger verification path
    if (p.variant === 'B') coherence = clamp(coherence + 0.06, 0.15, 0.97);

    const success = clamp(coherence * 0.92 + topo * 0.08 - (1 - (human?.health || 0.7)) * 0.05, 0.2, 0.95);
    const spread = 0.1 + (1 - evidenceOk) * 0.08 + gapPen * 0.5;
    const bandLo = clamp(success - spread, 0.1, 0.9);
    const bandHi = clamp(success + spread * 0.85, 0.2, 0.98);

    const bn = computeBottleneck(p);
    const humanLoad = clamp(
      0.2 +
        (human?.load || 0.4) * 0.5 +
        (3 - (human?.autonomy || 1)) * 0.08 +
        (bn && bn.id === 'human' ? 0.15 : 0) -
        (p.variant === 'B' ? 0.08 : 0),
      0.05,
      0.95
    );

    const costDelta = p.variant === 'B' ? 0.14 : 0;

    p.metrics = {
      coherence: Math.round(coherence * 1000) / 1000,
      success: Math.round(success * 1000) / 1000,
      bandLo: Math.round(bandLo * 1000) / 1000,
      bandHi: Math.round(bandHi * 1000) / 1000,
      humanLoad: Math.round(humanLoad * 1000) / 1000,
      bottleneck: bn,
      costDelta,
      evidenceRatio: evidenceOk,
      verifierStrength: Math.round(vIn * 100) / 100,
      reviewLoad: review?.load || 0,
    };

    // Ratify readiness
    const lifeOk = p.lifecycleIndex >= 4;
    const gateOk = (human?.enabled && human.autonomy >= 1 && human.health > 0.55) || false;
    const eviOk = evidenceOk >= 0.7;
    const cohOk = coherence >= 0.7;
    if (p.ratify.status === 'ratified') {
      /* keep */
    } else if (!gateOk) {
      p.ratify.status = 'blocked';
      p.ratify.note = 'Human Gate geschwächt oder deaktiviert.';
    } else if (!eviOk || !cohOk) {
      p.ratify.status = 'pending';
      p.ratify.note = 'Evidenz oder Kohärenz unter Schwelle.';
    } else if (!lifeOk) {
      p.ratify.status = 'pending';
      p.ratify.note = 'Lifecycle noch vor Lernen/Ratifikation.';
    } else {
      p.ratify.status = 'ready';
      p.ratify.note = 'Bereit zur menschlichen Freigabe.';
    }

    return p.metrics;
  }

  function pushLog(p, msg, kind) {
    p.log.unshift({
      t: Date.now(),
      msg,
      kind: kind || 'info',
    });
    if (p.log.length > 80) p.log.length = 80;
  }

  function snapshot(p) {
    return {
      variant: p.variant,
      lifecycleIndex: p.lifecycleIndex,
      organs: deepClone(p.organs),
      edgesA: deepClone(p.edgesA),
      edgesB: deepClone(p.edgesB),
      mandate: deepClone(p.mandate),
      evidence: deepClone(p.evidence),
      gaps: deepClone(p.gaps),
      ratify: deepClone(p.ratify),
      metrics: deepClone(p.metrics),
    };
  }

  function pushHistory(p) {
    p.history.push(snapshot(p));
    if (p.history.length > 40) p.history.shift();
  }

  function undo(p) {
    const prev = p.history.pop();
    if (!prev) return false;
    Object.assign(p, {
      variant: prev.variant,
      lifecycleIndex: prev.lifecycleIndex,
      organs: prev.organs,
      edgesA: prev.edgesA,
      edgesB: prev.edgesB,
      mandate: prev.mandate,
      evidence: prev.evidence,
      gaps: prev.gaps,
      ratify: prev.ratify,
    });
    recomputeMetrics(p);
    pushLog(p, 'Undo', 'sys');
    return true;
  }

  /** Simulation step — loads breathe, particles implied for views */
  function tick(p, dt) {
    if (!p.sim.running) return;
    const sp = p.sim.speed || 1;
    p.sim.t += dt * sp;
    const edges = edgesOf(p);
    const om = organMap(p);

    // inflow pressure
    const inflow = {};
    p.organs.forEach((o) => {
      inflow[o.id] = 0;
    });
    edges.forEach((e) => {
      const src = om[e.from];
      if (!src || !src.enabled) return;
      inflow[e.to] = (inflow[e.to] || 0) + e.w * src.throughput * 0.01;
    });

    p.organs.forEach((o) => {
      if (!o.enabled) {
        o.load = lerp(o.load, 0.05, 0.02);
        return;
      }
      const targetLoad = clamp(0.15 + inflow[o.id] * 1.2 * (1.1 - o.capacity * 0.5), 0.08, 0.98);
      o.load = lerp(o.load, targetLoad, 0.04 * sp);
      // health drifts with overload
      const stress = Math.max(0, o.load - o.capacity);
      const heal = (o.capacity - o.load) * 0.002;
      o.health = clamp(o.health - stress * 0.01 * sp + heal * sp + (Math.random() - 0.5) * 0.002, 0.25, 0.99);
      o.latencyMs = lerp(o.latencyMs, 12 + o.load * 90 * (1.2 - o.capacity), 0.05);
      o.throughput = lerp(o.throughput, 20 + o.capacity * 70 * (1 - o.load * 0.35), 0.05);
    });

    // occasional metric refresh
    if (Math.floor(p.sim.t * 2) !== Math.floor((p.sim.t - dt * sp) * 2)) {
      recomputeMetrics(p);
    }
  }

  // ——— Project API (agent-ready) ———
  const Project = {
    FLOW,
    COLORS,
    ORGAN_DEFS,
    LIFECYCLE,
    AUTONOMY_LABELS,
    create: createProject,
    recompute: recomputeMetrics,
    tick,
    edgesOf,
    organMap,
    snapshot,
    undo,
    pushHistory,
    pushLog,

    exec_tool(p, tool, args) {
      args = args || {};
      pushHistory(p);
      switch (tool) {
        case 'set_view':
          p.view = args.view || p.view;
          break;
        case 'select_organ':
          p.selectedOrganId = args.id;
          break;
        case 'set_autonomy': {
          const o = p.organs.find((x) => x.id === args.id);
          if (o) o.autonomy = clamp(+args.level, 0, 3) | 0;
          pushLog(p, `${o?.short || args.id}: Autonomie → ${args.level}`, 'act');
          break;
        }
        case 'set_capacity': {
          const o = p.organs.find((x) => x.id === args.id);
          if (o) o.capacity = clamp(+args.value, 0.2, 0.98);
          pushLog(p, `${o?.short || args.id}: Kapazität → ${Math.round(o.capacity * 100)}%`, 'act');
          break;
        }
        case 'toggle_organ': {
          const o = p.organs.find((x) => x.id === args.id);
          if (o) o.enabled = !o.enabled;
          pushLog(p, `${o?.short}: ${o.enabled ? 'online' : 'offline'}`, 'act');
          break;
        }
        case 'set_variant':
          p.variant = args.variant === 'B' ? 'B' : 'A';
          pushLog(p, `Variante ${p.variant}`, 'morph');
          break;
        case 'morph_to_b':
          p.variant = 'B';
          // bump verifier/repair slightly
          p.organs.forEach((o) => {
            if (o.id === 'verifier') o.capacity = clamp(o.capacity + 0.05, 0.2, 0.98);
            if (o.id === 'repair') o.capacity = clamp(o.capacity + 0.04, 0.2, 0.98);
            if (o.id === 'review') o.load = clamp(o.load - 0.08, 0.05, 0.98);
          });
          pushLog(p, 'Morph A→B: Verifikationspfad gestärkt, Review-Dump gekürzt', 'morph');
          break;
        case 'morph_to_a':
          p.variant = 'A';
          pushLog(p, 'Morph zurück zu A (Baseline)', 'morph');
          break;
        case 'set_lifecycle':
          p.lifecycleIndex = clamp(+args.index, 0, LIFECYCLE.length - 1) | 0;
          pushLog(p, `Lifecycle → ${LIFECYCLE[p.lifecycleIndex].label}`, 'act');
          break;
        case 'advance_lifecycle':
          p.lifecycleIndex = clamp(p.lifecycleIndex + 1, 0, LIFECYCLE.length - 1);
          pushLog(p, `Lifecycle → ${LIFECYCLE[p.lifecycleIndex].label}`, 'act');
          break;
        case 'set_mandate':
          if (args.purpose != null) p.mandate.purpose = String(args.purpose);
          if (args.allowed != null) p.mandate.allowed = String(args.allowed);
          if (args.forbidden != null) p.mandate.forbidden = String(args.forbidden);
          pushLog(p, 'Mandat aktualisiert', 'act');
          break;
        case 'toggle_evidence': {
          const e = p.evidence.find((x) => x.id === args.id);
          if (e) e.ok = !e.ok;
          pushLog(p, `Evidenz ${e?.title}: ${e.ok ? 'OK' : 'offen'}`, 'act');
          break;
        }
        case 'add_gap':
          p.gaps.push({
            id: 'g' + Date.now().toString(36),
            title: args.title || 'Neues Gap',
            detail: args.detail || '',
            severity: clamp(+args.severity || 2, 1, 3),
            stageHint: +args.stageHint || 2,
          });
          break;
        case 'resolve_gap':
          p.gaps = p.gaps.filter((g) => g.id !== args.id);
          pushLog(p, 'Gap geschlossen', 'act');
          break;
        case 'sim_play':
          p.sim.running = true;
          break;
        case 'sim_pause':
          p.sim.running = false;
          break;
        case 'sim_speed':
          p.sim.speed = clamp(+args.speed || 1, 0.25, 4);
          break;
        case 'heal_organ': {
          const o = p.organs.find((x) => x.id === args.id);
          if (o) {
            o.health = clamp(o.health + 0.12, 0.25, 0.99);
            o.load = clamp(o.load - 0.1, 0.05, 0.98);
            pushLog(p, `${o.short} geheilt / entlastet`, 'act');
          }
          break;
        }
        case 'stress_test':
          p.organs.forEach((o) => {
            if (o.id === 'review' || o.id === 'builder') o.load = clamp(o.load + 0.25, 0, 0.98);
          });
          pushLog(p, 'Stress-Test: Builder+Review unter Last', 'sys');
          break;
        case 'balance_system':
          p.organs.forEach((o) => {
            o.capacity = clamp(lerp(o.capacity, 0.82, 0.35), 0.4, 0.95);
            o.load = clamp(o.load * 0.85, 0.1, 0.9);
            o.health = clamp(o.health + 0.05, 0.4, 0.99);
          });
          pushLog(p, 'System balanciert', 'act');
          break;
        case 'ratify': {
          recomputeMetrics(p);
          if (p.ratify.status === 'ready' || args.force) {
            p.ratify.status = 'ratified';
            p.lifecycleIndex = LIFECYCLE.length - 1;
            p.ratify.note = 'Ratifiziert durch Human Gate · ' + new Date().toLocaleString();
            pushLog(p, 'RATIFIZIERT — Verfassungssiegel gesetzt', 'ratify');
          } else {
            pushLog(p, 'Ratifikation blockiert: ' + p.ratify.note, 'warn');
            p.history.pop(); // no-op history
            return { ok: false, reason: p.ratify.note };
          }
          break;
        }
        case 'export_json':
          return { ok: true, data: snapshot(p) };
        case 'undo':
          p.history.pop(); // remove the pushHistory we just did
          return { ok: undo(p) };
        default:
          p.history.pop();
          return { ok: false, error: 'unknown tool ' + tool };
      }
      recomputeMetrics(p);
      return { ok: true, metrics: p.metrics };
    },

    compareAB(p) {
      const save = p.variant;
      p.variant = 'A';
      recomputeMetrics(p);
      const a = deepClone(p.metrics);
      p.variant = 'B';
      recomputeMetrics(p);
      const b = deepClone(p.metrics);
      p.variant = save;
      recomputeMetrics(p);
      return {
        A: a,
        B: b,
        delta: {
          success: b.success - a.success,
          coherence: b.coherence - a.coherence,
          humanLoad: b.humanLoad - a.humanLoad,
          costDelta: b.costDelta - a.costDelta,
        },
      };
    },
  };

  global.InkarnatEngine = Project;
})(typeof window !== 'undefined' ? window : globalThis);
