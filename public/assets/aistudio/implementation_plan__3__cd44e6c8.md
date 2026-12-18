# Schwachstellen-Analyse & Ausbauplan: Digitaler Hefter

Der aktuelle Digitale Hefter bietet bereits viele Grundlagen, fühlt sich im Alltag auf Laptop und Android-Tablet jedoch oft noch träge, speicherintensiv und in der Bedienung überladen an. Dieser Plan dokumentiert alle identifizierten Schwachstellen aus dem bestehenden Aufbau und legt einen klaren, priorisierten Stufenplan fest, um den Hefter flüssig, absturzsicher und auf dem Qualitätsniveau moderner Notiz-Apps (ohne KI-Funktionen) auszubauen.

---

## Benutzerprüfung & Kernentscheidungen

Bevor mit der Umsetzung begonnen wird, prüfe bitte folgende vier Punkte:

1. **Performance-Umbau (Canvas-Cache + Delta-Undo):** Der Wechsel von reinen Live-Vektoren auf eine zweischichtige Zeichenfläche (zwischengespeicherte Bitmap-Ebene plus aktiver Live-Strich) beseitigt das Ruckeln beim Zoomen und Schreiben, erfordert jedoch ein sauberes Neu-Zeichnen beim Umfärben per Lasso. *Empfohlen für echte 60-fps-Flüssigkeit auf Android.*
2. **Cloud-Aufteilung (Pro-Seite-Speicherung):** Damit große Hefte mit vielen Strichen oder Arbeitsblättern nicht mehr am 1-MB-Cloud-Limit scheitern, werden Heft-Kopfdaten und einzelne Seiten getrennt gespeichert. Bestehende Hefte werden beim ersten Öffnen automatisch migriert.
3. **Speicherwechsel auf Binärdaten (Blob statt Base64-Text):** Importierte PDFs und Scans verbrauchen aktuell durch doppelte Base64-Textspeicherung ein Vielfaches an Arbeitsspeicher. Der Umbau auf native Binärspeicherung reduziert Abstürze auf Tablets deutlich.
4. **Oberflächen-Entschlackung:** Die überladene Kopfleiste mit bis zu 14 umbrochenen Schaltflächen wird wie bei GoodNotes in eine ruhige Hauptleiste, eine feste Kontext-Werkzeugleiste und ein „Mehr“-Menü aufgeteilt.

---

## 1. Übersicht & Priorisierte Schwachstellen-Tabelle

| Bereich | Identifizierte Schwachstelle | Spürbare Auswirkung | Geplante Lösung | Priorität |
| :--- | :--- | :--- | :--- | :--- |
| **Zeichen-Performance** | Jeder fertige Strich bleibt ein einzelnes reaktives Vektor-Element; alle Striche werden bei Zoom/Scroll neu ausgewertet. | Ruckeln ab ~80–150 Strichen pro Seite auf Tablets und Laptops. | Zweischichtige Zeichenfläche: statische Seiten-Bitmap-Ebene + leichte Live-Strich-Ebene. | **P0 – Kritisch** |
| **Undo / Redo Speicher** | Jeder einzelne Stiftstrich kopiert den gesamten Seitenbestand als komplette Text-Kopie (bis zu 35-mal). | Kurze Mikroruckler beim Absetzen des Stifts; hoher RAM-Verbrauch. | Schlanke Änderungs-Befehle (Delta-Undo/Redo nur für die betroffene Aktion). | **P0 – Kritisch** |
| **Seiten-Virtualisierung** | Im horizontalen Buch-Modus und bei Backup-Durchläufen werden Seiten und ganze Hefte unnötig voll serialisiert. | Zähigkeit beim Umblättern und Tippen in größeren Heften. | Sichtfeld-Virtualisierung auch horizontal + verzögertes Einzel-Backup im Leerlauf. | **P0 – Kritisch** |
| **Cloud-Dokumentlimit** | Ein komplettes Heft mitsamt allen Strichen liegt in einem einzigen Cloud-Datensatz. | Große Hefte überschreiten das 1-MB-Limit und bleiben dauerhaft auf „Warte auf Sync“. | Aufteilung in Heft-Stammdaten + einzelne Seiten-Datensätze mit Änderungs-Hash. | **P0 – Kritisch** |
| **PDF & Bilder im RAM** | PDF-Seiten werden beim Import vorab komplett als riesige Base64-Bilder erzeugt und doppelt geklont gespeichert. | Browser-Abstürze/OOM bei 30+ seitigen Arbeitsblättern oder Skripten. | Native Binärspeicherung (Blob) + Bedarfs-Rendering sichtbarer PDF-Seiten. | **P1 – Hoch** |
| **Sync & Google Drive** | Abgelaufene Drive-Tokens oder blockierte Queue-Einträge lassen den Status endlos auf „Warte auf Sync“ hängen. | Unklarheit, ob Daten wirklich gesichert sind; manueller Reconnect nötig. | Stille Token-Erneuerung, detaillierte Sync-Diagnose & unabhängige Einzel-Retries. | **P1 – Hoch** |
| **Scanner & Beleuchtung** | Nur starre prozentuale Rand-Zuschnitte (`4 % / 8 %`), keine Korrektur schräger Perspektiven oder Schatten. | Schiefe Fotos von Tischen oder graue Schattenränder auf Arbeitsblättern. | Interaktiver 4-Ecken-Perspektiv-Zuschnitt + lokale Schattenaufhellung. | **P1 – Hoch** |
| **Kopfzeile & Werkzeugleiste** | 14+ umbrochene Buttons oben; wichtige Schalter (`Lineal`, `Lupe`, `Nur Stift`) im Scroll-Pill versteckt. | Unruhige Optik, langes Suchen nach Werkzeugen, versehentliches Verschieben. | Entschlackte Hauptleiste, zweizeilige feste Tool-Logik und „Mehr“-Menü. | **P1 – Hoch** |
| **Text- & Zeilen-Tippen** | Leere Textboxen bleiben liegen; auf Mobilgeräten fehlt eine Tastatur-Leiste; fehlende Sonderzeichen im PDF-Export. | Geister-Rahmen auf dem Blatt, umständliches Formatieren, kaputte Mathesymbole im Export. | Auto-Bereinigung leerer Boxen, schwebende Format-Leiste & Unicode-Export. | **P2 – Mittel** |
| **Lasso, Ebenen & Split-View** | Lasso kann weder skalieren noch drehen; Bilder/Sticker haben keine Ebenen-Reihenfolge; Split-View ist nur lesend. | Umständliches Arrangieren von Bild neben Text; zweites Dokument nicht direkt markierbar. | Lasso-Transformationsrahmen (Drehen/Skalieren), Z-Ebenen-Befehle & interaktiver Split-View. | **P2 – Mittel** |

---

## 2. Nutzererlebnis, Oberfläche & Schreibgefühl (GoodNotes-Standard)

### Ruhige, aufgeräumte Editor-Oberfläche
- **Kopfzeile entschlacken:** Oben bleiben nur die Kernaktionen sichtbar: *Zurück zum Regal*, *offene Dokument-Tabs*, *Rückgängig / Wiederherstellen*, *Seitenübersicht* und *Seitenformat / Teilen / Mehr*. Selten genutzte Aktionen (Backup, Heft verschieben, PDF-Optionen) wandern geordnet in ein kompaktes Überlaufmenü.
- **Sichtbare Werkzeug-Kapsel ohne verstecktes Scrollen:** Die schwebende Werkzeugleiste am unteren Rand trennt Werkzeuge (Stift, Marker, Radierer, Text, Lasso, Formen, Bild, Sticker, Abdeckband, Laser) sauber von den drei wichtigsten Kontext-Aktionen (3 Farben + 3 Strichstärken direkt antippbar; Erweiterungen wie Lineal, Schreiblupe und Nur-Stift-Modus über klare Direkt-Icons statt eines versteckten Scroll-Streifens).
- **Flüssiges Blättern & Pinch-to-Zoom ohne Sprung:** Während einer Zwei-Finger-Zoom-Geste skaliert die Hardware-Ebene weiterhin direkt mit; beim Loslassen wird das neue Zoom-Level synchron mit der Ziel-Scrollposition in einem einzigen Zeichenzyklus übernommen, sodass kein sichtbares Zucken mehr entsteht.

### Schreiben, Tippen & Arrangieren
- **Nahtloses Tippen auf kariertem und liniertem Papier:** Tippen im Text-Modus erzeugt sofort eine auf die nächstgelegene Papierzeile ausgerichtete Eingabe mit sichtbarer Zeilen-Hilfslinie beim Ziehen. Bleibt eine neue Textbox beim Verlassen leer, wird sie automatisch rückstandslos entfernt.
- **Komfortable Objekt-Bearbeitung (Bild neben Text):**
  - Bilder, Sticker und Textfelder erhalten eindeutige Zieh-Anfasser zum Verschieben, Drehen und proportionalen Skalieren sowie Befehle für **Nach vorne / Nach hinten**.
  - Das **Lasso** erhält zusätzlich zum Umfärben und Duplizieren einen einheitlichen Auswahlrahmen mit Eck-Griffen zum Vergrößern, Verkleinern und Drehen gesamter Skizzen.
- **Präzisions-Scanner mit 4-Ecken-Zuschnitt:** Nach der Aufnahme oder dem Galerie-Import erscheinen vier greifbare Eckpunkte mit Eck-Lupe, um Arbeitsblätter perspektivisch exakt geradezuziehen und Tischschatten herauszurechnen.

---

## 3. Wichtige Produktentscheidungen & Abwägungen

| Entscheidung | Gewählter Weg | Begründung & Abwägung |
| :--- | :--- | :--- |
| **Rendering-Strategie** | Hybrid: Bitmap-Cache pro ruhender Seite + Live-Vektor für aktuellen Strich | Reines Vektor-DOM skaliert auf Mobile ab ~150 Strichen nicht flüssig; reine Bitmaps wären unscharf beim Zoomen. Durch zoom-abhängiges Neu-Backen der Bitmap-Ebene bleibt die Schrift gestochen scharf bei maximaler Geschwindigkeit. |
| **Speicherformat Medien** | Browser-Binärspeicher (Blob) statt Base64-JSON-Text | Base64 erhöht Datengröße um ca. 33 % und verdoppelt beim Parsen/Klonen den RAM-Bedarf. Binär-Blobs lassen sich direkt streamen und entlasten gerade Android-Tablets massiv. |
| **Cloud-Granularität** | Kopf-Dokument pro Heft + eigene Seiten-Unterdokumente | Verhindert das 1-MB-Limit bei langen PDFs/Vorlesungen und spart Übertragungsvolumen, da beim Schreiben auf Seite 12 nur noch Seite 12 synchronisiert wird. |
| **PDF-Schärfe & Export** | Bedarfs-Rendering pro Zoomstufe + eingebettete Schrift/High-DPI-Fallback beim Export | Vermeidet Abstürze beim Import großer PDFs; Export bleibt sowohl auf Desktop als auch bei Sonderzeichen/Formeln verlustfrei lesbar. |
| **Funktionsgrenze** | Konsequent ohne KI-Funktionen | Handschrift-Suche, automatische Zusammenfassungen oder KI-Assistenten bleiben gemäß Vorgabe bewusst außen vor. |

---

## 4. Technische Architektur & Datenfluss (Zielbild)

Um hohe Geschwindigkeit und konfliktfreie Synchronisation sicherzustellen, werden Darstellung, Speicher und Synchronisation klar entkoppelt:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    EDITOR-OBERFLÄCHE & EINGABE-SYSTEM                 │
│  ┌─────────────────────┐  ┌──────────────────────┐  ┌────────────────┐  │
│  │ Beruhigte Tool-Leiste│  │ Eingabe-Weiche       │  │ Seiten-Ansicht │  │
│  │ & Tastatur-Toolbar  │  │ (Stift vs. Gesten)   │  │ (Split / Buch) │  │
│  └──────────┬──────────┘  └──────────┬───────────┘  └───────┬────────┘  │
└─────────────┼────────────────────────┼──────────────────────┼───────────┘
              │                        ▼                      │
              │       ┌────────────────────────────────┐      │
              │       │   HYBRIDE ZEICHEN-PIPELINE     │      │
              │       │  1. Live-Strich (Vektor-Spur)  │      │
              │       │  2. Gebackener Bitmap-Cache    │      │
              │       │  3. Textbox / Bild / Sticker   │      │
              │       └──────────────┬─────────────────┘      │
              │                      │                        │
              ▼                      ▼                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  ZUSTANDS- & VERLAUFS-VERWALTUNG                        │
│  ┌──────────────────────────────┐  ┌─────────────────────────────────┐  │
│  │ Delta-Undo / Redo-Verlauf    │  │ Sichtfeld-Virtualisierung       │  │
│  │ (Nur Einzel-Aktionen)        │  │ (Vertikal + Horizontal + Lazy)  │  │
│  └──────────────┬───────────────┘  └────────────────┬────────────────┘  │
└─────────────────┼───────────────────────────────────┼───────────────────┘
                  │                                   │
                  ▼                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   LOKALER SPEICHER & SYNC-KOORDINATION                  │
│  ┌──────────────────────────────┐  ┌─────────────────────────────────┐  │
│  │ Lokale Datenbank (Offline)   │  │ Gestaffelte Cloud- & Drive-Sync │  │
│  │ • Seiten-Daten ohne Klon-Last│  │ • Kopfdaten + Seiten getrennt   │  │
│  │ • Medien/PDFs als Binär-Blob │  │ • Stille Token-Erneuerung       │  │
│  │ • Inkrementelle Auto-Backups │  │ • Klare Status- & Retry-Logik   │  │
│  └──────────────────────────────┘  └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Vorgeschlagene Umsetzungs-Phasen nach Freigabe
1. **Phase A – Fundament & Performance:** Delta-Undo/Redo, Hybrid-Canvas-Bitmap-Caching pro Seite, horizontale Seiten-Virtualisierung, ruhiger Pinch-Zoom-Abschluss und nicht-blockierende Einzel-Backups.
2. **Phase B – Medien, PDF & Sync-Stabilität:** Umstellung auf Binär-Blob-Speicherung, Bedarfs-Rendering für große PDFs, Seiten-Unterdokumente in der Cloud gegen das 1-MB-Limit und robuste Sync-Status-/Drive-Token-Erholung.
3. **Phase C – GoodNotes-Oberfläche, Scanner & Komfort:** Entschlackte Kopfleiste + sortierte Werkzeugleiste, 4-Ecken-Perspektiv-Scanner mit Schattenausgleich, Lasso-Skalieren/-Drehen, Objekt-Ebenen, tastaturgebundene Textbox-Leiste und Unicode-fähiger PDF-Export.
