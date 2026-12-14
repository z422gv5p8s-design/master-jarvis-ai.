# MASTER J.A.R.V.I.S. FULL BRAIN 9.0 — Architektur- und Abgleichsstand

Stand: 14.12.2026  
Arbeitszweig: `development/full-brain-9.0`  
Produktionsreferenz: Cloudflare Worker `endproduk-jarvis`, Version 99

## Verbindliche Arbeitsregeln

- `main` und der produktive Cloudflare-Worker bleiben unangetastet.
- Änderungen erfolgen ausschließlich auf dem Entwicklungszweig.
- Vor der Bereinigung existiert der Sicherungszweig `backup/full-brain-9.0-pre-cleanup-2026-12-14`.
- Keine neuen Tests, Testdateien, Testframeworks oder Testautomatisierung hinzufügen.
- Vorhandene Testdateien bleiben unverändert; sie werden nicht ausgeführt.
- Keine Secrets in Dateien oder Git-Historie schreiben.
- Keine kostenpflichtigen Dienste oder Deployments ohne gesonderte Freigabe.

## Cloudflare-Referenz

Der aktive Worker ist `endproduk-jarvis`. Die produktive Version 99 besitzt diese relevanten Bindings:

- `BROWSER` (Browser)
- `JARVIS_KV` (KV-Namespace)
- `JarvisEmergencyStop` (Durable Object)
- Secret-Bindings für die konfigurierten KI-Provider und den App-Zugang

Version 107 ist ein nicht veröffentlichter Kandidat. Sie enthält zusätzlich `OLLAMA_VPC`. In den gelesenen Versionsmetadaten von Version 107 fehlt jedoch die explizite `script_runtime.exports`-Deklaration für `JarvisEmergencyStop`, die Version 99 besitzt. Deshalb ist Version 107 kein freigegebener Produktionsstand und darf nicht blind deployt werden.

## GitHub-Abgleich — festgestellte Abweichungen

- Das GitHub-Root-`worker.js` auf dem Entwicklungszweig ist ein älterer Quellstand mit ca. 48,7 kB.
- Der aus Cloudflare Version 99 gelesene Worker-Modulinhalt hat ca. 343,3 kB.
- Die beiden Quellstände sind daher nicht synchron. Das GitHub-`worker.js` darf nicht als identischer Produktionsquelltext ausgegeben werden.
- Ein direkter Export des kompletten Cloudflare-Moduls über den verfügbaren Connector war wegen dessen Antwortgrößenbegrenzung nicht vollständig möglich. Es wurde deshalb kein unvollständiger Code in GitHub geschrieben.
- `README.md` beschreibt Version 8.7.0 und muss nach einem vollständigen Quellabgleich aktualisiert werden.
- `wrangler.jsonc` nennt weiterhin `master-jarvis-ai-multi` und enthält nicht alle Bindings des produktiven Workers. Die Konfiguration ist deshalb nicht deploybereit.
- Das ursprünglich fehlende Verzeichnis `public/` wurde auf dem Entwicklungszweig angelegt. Darin liegen bytegenaue Kopien der sechs von `index.html` und `sw.js` benötigten Dateien: `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `icon.svg` und `sw.js`. Die Root-Originale bleiben erhalten. Damit zeigt `assets.directory: ./public` nun auf ein vorhandenes Verzeichnis.
- `app.js` liegt weiterhin zusätzlich im Repository-Root; die Root-Dateien wurden nicht verschoben.
- Das vorhandene `package.json` wurde auf statische Syntaxprüfung von `worker.js` und `app.js` angepasst. Das vorhandene Testskript und vorhandene Testdateien stammen aus dem bestehenden Repository; es wurden keine neuen Tests hinzugefügt.

## Bereinigungsprotokoll

Auf `development/full-brain-9.0` wurden neun Dateien gelöscht, nachdem Git-Blob-SHAs belegt hatten, dass ihr Inhalt bytegenau mit der jeweiligen Originaldatei identisch war:

- `CHANGELOG 2.md` → `CHANGELOG.md`
- `CODE_OF_CONDUCT 2.md` → `CODE_OF_CONDUCT.md`
- `LICENSE 2` → `LICENSE`
- `Makefile 2` → `Makefile`
- `REVIEW 2.md` → `REVIEW.md`
- `mkdocs 2.yml` → `mkdocs.yml`
- `pyproject.toml 2` → `pyproject.toml`
- `render 2.yaml` → `render.yaml`
- `uv.lock 2` → `uv.lock`

`README 2.md` und `CONTRIBUTING 2.md` wurden ausdrücklich behalten, weil ihre Inhalte von den gleichnamigen Dateien abweichen und eigenständige OpenJarvis-Dokumentation enthalten.

Die frühere Änderung an `worker.test.js` wurde zurückgenommen; die Datei entspricht wieder dem Stand von `main`.

## Zielarchitektur

Die spätere modulare Struktur soll die vorhandenen Funktionen erhalten und schrittweise in klar getrennte Bereiche überführen:

```text
MASTER-JARVIS/
├── src/
│   ├── core/
│   │   ├── neural-core/
│   │   ├── orchestration/
│   │   └── permissions/
│   ├── brains/
│   │   ├── atlas/
│   │   ├── friday/
│   │   ├── oracle/
│   │   ├── ghost/
│   │   ├── cortex/
│   │   ├── pixel/
│   │   └── finance/
│   ├── providers/
│   ├── memory/
│   ├── security/
│   ├── integrations/
│   └── api/
├── frontend/
├── cloudflare/
│   ├── production-reference/
│   └── deployment-config/
├── docs/
└── package.json
```

Diese Struktur ist ein Zielbild. Verzeichnisse oder Agenten gelten erst dann als implementiert, wenn ihre Funktionen tatsächlich aus dem bestehenden Quellcode übernommen und statisch nachvollziehbar sind. Keine leeren Scheinmodule anlegen.

## Freigabesperren vor einer späteren Synchronisierung

1. Vollständigen Produktionsquelltext von Version 99 verlustfrei sichern.
2. Version 107 separat mit Version 99 vergleichen, insbesondere Durable-Object-Exports und `OLLAMA_VPC`.
3. Alte GitHub-Dateien und Produktionsquelltext auf Funktionsunterschiede prüfen.
4. Wrangler-Konfiguration erst nach Prüfung der vollständigen Bindings und DO-Migrationshistorie korrigieren.
5. Keine Änderung an `main` und kein Cloudflare-Deployment ohne separate Freigabe.

