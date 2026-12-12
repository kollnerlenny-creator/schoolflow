# Schooly – Brainstorm-Ideen für Design, Übersichtlichkeit & Effektivität

Dieses Dokument sammelt konkrete, praxisnahe Verbesserungs- und Produktideen für Schooly — aufgeteilt in **Design & Übersichtlichkeit**, **Alltags-Effektivität**, **Noten- & Abitur-Features**, **Motivation & Austausch** sowie **Technik & Speed**.

---

## 1. Design & Übersichtlichkeit (Weniger Klicken, klarere Hierarchie)

- **Kontextbezogener Dashboard-Fokus (Morgens vs. Nachmittags vs. Abends):**
  - *Morgens (vor 13:30 Uhr):* „Fokus heute“ rückt automatisch den aktuellen Stundenplan + Raum + nächste Klassenarbeit/Test nach ganz oben.
  - *Nachmittags (13:30–19:00 Uhr):* „Offene Hausaufgaben heute“ und „Offene Noten eintragen“ erhalten Priorität.
  - *Abends:* Kurze Vorschau auf den morgigen Stundenplan („Was muss ich für morgen einpacken?“).
- **Einheitliches Design-Token-System (weniger harte Weiß/Sand-Werte in Dark/Abendpapier):**
  - Einige Bento-Kacheln nutzen noch feste helle Klassen (`bg-white`, `bg-[#f4ece4]`), die per CSS-Override umgefärbt werden. Saubere semantische CSS-Variablen (`--surface-card`, `--surface-subtle`, `--text-primary`, `--border-subtle`) machen alle 4 Themes (Light, Abendpapier, Dämmerung, Dark) noch ruhiger und verhindern Kontrast-Ausreißer.
- **Klarere visuelle Trennung im Hero- & Bento-Grid:**
  - Auf dem Handy die **„Offene Noten“**- und **„Nächster Test“**-Badges farblich nach Dringlichkeit abstufen (z. B. *heute/morgen = warmes Bernstein*, *in > 7 Tagen = ruhiges Salbei*), sodass man kritische Deadlines in 0,5 Sekunden erkennt.
  - Im Desktop-Bento-Grid optionale **kompakte Ansicht vs. Detail-Ansicht** oder Einklapp-Funktion für erledigte Blöcke.
- **Einheitliche Navigations-Gesten & Haptik:**
  - Horizontaler Swipe zwischen den 5 Haupttabs auf Mobile (oder zumindest klare Back-Navigation auf Unterseiten wie Fach-Details und Abitur-Rechner) + konsequentes Android-Haptic-Feedback beim Abhaken und Noten-Eintragen.

---

## 2. Effektivität im Schulalltag (Schneller rein, schneller raus)

- **Ultra-Schnelleingabe („Quick Capture“) über Universal-Plus-Button / Widget:**
  - Statt erst Fach → Typ → Gewichtung → Datum anzutippen: Ein einziger **Smart-Input** wie *"Mathe Test 13 Punkte heute"* oder *"Physik HA S. 42 Nr. 3 bis Fr"* parst Fach, Typ, Note/Fälligkeit automatisch per lokalem Parser (ohne KI-Latenz).
- **Smart-Stundenplan-Kontext beim Noten- & Aufgaben-Anlegen:**
  - Öffnest du während der Mathe-Stunde (laut Stundenplan) *„+ Note“* oder *„+ Aufgabe“*, wird **Mathe** automatisch vorausgewählt und das nächste Fach-Datum (z. B. nächste Mathe-Stunde für „Hausaufgabe bis nächste Stunde“) direkt vorgeschlagen.
- **Hausaufgaben-Checkliste pro Stunde & „Nichts auf“ Ein-Tap:**
  - Direkt nach Schulschluss (konfigurierbare Uhrzeit, z. B. 14:30 Uhr) eine leise Zusammenfassung der heutigen Fächer mit 1-Tap-Auswahl: *„Für heute alles eingetragen / heute keine HA“*.
- **Schulstunden- & Pausen-Countdown (Live im Dashboard & Android-Widget):**
  - Kleiner Fortschrittsbalken im „Fokus heute“-Widget: *„Aktuell: Englisch (Raum 204) · noch 18 Min · Danach: Pause“*. Gerade auf Android extrem nützlich auf einen Blick.
- **Wochen-/Lern-Checkliste vor Klausuren:**
  - Jede Klausur/Vorprüfung automatisch 7 Tage vorher optional in 2–3 kleine Lern-Etappen zerlegen lassen (z. B. *„Stoff sammeln“*, *„Übungsaufgaben“*, *„Wiederholung“*), die als leichte Mini-Tasks im Planer erscheinen.

---

## 3. Noten, Prognosen & Abitur-Check

- **„Was-wäre-wenn“-Slider direkt in der Fach-Kachel / Fach-Übersicht:**
  - Ein schneller Mini-Schieberegler im Fach: *„Wenn ich in der nächsten Klausur __ Punkte schreibe, landet mein Zeugnis bei __ Punkten“* — deutlich schneller als ein separates Ziel-Modal.
- **Trend-Indikator pro Fach & Halbjahr (`↗ +0,8` / `↘ -0,4`):**
  - Direkt neben dem Fachschnitt ein dezenter Delta-Pfeil im Vergleich zum letzten Halbjahr oder zum Stand vor den letzten 2 Noten, damit man Abwärtstrends früh sieht, bevor das Halbjahr kippt.
- **Unterpunktungs- & Einbringungs-Warnungen (Abitur-Safe-Check):**
  - Frühzeitige Markierung bei Fächern unter 5 Punkten bzw. unter 1 Punkt (`0 Punkte = Kurs gilt als nicht belegt`) und Live-Anzeige im Dashboard: *„Alle 40 Block-I-Kurse im grünen Bereich“* vs. *„Achtung: Einbringungspflicht prüfen“*.
- **Klausuren-Gewichtungs-Presets nach Bundesland:**
  - Beim Anlegen neuer Fächer sofort sinnvolle Standard-Verteilungen vorschlagen (z. B. *50/50*, *40/60*, *2:1* oder reine *Sek-I-Noten 1–6*), inklusive Ein-Klick-Übernahme für alle anderen GK/LK-Fächer.
- **Offene-Noten-Workflow beim Klausur-Rückgabe-Zyklus:**
  - Wenn das Datum einer Klassenarbeit/Klausur im Kalender vorbei ist, rutscht der Eintrag automatisch in **„Offene Noten“** — mit 1-Tap-Eingabe von Punktzahl + optionaler Notiz (*„Thema / Fehlerquelle“*), damit man beim nächsten Mal direkt nachsehen kann, woran es lag.

---

## 4. Motivation, Fokus & Freunde

- **Ruhige „Lern-Streaks“ ohne toxischen Druck:**
  - Z. B. *„Wochen-Kontinuität“* (rechtzeitig Aufgaben abgehakt, Planer aktuell gehalten) mit pausierbarer **Ferien-/Krank-Funktion**, damit ein Streak in den Schulferien nicht frustrierend abreißt.
- **Lernzettel- & Themen-Mini-Notizen pro Fach/Prüfung:**
  - Zu jeder anstehenden Klausur ein kleines Notizfeld für **Stoffumfang / Buchseiten / PDF-Link**, damit man nie wieder die WhatsApp-Gruppe nach *"Was kommt eigentlich dran?"* durchsuchen muss.
- **Gemeinsame Prüfungs- & Klausur-Kalender unter Freunden:**
  - Schüler im selben Jahrgang/Kurs tragen oft dieselben Klausurtermine ein. Mit einem optionalen *„Kurs-Termin teilen“*-Link oder Freundes-Vorschlag kann ein anderer den Klausurtermin mit **1 Klick** in seinen Kalender übernehmen.
- **Anonymer/Opt-in Fächer-Vergleich ohne Leistungsdruck:**
  - Im Freunde-Tab wahlweise nur Termine/Fächer oder Lernzeit teilen und Noten/Punkte komplett privat lassen (Standard = privat, volle Kontrolle pro Bereich).

---

## 5. Technik, Performance & Android-Erlebnis

- **Produktions-Build von Tailwind CSS statt Runtime-CDN/Script (`/tailwindcss.js`):**
  - Aktuell läuft Tailwind im Browser als Laufzeit-Compiler (`tailwindcss.js`). Ein beim Build vorkompiliertes CSS-Bundle (`/app.css`) spart Hunderte Millisekunden JavaScript-Ausführung auf Mobile, senkt den Akkuverbrauch und eliminiert Layout-Flackern komplett.
- **Modularisierung von `/index.html`:**
  - Die Hauptdatei umfasst über 21.000 Zeilen. Das Aufteilen in kleine Vite/ESM-Komponenten (`DashboardHero.js`, `SubjectsView.js`, `PlannerView.js`, `AbiturCalculator.js`, `StatsInsights.js`) macht Updates deutlich schneller, wartbarer und reduziert Initial-Parse-Zeit.
- **Stundenplan-Import per Foto oder CSV / Untis / WebUntis-Export:**
  - Statt alle 30+ Wochenstunden einzeln einzutippen: Kopieren von Stundenplan-Tabellen oder CSV/ICS-Import von Schul-Kalendern (z. B. iServ, WebUntis `.ics`-Abo).
- **Android-App-Extras:**
  - **Schnell-Kachel (Quick Settings Tile)** oder **App-Shortcuts** (Long-Press auf das Schooly-Icon → *„+ Note“*, *„+ Termin“*, *„Stundenplan“*).
  - **Lockscreen-/Morgen-Benachrichtigung** mit den ersten 2 Stunden & Raumnummern um 07:15 Uhr (lokal auf dem Gerät berechnet, funktioniert 100 % offline).
  - **Widget-Theme-Sync in Echtzeit**, inklusive Material-You-Akzenten angepasst an das Android-Systemdesign.

---

## 6. Empfohlene Priorisierung (Quick Wins vs. Nächste Meilensteine)

| Priorität | Idee | Nutzen | Aufwand |
| :--- | :--- | :--- | :--- |
| **Quick Win** | Stundenplan-Kontext-Vorauswahl beim Klick auf `+ Note` / `+ Termin` | Spart bei fast jeder Eingabe 2–3 Taps | Gering |
| **Quick Win** | Trend-Delta (`↗` / `↘`) je Fach & farbliche Dringlichkeit bei Tests | Sofortiger Überblick ohne in Menüs zu gehen | Gering |
| **Quick Win** | Android App-Shortcuts (Long-Press auf Icon: *+ Note*, *+ Termin*) | Schnellerer Zugriff direkt vom Homescreen | Gering |
| **Mittel** | Vorkompiliertes Tailwind CSS statt Runtime-Compiler | Spürbar schnellerer App-Start auf Handy & Laptop | Mittel |
| **Mittel** | Smart-Text-Eingabe (*„Mathe Klausur 12P heute“*) | Blitzschnelle Datenerfassung | Mittel |
| **Mittel** | Klausur-Stoff-Notizfeld + 7-Tage-Vorbereitungs-Checkliste | Verbindet Kalender direkt mit Lern-Alltag | Mittel |
| **Groß** | Aufteilen von `index.html` in Module + WebUntis/ICS-Import | Langfristig saubere Architektur & null Einrichtungs-Hürde | Hoch |
