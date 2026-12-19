# Schooly – Konzept & Funktionsübersicht

> **Organisiere dein Schulleben mit Schooly** – Dein smarter, offline-fähiger Begleiter für Noten, Planung, Abitur und digitale Mitschriften.

---

## 1. Vision & Grundkonzept

Schülerinnen und Schüler jonglieren im Alltag zwischen vielen getrennten Werkzeugen: einer App für Noten, einem Kalender für Klausuren, einem Foto-Ordner für Arbeitsblätter, einem PDF-Viewer für Skripte und einer separaten Notiz-App für Mitschriften.

**Schooly** vereint diese Bereiche in **einer einzigen, ruhigen und durchgängig gestalteten Plattform** für Web (PWA) und Android. Die App folgt vier Leitprinzipien:

1. **Alles an einem Ort, ohne Chaos:** Zwei sauber getrennte Arbeitsbereiche – der **Schulplaner** (Noten, Termine, Abitur, Auswertung) und der **Digitale Hefter** (Notizen, Scanner, PDFs) – greifen direkt ineinander.
2. **Offline-First statt Ladekreisen:** Auch im Schulkeller oder bei schlechtem WLAN bleiben Noten, Aufgaben und Notizbücher sofort bedienbar. Änderungen werden lokal zwischengespeichert und konfliktfrei synchronisiert, sobald wieder Netz besteht.
3. **Konkrete Alltagshilfe statt reiner Datensammlung:** Schooly zeigt nicht nur Zahlen, sondern beantwortet Alltagsfragen: *Was steht heute an? Was brauche ich morgen in der Tasche? Welche Note fehlt mir noch? Wo muss ich in der nächsten Klausur stehen, um meine Wunschnote zu erreichen?*
4. **Datenschutz by Design:** Private Notizen, Aufgaben, Konfigurationen und Hefter gehören ausschließlich der jeweiligen Person. Selbst beim Notenvergleich mit Freunden lassen sich Einblicke gezielt steuern.

---

## 2. Zielgruppe & Schulsysteme

Schooly ist auf die **Sekundarstufe I und II** (insbesondere die **gymnasiale Oberstufe**) zugeschnitten:

- **Notensysteme:** Umschaltbar zwischen dem klassischen **1–6-Notensystem** und dem **15-Punkte-System** der Oberstufe.
- **Kursgewichtung:** Unterstützung von Grund- und Leistungskursen (LK-Bonus mit doppelter Gewichtung) sowie individuell einstellbarer Klausur-/Mündlich-Gewichtung pro Fach und Halbjahr.
- **Zeitstruktur:** Vollständige Verwaltung nach Klassenstufen und Halbjahren (inkl. Zeugnisverlauf für Klassen 5–10 sowie 11/12).

---

## 3. Aufbau der App

Schooly gliedert sich in **zwei integrierte Arbeitsbereiche**:

| Bereich | Zweck |
|---|---|
| **Schulplaner & Noten-Cockpit** | Tägliche Steuerung mit 5 Hauptansichten: **Home**, **Fächer**, **Planer**, **Abitur** und **Statistiken** – ergänzt um Freunde-Vergleich, Benachrichtigungen und Einstellungen. |
| **Digitaler Hefter** *(per Freischaltung aktivierbar)* | Vollwertiges digitales Notizbuch- und Arbeitsblatt-Studio im Bücherregal-Stil mit Handschrift, PDF-Annotation, Dokument-Scanner und Google-Drive-Anbindung. |

Ergänzt wird die Oberfläche durch:
- **Mobile Navigation & Desktop-Sidebar** für flüssiges Arbeiten auf Smartphone, Tablet (mit Stift) und Laptop.
- **Android-App & Homescreen-Widget** (PWA + native Android-Anbindung) mit schnellem Überblick über anstehende Termine und offene Noten.

---

## 4. Die wichtigsten Funktionen im Detail

### 4.1 Dashboard & Smart-Alltagshilfen (Home)
- **Tagesfokus nach Uhrzeit:** Passt die Darstellung dynamisch an Vormittag, Nachmittag und Abend an.
- **Vorschau auf morgen:** Zeigt am Nachmittag/Abend (und freitagabends bereits für Montag) den kommenden Schultag inklusive fälliger Aufgaben.
- **Klausur-Countdown:** Hebt die nächste anstehende Klausur oder Klassenarbeit mit Dringlichkeitsstufe hervor.
- **Offene Noten (Pending Grades):** Erkennt bereits geschriebene Klausuren und Tests, für die noch keine Note eingetragen wurde, und erinnert direkt im Dashboard und Widget daran.
- **Quick-Capture (Schnelleingabe):** Erkennt aus freiem Text automatisch Fach (inkl. Abkürzungen wie *ma*, *deu*, *phy*), Typ (Note, Hausaufgabe, Klausur) und relative Daten (z. B. *„bis Fr“* oder *„12.05.“*).
- **Wochenrückblick (Recap-Stories):** Fasst Fortschritte und Höhepunkte der Woche anschaulich zusammen.
- **Unterrichtskontext:** Schlägt anhand des Stundenplans automatisch das gerade laufende Fach und das nächste Unterrichtsdatum vor.

### 4.2 Fächer, Noten & Zielnoten-Rechner
- **Individuelle Fächer:** Eigene Farben, Symbole, LK/GK-Status und Lehrkräfte.
- **Getrennte Auswertung:** Übersichtliche Berechnung von Klausur-, Mündlich- und Gesamtschnitt pro Fach und Halbjahr.
- **Zielnoten-Rechner:** Berechnet unter Berücksichtigung der Rundungsregeln (z. B. Zeugnisrundung ab K − 0,5), welche Note in der nächsten Klausur oder im Mündlichen für die Wunschnote nötig ist.
- **Notentrend:** Zeigt die Entwicklung eines Fachs über die Zeit.
- **Offizielle Zeugnisnoten:** Möglichkeit zur manuellen Übersteuerung mit den offiziellen Zeugniswerten.

### 4.3 Planer, Kalender & Stundenplan
- **Aufgabenverwaltung:** Filterbar nach Klausuren, Tests, Hausaufgaben, Präsentationen und Sonstigem.
- **Klausur-Vorbereitungsschritte:** Erzeugt strukturierte Vorbereitungs-Unteraufgaben für anstehende Prüfungen.
- **Monatskalender:** Farbige Terminpunkte nach Fach und Priorität für einen schnellen Monatsüberblick.
- **Wochenstundenplan:** Interaktiver Stundenplan (Montag bis Freitag).
- **Import-Funktionen:** Bulk-Import für mehrere Termine aus Text sowie Stundenplan-Import aus **CSV, Textliste oder ICS**.
- **Google Kalender:** Optionale Synchronisation ausgewählter Google-Kalender-Termine.
- **Push- & Erinnerungs-System:** Konfigurierbare Erinnerungen (z. B. vor Klausuren) via Web/Android-Push (FCM).

### 4.4 Abiturrechner & Statistiken
- **Qualifikationsphase (Block I):** Standardberechnung (40 Kurse) inklusive Unterkursprüfung (< 5 Punkte).
- **Abiturprüfungen (Block II, P1–P5):** 4-fache Gewichtung der Prüfungsfächer.
- **Gesamtergebnis:** Berechnung der Gesamtpunktzahl (300–900 Punkte) und der Abiturnote nach KMK-Skala.
- **Abitur-Safe-Check:** Prüft frühzeitig Risiken wie Unterkurse oder 0-Punkte-Gefahr.
- **Zeugnisverlauf:** Langfristige Übersicht von Klasse 5 bis 12.
- **Notenspiegel & Trends:** Histogramm zur Notenverteilung, stärkstes Fach, Optimierungspotenzial und Halbjahresverlauf.
- **PDF-Notenbericht:** Export eines sauber formatierten Notenberichts als PDF (`jsPDF`).

### 4.5 Digitaler Hefter (Notizen, Scanner & PDF-Studio)
Der Digitale Hefter verbindet klassisches Mitschreiben mit professioneller Arbeitsblatt-Bearbeitung:

- **Bücherregal & Organisation:**
  - Notizbücher mit anpassbaren **Cover-Stilen** (z. B. *Klassik Grün*, *Kraft Orange*, *Tiefblau*, *Klausur Rot*, *Leinen Sand*, *Schiefer Grau*) und **Cover-Emojis**.
  - **Verschachtelte Ordner** (z. B. Schuljahr → Halbjahr → Thema) und Standard-Register (*Mitschriften*, *Übungsteil*, *Arbeitsblätter*, *Klausuren*).
  - **Favoriten**, Lesezeichen, Seiten-Inhaltsverzeichnis (*Outline*) und **Volltextsuche** über Titel, Textboxen, Sticker und PDF-Namen mit direkten Seiten-Treffern.
  - **Papierkorb** mit 30-Tage-Aufbewahrungsfrist und Wiederherstellung.
- **Papier & Layout:**
  - **8 Papiervorlagen:** Liniert, Kariert, Millimeter, Punktraster, Notenlinien, Lernkarten, Cornell und Blanko.
  - **3 Papierthemen:** Klassik (Weiß), Elfenbein (Creme) und Nacht (Dunkel).
  - **Hoch- & Querformat**, vertikales Scrollen oder horizontales Umblättern sowie **Kombiblätter** (frei mischbare Notiz-, Scan- und PDF-Seiten in einem Heft).
  - Seiten einfügen, verschieben, drehen, duplizieren, löschen oder einen Scan direkt in ein Notizpapier umwandeln.
- **Schreiben, Zeichnen & Gestalten:**
  - Druckempfindliche Tinte (`perfect-freehand`) mit **4 Stiftstilen** (*Füller*, *Kuli*, *Filzstift*, *Pinsel*), **3 Linienmustern** (*durchgezogen*, *gestrichelt*, *gepunktet*), Textmarkern und vordefinierten **Farbpaletten** (*Klassik*, *Pastell*, *Leuchtend*, *Natur*).
  - **Präzisions-Radierer:** Zerschneidet Vektorstriche punktgenau in zwei Teilstriche; zusätzlich **Durchstreich-Geste (Scribble Erase)** zum schnellen Wegstreichen.
  - **Formen & Geometrie:** Linie, Pfeil, Rechteck, Kreis/Ellipse und Dreieck inklusive **automatischer Formerkennung**, Endpunkt-Anker/Snapping sowie interaktivem **Lineal & Geodreieck** mit Winkel-Einrasten.
  - **Typografie & Textboxen:** 5 Schriftarten (*Modern/Sans*, *Epilogue*, *Lora/Buchschrift*, *Patrick Hand/Handschrift*, *JetBrains Mono*), Fett/Kursiv, Farben und automatisches Einrasten an den Papierlinien.
  - **Bilder, Sticker & Tapes:** Bilder zuschneiden, drehen und skalieren; integrierte Sticker/Stempel (Notizzettel, Merksatz, Koordinatenkreuz, Zahlenstrahl, Erledigt/Frage) und Abdeck-Tapes zum Lernen.
  - **Ebenen-Steuerung:** Elemente gezielt nach vorne, nach hinten, eine Ebene vor oder zurück sortieren.
- **Multi-Touch-Gesten & Lasso:**
  - **Pinch-to-Zoom & Zwei-Finger-Panning** mit sauberer Scroll-Begrenzung.
  - **Stift- & Handballen-Erkennung (Palm Rejection):** Trennt Stift-/Mauseingabe zuverlässig von Touch-Gesten und verzögert Ein-Finger-Touch kurz, damit beim Zoomen keine versehentlichen Striche entstehen.
  - **Multi-Finger-Shortcuts:** 2-Finger-Tap = Rückgängig, 3-Finger-Tap = Wiederholen.
  - **Lasso-Auswahl:** Elemente frei umkreisen, gemeinsam **verschieben, skalieren und rotieren** oder als **wiederverwendbares eigenes Element** abspeichern.
- **Dokument-Scanner:**
  - Abfotografieren von Arbeitsblättern mit **4-Ecken-Perspektivkorrektur** (Homographie-Entzerrung).
  - **Schatten-Normalisierung** gegen ungleichmäßige Handy- und Tischschatten.
  - Filtermodi: *Original*, *Dokument-Klar* und *S/W Scan* sowie Warteschlange für mehrere Scans hintereinander.
- **PDF-Studio:**
  - Import ganzer PDFs oder einzelner **Seitenbereiche** (z. B. `1-4, 7`) als annotierbare Seiten im Hefter.
  - Export vollständiger Notizbücher inkl. Tinte, Formen, Textboxen, Bild-Zuschneiden, Hintergrundscans und Hoch-/Querformat als PDF.
- **Delta-Undo/Redo:** Speichersparende, schnelle Rückgängig-/Wiederholen-Historie für Einzelseiten-Änderungen und Seitenstruktur-Aktionen.

### 4.6 Freunde-Vergleich & Privatsphäre
- **Freundschaftssystem:** Anfragen senden, annehmen oder ablehnen – inklusive Benachrichtigungs-Badges.
- **Intelligentes Fach-Matching:** Vergleicht Fächer auch bei unterschiedlichen Bezeichnungen (z. B. *Mathe* ↔ *Mathematik*, *Geo* ↔ *Erdkunde*) sowie gleichwertige Fächerpaare (*Religion* ↔ *Ethik*, *Kunst* ↔ *Musik*).
- **Kategorien & Duelle:** Auswertung nach **MINT**, **Sprachen** und **Gesellschaft** sowie fairer Vergleich über relevante Halbjahre.
- **Datenschutz-Steuerung:** Nutzerinnen und Nutzer bestimmen selbst, ob Noten für Freunde sichtbar sind.

### 4.7 Personalisierung, Export & Plattform
- **Farbthemen:** Mehrere abgestimmte App-Designs zur individuellen Anpassung.
- **Lokale Datensicherung:** Export und Wiederherstellung der eigenen Planerdaten als JSON-Datei.
- **Einladungscode-Zugang:** Kontrollierte Registrierung über zufällige Einladungscodes (`SCHOOLY-XXXX-XXXX`) und optionale Feature-Freischaltung (z. B. für den Digitalen Hefter).
- **Web (PWA) & Android:** Installierbar als Web-App sowie als native Android-Anwendung mit Homescreen-Widget und Push-Meldungen.

---

## 5. Technisches & Sicherheits-Konzept (Überblick)

| Baustein | Rolle in Schooly |
|---|---|
| **Frontend** | Modulare Web-App (Vue 3, Vite, Tailwind CSS, TypeScript/ESM-Engines mit umfangreichen Unit-Tests via `node:test`). |
| **Offline-Speicher** | Lokaler Cache und **IndexedDB v2 Blob-Store** für Notizbücher, Scans, PDF-Seiten und Bilder (mit sauberem ObjectURL-Speichermanagement). |
| **Cloud-Sync (Firebase)** | Firestore-Synchronisation mit **Outbox-Warteschlange** und automatischem REST-Fallback bei Verbindungsproblemen. Große Notizbücher werden im **Subcollection-Modell (v2)** in schlanken Header-Dokumenten plus einzelnen Seiten-Dokumenten gespeichert – damit bleiben auch umfangreiche PDF-Hefte unter dem 1-MB-Limit. Konfliktfreier Merge per Zeitstempel und Lösch-Tombstones. |
| **Google Drive Backup** | Optionaler Sync großer Scan- und PDF-Dateien im privaten, für andere Apps unsichtbaren **`appDataFolder`** von Google Drive (inkl. Retry-Logik bei temporären Fehlern). |
| **Backend & Sicherheit** | Serverlose API-Routen (z. B. für Push-Benachrichtigungen, Erinnerungen, Willkommens-Mails und Widget-Zusammenfassungen) mit Rate-Limiting, Token-Prüfung und Input-Validierung. Strenge **`firestore.rules`**: strikter Owner-only-Zugriff auf private Daten, Hefter und Notizbuch-Seiten; lesender Zugriff auf Fächer ausschließlich für akzeptierte Freunde. |

---

## 6. Kurzfassung: Warum Schooly?

Schooly verbindet die **Struktur eines professionellen Schulplaners** (Noten, Zielrechner, Stundenplan, Abitur, Freunde-Vergleich) mit der **Freiheit eines digitalen Papierhefters** (Handschrift, Scanner, PDF-Annotation, Offline-First). Das Ergebnis ist eine App, die den gesamten Schulalltag abbildet – schnell, übersichtlich, datensparsam und zuverlässig auf jedem Gerät.
