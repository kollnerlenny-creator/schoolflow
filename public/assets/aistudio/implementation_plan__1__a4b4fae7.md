# Digitaler Hefter: GoodNotes-Ausbau & Stabilitäts-Upgrade (ohne KI)

Dieser Plan behebt zunächst die gemeldeten Blocker beim Schließen von Dialogfenstern und dem hängenden Sync-Status und baut den Digitalen Hefter anschließend zu einer vollständigen GoodNotes-ähnlichen Arbeitsumgebung aus — inklusive zeilensynchronisiertem Tippen neben Bildern, allen Zeichen- und Lernwerkzeugen, Dokument-Tabs, Seitenleiste, Covern, PDF-Import und integriertem Live-Kamera-Scanner (strikt ohne KI-Funktionen).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Alle offenen Produktentscheidungen aus der Klärungsrunde sind bestätigt und bilden die verbindliche Grundlage für die Umsetzung. **KI-Funktionen** (Handschrifterkennung, KI-Zusammenfassungen, KI-Tutor) bleiben ausdrücklich vollständig ausgeschlossen.

- **Bestätigte Werkzeugpalette (alle GoodNotes-Werkzeuge ohne KI)**: Zusätzlich zu Stift, Textmarker und Radierer werden **Lasso-Auswahl**, **Formen-Werkzeug** (inkl. Halten-zum-Begradigen), **Lern-Abdeckband (Tape)**, **Laserpointer**, **Sticker/Elements**, **Füllfederhalter-/Kugelschreiber-/Filzstift-Spitzen** sowie ein **Zoom-/Präzisions-Ausschnitt** umgesetzt.
- **Bestätigtes Tipp- & Layout-Verhalten**: Ein Tipp mit dem Textwerkzeug auf kariertes, liniertes oder Cornell-Papier startet den Text **direkt bündig auf den Papierlinien**, lässt sich aber jederzeit als Box **frei verschieben und in der Breite anpassen** (z. B. Text links auf den Zeilen, Bild rechts daneben).
- **Bestätigte Bild-Integration**: Bilder lassen sich per **Kamera**, **Datei/Galerie** oder **Zwischenablage (`Strg+V` / Einfügen)** direkt auf jedes Blatt legen, verschieben, skalieren, drehen und zuschneiden.
- **Bestätigte Navigation, PDF-Flow & eingebauter Scanner**: Der Editor erhält eine **Tab-Leiste für offene Blätter**, eine einblendbare **Seiten-Seitenleiste mit Thumbnails & Lesezeichen**, anpassbare **Hefter-Cover**, eine klare **„+ Hinzufügen“-Struktur für Vorlagen, Bilder & PDFs** sowie einen **eingebauten Kamera-Scanner** mit Live-Sucher im Browser (inkl. Fallback auf native Kamera/Datei bei fehlender Kamera-Freigabe).

---

## 1. Overview & Core Concept

### Was wird erreicht?
- **Stabile Basis**: Jedes Fenster (PDF-Import, Seiten-Manager, Export, Scan, Ordner/Blatt) schließt sofort zuverlässig per Button, Hintergrundklick oder `Escape`. Der Cloud-/Drive-Status springt nach erfolgreichem Abgleich direkt auf *„Lokal & Cloud aktuell ✓“*.
- **Nahtloses Hybrid-Schreiben (Tippen + Zeichnen + Bilder)**: Schülerinnen und Schüler können direkt in vorgedruckte Kästchen oder Zeilen tippen, den Textblock danach beliebig schmaler ziehen oder verschieben und rechts daneben Tafelbilder, Skizzen oder Fotos platzieren.
- **GoodNotes-Arbeitsgefühl auf Desktop, Tablet & Smartphone**: Mehrere Fächer oder Arbeitsblätter über Tabs parallel offen halten, über die Seitenleiste blitzschnell springen, wichtige Prüfungsseiten mit Lesezeichen markieren und Arbeitsblätter direkt in der App abfotografieren.

### Was jetzt alles noch gemacht werden muss (Priorisierte Roadmap-Tabelle)

| Phase & Prio | Bereich / Feature | Aktuelles Problem bzw. Ziel | Geplante Umsetzung |
| :--- | :--- | :--- | :--- |
| **Phase A** (Prio 1 · Sofort) | **Bugfix: Fenster nicht schließbar** | Neuere Hefter-Dialoge (PDF-Import, Seiten-Manager, PDF-Export) fehlen in der zentralen Modal-Verwaltung; Hintergrund/Timer blockieren beim Schließen. | Einheitliches Modal-Registry-System für alle App- und Hefter-Dialoge, sichere Timer-Bereinigung bei schnellem Öffnen/Schließen, `Escape`-Tasten-Support und Fallback-Reset des Overlays. |
| **Phase A** (Prio 1 · Sofort) | **Bugfix: Sync bleibt auf „Warte auf Sync“** | Direkte Cloud-Speicherungen und abgeschlossene Drive-Uploads aktualisieren den zentralen Sync-Status nicht zurück; Anzeige friert bei „Warte auf Sync“ ein. | Zentrale Sync-Status-Ableitung aus den echten Warteschlangen-Zählern (Firestore + Drive-Assets), automatisches Bereinigen abgeschlossener Operationen, klare Fehler-/Retry-Rückmeldung statt Hänger. |
| **Phase B** (Prio 2 · Hoch) | **Zeilen-Tippen & freies Verschieben** | Bisherige Textboxen liegen frei ohne Bezug zu Karo-/Linienabständen; Umordnung neben Bildern ist umständlich. | **Zeilen-Raster-Modus („Auf Zeilen einrasten“)**: Klick auf Linie/Karo richtet Text-Top und Zeilenhöhe (`36px` liniert/Cornell, `28px` kariert) exakt auf die Linie aus; umschaltbar auf „Frei“. Jede Box bleibt über den Griff verschiebbar & in Breite/Höhe skalierbar (z. B. links Text, rechts Bild) — inklusive PDF-Export. |
| **Phase B** (Prio 2 · Hoch) | **Bilder direkt auf dem Blatt** | Fotos lassen sich aktuell nur als ganze gescannte Hintergrundseite einfügen, nicht neben Text platzieren. | Neues **Bild-Werkzeug / Einfügen-Menü**: Auswahl über Kamera, Datei oder Zwischenablage (`Strg+V`); verschiebbar, proportional skalierbar, in 90°/frei drehbar, zuschneidbar (Randbeschnitt), Vorder-/Hintergrund-Reihenfolge, Speicherung in IndexedDB + Drive-Sync + PDF-Export. |
| **Phase C** (Prio 2 · Hoch) | **Lasso-Werkzeug** | Keine Möglichkeit, gezeichnete Skizzen, Textboxen oder Bilder gemeinsam zu markieren und zu verschieben. | Freihand-Schleife auf dem Blatt umschließt Striche, Formen, Textboxen und Bilder innerhalb der Auswahl: Verschieben, Skalieren, Umfärben (Striche/Formen), Duplizieren und Löschen als Block. |
| **Phase C** (Prio 2 · Hoch) | **Formen-Werkzeug & Auto-Begradigung** | Saubere Geometrie, Koordinatensysteme oder Pfeile gelingen freihändig kaum. | Eigenes **Formen-Werkzeug** (Linie, Pfeil, Rechteck, Kreis/Ellipse, Dreieck) mit optionalem *„Stift am Ende kurz halten → perfekte Form“* im Stift-Modus, Snap-Ausrichtung und sauberem Vektor-Export im PDF. |
| **Phase C** (Prio 3 · Mittel) | **Abdeckband (Tape), Laserpointer, Sticker & Stift-Spitzen** | GoodNotes-typische Lern- und Gestaltungshelfer fehlen noch. | **Lern-Tape** (gemusterte Klebebänder zum Zudecken von Vokabeln/Formeln; Tippen deckt auf/zu), **Laserpointer** (leuchtende, nach 1,5 s verblassende Zeigespur ohne Speicherung), **Sticker/Elements** (Schul-Symbole, Diagramm-Vorlagen, Notiz-Klebezettel) sowie **3 Stift-Spitzen** (Füllfederhalter, Kugelschreiber, Filzstift) + **Radierer-Modi** (Ganzer Strich vs. Teil-Radierer). |
| **Phase D** (Prio 2 · Hoch) | **GoodNotes-Navigation: Dokument-Tabs & Seitenleiste** | Wechsel zwischen Blättern erfordert Rücksprung ins Regal; Seitenübersicht blockiert den ganzen Bildschirm. | **Tab-Leiste oben** für bis zu 6 gleichzeitig geöffnete Blätter + **einklappbare linke Seitenleiste** mit Live-Miniaturvorschau aller Seiten, Lesezeichen-Filter, Schnell-Suche und direktem Umsortieren/Hinzufügen. |
| **Phase D** (Prio 3 · Mittel) | **Lesezeichen, Cover & „+ Hinzufügen“-Aufbau** | Regal-Karten zeigen nur kleine graue Seiten; wichtige Klausur-Seiten lassen sich nicht pinnen; PDF/Scan-Einstieg wirkt verstreut. | **Lesezeichen-Stern** pro Seite, wählbare **Hefter-Cover/Umschläge** (Farben, Streifen, Fach-Muster) für Regal & Titelseite sowie eine einheitliche **„+ Hinzufügen“-Schaltfläche** (Leeres Blatt/Vorlage, PDF importieren, Dokument scannen, Bild einfügen) direkt im Regal und am Seitenende. |
| **Phase D** (Prio 2 · Hoch) | **Eingebauter Live-Kamera-Scanner** | Bisher nur nativer Datei-/Foto-Upload ohne In-App-Kamera-Sucher. | **Integrierte Scan-Kamera** mit Live-Vorschau, Raster-Hilfslinien, Blitz/Kamera-Wechsel (Front/Rück), Serien-Scan mehrerer Seiten nacheinander, Zuschnitt- & Kontrastfilter (Original, Dokument, S/W) und automatischem Fallback auf die Systemkamera. |

---

## 2. User Experience & Visual Design

### Zentrale Benutzerabläufe (Key User Flows)

1. **Modal- & Sync-Erlebnis ohne Reibung**
   - Öffnet der Nutzer PDF-Import, Seiten-Manager, Export oder Scanner, schließt ein Klick auf *Abbrechen*, *Fertig*, `X`, den abgedunkelten Hintergrund oder `Escape` das Fenster sofort mit weicher Rück-Animation.
   - Nach jedem Zeichnen, Tippen, Bild-Einfügen oder Scan-Upload zeigt die Statusanzeige kurz *„Synchronisiere…“* und wechselt deterministisch zu *„Lokal & Cloud aktuell ✓“*, sobald Firestore und (falls verbunden) Google Drive die Warteschlange geleert haben.

2. **Direkt in den Zeilen tippen & neben einem Bild anordnen**
   - Nutzer wählt das **Text-Werkzeug (`T`)** in der schwebenden Werkzeugleiste und tippt direkt auf eine gewünschte Zeile im karierten oder linierten Blatt.
   - Der Cursor springt exakt auf die Grundlinie der getippten Zeile; die Zeilenhöhe passt sich automatisch dem Papier (`36px` bei liniert/Cornell, `28px` bei kariert) an, sodass mehrzeiliger Text sauber Zeile für Zeile bleibt.
   - Über den blauen/grünen Auswahlrahmen zieht der Nutzer den rechten Anfasser auf z. B. `48%` Seitenbreite (links) und zieht ein per `Strg+V` oder Kamera eingefügtes Diagramm/Foto rechts daneben — beides rastet wahlweise weich am Papiergitter ein oder bewegt sich frei.

3. **GoodNotes-Workspace im Alltag (Tabs, Seitenleiste, Scanner & Werkzeuge)**
   - **Vom Regal in den Editor**: Im Regal stechen Fach-Hefter über wählbare **Cover** sofort ins Auge. Ein Klick auf **„+ Hinzufügen“** öffnet das strukturierte Aktionsmenü (*Neues Blatt / Vorlage*, *PDF importieren*, *Mit Kamera scannen*, *Bild einfügen*).
   - **Parallel arbeiten über Tabs**: Oben sitzen geöffnete Blätter als kompakte Tabs (z. B. *Mathe · Kurvendiskussion*, *Arbeitsblatt 4.pdf*, *Klausur-Übung*), sodass man Aufgabenblatt und Mitschrift per Einzeltipp vergleicht.
   - **Seitenleiste & Lesezeichen**: Links öffnet ein Toggle die Thumbnail-Seitenleiste mit Schnellfilter *Alle Seiten / Nur Lesezeichen* sowie direktem *„+ Seite nach dieser“* (Vorlage, Scan oder PDF).
   - **Eingebauter Scanner**: Öffnet im Modal einen Live-Kamera-Sucher mit Ausrichtrahmen, Mehrfach-Auslöser (Serien-Scan für mehrseitige Arbeitsblätter), Kontrast-/S/W-Optimierung und optionalem Randbeschnitt, bevor die Seiten gesichert ins Blatt eingefügt werden.

### Visuelle Identität & Design-System

- **Ästhetische Ausrichtung**: Taktiles, ruhiges digitales Schreibpapier im bestehenden Schooly-Charakter — aufgeräumte Werkzeugleiste wie bei GoodNotes, null KI-Schnickschnack, null dekorative Statuspunkte oder unruhige Pill-Stapel.
- **Farbpalette (60-30-10 & bestehende Schooly-Themes)**:
  - **60% Papier- & Arbeitsfläche**: Warmes Papier `#fffdf8` auf `#faf7f2` Arbeitsgrund (Helle Welt), `#f6ecda` im Abendmodus, `#151618` (Dark) bzw. `#1c2432` (Dim) bei voller Kontrasttreue für Tintenfarben und Papierlinien.
  - **30% Strukturelle Oberflächen**: Toolbars, Seitenleiste und Tab-Leiste in mattem Glas (`#f4ece4` / `#efe8dc` mit feiner `1px` Haarlinie `#ded3c2` bzw. dunklem Schiefer im Dark Mode).
  - **10% Akzent**: Schooly-Grün `#2d694c` für primäre Aktionen und aktiven Tool-Fokus, warmes Orange `#cf6500` ausschließlich für verknüpfte Hausaufgaben/Termine und aktive Lesezeichen-Highlights.
- **Typografie & Zahlen-Disziplin**:
  - Überschriften & Blatt-Titel in **Epilogue**, Bedienelemente und Fließtext in **Plus Jakarta Sans** (`whitespace-nowrap shrink-0` für alle Toolbar-Buttons und Tabs).
  - Seitenzahlen, Zoom-Prozente, Strichstärken und Scan-Zähler durchgehend mit `tabular-nums`.
  - Fließender Text im Blatt wählt je nach Einstellung klare Sans-Serif-Schrift (`Plus Jakarta Sans`) oder Schul-Schreib-/Serif-Option mit sauberem Grundlinien-Abstand zum Papiermuster.
- **Ergonomie, Touch-Ziele & Mobile Budget**:
  - Jede interaktive Schaltfläche (Werkzeuge, Tabs, Seitenleiste, Scanner-Auslöser) erfüllt mindestens `44 × 44px` Touch-Trefferfläche.
  - Auf Smartphones (`375px–430px`) bleiben die fixierten Top- und Toolbars zusammen unter **15% der Viewport-Höhe**; die Seitenleiste klappt dort als Overlay-Schublade über das Blatt und verschwindet beim Zeichnen automatisch.
  - **Mikro-Interaktionen**: Hover-, Tool-Wechsel- und Modal-Übergänge nutzen ausschließlich Transform/Opacity innerhalb von `≤ 200ms` (unter Beachtung von `prefers-reduced-motion`).

---

## 3. Key Product Decisions & Trade-Offs

- **Entscheidung 1: Einheitliche Modal- & Sync-Steuerung**
  - *Gewählter Ansatz*: Zentrales Modal-Register (alle aktiven Dialog-Refs plus dynamisches Esc- & Timer-Cleanup) und eine berechnete Sync-Wahrheit aus den echten Warteschlangen (`Firestore Pending` + `Drive Pending`) statt manuell verteilter Flags.
  - *Warum*: Verhindert dauerhaft, dass neu hinzugefügte Dialoge sich nicht mehr schließen lassen oder `hefterSyncState` nach Einzel-Speicherungen auf *„Warte auf Sync“* stehen bleibt.
  - *Alternative*: Einzelne Bugfixes in drei Modalen — verworfen, weil spätere Dialoge (Live-Scanner, Sticker-Auswahl, Bild-Zuschnitt) denselben Fehler erneut auslösen würden.

- **Entscheidung 2: Zeilen-Tippen mit optionalem Einrasten statt starrem Textmodus**
  - *Gewählter Ansatz*: Jede Textbox speichert `lineSnap: true/false`, `fontSize` und `w` (Breite). Auf kariertem/liniertem/Cornell-Papier startet `lineSnap` aktiv, synchronisiert `line-height` und `top`-Position mit dem Hintergrundmuster (`36px` / `28px`) und erlaubt dennoch jederzeit das Ziehen nach links/rechts sowie Breitenänderungen.
  - *Warum*: Kombiniert schnelles Mitschreiben direkt auf den Linien mit freiem GoodNotes-Layout (z. B. links Text, rechts ein Foto oder Diagramm).
  - *Alternative*: Ein einziger fester Ganzseiten-Editor — verworfen, weil dann keine verschiebbaren Spalten neben Bildern oder Skizzen möglich wären.

- **Entscheidung 3: Medien-Speicherung über Asset-IDs (IndexedDB + Drive) statt Inline in Firestore**
  - *Gewählter Ansatz*: Eingefügte Bilder, Live-Scans und PDF-Seiten werden komprimiert lokal in IndexedDB abgelegt und bei aktiver Verbindung über Google Drive `appDataFolder` synchronisiert; Firestore speichert nur leichte Koordinaten (`x, y, w, h, rotation, crop`) und die `assetId`.
  - *Warum*: Firestore-Dokumente haben ein hartes `1 MiB`-Limit; hochauflösende Fotos und mehrseitige Scans würden sonst Sync-Abbrüche verursachen.
  - *Alternative*: Base64-Bilder direkt im Notebook-Dokument — verworfen wegen Speicherlimit und langsamer Ladezeiten.

- **Entscheidung 4: Eingebauter Live-Scanner mit progressivem Kamera-Fallback**
  - *Gewählter Ansatz*: Primär öffnet sich ein eigener Kamera-Sucher (`getUserMedia` Rückkamera) mit Echtzeit-Ausrichtrahmen, Mehrfach-Aufnahme und Kontrast-/S/W-Filter; blockiert ein Browser oder Desktop ohne Webcam den Zugriff, schaltet das Modal nahtlos auf den direkten Foto-/Datei-Importer um.
  - *Warum*: Bietet echtes GoodNotes-/Scanner-Gefühl auf Tablets, Handys und Laptops ohne Sackgassen bei fehlender Kameraberechtigung.
  - *Alternative*: Nur OS-Dateidialog — verworfen, da der Nutzer explizit eine eingebaute Scan-Funktion gewünscht hat.

---

## 4. Technical Architecture & Data Strategy

### System- & UI-Architektur im Überblick

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           DIGITALER HEFTER VIEW                            │
│                                                                            │
│  ┌──────────────────────┐    ┌──────────────────────────────────────────┐  │
│  │ A. HEFTER-REGAL      │    │ B. GOODNOTES EDITOR-WORKSPACE            │  │
│  │ • Fach-Ordner & Tabs │    │                                          │  │
│  │ • Anpassbare Cover   │    │ ┌──────────────────────────────────────┐ │  │
│  │ • Lesezeichen-Filter │    │ │ Tab-Leiste (bis zu 6 offene Blätter) │ │  │
│  │ • „+ Hinzufügen“-Hub │    │ └──────────────────────────────────────┘ │  │
│  │   ├ Blatt / Vorlage  │───▶│ ┌──────────┬───────────────────────────┐ │  │
│  │   ├ PDF öffnen       │    │ │ Seiten-  │ Werkzeug-Dock (ohne KI):  │ │  │
│  │   ├ Kamera-Scanner   │    │ │ leiste   │ [Stift 3x][Marker][Radierer]│ │  │
│  │   └ Bild einfügen    │    │ │ • Thumbs │ [Lasso][Formen][Text][Bild]│ │  │
│  └──────────────────────┘    │ │ • Bookmk │ [Tape][Sticker][Laser][Zoom]│ │  │
│                              │ │ • +Seite │                           │ │  │
│                              │ │          │ ┌───────────────────────┐ │ │  │
│                              │ │          │ │ A4 Papier / Scan / PDF│ │ │  │
│                              │ │          │ │ 0: Papier / PDF-Bild  │ │ │  │
│                              │ │          │ │ 1: Bilder (drag/crop) │ │ │  │
│                              │ │          │ │ 2: Formen & Tinte     │ │ │  │
│                              │ │          │ │ 3: Zeilen-Text & Liste│ │ │  │
│                              │ │          │ │ 4: Lern-Tape & Laser  │ │ │  │
│                              │ │          │ └───────────────────────┘ │ │  │
│                              │ └──────────┴───────────────────────────┘ │  │
│                              └──────────────────────────────────────────┘  │
└───────────────────────────────────────┬────────────────────────────────────┘
                                        │
        ┌───────────────────────────────┼───────────────────────────────┐
        ▼                               ▼                               ▼
┌───────────────────┐       ┌────────────────────────┐      ┌──────────────────────┐
│ Lokaler Speicher  │       │ Cloud-Synchronisation  │      │ Eingebaute Studios   │
│ • IndexedDB Cache │◀─────▶│ • Firestore Metadaten  │      │ • Live-Kamera-Scanner│
│ • Asset-Blobs     │       │   & Vektor-Daten       │      │ • PDF-Import & Export│
│ • Undo/Redo Stack │       │ • Drive AppData Assets │      │   (alle Ebenen inkl. │
│                   │       │ • Reaktiver Queue-Sync │      │    Bilder/Formen/Tape│
└───────────────────┘       └────────────────────────┘      └──────────────────────┘
```

### Zentrale Datenmodelle & Zustände

```
Notebook (Hefter-Blatt)
 ├── cover: { styleId, color, pattern, titleBadge }   // Regal-Umschlag & optionale Seite 0
 ├── bookmarkedPageIds / page.bookmarked              // Lesezeichen pro Seite
 ├── pages[]
 │    ├── template: 'lined' | 'grid' | 'dotted' | 'cornell' | 'blank'
 │    ├── backgroundType: 'paper' | 'scan' | 'pdf'
 │    ├── strokes[]                                   // Stift-Stile (fountain, ballpoint, felt), Marker
 │    ├── shapes[]                                    // Vektor-Formen (line, arrow, rect, ellipse, triangle)
 │    ├── textBoxes[]                                 // x, y, w, h, lineSnap, fontSize, fontFamily, bold, items
 │    ├── images[]                                    // assetId, driveFileId, x, y, w, h, rotation, cropRect
 │    ├── stickers[]                                  // Element-ID/SVG/Text-Notiz mit x, y, w, h, rotation
 │    └── tapes[]                                     // Lern-Abdeckstreifen mit x, y, w, h, color, revealed
 │
Editor-Session & Sync-Zustand
 ├── openNotebookTabs[]                               // Aktive Tabs + aktive Tab-ID (lokal gespeichert)
 ├── activeTool: pen | highlighter | eraser | lasso | shape | text | image | tape | sticker | laser | hand
 ├── lassoSelection: { pageId, polygon, strokeIds, shapeIds, textBoxIds, imageIds, stickerIds, tapeIds }
 ├── pendingCloudCount + pendingDriveCount            // Einzige Quelle für Sync-Text & Retry-Logik
 └── modalRegistry                                    // Zentrales Öffnen/Schließen für alle Dialoge
```

### Interaktive Komponenten- & Handler-Zuordnung

| Interaktion / Flow | Beteiligte Module & Logik | Reaktives Ergebnis & Fehlerbehandlung |
| :--- | :--- | :--- |
| **Dialog öffnen / schließen** | Zentrales Modal-Register + Tastatur-Listener (`Escape`) | Jedes Modal registriert sich automatisch; Abbrechen-Timer werden bei erneutem Öffnen verworfen; Backdrop bleibt nie blockiert. |
| **Cloud- & Drive-Sync** | Einheitlicher Queue-Abgleich nach jeder Einzel-Aktion & jedem Debounce | Setzt `hefterSyncState` nach Abschluss deterministisch auf `synced`, `pending` oder `offline`; Drive-Fehler zeigen klare Ein-Klick-Wiederholung. |
| **Tippen auf Zeilen** | Papier-Geometrie-Helfer berechnet nächstgelegene Grundlinie (`y`) und passende `line-height` | Klick/Tipp öffnet sofort fokussierte Box direkt in der Zeile; Umschalten auf *Frei* oder Ziehen am Griff passt Position/Breite live an. |
| **Bild einfügen (Datei / Kamera / Strg+V)** | Globaler `paste`-Listener im aktiven Blatt + Kamera/Datei-Auswahl → Bildkomprimierung → Asset-Store | Erzeugt skalier- und drehbares Bild-Element mit optionalem Randbeschnitt-Modus; reiht Upload direkt in Drive-Sync ein. |
| **Lasso & Formen** | Punkt-in-Polygon-Hit-Test über Striche, Formen, Textboxen, Bilder, Tape und Sticker | Zeigt schwimmende Auswahl-Box mit Verschieben, Ecken-Skalieren, Umfärben, Duplizieren und Löschen als ein einziger Undo-Schritt. |
| **Abdeckband (Tape) & Laserpointer** | Zeiger-Ziehen legt Abdeckstreifen oder flüchtige Laser-Spur an | Einzeltipp auf ein Tape wechselt im Lernmodus `revealed` (aufdecken/verdecken); Laserpunkt verblasst ohne Persistenz. |
| **Live-Kamera-Scanner** | Browser-Kamera-Stream → Einzel-/Serien-Aufnahme auf Canvas → Perspektiv-/Kontrastfilter → Seiten-Generator | Bei verweigerter Kamera-Freigabe wird sofort ein klarer Hinweis plus direkter Datei-/Systemkamera-Button angezeigt; mehrseitige Scans hängen alle Seiten geordnet an. |
| **PDF-Export (komplett)** | PDF-Studio-Renderer erweitert um neue Ebenen | Exportiert Papiermuster/Scan/PDF-Hintergrund + Bilder (inkl. Crop/Drehung) + Formen + Sticker + Tinte + zeilenbündige Textboxen originalgetreu als A4-PDF. |
