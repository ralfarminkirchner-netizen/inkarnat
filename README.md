# INKARNAT — Serious Autonomy Architecture

**Eigenes Repo.** Inspiration aus Verfassungs-/Fluss-/Mainboard-/Ring-Metaphern — kein Fork, keine Änderungen an Quellordnern.

> Systeme **verkörpern**, Flüsse **sehen**, Varianten **morphen**, nur mit **Human Gate** ratifizieren.

## Thesis

Du baust kein Diagramm. Du verkörperst ein System als **acht Organe**, lässt Arbeit / Evidenz / Unsicherheit / Governance durch den Körper fließen, siehst Bottlenecks und Kohärenz in Echtzeit — und ratifizierst nur, wenn Evidenz und Human Gate halten.

**Autonomie ≠ Autorität.**

## Start

```bash
cd ~/Projects/inkarnat
python3 server.py
# → http://127.0.0.1:8860/
```

Health: `http://127.0.0.1:8860/api/health`  
Bridge (read-only): `http://127.0.0.1:8860/api/bridge`

## Primary loop

1. **Workbench** öffnen — Mandat lesen
2. Organ anklicken — Autonomie-Stufe / Kapazität greifen
3. Simulation laufen sehen (Last, Kohärenz-Sparkline)
4. **Morph A/B** — Verifikationspfad stärken → Delta Erfolg & Human Load
5. Evidenz toggeln, Gaps schließen, Lifecycle vor
6. **Zur Ratifikation vorlegen** (nur wenn ready)

## Views (gleicher State)

| Taste | Körper |
|------|--------|
| 1 | Morphischer Ringkörper |
| 2 | Flussfeld (Partikel) |
| 3 | Autonomie-Matrix (8 Achsen) |
| 4 | System-Mainboard (PCB) |

Space = Sim pause/play · **M** = Morph · **⌘Z** = Undo

## Organe

1. MANDAT · 2 BUILDER · 3 REVIEW · 4 SECURITY  
5 REPAIR · 6 UNABHÄNGIGE VERIFIKATION · 7 GOVERNANCE · 8 HUMAN GATE

## Bridge

Read-only Scan lokaler Ports (LOOPTiSCH, KiNTEGRiTY, App-Farm, …) und Pfad-Hints (Vault slim, ThunderBolt, Hermes).  
**Keine Vault-Writes. Kein Canon. File over AI.**

## Project API (Console / Agents)

```js
INK.exec('morph_to_b')
INK.exec('set_autonomy', { id: 'review', level: 2 })
INK.compare()
INK.project()
```

## Stack

- Zero-build static flagship (HTML/CSS/Canvas/JS)
- Tiny Python server for static + `/api/bridge` + `/api/health`
- Offline-fähig sobald einmal geladen (Bridge optional)

## Non-goals v0.1

- Multi-User Backend
- Religiöse Archetypen als Produktkern
- Excel-Wizard / leerer Graph-Editor
- Stille Writes in ADHS OS Vault

## License

Private — Ralf / Hermes build lane. Not canon unless human seals.
