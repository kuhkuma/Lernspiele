# Datenschutz

## Grundsatz

LERNIVERSUM speichert alles **nur im Browser des Geräts** (IndexedDB). Es gibt kein Konto, keine Anmeldung, keinen Server, der Lerndaten empfängt.

## Welche Daten entstehen

| Daten | Wo | Zweck |
| --- | --- | --- |
| Profil: Vorname oder Spitzname, Avatar, Klassenstufe/Altersgruppe | IndexedDB | Anzeige, Altersanpassung |
| Lernstand je Lernziel, Spielstatistik, Lernzeit pro Tag | IndexedDB | Wiederholung, Elternübersicht |
| Belohnungen, Hütte, Einstellungen | IndexedDB | Spiel |
| Importierte Module | IndexedDB | Eigene Lernwelten |
| Eltern-PIN (gesalzener SHA-256-Hash) | IndexedDB | Kindersperre |

Nicht abgefragt: Nachname, Geburtsdatum, Adresse, Schule, E-Mail, Fotos, Standort. Keine Kamera- oder Mikrofonberechtigung.

## Was nicht passiert

Keine Werbung, kein Tracking, keine Analyse-Tools, keine Cookies von Dritten, keine Weitergabe von Lerndaten, keine öffentlichen Profile oder Bestenlisten, keine Chats, keine externen KI-Aufrufe, keine anklickbaren externen Links im Spielbereich. Schriften und alle Dateien kommen vom eigenen Host; die Content-Security-Policy erlaubt nur Verbindungen zur eigenen Adresse.

Der Hoster (Cloudflare) sieht technisch bedingt Verbindungsdaten (IP-Adresse, abgerufene Dateien) wie bei jeder Webseite, aber keine Lerndaten.

## Sprachausgabe

Das Vorlesen nutzt die Sprachausgabe des Browsers/Betriebssystems. Je nach Gerät kann diese einen Online-Dienst des Herstellers verwenden; LERNIVERSUM selbst sendet dabei nichts. Vorlesen ist abschaltbar.

## Export, Import, Löschen

- Elternbereich → Daten: alles oder ein einzelnes Profil als JSON exportieren (ohne PIN), auf einem anderen Gerät importieren.
- Profil löschen (mit Bestätigung) oder alle Daten löschen.
- Browserdaten löschen entfernt ebenfalls alles.

## Eltern-PIN

Der PIN ist eine **Kindersperre, keine echte Sicherheit**: Wer Zugriff auf das Gerät und Browser-Entwicklerwerkzeuge hat, kann die Daten lesen oder den PIN entfernen. Er verhindert nur versehentliches Ändern durch Kinder.

## Veröffentlichung

Im ausgelieferten Code und in den Beispieldaten stehen keine echten Namen oder Lernstände. Tests nutzen erfundene Namen („Testkind", „Mira").
