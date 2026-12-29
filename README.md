# Berichts-Helfer

Führt Thema für Thema durch den Teilnehmerinnen-Bericht. Aus Stichworten, getippt oder diktiert, werden ganze Sätze, und am Ende kommt das ausgefüllte Word-Formular heraus. Die Website läuft nur auf dem eigenen Computer.

## Einrichten (einmal)

1. [Node.js](https://nodejs.org) installieren (LTS, ab Version 22).
2. Prüfen, ob `vorlage/vorlage.docx` vorhanden ist. Sie wird nicht mit dem Code veröffentlicht.
3. `Start Windows.bat` oder `Start Mac.command` doppelklicken. Beim ersten Mal wird das Sprachmodell geladen (rund 490 MB).
4. Auf der Startseite den KI-Schlüssel einfügen. Erstellt wird er in der [Claude Console](https://platform.claude.com). Dort am besten auch ein monatliches Ausgabenlimit setzen.

Danach genügt der Doppelklick. Das schwarze Fenster muss offen bleiben, solange geschrieben wird.

## Was mit den Daten passiert

| Was | Wo |
| --- | --- |
| Tonaufnahme | bleibt auf dem Computer, wird nicht gespeichert |
| Angaben und Entwurf | im Browser auf dem Computer, bis ein neuer Bericht begonnen wird |
| Word-Dokument | entsteht im Browser |
| KI-Schlüssel | in der Datei `.env` auf dem Computer |
| Stichworte der Textfelder | gehen zum Formulieren an die Claude API von Anthropic |

Vor dem Senden werden die eingetragenen Namen sowie SV-Nummern, Telefonnummern und E-Mail-Adressen durch Platzhalter ersetzt. **Nicht erkannt** werden Namen, die nirgends eingetragen sind oder anders geschrieben wurden (auch vom Diktat). Der Inhalt selbst, etwa Angaben zur Gesundheit, wird übertragen. „Was sieht die KI?“ zeigt unter jedem Textfeld genau, was gesendet wird.

Das voreingestellte Modell setzt voraus, dass Anthropic Anfragen 30 Tage aufbewahrt. Ein anderes Modell lässt sich mit `KI_MODELL=...` in `.env` wählen.

## Entwicklung

- `web/themen.js`: alle Themenfenster, Fragen und Zuordnungen zum Formular
- `web/antworten.js`: die vorgefertigten Antworten unter den Textfeldern
- `web/plattform.js`: alles, was von der Umgebung abhängt (Server, Download, Diktat)
- `vorfuehrung/`: Vorführversion als Artifact, `python3 vorfuehrung/bauen.py zielordner` stellt sie zusammen
- `web/dokument.js`: füllt die Word-Vorlage aus
- `web/namen.js`: Platzhalter
- `ki.js`: Anweisung an die KI, `diktat.js`: Spracherkennung, `server.js`: lokaler Server
- `npm test` führt die Tests aus

Neue Formularversion: in Word als `.docx` speichern und `python3 werkzeuge/vorlage-vorbereiten.py neu.docx vorlage/vorlage.docx` ausführen (braucht `lxml`). Ändern sich Felder, bricht das Skript ab, und die Listen darin müssen angepasst werden.

## Windows-Paket

`python3 werkzeuge/paket-windows.py zielordner` baut `Berichts-Helfer-Windows.zip` mit Node und allen Bibliotheken. Die Anleitung dazu liegt in `anleitung/`. GitHub Actions testet das Paket auf Windows mit einer Ersatzvorlage.
