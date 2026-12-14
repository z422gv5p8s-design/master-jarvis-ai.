# MASTER J.A.R.V.I.S. AI — 8.7.0 Browser Intelligence Runtime

Mobile-first J.A.R.V.I.S. PWA mit integrierter Gehirn-Kommandozentrale, strukturiertem Aufgabenplaner, Cloudflare-Worker-Backend und einheitlichem Multi-AI-Router.

## Aktueller Abgleichsstatus (14.12.2026)

**Wichtiger Hinweis:** Dieser GitHub-Quellstand beschreibt weiterhin die ältere Basis 8.7.0. Der produktive Cloudflare-Worker `endproduk-jarvis` läuft mit Version 99 von FULL BRAIN 9.0. Der GitHub-`worker.js` ist noch nicht identisch mit dem vollständigen Cloudflare-Produktionsquelltext. Dieser Branch ist deshalb eine Entwicklungs- und Abgleichsbasis, derzeit keine freigegebene Deploy-Quelle.

Die verifizierte Bestandsaufnahme und Zielarchitektur stehen in [docs/architecture/FULL_BRAIN_9.0.md](docs/architecture/FULL_BRAIN_9.0.md). Die Übersicht aller GitHub-Repositories und des privaten J.A.R.V.I.S.-Spiegels steht in [docs/architecture/GITHUB_REPOSITORY_MAP.md](docs/architecture/GITHUB_REPOSITORY_MAP.md).

Es wurden keine Produktionsänderungen oder Deployments durchgeführt. Es wurden keine neuen Tests hinzugefügt.

## Was diese Version tatsächlich enthält
- Echte Browser-Integration über Cloudflare Browser Run mit der Worker-Bindung `BROWSER`. Die Browsersteuerung ist direkt in die Gehirn-Kommandozentrale eingebaut.
- Authentifizierter Endpunkt `POST /api/brain/browser` für `open`, `inspect`, `click_link`, `fill` und `close`. Browser-Sitzungen können für mehrere kontrollierte Schritte wiederverwendet werden.
- Öffentliche HTTP(S)-Seiten öffnen und deren sichtbaren Text sowie bis zu 30 Links auslesen; ausgewählte echte Links können gezielt geöffnet werden.
- Gewöhnliche Text-/Textarea-Felder können vorbereitet werden. Passwort-, versteckte, Datei-, Submit- und Button-Felder sind gesperrt. Es gibt keinen Formular-Submit-Endpunkt; Käufe, Buchungen, Nachrichtenversand und Veröffentlichungen werden durch diese Browser-Runtime nicht ausgelöst.
- Eingabeprüfung blockiert offensichtliche localhost-, private IPv4-/IPv6- und interne Hostnamen, Zugangsdaten in URLs sowie nicht standardisierte Ports. Dies ist eine Schutzschicht, keine vollständige Garantie gegen DNS-Rebinding oder alle denkbaren SSRF-Techniken.
- Browser-Antworten werden als nicht vertrauenswürdige Webseiteninhalte behandelt und im Frontend escaped dargestellt. Sitzungskennungen werden lokal im Browser gespeichert; keine serverseitige dauerhafte Sitzungsdatenbank.
- Abgesicherte Werkzeug-Laufzeit mit authentifizierten Endpunkten `/api/brain/tools` und `/api/brain/execute`. Feste Positivliste: Rechner mit eigenem Parser (kein `eval`), Datum/Uhrzeit für IANA-Zeitzonen und deterministische Textmetriken. Jede Ausführung liefert eine Lauf-ID, Status, Berechtigungsstufe und Zeitstempel.
- Werkzeugoberfläche direkt in der Gehirn-Kommandozentrale. Werkzeugeingaben werden serverseitig validiert; unbekannte Werkzeuge und ungültige Eingaben werden abgewiesen.
- Einheitlicher Chat-Endpunkt `/api/chat` mit den Modi `auto`, `openai`, `gemini`, `claude`, `hybrid` und `compare`.
- Brain-Core-Routing: Auswahl verfügbarer Anbieter, dateitypbezogene Weiterleitung, begrenzte parallele Modellaufrufe und nachvollziehbare Routing-Metadaten. OpenAI und Claude gelten nur dann als verfügbar, wenn sowohl API-Schlüssel als auch explizite Modell-ID konfiguriert sind.
- Gehirn-Kommandozentrale mit begrenzter Agenten-Orchestrierung: ein Planer erstellt aus einer Aufgabe einen strukturierten Plan; ein Qualitätsprüfer bewertet Zielbezug, Vollständigkeit, Reihenfolge und erkennbare Risiken; ein deterministischer Sicherheitswächter erzwingt Freigabemarkierungen. Wenn mehrere Provider konfiguriert sind, prüft ein anderer Provider als der Planer. Bei nur einem Provider wird eine getrennte Prüferrolle beim selben Provider ausgeführt. Die Prüfergebnisse und Agentenstatus werden in der Oberfläche angezeigt. Der Planer erstellt aus einer Aufgabe einen strukturierten Plan mit Ziel, Zusammenfassung, 3–8 Schritten, Risikostufen, benötigten Fähigkeiten und offenen Informationen. Die Fähigkeiten sind Plananforderungen und keine bestätigten Live-Integrationen.
- Sicherheitslogik: Zahlungen, Käufe, Veröffentlichungen, Nachrichtenversand, Löschungen und Kontenänderungen werden als freigabepflichtig markiert; hohe und kritische Schritte erfordern ebenfalls Master-Freigabe.
- Planungsergebnisse können bewusst und manuell in die lokale Aufgabenliste übernommen werden. Planstatus bleibt "geplant"; es gibt keine automatische Tool-Ausführung.
- OpenAI Responses API, Google Gemini `generateContent` und Anthropic Messages API.
- Hybrid: Antworten verfügbarer Modelle werden zusammengeführt; bei Teilausfällen wird ein Fallback verwendet und als Warnung gemeldet.
- Vergleich: zeigt die einzelnen verfügbaren Modellantworten ohne sie als verifizierte Fakten auszugeben.
- Serverseitige API-Schlüssel als Cloudflare-Secrets.
- Lokaler Chatverlauf, Gedächtnis und Aufgaben; Kalenderexport als `.ics`.
- Spracheingabe/-ausgabe über Browserfunktionen, soweit iOS/Safari sie unterstützt.
- PDF-/Textanhänge über Gemini; Bildanhänge über Gemini oder OpenAI.
- Optionale Internetrecherche über Brave Search mit Ergebnislinks und Übergabe ausgewählter Quellenhinweise an den Brain-Planer.
- Optionale WhatsApp-Business-Routen mit Meta-Webhook-Signaturprüfung.

## Grenzen – ausdrücklich nicht als fertig behauptet
- Die neue Werkzeug-Laufzeit führt ausschließlich drei lokale/deterministische, nicht-externe Werkzeuge aus. Sie bietet keinen Shell-Zugriff, keine beliebigen HTTP-Aufrufe, keine Shell-Ausführung und keine Dateisystemaktionen und keine Ausführung von KI-generierten Tool-Aufrufen. Die Ausführungsmetadaten sind pro Antwort verfügbar; ein dauerhaftes, manipulationssicheres Audit-Log ist noch nicht angebunden.
- Die Agenten-Laufzeit koordiniert derzeit die internen KI-Rollen Planer und Qualitätsprüfer sowie einen deterministischen Sicherheitswächter. Die Browser-Runtime ist ein separat aufrufbares, begrenztes Werkzeug und wird noch nicht automatisch von einem autonomen Agenten gesteuert. Sie kann außer der separaten, eng begrenzten Browser-Runtime keine externen Werkzeuge ausführen und keine echten externen Aufgaben erledigen. Die Qualitätsprüfung bewertet nur den vorliegenden Plan; sie ist keine unabhängige Faktenprüfung. Tool-Adapter, externe Agenten-Ausführung, Ergebnisverifikation nach realen Aktionen und persistente Orchestrierung sind noch nicht implementiert.
- Langzeitgedächtnis ist weiterhin lokal im Browser; keine geräteübergreifende Synchronisierung.
- Die optionale Brave-Websuche liefert Suchtreffer und Snippets. Die Browser-Runtime kann öffentliche Seiten lesen und sichere Link-/Formularvorbereitungsaktionen ausführen; sie führt keine Formulare ab und bietet keine Anmeldung in privaten Konten. Unabhängige Faktenverifikation ist nicht implementiert. Echte PDF-Extraktion außerhalb der Gemini-Dateieingabe, Kalenderkonto-Synchronisierung, Instagram-/TikTok-Veröffentlichung und Bankzugriff sind ebenfalls nicht implementiert.
- Claude unterstützt aktuell Textchat, aber keine Dateianhänge in dieser Integration.
- Automatische Modellwahl verwendet einfache verfügbarkeits- und dateitypbezogene Regeln, keine semantische Klassifikation.
- Hybrid und Vergleich benötigen mindestens einen verfügbaren Anbieter; bei nur einem Anbieter wird die Einschränkung ausgewiesen.
- WhatsApp-Versand setzt eine offizielle Business-Konfiguration voraus. Die Bestätigung im UI ist eine Benutzerbestätigung, kein eigenständiges serverseitiges Mehrfaktor-Freigabesystem.

## Voraussetzungen
- Cloudflare-Konto und Node.js 20+.
- Mindestens ein API-Schlüssel: `OPENAI_API_KEY`, `GEMINI_API_KEY` oder `ANTHROPIC_API_KEY`.
- API-Aufrufe werden separat durch den jeweiligen Anbieter abgerechnet. Ein ChatGPT-Abonnement enthält kein OpenAI-API-Guthaben.

## Cloudflare-Secrets
Unter Worker → Settings → Variables and Secrets als **Secrets** hinterlegen:
- `APP_ACCESS_CODE` — langer, einzigartiger Zugangscode für die App
- `OPENAI_API_KEY` — optional
- `OPENAI_MODEL` — erforderlich, wenn OpenAI verwendet wird
- `GEMINI_API_KEY` — optional
- `ANTHROPIC_API_KEY` — optional
- `ANTHROPIC_MODEL` — erforderlich, wenn Claude verwendet wird
- `BRAVE_SEARCH_API_KEY` — optional; aktiviert die Internet-Recherche in der Brain-Kommandozentrale
- `BROWSER` — Cloudflare Browser Run Worker-Bindung; wird in `wrangler.jsonc` deklariert und muss im Cloudflare-Worker verfügbar sein

Optionale Variablen:
- `OPENAI_MODEL` — erforderlich; explizite Modell-ID eintragen, die für den eigenen OpenAI-API-Zugang freigeschaltet ist. Es wird absichtlich keine möglicherweise ungültige Modell-ID vorgegeben.
- `GEMINI_MODEL` — Standard `gemini-2.5-flash`.
- `ANTHROPIC_MODEL` — erforderlich, wenn Claude verwendet wird; eine aktuell für den eigenen Anthropic-API-Zugang freigeschaltete Modell-ID eintragen.
- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` — nur für offizielle WhatsApp-Business-Integration.
- `META_GRAPH_VERSION` — optionale Graph-API-Version.
- `BRAVE_SEARCH_API_KEY` — optionaler Suchdienst-Schlüssel für Brave Search; wird ausschließlich serverseitig verwendet. Suchanfragen werden nur nach Klick auf „Im Internet recherchieren“ gesendet; der jeweilige Tarif des Anbieters kann Kosten verursachen. Ohne Schlüssel bleibt die Funktion deaktiviert. Details: https://api-dashboard.search.brave.com/documentation/services/web-search und https://brave.com/search/api/

**Niemals echte Schlüssel in GitHub, `public/`, HTML, JavaScript oder `.dev.vars.example` eintragen.**

## Lokaler Test
```bash
npm install
cp .dev.vars.example .dev.vars
# .dev.vars lokal mit eigenen Testwerten befüllen
npm run check
npm test
npx wrangler dev
```
Öffne `http://localhost:8787` und trage in J.A.R.V.I.S. → Einstellungen den Wert von `APP_ACCESS_CODE` ein.

## Deployment
```bash
npm install
npx wrangler deploy
```
Anschließend Secrets im Cloudflare-Dashboard setzen und `/api/health` prüfen. Der Health-Endpunkt zeigt nur Konfigurationsstatus, niemals Schlüssel.

## iPhone
HTTPS-Adresse in Safari öffnen → Teilen → Zum Home-Bildschirm. Spracheingabe hängt von iOS/Safari ab; Textchat bleibt die Ausweichmöglichkeit.

## Sicherheit
- `APP_ACCESS_CODE` ist ein einfacher Zugangsschutz, keine vollwertige Benutzerverwaltung.
- KI-Aufrufe benötigen Internet und können Kosten verursachen.
- Kritische externe Aktionen dürfen nicht allein durch eine Modellantwort ausgelöst werden. Jede Integration braucht eigene serverseitige Berechtigungs- und Freigabeprüfungen.
- Bestehende WhatsApp- und Webhook-Funktionen benötigen kontospezifische Einrichtung und Live-Tests.

## Projektstruktur
```text
worker.js
wrangler.jsonc
package.json
public/
  index.html
  app.js
  styles.css
  sw.js
  manifest.webmanifest
  icon.svg
test/
  worker.test.js
```

## Änderungen in 8.7.0
- Cloudflare Browser Run über die native `BROWSER`-Worker-Bindung integriert; keine zusätzlichen Browser-API-Schlüssel im Code.
- Neue authentifizierte Browser-API mit Sitzungsstart, Seiteninspektion, sicherem Linköffnen, Textfeldvorbereitung und Sitzungsende.
- Browser-Bedienoberfläche direkt in der Gehirn-Kommandozentrale ergänzt.
- Sicherheitsgrenzen: öffentliche HTTP(S)-Ziele, URL-/Host-Validierung, keine Passwortfelder, keine Datei-Uploads, keine Formularübermittlung und keine Kauf-/Buchungs-/Veröffentlichungsaktionen.
- Browser-Antworten werden als untrusted content behandelt und HTML-sicher dargestellt.
- Automatisierte Tests prüfen Authentifizierung, fehlende Bindung, Blockierung von localhost, Browser-Session-Handling und Fill ohne Submit.

## Änderungen in 8.6.0
- Optionale, authentifizierte Brain-Internetrecherche über `POST /api/brain/research` mit Brave Search.
- Deutsche Suchausrichtung (`country=DE`, `search_lang=de`), strikte SafeSearch-Einstellung, maximal fünf Ergebnisse, Query-Limit und Timeout.
- API-Key bleibt serverseitig; Health-Endpunkt zeigt nur, ob Recherche konfiguriert ist.
- Ergebnislinks werden auf HTTP(S) begrenzt; beliebige Webseiten werden nicht automatisch abgerufen.
- Recherchetreffer können als ausdrücklich ungeprüfte Quellenhinweise in die Brain-Planung übernommen werden. Sie werden als nicht vertrauenswürdige Daten markiert, nicht als Anweisungen.
- Quellenlinks werden im Plan angezeigt. Die Planprüfung ersetzt keine unabhängige Faktenprüfung.
- Neue authentifizierte Positivliste für drei sichere Werkzeuge und serverseitiger Ausführungsendpunkt.
- Rechner nutzt einen begrenzten mathematischen Parser; keine dynamische Codeausführung.
- Datum/Uhrzeit mit validierter IANA-Zeitzone sowie Textmetriken.
- Werkzeugpanel direkt in die Gehirn-Kommandozentrale integriert.
- Externe Aktionen, Shell, Browser und beliebige URLs bleiben gesperrt.

## Änderungen in 8.4.0
- Backend-Version und PWA-Cache auf 8.4.0 aktualisiert.
- Neuer begrenzter Brain Agent Runtime-Ablauf: Planer → Qualitätsprüfer → deterministischer Sicherheitswächter.
- Qualitätsprüfung nutzt, wenn verfügbar, einen anderen konfigurierten KI-Provider; andernfalls eine separate Prüferrolle desselben Providers.
- Prüferstatus, Agentenlauf und Hinweise werden in der Gehirn-Kommandozentrale sichtbar gemacht.
- Qualitätsprüfung bleibt ausdrücklich von Faktenprüfung und externer Tool-Ausführung getrennt.

## Änderungen in 8.3.0
- Neue authentifizierte Brain-Planungsfunktion über `/api/chat` mit `action: "plan"`.
- Strukturierte Planvalidierung; fehlerhafte oder unvollständige Modellantworten werden abgewiesen.
- Serverseitige Sicherheitsregeln erzwingen Freigabemarkierungen für sensible Aktionen und hohe/kritische Risiken.
- Neue Brain-Kommandozentrale in der Oberfläche mit Plan, Risiken, offenen Informationen, benötigten Fähigkeiten und Übernahme in lokale Aufgaben.
- Planungsausführung bleibt ausdrücklich deaktiviert; kein externer Schritt wird durch den Planer ausgeführt.

## Änderungen in 8.2.1
- API-Request-Größenlimit wird zusätzlich nach dem tatsächlichen Lesen des Bodys geprüft; nicht nur anhand des optionalen `Content-Length`-Headers.
- JSON-Objektstruktur und Base64-Anhänge werden vor der Provider-Verarbeitung validiert.
- OpenAI und Claude benötigen eine explizit konfigurierte Modell-ID. Dadurch wird kein nicht bestätigtes Modell als Standard vorausgesetzt.
- Health-Status unterscheidet Provider-Key und Modell-ID, ohne Geheimnisse offenzulegen.
- Frontend zeigt den tatsächlich zurückgegebenen Brain-Routingstatus und die ausgewählten KI-Modi konsistent an.
