# GitHub-Konto — Projektübersicht

Stand: 14.12.2026

Diese Übersicht ordnet die fünf aktuell sichtbaren Repositories ein. Die Einordnung basiert auf GitHub-Metadaten und den jeweils sichtbaren README-Dateien.

| Repository | Sichtbarkeit | Herkunft / Zweck | Behandlung |
|---|---|---|---|
| `master-jarvis-ai.` | öffentlich | Eigenständiges J.A.R.V.I.S.-Arbeitsrepository mit umfangreichen OpenJarvis-Quell- und Dokumentationsdateien | Hauptarbeitsrepository für FULL BRAIN 9.0; nur Entwicklungszweig bearbeiten |
| `J.A.R.V.I.S.-AI-Projekt` | privat | Private J.A.R.V.I.S.-Referenzkopie | Unverändert erhalten; nicht automatisch überschreiben |
| `ECC` | öffentlich | Fork von `affaan-m/ECC`; Agent-Harness und Entwicklungswerkzeuge | Eigenständiges Upstream-Projekt; nicht als J.A.R.V.I.S.-Modul behandeln |
| `freellmapi` | öffentlich | Fork von `tashfeenahmed/freellmapi`; OpenAI-kompatibler Router für freie Modellanbieter | Eigenständiges Upstream-Projekt; Kompatibilität, Kosten und Betriebsanforderungen separat prüfen |
| `wacrm` | öffentlich | Fork von `ArnasDon/wacrm`; WhatsApp-CRM-Anwendung | Eigenständiges Upstream-Projekt; nicht als J.A.R.V.I.S.-Modul behandeln |

## J.A.R.V.I.S.-Repository-Paar

Die Hauptzweige von `master-jarvis-ai.` und `J.A.R.V.I.S.-AI-Projekt` enthalten 534 gemeinsame Datei-Blobs mit identischem Inhalt. Das öffentliche Repository enthält zusätzlich:

- `README_FRONTEND.txt`
- `approved-neural-core.png`
- `cloudflare-worker.js`

Die private Kopie bleibt eine eigenständige Referenz. Sie wird erst nach einem vollständigen Quellvergleich geändert.

## Aktueller Arbeitsstand

- Öffentlicher Arbeitszweig: `development/full-brain-9.0`
- Sicherungszweig: `backup/full-brain-9.0-pre-cleanup-2026-12-14`
- Der Entwicklungszweig ist 25 Commits vor `main`, 0 Commits dahinter.
- `main` ist unverändert.
- ECC, freellmapi und wacrm wurden nicht verändert.
- Keine Inhalte wurden zwischen den fünf Repositories kopiert.
- Es wurden keine Tests hinzugefügt oder ausgeführt.

## Sicherheits- und Aufräumregel

ECC, freellmapi und wacrm sind Forks eigenständiger Upstream-Projekte. Änderungen an diesen Repositories können Upstream-Abweichungen erzeugen und werden deshalb nicht pauschal vorgenommen. J.A.R.V.I.S.-Änderungen bleiben auf dem Entwicklungszweig, bis Quellabgleich und Freigabe erfolgt sind.
