# GitHub-Konto — Projektübersicht

Stand: 14.12.2026

Diese Übersicht ordnet die fünf sichtbaren Repositories nach ihrem erkennbaren Inhalt ein. Es wurden keine Repositories gelöscht, umbenannt oder archiviert.

| Repository | Sichtbarer Zweck | Behandlung |
|---|---|---|
| `master-jarvis-ai.` | J.A.R.V.I.S.-Quellstand plus umfangreiche OpenJarvis-Projektdateien | Hauptarbeitsrepository für FULL BRAIN 9.0; Bereinigung nur auf Entwicklungszweig |
| `J.A.R.V.I.S.-AI-Projekt` | Privates Repository mit nahezu identischem Inhalt zum öffentlichen J.A.R.V.I.S.-Repository | Als private Referenzkopie erhalten; nicht automatisch überschreiben |
| `ECC` | Agent-Harness-/Agenten-Entwicklungsprojekt | Eigenständiges Projekt; unverändert |
| `freellmapi` | OpenAI-kompatibler Router für freie LLM-Anbieter | Eigenständiges Projekt; separat bewerten, nicht ungeprüft in Workers übernehmen |
| `wacrm` | WhatsApp-CRM-Anwendung | Eigenständiges Projekt; unverändert |

## Vergleich der beiden J.A.R.V.I.S.-Repositories

Die Hauptzweige von `master-jarvis-ai.` und `J.A.R.V.I.S.-AI-Projekt` enthalten 534 identische Datei-Blobs. Das öffentliche Repository enthält zusätzlich:

- `README_FRONTEND.txt`
- `approved-neural-core.png`
- `cloudflare-worker.js`

Es gibt keine Datei-Blobs mit abweichendem Inhalt zwischen den 534 gemeinsamen Pfaden. Die private Kopie bleibt als eigenständige Sicherungs-/Referenzkopie bestehen, bis eindeutig entschieden ist, welches Repository künftig die maßgebliche Referenz sein soll.

## Sicherheits- und Aufräumregel

Die drei übrigen Projekte ECC, freellmapi und wacrm sind keine erkennbaren J.A.R.V.I.S.-Module. Sie bleiben getrennt. Es wurden keine Inhalte daraus kopiert oder gelöscht und keine fremden Upstream-Projekte als eigene J.A.R.V.I.S.-Implementierung ausgegeben.

## Nächster sinnvoller Schritt

Die J.A.R.V.I.S.-Quellstände und die private Referenzkopie getrennt behandeln. Erst nach vollständigem Quellabgleich festlegen, ob die drei zusätzlichen Dateien aus dem öffentlichen Repository in die private Referenzkopie übernommen werden sollen oder ob das öffentliche Repository alleinige Entwicklungsbasis bleibt.
