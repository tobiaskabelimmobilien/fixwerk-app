# FIXWERK Hamburg – Website-Konzept

Sanierung zum Festpreis für Kapitalanleger. Gründer: Tobias Kabel & Alexander Casper.

## 1. Positionierung

Zielgruppe sind Immobilien-Investoren, die vor dem Ankauf einer Bestandsimmobilie verlässliche Sanierungskosten brauchen. Die Website kommuniziert durchgehend drei Botschaften: **Festpreis** (feste Standardpreise, keine Überraschungen), **Geschwindigkeit** (erprobter Ablauf, kurze Sanierungszeiten) und **Skaleneffekte** (Materialeinkauf im großen Stil). Kein Designerlebnis, keine Individualisierung – eine Stillinie, feste Optionen, kalkulierbare Preise.

## 2. Informationsarchitektur

```
Startseite (index.html)
├── Hero: Positionierung + CTA "Sanierung jetzt kalkulieren"
├── Vertrauensargumente (Festpreis, Tempo, Standard, Einkaufsvorteile)
├── So funktioniert's (3 Schritte: Kalkulieren → Besichtigung → Festpreisangebot)
├── Die Stillinie „Nordisch Hell" (Kurzvorstellung)
└── CTA-Band → Kalkulator

Leistungen (leistungen.html)
├── Leistungsumfang komplett (Böden, Nassbereiche, Türen, Fenster, Elektrik, Heizung, Außenbereich)
├── Bildkatalog als Preisübersicht: je Option Bild + Beschreibung + Komplettpreis (die frühere separate Tabellen-Preisliste wurde am 2026-08-27 gestrichen – „doppelt gemoppelt")
└── Was wir bewusst NICHT machen (Abgrenzung = Vertrauensargument)

Kalkulator (kalkulator.html)  ← Herzstück
├── Schritt 1: Weg A (manuell) oder Weg B (Grundriss-Upload)
├── Schritt 2: Räume & Ausstattung / KI-Dialog mit Rückfragen
├── Optional: Außenbereich per Foto
└── Ergebnis: Kosten je Raum, je Kategorie, Gesamtsumme, PDF, Anfrage

Referenzen (referenzen.html)
└── Beispielrechnungen (3 typische Objekte mit realer Kalkulation aus der Preistabelle)

Kontakt (kontakt.html)
└── Kontaktformular, Ansprechpartner, Einzugsgebiet
```

## 3. Die Stillinie

**„Nordisch Hell"** (einzige Stillinie): heller Vinylboden in Eiche-Optik, weiße glatte Türen, helle Wandtöne, klare Linien. Wirkt freundlich, großzügig, vermietungsstark für breite Zielgruppen. (Die frühere zweite Linie „Urban Klar" wurde im Aug. 2026 bewusst gestrichen – noch weniger Auswahl, noch klarere Kalkulation.)

Nassbereich-Standard: Boden hellgraue Feinsteinzeugfliesen – ab 8 m² Badfläche im Format 60 × 60 cm, in kleineren Bädern 30 × 60 cm (automatisch nach Raumgröße). Wände immer weiß, wählbar matt oder glänzend; Fugen weiß oder hellgrau (jeweils ohne Aufpreis). Pro Raum bleibt Anpassung innerhalb der festen Optionen möglich.

## 4. Preislogik (zentral in `js/preise.js`)

Alle Preise sind **Platzhalter (marktübliche Richtwerte)** und zentral in einer Datei änderbar.

| Kategorie | Optionen | Abrechnung |
|---|---|---|
| Boden Wohnbereich | Vinyl verklebt 45 €/m² (wenn nötig, Bodenausgleich mit Nivelliermasse bereits inklusive) · Vinyl Klick inkl. Trittschalldämmung 42 €/m² · **Aufarbeiten: Dielen/Parkett schleifen + ölen 42 €/m² bzw. + lackieren 38 €/m² (ohne Bodenausgleich)** – Teppich wurde am 2026-08-27 aus dem Angebot gestrichen | m² Raum |
| Bodenausgleich | Nivelliermasse 12 €/m² – separat nur bei Klick-Vinyl und im Nassbereich; beim verklebten Vinyl im Preis enthalten; entfällt beim Aufarbeiten | m² |
| Nassbereich Fliesen | Boden hellgrau 85 €/m² (fix; 60×60 ab 8 m², sonst 30×60) · Wand Weiß matt/glänzend 75 €/m² (Wandfläche ≈ Umfang × **Deckenhöhe**, raumhoch gefliest) · Fugen weiß/hellgrau | m² |
| Waschbecken | klein 380 € · mittel 520 € · großzügig 780 € | Stück |
| WC | wandhängend 890 € · Stand-WC 640 € | Stück |
| Dusche | moderne Duschwanne (wahlweise 80×80 oder 100×100 cm, ohne Aufpreis) 2.400 € · komplett gefliest, bodengleich 3.200 € | Stück |
| Duscharmatur | nur Aufputz-Armatur mit Thermostat & Regendusche 340 € – fester Standard (Unterputz gestrichen 2026-08-27: Aufputz ist jederzeit unkompliziert austauschbar, im Sinne des Kapitalanlegers) | Stück |
| Heizkörper | klein 480 € (bis 12 m²) · mittel 620 € (bis 20 m²) · groß 790 € (>20 m²) – **je Raum frei kombinierbar per Zähler (z. B. 1× lackieren + 4× klein + 3× mittel + 2× groß), Vorschlagsgröße nach m² vorbelegt (2026-08-27)** | Stück |
| Fenster | Kunststoff, Farbe wählbar Weiß oder Anthrazit (ohne Aufpreis) – 2-fach 620 € · 3-fach 780 € (Standardgröße) · **4 typische Größen je Raum frei kombinierbar per Zähler: klein ca. 60×80 (×0,75) · Standard ca. 100×120 (×1) · groß ca. 120×140 (×1,25) · bodentief ca. 100×210 (×1,6), auf 10 € gerundet (2026-08-27)** | Stück |
| Elektrik | Sicherungskasten 1.450 € · Steckdose 65 € · Lichtschalter 55 € · Leitungen 38 €/m² + 45 €/Steckdose | siehe Formel |
| Heizkörper-Ausführung | Basic (Kompakt) + 0 € · Premium (Planheizkörper) + 90 €/Stück · **Alternativ: vorhandene Heizkörper lackieren 120 €/Stück** | Stück |
| Türen | Kassette 340 € · glatt weiß 290 € · **Leichtbau-Türblatt neu 240 € (Stahlzarge bleibt, wird lackiert)** · **lackieren (aufarbeiten inkl. Zarge) 180 €** | Stück |
| Wände & Decken | Streichen 9 €/m² · Raufaser + streichen 16 €/m² · Vliestapete 24 €/m² · Glatt verputzen (Q3) 32 €/m² – je m² Wandfläche (Umfang × Deckenhöhe), Decke streichen immer enthalten | m² Wand |
| Rauchmelder | 45 €/Stück – Vorbelegung 1× in Schlaf-/Kinderzimmer & Flur (gesetzl. Pflicht) | Stück |
| Badlüfter | 280 €/Stück – nur Nassbereiche, Vorbelegung an | Stück |
| **Fußleisten** | Kunststoff weiß 8 €/lfm · Holz weiß lackiert 12 €/lfm – lfm ≈ 4 × √Fläche; entfällt in Nassräumen (Fliesensockel) | lfm, geschätzt |
| **Türgriffe** | Edelstahl matt 45 € · Chrom Hochglanz 65 € – je Tür eine Drückergarnitur inkl. Rosetten | Stück (= Türanzahl) |
| **Fensterbänke innen** | nur Kunststoff weiß 90 € – je Fenster (Naturstein gestrichen 2026-08-27: neue Fensterbänke immer nur in Kunststoff) | Stück (= Fensteranzahl) |
| **Badewanne** | Stahl-Email inkl. Schürze & Wannenarmatur 1.850 € – nur Nassräume, zusätzlich zur Dusche | Stück |
| **Wohnungseingangstür** | Sicherheitstür RC2 inkl. Zarge & Montage 1.450 € – objektweite Option, Farbe wählbar Weiß oder Anthrazit (ohne Aufpreis) | Stück (1× pro Objekt) |
| **Grundrissänderungen** | Nichttragende Wand entfernen 950 €/Wand (inkl. Schutt & Entsorgung) · Türöffnung herstellen 650 €/Öffnung (inkl. Sturz & Laibung) – tragende Wände nur nach Statik, bewusst nicht im Standard | Stück, objektweit |
| Entkernung & Entsorgung | 25 €/m² Wohnfläche – objektweite Option | m² gesamt |
| Außenbereich | Grundinstandsetzung, grobe Stufen: leicht 15 €/m² · mittel 35 €/m² · stark 60 €/m² | m², grob |

**Beispielbilder & Options-Darstellung:** Jede Option hat ein Bild (Zuordnung in `OPT_BILDER` in `js/preise.js`), eine Kurzbeschreibung (`desc`) und den Komplettpreis (immer inkl. Material & Arbeitsleistung). Auf `leistungen.html` ist der Bildkatalog die einzige Preisübersicht (Bild + Beschreibung + Komplettpreis in einem – die frühere Tabellen-Preisliste wurde 2026-08-27 entfernt); die Elektrik-Positionen (Sicherungskasten, Steckdose, Lichtschalter, Leitungsaustausch) haben dafür eigene Bildkarten bekommen. In der Options-Darstellung (Kalkulator-Pills und Bildkatalog auf `leistungen.html`) werden BEWUSST nur schematische Platzhalter-Illustrationen aus `img/optionen/` verwendet (per `gen_option_bilder.py` erzeugt) – die echten Baustellenfotos (`img/projekte/`) erscheinen nur in Galerie und Team-Bereich. Optionen werden je Kategorie immer von günstig (links) nach teuer (rechts) sortiert angezeigt – z. B. Heizkörper: lackieren → einfacher Austausch → Premium; Dusche: moderne Duschwanne → komplett gefliest (bodengleich).

**Themenblöcke (kein Kuddelmuddel):** Raum-Editor und Bildkatalog sind in klar abgegrenzte Themenblöcke mit Weißraum dazwischen gegliedert (CSS `.kat-block`/`.kat-title` bzw. `.pl-block`): Boden (Belag + Fußleisten) → Wände & Decken → Bad & Sanitär (nass) → Heizung → Fenster (+ Fensterbänke) → Innentüren (+ Türgriffe) → Elektrik → Sicherheit. Objektweite Optionen (Schritt 3 unten): Sicherungskasten, Entkernung, Wohnungseingangstür RC2, Grundrissänderungen (Zähler für Wände entfernen / Türöffnungen).

## 5. Kalkulator-Logik

**Weg A (manuell):** Nutzer legt beliebig viele Räume an (Typ, m², **Deckenhöhe** – Standard-Vorbelegung 2,50 m, pro Raum änderbar) und kann jeden Raum **frei benennen** (z. B. „Werkstatt", „Zimmer Ost"). Raumtypen decken auch Keller, Garage, Dachboden, Büro und „Sonstiger Raum" ab. Pro Raum Ausstattung aus festen Optionen. Die Deckenhöhe fließt in die Wandfliesen-Berechnung ein; der **umbaute Raum (m³)** wird je Raum und als Gesamtwert im Ergebnis ausgewiesen. Raumtyp steuert sichtbare Kategorien (Bad/WC → Nassbereich-Optionen statt Bodenwahl). Heizkörpergröße wird nach m² vorgeschlagen, bleibt änderbar.

**Weg B (Grundriss-Upload):** Nutzer lädt Grundriss (Bild/PDF) hoch und beschreibt Räume + Wünsche als Freitext. Die KI-Auswertung gleicht Grundriss und Beschreibung ab.

**Rückfragen-Regel (zentral):** Die KI gibt **niemals** eine Summe aus, solange Pflichtangaben fehlen, und unterstellt **niemals stillschweigend** eine Standardoption. Rückfragen werden gestellt, wenn:

1. Ein im Grundriss erkannter Raum in der Beschreibung nicht vorkommt („Was soll im Raum X geschehen?")
2. Eine Maßangabe weder aus dem Grundriss lesbar noch beschrieben ist – Fläche („Wie groß ist ca. …?") oder **Deckenhöhe** („Wie hoch sind die Räume?"; nötig für Wandfliesen und umbauten Raum)
3. Für einen Raum eine Pflichtkategorie unbelegt ist (z. B. Bodenwahl im Wohnraum, WC-/Dusch-Variante im Bad)
4. Angaben widersprüchlich sind (Beschreibung nennt 3 Zimmer, Grundriss zeigt 4)
5. Verglasung/Fensteranzahl, Türanzahl oder Elektrik-Umfang offen sind

Erst wenn alle Räume vollständig belegt sind, wird gerechnet. Der Nutzer landet danach in derselben Raum-Übersicht wie bei Weg A und kann alles nachjustieren.

**Hinweis Umsetzung:** In dieser Version ist die Auswertung eine **Demo-Simulation** (Beispiel-Erkennung + echter Rückfragen-Dialogfluss). Die Anschluss-Stelle für die echte Claude-API ist in `js/kalkulator.js` unter `analyzeFloorplan()` markiert und dokumentiert.

**Fotos Außenbereich:** Upload eines Fotos, Demo-Bewertung in drei groben Zustandsstufen, bewusst ohne Detailplanung – nur Grundinstandsetzung.

**Ausgabe:** Kosten je Raum, Kosten je Kategorie, Gesamtsumme, deutlicher Hinweis „unverbindliche Schätzung auf Basis fester Standardpreise – persönliches Festpreisangebot nach Besichtigung". Aktionen: als PDF herunterladen (Druckansicht) oder als Anfrage mit Kontaktdaten absenden.

**Nachjustieren & Spar-Empfehlungen:** Nach dem Ergebnis bleibt die Raum-Übersicht erreichbar (alles änderbar). Zusätzlich zeigt ein Empfehlungs-Block („Basierend auf unserer Erfahrung") automatisch die größten Sparhebel **ohne erwartbare Mietwirkung** – z. B. Stand-WC statt wandhängendem WC, Duschwanne statt komplett geflieste Dusche, Türen/Heizkörper lackieren statt tauschen, Wände nur streichen, 2-fach- statt 3-fach-Verglasung. Jeder Tipp nennt Ersparnis + Begründung und lässt sich einzeln oder gesammelt per Klick übernehmen (`calcSparTipps()` in `js/kalkulator.js`, Schwelle ≥ 50 €, absteigend sortiert).

## 6. Technik

Statische Website (HTML/CSS/Vanilla-JS), keine Abhängigkeiten außer Systemschriften, responsive, schnell. Struktur:

```
website/
├── index.html · leistungen.html · kalkulator.html · referenzen.html · kontakt.html
├── css/style.css
└── js/preise.js (zentrale Preistabelle) · js/kalkulator.js (gesamte Logik)
```

## Beispielprodukte (Marktrecherche Aug. 2026)

Zu jeder Produkt-Option ist in `js/preise.js` (`PRODUKTE`-Objekt) ein konkretes Marktprodukt der hellen Linie hinterlegt (Bauhaus / Hornbach / OBI / Online-Großhandel). Der Produktname erscheint automatisch als „Beispielprodukt: …“-Zeile MIT Händler-Link in Kalkulator-Pills und Bildkatalog (Link öffnet in neuem Tab, `stopPropagation` verhindert das Umschalten der Pill). Produktbilder – Priorität: 1. Original-Bild-URL des Händlers (Feld `bild` in PRODUKTE, noch zu befüllen, z. B. per Chrome-Erweiterung), 2. lokales Foto `img/produkte/<key>.jpg` gemäß FOTOLISTE, 3. SVG-Platzhalter (onerror-Fallback). Urheberrecht: Händlerfotos nur für interne Demo; vor Livegang eigene Fotos oder Freigabe. Bad-Standard: Hornbach Feinsteinzeug „Works“ hellgrau (60×60 bzw. 30×60), Wandfliesen weiß matt/glänzend (Fliesen-Glantz).
