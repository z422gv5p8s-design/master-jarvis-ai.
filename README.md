# MASTER J.A.R.V.I.S. AI — ULTIMATE 2.0

## Inhalt
- iPhone-/Safari-Frontend mit holografischem Neural-Core-Design
- echter Cloudflare-Worker mit direkten API-Aufrufen zu OpenAI Responses, Google Gemini `generateContent`, Anthropic Claude Messages und ElevenLabs Text-to-Speech
- manuelle Modellauswahl, Automatikmodus, Drei-Anbieter-Vergleich und Hybridmodus
- lokales IndexedDB-Gedächtnis, Aufgaben, Projekte und bestehende Cockpit-Funktionen aus Version 1.5
- keine simulierten Provider-Antworten und keine fest eingebauten API-Schlüssel

## Wichtig: Was „verbunden“ hier bedeutet
Die Integrationen sind im Quellcode als echte HTTP-Aufrufe implementiert. Sie funktionieren erst nach Deployment des Workers und Hinterlegen gültiger API-Schlüssel. Dieses Paket wurde nicht mit deinen Konten oder echten Schlüsseln live getestet und ist noch nicht auf deinem Cloudflare-Konto veröffentlicht. `/health` prüft nur, ob Secrets vorhanden sind; ein erfolgreicher echter Aufruf wird erst durch eine Chat-Anfrage bzw. den Sprachtest bestätigt.

## Cloudflare Worker einrichten
1. Entpacke `MASTER_JARVIS_ULTIMATE_2_0_COMPLETE.zip`.
2. Öffne Cloudflare Dashboard → Workers & Pages → deinen API-Worker (oder lege einen neuen Worker nur für die API an).
3. Ersetze den Worker-Code vollständig durch `cloudflare-worker.js` und deploye.
4. Unter Settings → Variables and Secrets folgende Einträge als **Secrets** anlegen:
   - `JARVIS_ACCESS_CODE` — selbst gewählter langer Zugangscode
   - `OPENAI_API_KEY` — dein OpenAI API-Schlüssel
   - `GEMINI_API_KEY` — dein Google AI Studio API-Schlüssel
   - `ANTHROPIC_API_KEY` — dein Anthropic Console API-Schlüssel
   - `ELEVENLABS_API_KEY` — optional für die J.A.R.V.I.S.-Stimme
5. Optional als normale Worker-Variablen konfigurieren:
   - `OPENAI_MODEL` = `gpt-6-luna`
   - `GEMINI_MODEL` = `gemini-2.5-flash`
   - `ANTHROPIC_MODEL` = `claude-sonnet-5-5`
   - `ELEVENLABS_MODEL` = `eleven_multilingual_v2`
   - `ELEVENLABS_VOICE_ID` = deine Voice-ID
   - `ALLOWED_ORIGIN` = die exakte HTTPS-Origin deiner Frontend-Seite, z. B. `https://deine-seite.pages.dev` (ohne Pfad). Für einen ersten Funktionstest kann der Wert leer bleiben; dann nutzt der Worker `*` für CORS. Der Bearer-Zugangscode bleibt trotzdem erforderlich.
6. Rufe `https://DEIN-WORKER.workers.dev/health` auf. Die Antwort zeigt nur, welche Secrets erkannt werden, nicht ob die API-Schlüssel gültig sind.

## Frontend einrichten
- Lade die Dateien aus `MASTER_JARVIS_ULTIMATE_2_0_FRONTEND_UPLOAD.zip` in deinen bestehenden statischen Website-Worker oder Cloudflare Pages hoch.
- Öffne die Seite auf dem iPhone in Safari.
- Im Bereich KI-Verbindungen die API-Worker-Adresse und denselben `JARVIS_ACCESS_CODE` eintragen und speichern.
- „Verbindungen testen“ prüft Erreichbarkeit und ob die drei Secrets im Worker gesetzt sind.
- Danach im Chat nacheinander jeden Anbieter auswählen und eine echte Testnachricht senden. Eine erfolgreiche Antwort mit Provider-/Modellname bestätigt den Live-Aufruf.

## Kosten und Schutz
- ChatGPT-Abonnement und OpenAI API sind getrennte Produkte. OpenAI API-Aufrufe können Kosten verursachen.
- Claude API-Aufrufe können Kosten verursachen.
- Gemini kann für bestimmte Modelle/Konten ein kostenloses Kontingent haben; Limits und Verfügbarkeit hängen von Googles aktuellem Angebot ab.
- Der Automatikmodus ruft genau einen Anbieter auf. Vergleich ruft alle drei Anbieter parallel auf. Hybrid ruft alle drei Anbieter plus einen zusätzlichen OpenAI-Aufruf zur Zusammenführung auf.
- ElevenLabs wird nur beim Vorlesen aufgerufen und kann Kontingente/Kosten verbrauchen.
- Niemals API-Schlüssel in HTML, JavaScript, GitHub oder Chatnachrichten eintragen. Nur als Cloudflare-Secrets speichern.
- Der JARVIS-Zugangscode wird lokal im Browser gespeichert. Verwende einen eigenen starken Code und teile ihn nicht.

## Ehrliche Funktionsgrenzen aus Version 1.5
- Social-Media-Kacheln öffnen externe Dienste; es gibt keine automatische Anmeldung oder Veröffentlichung.
- Bankzugänge sind externe Links, keine Live-Kontoverbindung. Zahlungsfunktionen bleiben Entwürfe; es wird kein Geld überwiesen.
- Dokumenten-/PDF-Verarbeitung, Live-Websuche, native iOS-Geräteintegration und Social-OAuth sind nicht Bestandteil dieser Version.
- Browser-Spracherkennung hängt von iOS/Safari-Unterstützung und Berechtigungen ab.

## Dateien
- `index.html` — Cockpit und UI
- `app.js` — Browserlogik, Chat, lokales Gedächtnis und Voice-Steuerung
- `cloudflare-worker.js` — echtes API-Backend
- `styles.css` — Design
- `approved-neural-core.png` — bestätigtes Motiv
- `sw.js`, `manifest.webmanifest` — PWA-Dateien
- `TEST_REPORT.md` — tatsächlich ausgeführte lokale Prüfungen
