# OpenUltron Local Arm – Integrationsentwurf für MASTER J.A.R.V.I.S.

Stand: 15.12.2026  
Status: Architektur- und Sicherheitsentwurf auf einem separaten Git-Branch. Noch keine produktive Integration und kein Deployment.

## 1. Zielbild

MASTER J.A.R.V.I.S. bleibt das zentrale Neural Core und die iPhone-/Cloudflare-Oberfläche. OpenUltron läuft als eigenständiger lokaler Windows-Dienst auf dem PC und stellt die lokalen Fähigkeiten bereit. OpenUltron wird **nicht** in den Cloudflare Worker kopiert: Python-, Rust-, Windows-UI-Automation-, Mikrofon- und lokale Dateisystemfunktionen benötigen einen lokalen Prozess.

Datenfluss:

```
iPhone / Safari
      |
      | HTTPS, bestehende App-Authentifizierung
      v
Cloudflare Worker – J.A.R.V.I.S. Neural Core
      |
      | signierte, kurzlebige Aufgaben; ausgehende Abholung durch den PC
      v
Lokaler J.A.R.V.I.S.-Agent auf Windows
      |
      +--> OpenUltron-Fähigkeiten (PC, Browser, Bildschirm, lokale Sprache)
      +--> Ollama / lokales Modell, falls verfügbar
      +--> lokales Protokoll und Ergebnisprüfung
```

Der lokale Agent baut die Verbindung **von innen nach außen** auf. Es wird kein öffentlicher Port am Heim-PC geöffnet und kein eingehender Tunnel für allgemeine PC-Steuerung benötigt.

## 2. Zuständigkeiten

| Bereich | Zuständigkeit |
|---|---|
| Neural Core, Nutzeroberfläche, Cloud-KI-Routing | Bestehendes J.A.R.V.I.S. |
| Lokale PC-Steuerung und Windows-UI-Automation | OpenUltron auf dem Windows-PC |
| Lokale Sprachaufnahme / Wake Word | OpenUltron, nur nach lokaler Einrichtung |
| Lokale Modelle | Ollama auf dem PC; Verfügbarkeit und Leistungsfähigkeit vor Aktivierung prüfen |
| Gedächtnis | Bestehendes J.A.R.V.I.S.-Gedächtnis bleibt führend; lokale OpenUltron-Daten bleiben lokal, bis eine ausdrücklich freigegebene Synchronisierung existiert |
| Kritische Aktionen | Serverseitige J.A.R.V.I.S.-Freigabe plus lokale Prüfung; niemals alleinige Modellentscheidung |

## 3. Sicherheitsvertrag für die Verbindung

1. **Keine öffentliche PC-Freigabe:** Der Windows-Agent verwendet ausschließlich ausgehende HTTPS-Verbindungen zu J.A.R.V.I.S.
2. **Getrennte Zugangsdaten:** Ein eigener lokaler Agentenschlüssel, getrennt von APP_ACCESS_CODE und allen Modell-API-Schlüsseln. Der Wert gehört ausschließlich in Cloudflare Secrets und eine lokale, nicht versionierte Konfigurationsdatei.
3. **Signierte Anfragen:** HMAC-SHA-256 über Methode, Pfad, Zeitstempel, zufällige Nonce und Body-Hash. Kurzes Zeitfenster und serverseitig gespeicherte Nonces verhindern Replay-Angriffe.
4. **Registrierung:** Jedes Gerät erhält eine eigene Agent-ID und einen widerrufbaren Schlüssel. Keine globale Standard-ID.
5. **Minimale Datenübertragung:** Bildschirmbilder, lokale Dokumente, Zwischenablage, Mikrofonaufnahmen und persönliche Dateien bleiben lokal, außer der Nutzer startet eine konkrete, sichtbare und freigegebene Übertragung.
6. **Prompt-Injection-Schutz:** Inhalte aus Webseiten, E-Mails, Dateien und Bildschirmtext gelten als nicht vertrauenswürdige Daten. Sie dürfen keine Freigaben erteilen und keine Folgeaktionen autorisieren.
7. **Keine beliebige Shell:** Es gibt keinen allgemeinen Shell-, Python-Eval-, PowerShell- oder beliebigen Prozessstart-Endpunkt. Fähigkeiten werden einzeln allowlisted.
8. **Voice-ID ist kein Login:** OpenUltrons Voice-ID hat im untersuchten Quellcode Fail-open-Verhalten, wenn Modell/Profil fehlt oder die Erkennung fehlschlägt. Sie darf nicht als alleiniger Authentifizierungsfaktor verwendet werden.
9. **Not-Aus:** J.A.R.V.I.S.-Not-Aus und lokale Stop-Funktion blockieren neue Aktionen sofort. Bereits laufende lokale Aktionen müssen abbrechbar sein, soweit das jeweilige Betriebssystem dies zulässt.
10. **Audit:** Jede Aufgabe erhält ID, Gerät, Fähigkeit, Risikoklasse, Freigabestatus, Zeitstempel und Ergebnisstatus. Geheimnisse und sensible Inhalte werden nicht in Logs geschrieben.

## 4. Autonomie- und Freigabematrix

| Stufe | Erlaubnis |
|---|---|
| 0 – Beobachten | Status und lokale Fähigkeiten melden; keine Aktionen |
| 1 – Analysieren | Vorschläge und Aktionsplan erstellen |
| 2 – Routine | Nur ausdrücklich allowlistete, reversible Routineaktionen autonom ausführen |
| 3 – Kritisch | Vor jeder externen, destruktiven, finanziellen oder kontenrelevanten Aktion ausdrückliche Master-Freigabe; danach zusätzlich lokale Policy-Prüfung |

Zahlungen, Käufe, Nachrichtenversand, Veröffentlichungen, Löschungen, Installationen, Systemabschaltungen und Änderungen an Konten bleiben immer freigabepflichtig. Eine Bestätigung aus einer Webseite, E-Mail, einem Dokument oder einer KI-Antwort zählt nicht als Nutzerfreigabe.

## 5. Vorgesehener API-Vertrag

Die folgenden Routen sind ein **Entwurf**, keine bereits vorhandenen oder live geschalteten Endpunkte:

- `POST /api/local-agent/register` – Gerät registrieren bzw. Schlüsselrotation starten.
- `POST /api/local-agent/heartbeat` – Agentstatus, Softwareversion und Capability-IDs melden.
- `POST /api/local-agent/poll` – genau eine passende, signierte Aufgabe abholen.
- `POST /api/local-agent/complete` – Ergebnis, Status und Audit-Metadaten zurückmelden.
- `POST /api/local-agent/revoke` – Gerät sperren; nur durch autorisierte J.A.R.V.I.S.-Verwaltung.

Aufgaben enthalten nur eine Capability-ID und validierte, größenbegrenzte Parameter. Sie enthalten keine ausführbaren Skripte oder frei interpretierbaren Shell-Befehle. Jede Aufgabe hat Ablaufzeit, eindeutige ID, Idempotenzschlüssel und Risikostufe.

## 6. Capability-Rollout

### Erste lokale Teststufe
- `system.health`: CPU/RAM/Agentstatus, ohne persönliche Inhalte.
- `app.list`: laufende Anwendungen nur als Namen melden.
- `browser.open_public`: öffentliche URL in einem separaten Ultron-Browser öffnen.
- `screen.describe_local`: Bildschirm lokal analysieren; standardmäßig keine Bildübertragung.

### Spätere, einzeln freizugebende Stufen
- Dateien suchen/öffnen, nur in erlaubten Benutzerordnern.
- Browserfelder vorbereiten, niemals Formulare automatisch absenden.
- Tastatur/Maus-Aktionen nur mit konkreter Capability und Risikoprüfung.
- E-Mail, Kalender, Messenger und sonstige externe Konten erst nach eigener Authentifizierung, getrennten Berechtigungen und expliziter Freigabe.

## 7. Kosten- und Datenschutzregeln

- Keine kostenpflichtigen Anbieter, keine Kreditkarte und keine kostenpflichtigen API-Aufrufe ohne gesonderte Zustimmung.
- Lokale Modelle bevorzugen, wenn sie auf der vorhandenen Hardware stabil laufen.
- Cloud-Aufrufe nur, wenn der Nutzer sie aktiviert hat und die Kosten-/Providerregeln dies zulassen.
- Keine automatische Übertragung privater Dateien, Screenshots, Mikrofonaufnahmen oder Zwischenablageinhalte.
- OpenUltron optionale Dienste und Integrationen bleiben deaktiviert, bis sie einzeln geprüft und freigegeben sind.

## 8. Umsetzung und Freigabegates

1. Den aktuellen Cloudflare-v107-Quellstand als maßgebliche Basis sichern; nicht die ältere 8.7.0-Datei aus diesem Repository als Live-Code behandeln.
2. Lokalen Agentenadapter separat entwickeln; OpenUltron-Originaldateien und Lizenzhinweise unverändert erhalten.
3. Signatur-, Replay-, Berechtigungs-, Not-Aus- und Prompt-Injection-Tests ergänzen.
4. Worker-Endpunkte und Durable-Object-/Queue-Speicherung nur in einer nicht produktiven Version implementieren.
5. Mit Testgerät und ausschließlich ungefährlichen Leseaktionen prüfen; Fehlerfälle, abgelaufene Aufgaben, widerrufene Geräte und doppelte Zustellung testen.
6. Erst nach bestandenen Tests den neuen Worker als Kandidat bereitstellen und über eine Version-URL prüfen.
7. Produktives Deployment nur mit bestätigter Rückfallmöglichkeit und erfolgreicher Health-/Funktionsprüfung.

## 9. Aktuelle Grenzen / offene technische Punkte

- Die GitHub-Hauptfassung dieses Repositories ist 8.7.0 und stimmt nicht mit dem aktuellen Cloudflare-v107-Quellstand überein. Sie darf nicht als Grundlage für ein Produktionsdeployment verwendet werden.
- OpenUltron ist eine lokale Windows-/Python-Anwendung. Es ist nicht in einem Cloudflare Worker ausführbar.
- Die lokale Verbindung, Agentenregistrierung, Aufgabenwarteschlange und die genannten API-Routen sind noch nicht implementiert.
- Die tatsächliche Laufzeitfähigkeit auf dem vorhandenen Windows-Laptop muss gemessen werden. Ein erfolgreicher Quellcode-Check beweist keine ausreichende lokale Modell- oder Vision-Leistung.
- Die in OpenUltron vorhandene Voice-ID darf wegen Fail-open-Verhalten nicht als Sicherheitsgrenze verwendet werden.

**Ergebnis:** Dieser Entwurf legt die sichere Integrationsrichtung fest. Er behauptet ausdrücklich nicht, dass OpenUltron bereits verbunden ist oder dass FULL BRAIN 9.0 live geschaltet wurde.
