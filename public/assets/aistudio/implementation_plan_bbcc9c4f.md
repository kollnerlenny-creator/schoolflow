# Schooly Hefter & Digitale Notizen – Masterplan

Ein durchgängiges digitales Heft-, Arbeitsblatt- und PDF-Studio direkt in **Schooly**: Schüler legen pro Fach strukturierte Hefter an, schreiben flüssig mit Stift oder Tastatur auf demselben Blatt, scannen Papier-Arbeitsblätter ab und bearbeiten bzw. exportieren komplette PDF-Skripte — **nahtlos offline nutzbar auf Handy, Tablet und Laptop.**

---

> [!IMPORTANT]
> **Kernaussage vorab: Ja, der komplette Editor ist zu 100 % kostenlos (0 €) realisierbar.**
> Alle Kernfunktionen — Hefter, Handschrift-Engine, Text-Editor, Arbeitsblatt-Beschriftung sowie PDF-Import, -Bearbeitung und -Export — laufen vollständig kostenlos direkt auf dem Gerät (Open-Source-Webstandards). Kosten entstehen *ausschließlich*, falls große PDF-Dateien automatisch über eine zentrale Cloud synchronisiert werden sollen. Dafür stellt der Plan eine **reine 0-€-Lösung** und die **weltweit günstigste Cloud-Alternative** gegenüber.

### Bestätigte Entscheidungen & Ausrichtung

- **Bestätigte Cloud-Wahl — Google Drive Sync (0 €, ohne Kreditkarte):** Große PDFs und abfotografierte Arbeitsblätter liegen sicher im persönlichen **15-GB-Google-Drive-Speicher** des Schülers (über den minimal nötigen App-Bereich, sodass Schooly nur seine eigenen Schul-Dateien sieht). Struktur, Ordner, Text-Notizen und Handschrift-Vektoren laufen in Echtzeit über **Cloud Firestore (0 €)**.
- **Bestätigter Offline-First-Modus (Immer nutzbar — mit und ohne WLAN):** Jede Notiz, Handschrift, Textbox, jedes PDF und jedes Handy-Foto landet zuerst sofort lokal auf dem Gerät (`IndexedDB`). Im Schulhaus oder Zug ohne Internet arbeitet man verzögerungsfrei weiter; sobald WLAN da ist, gleicht eine stille **Sync-Warteschlange** alles automatisch ab.
- **Handy-Foto → Laptop-Live-Sync:** Am Handy ein Arbeitsblatt über das `+`-Menü oder den Hefter abfotografieren → das Bild wird lokal komprimiert, bei WLAN automatisch nach Google Drive hochgeladen und per Firestore-Signal wenige Sekunden später direkt auf dem offenen Laptop-Bildschirm im selben Hefter angezeigt.
- **Eigener Bereichs-Umschalter (`Planer & Noten | Hefter`):** Statt die untere 5-Tab-Leiste zu überladen, sitzt oben im App-Kopf (bzw. kompakt neben dem Logo) ein gleitender Liquid-Glass-Umschalter. Ein Klick wechselt sanft zwischen der gewohnten **Planer-/Noten-Welt** und der **Hefter-Arbeitswelt** (inkl. angepasster unterer Leiste für Fächer-Hefter & Werkzeuge).
- **Admin-Steuerung pro Schüler:** Im bestehenden **Admin-Bereich** kannst du global umschalten (*Aus · Nur Ausgewählte · Alle Schüler*) sowie in der Nutzerliste bei jedem einzelnen Profil gezielt einstellen, ob der **Hefter-Modus** freigeschaltet ist oder ausgeblendet bleibt.

---

## 1. Überblick & Produktvision

### Was das Feature leistet
Schooly schließt die Lücke zwischen **Schul-Organisation** (Noten, Stundenplan, Aufgaben, Klausuren) und **täglichem Lernen** (Mitschriften, Arbeitsblätter, PDFs):

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    DAS DIGITALE SCHULHEFT IN SCHOOLY                    │
├───────────────────┬───────────────────┬────────────────┬────────────────┤
│  1. Hefter-Regal  │  2. Kombiblatt    │  3. Arbeits-   │  4. PDF-Studio │
│  & Ordnung        │  Stift + Tastatur │  blätter       │  & Export      │
├───────────────────┼───────────────────┼────────────────┼────────────────┤
│ • Pro Fach ein    │ • Flüssige Tinte  │ • Foto / Scan  │ • Lehrer-PDF   │
│   farbiger Hefter │   (Druck & Winkel)│   begradigen   │   importieren  │
│ • Register /      │ • Palm Rejection  │ • Kontrast für │ • Markieren &  │
│   Themen-Mappen   │ • Textboxen &     │   klare Schrift│   ausfüllen    │
│ • Verknüpfung mit │   Checklisten     │ • Direkt drauf │ • Notizseiten  │
│   Hausaufgaben &  │ • Lasso, Formen & │   zeichnen &   │   dazwischen   │
│   Klausuren       │   Textmarker      │   tippen       │ • Als PDF raus │
└───────────────────┴───────────────────┴────────────────┴────────────────┘
```

### Zielgruppe & Alltagsnutzen
- **Schüler am Tablet mit Stift (iPad / Android-Tablet / 2-in-1-Laptop):** Mitschreiben im Unterricht ohne App-Wechsel zwischen „GoodNotes“ und „Schooly“ — Aufgaben aus der Stunde hängen direkt am passenden Blatt.
- **Smartphone- & Laptop-Nutzer ohne Stylus:** Abtippen von Zusammenfassungen, schnelles Abfotografieren von Papier-Arbeitsblättern und Ausfüllen digitaler PDF-Bögen per Tastatur und Finger.
- **Abitur-Jahrgänge:** Alle Lernzettel, Klausurthemen und Vorprüfungs-Skripte pro Halbjahr (`11/1` bis `12/2`) geordnet an einem Ort.

---

## 2. Nutzererlebnis & Visuelles Design

### Schritt-für-Schritt-Ablauf (Vom leeren Zustand bis zum fertigen PDF)

1. **Wo man zwischen „Planer & Noten“ und „Hefter“ umschaltet (Sauberer Top-Switch):**
   - **Globaler Umschalter im App-Header:** Zwischen dem Schooly-Logo und der rechten Aktionskapsel sitzt für freigeschaltete Nutzer eine kompakte, gleitende Pille: **`Noten | Hefter`** (auf breiten Bildschirmen **`Planer & Noten | Hefter`**). So bleibt die gewohnte 5er-Leiste (`Dashboard · Fächer · Kalender · Insights · ABI`) 100 % unberührt und aufgeräumt.
   - **Zwei klare Arbeitswelten:**
     - *Welt 1 — Planer & Noten:* Alles exakt wie bisher — keine Ablenkung beim Noten-Check oder Hausaufgaben-Abhaken.
     - *Welt 2 — Hefter & Notizen:* Wechselt mit weicher Seitenanimation ins **Hefter-Regal nach Fächern**. Unten bzw. seitlich erscheint statt der Noten-Tabs eine fokussierte Leiste (*Alle Hefter · Zuletzt · Scans/PDFs*) bzw. im offenen Blatt direkt die Zeichen-/Tipp-Werkzeugleiste.
   - **Admin-Freischaltung (Unsichtbar für Nicht-Freigeschaltete):** Ist ein Konto im Admin-Profil *nicht* für Hefter aktiviert, existiert der Umschalter für diesen Nutzer gar nicht — seine App bleibt komplett im gewohnten Standardzustand.
   - *Leerer Zustand:* Klare Einladung mit zwei Primäraktionen — **„Neues Blatt“** und **„PDF / Arbeitsblatt einfügen“** — statt leerer Flächen.
2. **Neues Blatt & Vorlagen-Wahl:**
   - Papierhintergrund frei wählbar: **Blanko**, **Liniert**, **Kariert (5 mm)**, **Punktraster** oder **Cornell-Lernblatt** (passt sich im Dark- und Abendpapier-Theme augenschonend mit abgedunkeltem Papier an).
3. **Arbeitsfläche („Kombiblatt“ für Stift, Finger & Tastatur):**
   - **Schlanke Top-Leiste (einzeilig):** Zurück-Pfeil, Dokumenttitel + Fach-Kontext als ruhige Klartext-Metadaten (`Mathe · Analysis · 12/1`), Sync-Status (nur wenn aktiv/offline-ausstehend), Undo/Redo, Zoom-Prozent (tabellarische Ziffern) und Teilen/Export-Button.
   - **Schwebende Werkzeugleiste am unteren Daumen-Rand (Mobile <= 15 % Bildschirmhöhe):** Umschalten zwischen *Kugelschreiber*, *Textmarker*, *Radierer*, *Text-Box (Tippen)*, *Lasso-Auswahl*, *Formen (Linie/Kreis/Rechteck)* und *Seite einfügen*.
   - **Intelligente Handballen-Erkennung (Palm Rejection):** Sobald ein aktiver Stylus (`pointerType === 'pen'`) erkannt wird, malt nur der Stift, während ein Finger sanft scrollt und mit Zwei-Finger-Geste zoomt.
4. **Arbeitsblatt einfügen & beschriften:**
   - Über **„+ Arbeitsblatt“** wird ein Foto aufgenommen oder ein Bild/PDF gewählt.
   - Ein leichter **Scan-Filter** (Kontrast anheben, Graustufen/Weißabgleich, Ränder zuschneiden) verwandelt abfotografierte Zettel in sauberen weißen/abgedunkelten Papierhintergrund.
   - Danach liegen Textfelder und Handschrift auf einer eigenen, jederzeit verschieb- und löschbaren Ebene darüber — das Original-Arbeitsblatt wird nie destruktiv überschrieben.
5. **PDF bearbeiten & exportieren:**
   - Importierte PDFs werden seitenweise gestreamt (nur sichtbare Seiten im Arbeitsspeicher für flüssige Android-Performance).
   - Im Seiten-Überblick lassen sich **leere Notizseiten hinter jede PDF-Seite einfügen**, Seiten drehen oder neu anordnen.
   - Über **„Als PDF exportieren“** werden Hintergrund-PDF, Arbeitsblatt-Scans, Textboxen und Handschrift-Vektoren verlustfrei zu einer einzigen standardkonformen PDF-Datei verschmolzen.

### Einpassung in die Schooly-Designsprache
- **Farbsystem (60-30-10):** 60 % ruhiger Papier-Canvas (passt zu *Light*, *Abendpapier*, *Dämmerung* und *Dark*), 30 % subtile Leisten und Seitenkarten ohne verschachtelte Rahmen-in-Rahmen-Boxen, 10 % Waldgrün (`#2d694c`) ausschließlich für aktive Werkzeuge und Primär-Aktionen.
- **Touch- & Tablet-Ergonomie:** Alle Werkzeug-Buttons mindestens `44 × 44 px`, glatte `< 200 ms`-Rückmeldung beim Werkzeugwechsel, gleitende Segmente im bewährten Liquid-Glass-Stil beim Umschalten zwischen *Notizen*, *Arbeitsblättern* und *PDF-Seiten*.
- **Schulalltag-Integration:** In Planer-Aufgaben und Klausuren lässt sich direkt ein bestehendes Hefter-Blatt verknüpfen (*„Lernzettel verlinken“*) oder aus einer Aufgabe heraus mit einem Tap anlegen.

---

## 3. Benötigte Bausteine & Kostenanalyse (Kostenlos vs. Günstigste Lösung)

### Was technisch benötigt wird (Die 4 Bausteine)

| Baustein | Aufgabe im Feature | Benötigte Technologie | Laufende Kosten |
| :--- | :--- | :--- | :--- |
| **1. Zeichen- & Schreib-Engine** | Flüssige Handschrift, Druck/Geschwindigkeit, Radierer, Lasso, Textboxen | Client-Vektor-Engine mit Pointer Events & HTML5 Canvas (Open Source) | **0 € dauerhaft** |
| **2. Scan- & PDF-Engine** | PDFs scharf anzeigen, Text/Striche einbetten, Seiten mischen & als PDF exportieren | Browser-PDF-Renderer & PDF-Baukasten (Open Source, läuft auf dem Gerät) | **0 € dauerhaft** |
| **3. Struktur & Notiz-Sync** | Hefter, Fächer, Register, getippte Texte & Handschrift-Vektoren über Geräte hinweg | Bestehendes **Cloud Firestore** (kompakte JSON-Daten) | **0 €** (im Spark-Gratis-Kontingent) |
| **4. Datei-Speicher für große PDFs & Fotos** | Speichern mehrseitiger Lehrer-PDFs & Kamera-Arbeitsblätter (oft 2–20 MB pro Datei) | Siehe Vergleich der 3 Speicher-Modelle unten | **0 € bis ~0,02 €/GB** |

> [!WARNING]
> **Wichtige Faktenprüfung zu Firebase Cloud Storage:**
> Anders als früher verlangt Googles **Cloud Storage for Firebase** für neue Speicher-Buckets zwingend ein Upgrade auf den kostenpflichtigen **Blaze-Tarif** (Kreditkarte erforderlich); europäische Server-Regionen bieten zudem **kein** kostenloses Kontingent mehr und berechnen **ca. 0,12 USD pro GB Download**. Für Schüler-PDFs, die täglich auf Handy und Laptop geöffnet werden, wäre klassisches Firebase Storage deshalb unnötig teuer.

### Kostenvergleich: Was geht komplett kostenlos — und was ist am günstigsten?

| Modell | Einrichtung & Kreditkarte | Kosten pro Monat (Start / 500 Schüler) | Wo liegen die PDFs & Fotos? | Vorteil & Haken |
| :--- | :--- | :--- | :--- | :--- |
| **A. 100 % Lokal-First + Export** *(Ohne Cloud für PDFs)* | Sofort startklar, **keine Kreditkarte** | **0,00 €** dauerhaft | PDFs/Scans lokal auf dem Gerät (`IndexedDB`); Ordner, Text & Handschrift via Firestore | Absolut 0 € ohne Risiko. **Haken:** Große PDF-Dateien wandern nicht automatisch aufs Zweitgerät, sondern müssen bei Gerätewechsel als Datei übergeben werden. |
| **B. 100 % Gratis-Sync über Google Drive des Nutzers** | Nur Google-Login-Freigabe des Schülers, **keine Kreditkarte** | **0,00 €** dauerhaft für Schooly | Versteckter App-Ordner im persönlichen **15-GB-Google-Drive** jedes Schülers | Voller Geräte-Sync (Handy ↔ Tablet ↔ Laptop) für **0 € Serverkosten**. **Haken:** Einmalige Google-Drive-Berechtigung beim Nutzer; Schüler ohne Google-Konto (nur E-Mail/Passwort) nutzen lokal + Export. |
| **C. Cloudflare R2 (Günstigste eigene Profi-Cloud)** *(Empfehlung bei Wachstum)* | Konto mit Zahlungsmittel für Free-Tier-Freischaltung | **0,00 €** bis **10 GB** & 10 Mio. Abrufe/Monat; darüber **~0,018 €/GB**, **0 € Download-Traffic** | Zentraler S3-kompatibler Object Storage mit kurzen sicheren Upload-Links | Funktioniert für **alle** Accounts (auch E-Mail/Passwort) unsichtbar im Hintergrund, schnellster Sync, **null Download-Gebühren** — bei 100 GB nur **~1,85 €/Monat**. |

### Warum genau diese Empfehlung?
- **Deine gewählte Lösung (Google Drive + Offline-First, 0,00 € ohne Kreditkarte):** Der komplette Editor läuft offline auf dem Gerät (`IndexedDB`) und über **Cloud Firestore (0 €)** in Echtzeit. Sobald ein Schüler einmalig Google Drive verbindet (so ähnlich wie beim bestehenden Google-Kalender-Connect), wandern auch mehrseitige PDFs und vom Handy abfotografierte Arbeitsblätter kostenlos über alle Geräte — für dich als Betreiber dauerhaft **0,00 €**.
- *(Option für später, falls irgendwann gewünscht:)* **Cloudflare R2** bleibt als spätere Erweiterung vermerkt (10 GB gratis + danach ~0,018 €/GB bei 0 € Download-Traffic), falls Accounts ohne Google-Drive-Verknüpfung ebenfalls Cloud-PDFs synchronisieren sollen.

### Handy-Foto ↔ Laptop-Sync & Offline-Ablauf im Detail

```
  [HANDY (unterwegs / im Unterricht)]                [LAPTOP (zu Hause / am Schreibtisch)]
   1. Tippt auf "+" -> "Arbeitsblatt scannen"          • Hat selben Hefter oder Blatt offen
   2. Foto machen -> Scan-Filter macht es crisp        • Arbeitet offline oder online weiter
   3. Sofort lokal gespeichert (Offline-First!)
          │
          ├──► Kein WLAN? Bleibt sicher in lokaler Warteschlange; sofort auf dem Handy beschreibbar!
          │
          └──► WLAN aktiv:
               ├──► Datei -> Google Drive App-Ordner (15 GB gratis, automatisch)
               └──► Drive-ID + Text/Vektoren -> Firestore Echtzeit-Sync
                                                      │
                                                      ▼ (Nach 1–3 Sek. live!)
                                                Laptop lädt Scan automatisch nach
                                                & zeigt ihn sofort im Hefter zum
                                                Weitertippen oder Zeichnen an!
```

> [!NOTE]
> **Ehrlicher Hinweis zu E-Mail-Accounts & Offline-Konflikten:**
> - **Schüler mit E-Mail-/Passwort-Login:** Können einfach in den Schooly-Einstellungen einmalig ihren Google-Account für den Drive-Sync verknüpfen (genau wie beim Google Kalender). Ohne Verknüpfung funktioniert trotzdem der komplette Offline-Modus inkl. PDF-Export!
> - **Gleichzeitig offline bearbeiten:** Wenn am Laptop und am Handy ohne Internet am selben Blatt geschrieben wird, werden Handschrift-Striche über eindeutige Strich-IDs zusammengeführt, statt dass eine Seite die Arbeit der anderen überschreibt.

### Wichtige Produktentscheidungen & Trade-offs

1. **Vektor-Daten statt Riesenbilder speichern**
   - *Gewählter Weg:* Handschrift wird nicht als Pixelbild (PNG) gespeichert, sondern als kompakte Liste geglätteter Vektorpunkte + Strichfarbe/Dicke.
   - *Warum:* Ein vollgeschriebenes Blatt benötigt statt mehreren Megabyte nur wenige Kilobyte — dadurch passt reine Handschrift problemlos kostenlos in Firestore und bleibt beim Reinzoomen gestochen scharf.
2. **PDF-Verarbeitung rein auf dem Gerät (Client-Side)**
   - *Gewählter Weg:* Kein teurer PDF-Bearbeitungs-Server, sondern direkte Verarbeitung auf dem Endgerät mit moderater Seitenzahl-Vorschauladung (Lazy Rendering).
   - *Warum:* Keine laufenden Server-CPU-Kosten, funktioniert im Schulhaus ohne WLAN und schont die Privatsphäre der Schüler.
3. **Android-WebView & Datei-Zugriff**
   - *Gewählter Weg:* Explizite Anbindung des nativen Android-Datei-Wählers und Kamera-Intents sowie sauberes Abfangen von Touch- vs. Stylus-Events innerhalb der Android-App.
   - *Warum:* Ohne saubere Behandlung von Stift-Events würde das WebView beim Schreiben ständig die Seite hoch-/runterscrollen oder den Tab-Swipe auslösen.

---

## 4. Technische Architektur, Datenmodell & Umsetzungs-Roadmap

### Systemarchitektur (Wie alles zusammenspielt)

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           SCHOOLY BENUTZEROBERFLÄCHE                       │
│   [ Switch: Planer & Noten  │  Hefter ]  (nur bei Admin-Freigabe sichtbar) │
│   ┌──────────────────┐   ┌──────────────────┐   ┌──────────────────────┐   │
│   │  Hefter-Regal    │   │  Kombiblatt-     │   │  PDF-Studio &        │   │
│   │  (Fächer/Ordner) │◄─►│  Arbeitsfläche   │◄─►│  Arbeitsblatt-Scan   │   │
│   └────────┬─────────┘   └────────┬─────────┘   └──────────┬───────────┘   │
└────────────┼──────────────────────┼────────────────────────┼───────────────┘
             │                      │                        │
             ▼                      ▼                        ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                     LOKALE OFFLINE-SCHICHT (0 € / SOFORT)                  │
│   • Zeichen- & Schreib-Engine (Pointer Events, Palm Rejection, Textboxen)  │
│   • PDF-Renderer & -Generator (Anzeigen, Ebenen einbrennen, Export)        │
│   • IndexedDB Cache (Hält PDFs, Scans & ungespeicherte Striche offline)    │
└────────────┬───────────────────────────────────────────────┬───────────────┘
             │ Kompakte Struktur, Text & Vektoren            │ Große PDFs/Scans
             ▼ (Debounced Sync >= 2 Sek.)                    ▼ (Optionaler Sync)
┌──────────────────────────────────┐       ┌─────────────────────────────────┐
│     CLOUD FIRESTORE (0 €)        │       │   DATEI-SPEICHER (WAHLWEISE)    │
│  • Hefter, Register, Seitentitel │       │  • Gratis-Weg: Google Drive     │
│  • Getippte Text-Blöcke          │       │    App-Ordner (15 GB/Nutzer)    │
│  • Handschrift-Vektorseiten      │       │  • Günstig-Cloud: Cloudflare R2 │
│  • Admin-Freigabe (Modus & UIDs) │       │    (10 GB gratis, ~0,018 €/GB)  │
└──────────────────────────────────┘       └─────────────────────────────────┘
```

### Datenmodell & Zustands-Mapping (Verständlich skizziert)

- **Hefter (`Folder`):** Gehört zu einem Fach (`subjectId`) und optional einem Halbjahr (`12/1`), trägt Titel, Farbe und Sortierposition; enthält Register/Unterordner.
- **Dokument (`NotebookDoc`):** Gehört zu einem Hefter und optional einer Planer-Aufgabe/Klausur (`taskId`). Speichert Titel, Typ (*Notiz*, *Arbeitsblatt*, *PDF*), Änderungszeitpunkt und Referenz auf eine optionale Basis-PDF/Scan-Datei (`assetHash` + Dateigröße).
- **Seite (`NotePage`):** Jedes Dokument besteht aus 1 bis N Seiten mit Papier-Vorlage (*Blanko/Liniert/Kariert/Punkt/Cornell* oder *PDF-Seitenindex + Drehung*), einer Liste kompakter **Vektor-Striche** und einer Liste **Text-Blöcke** (Position, Breite, Inhalt, Formatierung).
- **Synchronisations-Schutz (Quota-schonend):** Während des Schreibens landen alle Striche sofort im lokalen Zustand und in IndexedDB. Erst nach einer kurzen Schreibpause (oder beim Schließen der Seite) wird genau das geänderte Dokument gespeichert — niemals pro Stiftbewegung.

### Interaktives Komponenten- & Handler-Mapping

- **Zeichenfläche:** Verwaltet aktives Werkzeug, Farbe, Strichdicke, Undo/Redo-Verlauf, dynamisches Nachzeichnen über einen schnellen Live-Overlay-Canvas und Übergabe fertiger Striche in den Dokument-Zustand.
- **Text-Overlay:** Klick mit Text-Werkzeug öffnet direkt auf der Koordinate ein wachsendes Textfeld (inkl. Überschrift, Fett, Liste, Checkliste), das frei verschoben und zwischen Handschrift platziert werden kann.
- **Arbeitsblatt-Scanner:** Nimmt Bild/Kamera entgegen, berechnet auf einem Offscreen-Canvas optionalen Zuschnitt und Weiß-Kontrast-Optimierung und fügt das Ergebnis als gesperrte Hintergrund-Ebene ein.
- **PDF-Manager:** Lädt Seiten-Thumbnails bei Bedarf, erlaubt Einfügen/Löschen/Sortieren von Seiten und erzeugt beim Klick auf *Exportieren* ein neues PDF, das alle Textboxen und Vektorpfade maßstabsgetreu einbettet.
- **Admin-Freischaltung (Server- & Client-gesichert):** Ein zentrales Admin-Konfigurationsdokument (`SYSTEM_HEFTER_ACCESS`) speichert den Rollout-Modus (`none` | `selected` | `all`) sowie die Liste der freigeschalteten Nutzer-IDs (`enabledUids`). Im bestehenden Admin-Modal gibt es dafür oben einen 3-Wege-Schalter plus direkt in der **Nutzerliste & Test-Profile** pro Schüler einen Button **„Hefter: Frei / Gesperrt“**. Änderungen wirken live über Firestore-Regeln geschützt (nur Admins dürfen die Freigabe ändern).

---

## 5. Umsetzung in 4 übersichtlichen Ausbaustufen (Bereit für Phase 1)

| Phase | Inhalt & Lieferumfang | Kosten / Infrastruktur | Nutzen für Schüler ab Tag 1 |
| :--- | :--- | :--- | :--- |
| **Phase 1: Switch, Admin-Freigabe, Hefter & Kombi-Blatt** *(Start nach deinem Okay)* | Globaler Top-Switch (**Noten & Planer \| Hefter**), Admin-Schalter pro Schüler & global (*Aus / Ausgewählte / Alle*), Fächer-Hefter & Register anlegen, Papier-Vorlagen, flüssige Handschrift (Stift + Palm Rejection), Tippen & Textboxen, Undo/Redo, Offline-`IndexedDB` + Firestore-Sync | **0 €** (keine neuen Dienste nötig) | Sofort sicher für Test-Nutzer freischaltbar; vollständiges digitales Schulheft synchron zwischen Handy & Laptop |
| **Phase 2: Arbeitsblätter & Handy-Scan-Sync** | Kamera-Foto & Bild-Import (auch über `+`-Button), Scan-Kontrastfilter, Zettel beschriften, Verknüpfung an Hausaufgaben & Klausuren | **0 €** (lokal + Google Drive Sync) | Zettel am Handy abfotografieren und sofort am Laptop beschriften |
| **Phase 3: PDF-Studio & Export** | Mehrseitige PDFs öffnen, markieren & ausfüllen, leere Notizseiten einfügen, Seiten sortieren, als fertiges PDF exportieren | **0 €** (alles direkt auf dem Gerät) | Lehrer-PDFs direkt bearbeiten und sauber abgeben |
| **Phase 4: Google Drive App-Sync Feinschliff & Android** | Stabile Hintergrund-Upload-Warteschlange zwischen Handy & Laptop bei schwachem Schul-WLAN + Android-Stift-/Dateizugriff | **0 €** (Google Drive App-Speicher) | Automatischer PDF- & Scan-Abgleich über alle Geräte auch nach Offline-Phasen |
