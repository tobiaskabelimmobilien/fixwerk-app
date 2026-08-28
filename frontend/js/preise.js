/* ============================================================
   FIXWERK Hamburg – Zentrale Preistabelle
   ALLE Preise sind Platzhalter (marktübliche Richtwerte, netto zzgl. MwSt.
   je nach Kalkulationsbasis anpassen). Änderungen NUR hier vornehmen –
   Kalkulator, Leistungsseite und Beispielrechnungen greifen darauf zu.
   ============================================================ */

const PREISE = {
  boden: {
    label: "Bodenbelag Wohnbereiche",
    einheit: "€/m²",
    optionen: {
      vinyl:      { label: "Vinylboden verklebt",                    preis: 45, ausgleichInklusive: true, desc: "Vollflächig verklebtes Vinyl in Holzoptik – unser vermietungsstärkster Boden. Wenn nötig, Bodenausgleich mit Nivelliermasse bereits inklusive" },
      vinylklick: { label: "Vinylboden Klick inkl. Trittschalldämmung", preis: 30, ohneAusgleich: true, desc: "Klick-System mit Trittschalldämmung – schnell verlegt, leise im Auftritt. Günstiger, weil der Untergrund nicht ausgeglichen wird (kein Bodenausgleich)" },
      // Aufarbeiten statt neu: kein neues Material, daher kein Bodenausgleich (aufarbeiten: true)
      schleifOel:  { label: "Dielen/Parkett schleifen + ölen (aufarbeiten)",      preis: 42, aufarbeiten: true, desc: "Vorhandene Dielen/Parkett abschleifen und natürlich geölt aufarbeiten" },
      fliesen:     { label: "Bodenfliesen hellgrau (Feinsteinzeug)", preis: 85, desc: "Hellgraue Feinsteinzeugfliesen, verklebt – z. B. für Küche oder Flur; ab 8 m² im Format 60 × 60 cm, darunter 30 × 60 cm. Zzgl. Bodenausgleich" },
    },
  },

  bodenausgleich: {
    label: "Bodenausgleich (Nivelliermasse, fester Standard)",
    einheit: "€/m²",
    preis: 12, // separat berechnet im Nassbereich; beim verklebten Vinyl bereits im Preis enthalten (ausgleichInklusive); entfällt bei Klick-Vinyl (ohneAusgleich) und beim Aufarbeiten
  },

  fussleisten: {
    label: "Fußleisten",
    einheit: "€/lfm",
    // Laufmeter werden aus der Raumfläche geschätzt: Umfang ≈ 4 × √Fläche
    lfm: (qm) => Math.round(4 * Math.sqrt(qm)),
    optionen: {
      kunststoff: { label: "Kunststoff-Fußleiste weiß", preis: 8,  desc: "Weiße Kunststoffleiste mit Kabelkanal – robust, pflegeleicht, schnell montiert" },
      holz:       { label: "Holz-Fußleiste weiß lackiert", preis: 12, desc: "Massive Holzleiste, weiß lackiert – die wertigere Optik für gehobene Vermietung" },
    },
  },

  nassboden: {
    label: "Nassbereich Boden (Feinsteinzeug hellgrau)",
    einheit: "€/m²",
    preis: 85, // fix, keine Auswahl
    // Fliesenformat automatisch nach Badgröße: große Bäder ab 8 m² → 60×60,
    // kleinere Bäder → 30×60
    format: (qm) => (qm >= 8 ? "60 × 60 cm" : "30 × 60 cm"),
    desc: "Hellgraue Feinsteinzeugfliesen, verklebt – ab 8 m² Badfläche im Format 60 × 60 cm, darunter 30 × 60 cm",
  },

  nasswand: {
    label: "Nassbereich Wände (weiße Fliesen, matt oder glänzend)",
    einheit: "€/m²",
    preis: 75,
    // Ausführung ohne Preisunterschied wählbar – pro Bad im Kalkulator
    arten: { matt: "Weiß matt", glaenzend: "Weiß glänzend" },
    fugen: { weiss: "Weiß", hellgrau: "Hellgrau" },
    // Wandfläche wird aus Grundfläche und Deckenhöhe geschätzt:
    // Wände raumhoch gefliest, Umfang ≈ 4 × √Fläche, × Deckenhöhe
    wandFaktor: (qm, hoehe = 2.5) => Math.round(4 * Math.sqrt(qm) * hoehe * 10) / 10,
  },

  waschbecken: {
    label: "Waschbecken",
    einheit: "€/Stück",
    optionen: {
      klein:   { label: "Klein",      preis: 380, desc: "Kompaktes Becken – ideal für Gäste-WC und kleine Bäder" },
      mittel:  { label: "Mittel",     preis: 520, desc: "Bewährtes Standardbecken – unsere Mitte für normale Bäder" },
      gross:   { label: "Großzügig",  preis: 780, desc: "Breites Becken mit großzügiger Ablagefläche – gehobene Ausstattung" },
    },
  },

  wc: {
    label: "WC",
    einheit: "€/Stück",
    optionen: {
      wand:  { label: "Wandhängendes WC", preis: 890, desc: "Mit Vorwandelement – moderne Optik, leichte Reinigung" },
      stand: { label: "Stand-WC",         preis: 640, desc: "Bewährt und wartungsarm – die günstige Variante" },
    },
  },

  dusche: {
    label: "Dusche",
    einheit: "€/Stück",
    optionen: {
      wanne:    { label: "Dusche mit moderner Duschwanne",      preis: 2400, masse: { "80": "80 × 80 cm", "100": "100 × 100 cm" }, desc: "Flache, moderne Duschwanne – wahlweise 80 × 80 oder 100 × 100 cm – inkl. Glasabtrennung und Anschluss" },
      gefliest: { label: "Dusche komplett gefliest (bodengleich)", preis: 3200, desc: "Komplett geflieste, bodengleiche Dusche mit Abdichtung und Ablaufrinne – komfortabel und hochwertig" },
    },
  },

  // Fester Standard: nur Aufputz-Armaturen (jederzeit unkompliziert austauschbar – im Sinne des Kapitalanlegers), immer mit Regendusche
  duscharmatur: {
    label: "Duscharmatur",
    einheit: "€/Stück",
    optionen: {
      aufputz: { label: "Aufputz-Thermostatarmatur mit Regendusche", preis: 340, desc: "Aufputz-Armatur mit Thermostat, Regendusche (Kopfbrause) und Handbrause – jederzeit unkompliziert austauschbar, ideal für die Vermietung" },
    },
  },

  badewanne: {
    label: "Badewanne Stahl-Email inkl. Schürze & Wannenarmatur",
    einheit: "€/Stück",
    preis: 1850,
    desc: "Komplette Wanne mit Schürze und Armatur – macht das Bad familientauglich",
  },

  heizkoerper: {
    label: "Heizkörper (neu)",
    einheit: "€/Stück",
    optionen: {
      klein:  { label: "Klein",  preis: 480, desc: "Für Räume bis 12 m²" },
      mittel: { label: "Mittel", preis: 620, desc: "Für Räume bis 20 m²" },
      gross:  { label: "Groß",   preis: 790, desc: "Für Räume über 20 m²" },
    },
    // Ausführungsvarianten: Basic = Kompaktheizkörper, Premium = Planheizkörper (glatte Front)
    qualitaet: {
      basic:   { label: "Basic – Kompaktheizkörper",          zuschlag: 0 },
      premium: { label: "Premium – Planheizkörper (glatt)",   zuschlag: 90 },
    },
    // Größenvorschlag anhand der Raumfläche
    vorschlag: (qm) => (qm <= 12 ? "klein" : qm <= 20 ? "mittel" : "gross"),
  },

  heizkoerperLack: {
    label: "Heizkörper lackieren (aufarbeiten statt tauschen)",
    einheit: "€/Stück",
    preis: 120,
  },

  fenster: {
    label: "Fenster (Kunststoff)",
    einheit: "€/Stück",
    // Grundpreis je Verglasung gilt für die Standardgröße (ca. 100 × 120 cm)
    optionen: {
      zweifach: { label: "2-fach verglast", preis: 620, desc: "Kunststofffenster 2-fach – Standard inkl. Ausbau und Entsorgung. Preis für Standardgröße ca. 100 × 120 cm, andere Größen entsprechend gestaffelt" },
      dreifach: { label: "3-fach verglast", preis: 780, desc: "3-fach verglast – besserer Schall- und Wärmeschutz. Preis für Standardgröße ca. 100 × 120 cm, andere Größen entsprechend gestaffelt" },
    },
    // Typische Größen: Preis = Grundpreis der Verglasung × Faktor (auf 10 € gerundet)
    groessen: {
      klein:     { label: "klein (ca. 60 × 80 cm)",           faktor: 0.75 },
      mittel:    { label: "Standard (ca. 100 × 120 cm)",      faktor: 1 },
      gross:     { label: "groß (ca. 120 × 140 cm)",          faktor: 1.25 },
      bodentief: { label: "bodentief (ca. 100 × 210 cm)",     faktor: 1.6 },
    },
    preisFuer: (art, groesse) => Math.round(PREISE.fenster.optionen[art].preis * PREISE.fenster.groessen[groesse].faktor / 10) * 10,
    // Farbe wählbar, ohne Aufpreis
    farben: {
      weiss:     { label: "Weiß" },
      anthrazit: { label: "Anthrazit" },
    },
  },

  // Neue Fensterbänke werden immer nur in Kunststoff eingebaut (fester Standard)
  fensterbaenke: {
    label: "Fensterbänke innen",
    einheit: "€/Stück",
    optionen: {
      kunststoff: { label: "Kunststoff weiß", preis: 90, desc: "Weiße Kunststoff-Fensterbank – pflegeleicht und formstabil. Neue Fensterbänke bauen wir immer in Kunststoff ein" },
    },
  },

  elektrik: {
    label: "Elektrik",
    sicherungskasten: { label: "Neuer Sicherungskasten (pro Objekt)", preis: 1450 },
    steckdose:        { label: "Neue Steckdose",     preis: 65,  einheit: "€/Stück" },
    lichtschalter:    { label: "Neuer Lichtschalter", preis: 55, einheit: "€/Stück" },
    // Leitungsaustausch: Grundpreis pro m² Raumfläche + Zuschlag pro Steckdose
    leitungenQm:        { label: "Leitungsaustausch Grundpreis", preis: 38, einheit: "€/m²" },
    leitungenSteckdose: { label: "Leitungsaustausch Zuschlag",   preis: 45, einheit: "€/Steckdose" },
  },

  tueren: {
    label: "Innentüren",
    einheit: "€/Stück",
    optionen: {
      kassette: { label: "Kassettentür (neu)",     preis: 340, desc: "Neue Kassettentür inkl. Zarge – die hochwertige Optik" },
      glatt:    { label: "Glatte weiße Tür (neu)", preis: 290, desc: "Neue glatte weiße Tür inkl. Zarge – zeitloser Standard" },
      blatt:    { label: "Türblatt austauschen (Stahlzarge wird lackiert)", preis: 240, desc: "Stahlzarge wird lackiert und Türblatt wird ausgetauscht" },
      lack:     { label: "Tür lackieren (aufarbeiten inkl. Zarge)", preis: 180, desc: "Vorhandene Tür samt Zarge lackieren – die günstigste Variante" },
    },
  },

  tuergriffe: {
    label: "Türgriffe (Drückergarnitur inkl. Rosetten)",
    einheit: "€/Stück",
    optionen: {
      matt:  { label: "Edelstahl matt",  preis: 45, desc: "Gebürsteter Edelstahl – unempfindlich gegen Fingerabdrücke, zeitloser Standard" },
      glanz: { label: "Chrom Hochglanz", preis: 65, desc: "Polierter Chrom-Glanz – die elegante Variante für gehobene Ausstattung" },
    },
  },

  wohnungstuer: {
    label: "Haustür (inkl. Zarge & Montage)",
    einheit: "€/Stück",
    preis: 1450,
    desc: "Neue Haustür – inkl. Demontage, Zarge und Beschlag. Farbe wählbar: Weiß oder Anthrazit",
    // Farbe wählbar, ohne Aufpreis
    farben: {
      weiss:     { label: "Weiß" },
      anthrazit: { label: "Anthrazit" },
    },
  },

  waende: {
    label: "Wände & Decken",
    einheit: "€/m² Wandfläche",
    // Wandfläche wie im Nassbereich: Umfang ≈ 4 × √Fläche, × Deckenhöhe.
    // Decke streichen ist bei jeder Variante enthalten (Deckenfläche × Streichpreis).
    optionen: {
      streichen: { label: "Streichen weiß (Q2, inkl. Decke)",              preis: 9, desc: "Wände und Decke frisch weiß – der schnelle Standard" },
      raufaser:  { label: "Raufaser tapezieren + streichen (inkl. Decke)", preis: 16, desc: "Raufaser neu tapeziert und gestrichen – kaschiert Unebenheiten" },
      vlies:     { label: "Vliestapete tapezieren (inkl. Decke streichen)",preis: 24, desc: "Glatte Vliestapete – wertige, ruhige Wandoptik" },
      verputzen: { label: "Glatt verputzen (Q3) + streichen (inkl. Decke)",preis: 32, desc: "Glatt verputzte Wände in Q3 – die höchste Oberflächenqualität" },
    },
  },

  rauchmelder: {
    label: "Rauchmelder (Pflicht in Schlaf-, Kinderzimmern & Fluren)",
    einheit: "€/Stück",
    preis: 45,
  },

  badluefter: {
    label: "Badlüfter (Abluft, Feuchteschutz)",
    einheit: "€/Stück",
    preis: 280,
  },

  entkernung: {
    label: "Entkernung & Entsorgung (Altbeläge, Sanitär, Bauschutt)",
    einheit: "€/m² Wohnfläche",
    preis: 25,
  },

  grundriss: {
    label: "Grundrissänderungen (nur nichttragende Wände)",
    // Tragende Wände nur nach Statik-Prüfung – bewusst nicht im Standard.
    wandEntfernen: { label: "Nichttragende Wand entfernen (inkl. Schutt & Entsorgung, Anschlüsse beischneiden)", preis: 950, einheit: "€/Wand",
      desc: "Leichte Trennwand raus für einen offenen Grundriss – inkl. Entsorgung und sauberem Beischneiden von Boden, Wand und Decke" },
    durchbruch: { label: "Türöffnung in nichttragende Wand herstellen (inkl. Sturz & Laibung)", preis: 650, einheit: "€/Öffnung",
      desc: "Neue Türöffnung inkl. Sturz und verputzter Laibung – Türblatt und Zarge separat über die Kategorie Innentüren" },
  },

  aussen: {
    label: "Außenbereich (Grundinstandsetzung)",
    einheit: "€/m²",
    optionen: {
      leicht: { label: "Leichte Auffrischung (Rasen mähen/nachsäen, Rückschnitt)", preis: 15, desc: "Gepflegter Ersteindruck mit wenig Aufwand" },
      mittel: { label: "Mittlere Instandsetzung (Rasen erneuern, Bewuchs entfernen)", preis: 35, desc: "Flächen erneuern, Wildwuchs raus – vorzeigbarer Außenbereich" },
      stark:  { label: "Starke Instandsetzung (Verwilderung roden, Terrasse ausbessern)", preis: 60, desc: "Komplette Grundinstandsetzung stark verwilderter Flächen" },
    },
  },
};

/* Die eine Stillinie von FIXWERK – helle Eichenholzoptik, setzt die
   Vorauswahl für alle Räume. (Frühere zweite Linie „Urban Klar" bewusst
   gestrichen: ein Standard, ein Look, maximale Skaleneffekte.) */
const STILE = {
  hell: {
    label: "Nordisch Hell",
    beschreibung: "Heller Vinylboden in Eiche-Optik, glatte weiße Türen, helle, freundliche Anmutung. Vermietungsstark und zeitlos.",
    farben: ["#e8ddcb", "#f4f0e8", "#ffffff", "#d9cdb8"],
    defaults: { boden: "vinyl", tuer: "glatt", waschbecken: "mittel", wc: "wand", dusche: "wanne", duscharmatur: "aufputz", fenster: "zweifach", fensterFarbe: "weiss", waende: "streichen", heizQualitaet: "basic", fussleisten: "kunststoff", tuergriff: "matt", fensterbank: "kunststoff" },
  },
};

/* Raumtypen: steuern, welche Kategorien im Kalkulator angezeigt werden */
const RAUMTYPEN = {
  wohnzimmer:   { label: "Wohnzimmer",     nass: false },
  schlafzimmer: { label: "Schlafzimmer",   nass: false },
  kinderzimmer: { label: "Kinderzimmer",   nass: false },
  kueche:       { label: "Küche",          nass: false },
  flur:         { label: "Flur / Diele",   nass: false },
  bad:          { label: "Badezimmer",     nass: true  },
  gaestewc:     { label: "Gäste-WC",       nass: true  },
  keller:       { label: "Keller",         nass: false },
  garage:       { label: "Garage",         nass: false },
  dachboden:    { label: "Dachboden",      nass: false },
  buero:        { label: "Büro / Arbeitszimmer", nass: false },
  sonstig:      { label: "Sonstiger Raum", nass: false },
};

/* Beispielbild je Option. BEWUSST nur schematische Platzhalter-Illustrationen
   (img/optionen/) – die echten Baustellenfotos (img/projekte/) werden nur in
   Galerie & Team verwendet, nicht in der Leistungs-/Optionsdarstellung.
   Schlüssel: "<kategorie>.<option>" bzw. "<kategorie>". */
const OPT_BILDER = {
  "boden.vinyl":        "img/optionen/boden_vinyl.jpg",
  "boden.vinylklick":   "img/optionen/boden_vinylklick.jpg",
  "boden.schleifOel":   "img/optionen/boden_schleif.jpg",
  "boden.fliesen":      "img/optionen/nass_boden.jpg",
  "fussleisten.kunststoff": "img/optionen/fussleiste_kunststoff.jpg",
  "fussleisten.holz":       "img/optionen/fussleiste_holz.jpg",
  "nassboden":          "img/optionen/nass_boden.jpg",
  "nasswand":           "img/optionen/nass_wand.jpg",
  "waende.streichen":   "img/optionen/waende_streichen.svg",
  "waende.raufaser":    "img/optionen/waende_raufaser.svg",
  "waende.vlies":       "img/optionen/waende_vlies.svg",
  "waende.verputzen":   "img/optionen/waende_verputzen.svg",
  "waschbecken.klein":  "img/optionen/waschbecken_klein.jpg",
  "waschbecken.mittel": "img/optionen/waschbecken_mittel.jpg",
  "waschbecken.gross":  "img/optionen/waschbecken_gross.jpg",
  "wc.wand":            "img/optionen/wc_wand.jpg",
  "wc.stand":           "img/optionen/wc_stand.jpg",
  "dusche.wanne":       "img/optionen/dusche_wanne.jpg",
  "dusche.gefliest":    "img/optionen/dusche_gefliest.jpg",
  "duscharmatur.aufputz":   "img/optionen/armatur_aufputz.jpg",
  "badewanne":          "img/optionen/badewanne.jpg",
  "heizkoerper.basic":   "img/optionen/heiz_basic.jpg",
  "heizkoerper.premium": "img/optionen/heiz_premium.jpg",
  "heizkoerperLack":     "img/optionen/heiz_lack.jpg",
  "fenster.zweifach":   "img/optionen/fenster_profil.jpg",
  "fenster.dreifach":   "img/optionen/fenster_profil.jpg",
  "fensterbaenke.kunststoff": "img/optionen/fensterbank_kunststoff.jpg",
  "tueren.kassette":    "img/optionen/tuer_kassette.jpg",
  "tueren.glatt":       "img/optionen/tuer_glatt.jpg",
  "tueren.blatt":       "img/optionen/tuer_blatt.jpg",
  "tueren.lack":        "img/optionen/tuer_lack.jpg",
  "tuergriffe.matt":    "img/optionen/griff_matt.jpg",
  "tuergriffe.glanz":   "img/optionen/griff_glanz.jpg",
  "wohnungstuer":       "img/optionen/wohnungstuer.jpg",
  "elektrik.sicherungskasten": "img/optionen/elektrik_sicherungskasten.jpg",
  "elektrik.steckdose":        "img/optionen/elektrik_steckdose.jpg",
  "elektrik.lichtschalter":    "img/optionen/elektrik_schalter.jpg",
  "elektrik.leitungen":        "img/optionen/elektrik_leitungen.jpg",
  "grundriss.wandEntfernen": "img/optionen/wand_entfernen.jpg",
  "grundriss.durchbruch":    "img/optionen/durchbruch.jpg",
  "rauchmelder":        "img/optionen/rauchmelder.jpg",
  "badluefter":         "img/optionen/badluefter.jpg",
  "entkernung":         "img/optionen/entkernung.jpg",
  "aussen.leicht":      "img/optionen/aussen_leicht.svg",
  "aussen.mittel":      "img/optionen/aussen_mittel.svg",
  "aussen.stark":       "img/optionen/aussen_stark.svg",
};

function euro(n) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
}

/* ============================================================
   BEISPIELPRODUKTE (Recherche Bauhaus / Hornbach / OBI / Großhandel)
   ------------------------------------------------------------
   Zu jeder Option ist ein konkretes Markt-Produkt der hellen Linie
   ("Nordisch Hell") hinterlegt und auf der Website verlinkt.
   Produktfotos: Feld `bild` (Original-Bild-URL des Händlers) oder Datei
   img/produkte/<key>.jpg – solange keins von beiden vorhanden ist, greift
   automatisch der Platzhalter aus OPT_BILDER (onerror-Fallback).
   ============================================================ */
const PRODUKTE = {
  "boden.vinyl":       { name: "Gerflor Klebevinyl Eiche hell „Laly“", haendler: "OBI", url: "https://www.obi.de/vinylboeden/gerflor-vinylboden-eiche-laly-mittel-2-mm-kleben/p/9988460" },
  "boden.vinylklick":  { name: "Parador Basic 30 Eiche natur (Klick, integrierte Trittschalldämmung)", haendler: "Reud Bodenarena", url: "https://www.reud-bodenarena.de/produkt/parador-basic-30-eiche-natur-vinylboden-hdf-traeger-mit-trittschalldaemmung/" },
  "nassboden":         { name: "Feinsteinzeug „Works“ hellgrau – 60×60 (Bäder ab 8 m²) bzw. 30×60 (kleinere Bäder)", haendler: "Hornbach", url: "https://www.hornbach.de/p/feinsteinzeug-wand-und-bodenfliese-works-hellgrau-60-x-60-cm-durchgefaerbt/10261702/" },
  "nasswand.matt":     { name: "Wandfliese weiß matt rektifiziert 30×60", haendler: "Fliesen-Glantz", url: "https://www.fliesen-glantz.de/Wandfliese-weiss-matt-ret.-30x60-cm/FL-W-DE-110-FG" },
  "nasswand.glaenzend":{ name: "Wandfliese weiß glänzend rektifiziert 30×60", haendler: "Fliesen-Glantz", url: "https://www.fliesen-glantz.de/Wandfliese-weiss-glaenzend-ret.-30x60-cm/FL-W-DE-109-FG" },
  "fussleisten.kunststoff":  { name: "Logoclic Kabelkanalleiste weiß", haendler: "Bauhaus", url: "https://www.bauhaus.info/kabelkanalleisten/c/10001975" },
  "fussleisten.holz":        { name: "Massivholz-Sockelleiste weiß lackiert", haendler: "Leistenblitz", url: "https://www.leistenblitz.de/sockelleisten-weiss/massivholz/" },
  "waschbecken.klein":       { name: "Geberit Renova 50 cm", haendler: "Sanitär-Fachhandel", url: "" },
  "waschbecken.mittel":      { name: "Geberit Renova Plan 60 cm (KeraTect-Glasur)", haendler: "Hornbach", url: "https://www.hornbach.de/p/geberit-waschtisch-renova-plan-60-cm-weiss-mit-keratect-spezialglasur-501636008/10518161/" },
  "waschbecken.gross":       { name: "Geberit Renova Plan 85–100 cm", haendler: "Sanitär-Fachhandel", url: "" },
  "wc.wand":                 { name: "Duravit D-Neo spülrandlos inkl. Softclose-Sitz", haendler: "Heizman24", url: "https://www.heizman24.de/bad/badkeramik/spuelrandlose-wcs/duravit-d-neo-wandtiefspuel-wc-set-spuelrandlos-45770900a1-inkl.-wc-sitz-softclose/10016506" },
  "wc.stand":                { name: "Differnz Stand-WC-Set Tiefspüler inkl. Sitz", haendler: "Hornbach", url: "https://www.hornbach.de/p/wc-kombination-set-differnz-tiefspueler-mit-spuelrand-weiss-glaenzend-mit-wc-sitz-38-500-01/10296239/" },
  "duscharmatur.aufputz":    { name: "Grohe Vitalio Start System 250 – Aufputz-Duschsystem mit Thermostat, Regen- & Handbrause", haendler: "Hornbach", url: "https://www.hornbach.de/s/grohe%20vitalio%20start%20250%20duschsystem%20thermostat" },
  "badewanne":               { name: "Kaldewei Saniform Plus 373-1, 170×75, Stahl-Email", haendler: "Hornbach", url: "https://www.hornbach.de/p/badewanne-kaldewei-saniform-plus-373-1-75-x-170-cm-alpinweiss-glaenzend-112600010001/2600228/" },
  "badluefter":              { name: "Maico ECA 150 ipro H (Feuchtesensor & Nachlauf)", haendler: "Hornbach", url: "https://www.hornbach.de/p/maico-luefter-eca-150-ipro-h-kleinraumventilator-feuchte-dn150-badventilator-bad/12260035/" },
  "fenster.zweifach":        { name: "Aron Basic Kunststofffenster weiß, 2-fach verglast", haendler: "Hornbach", url: "https://www.hornbach.de/p/kunststofffenster-1-flg-aron-basic-weiss-1000x1200-mm-din-links/5780861/" },
  "fenster.dreifach":        { name: "Aron Basic Kunststofffenster weiß, 3-fach verglast", haendler: "Hornbach", url: "https://www.hornbach.de/p/aron-basic-kunststofffenster-festelement-100x120-cm-ral-9016-verkehrsweiss-foerderfaehig/12331258/" },
  "fensterbaenke.kunststoff":{ name: "A&J Kunststoff-Fensterbank weiß", haendler: "Holzzentrum", url: "https://www.holzzentrum.de/a-j-fensterbank-innen-weiss-gerade/zuschnitt-20-cm" },
  "tueren.kassette":         { name: "Stiltür weiß, 4 Kassetten (Prüm/Westag)", haendler: "DeineTür", url: "https://www.deinetuer.de/innentueren/weisse-innentueren/klassische-weisse-stiltueren.html" },
  "tueren.glatt":            { name: "Prüm CPL Weißlack, Röhrenspaneinlage", haendler: "Casando", url: "https://www.casando.de/pruem-zimmertuer-cpl-weisslack-roehrenspanplatten-rundkante-10030015518-produkt/" },
  "tueren.blatt":            { name: "Prüm Türblatt Weißlack, Wabeneinlage", haendler: "Ruckzuck", url: "https://ruckzuck.store/prum-turblatt-weisslack-kante-eckig-wabeneinlage-din-links-1985x610x39.html" },
  "tuergriffe.matt":         { name: "Hoppe Amsterdam Edelstahl matt, Rosettengarnitur", haendler: "AHB-Griffe", url: "https://www.ahb-griffe.de/innenturen/10547-55245-hoppe-amsterdam-rosette-42kv-edelstahl-matt-.html" },
  "tuergriffe.glanz":        { name: "Hoppe Amsterdam Chrom poliert, Rosettengarnitur", haendler: "Beschlägemarkt", url: "https://www.beschlaegemarkt.de/amsterdam-hoppe-turdrucker-rosetten-garnitur-e1400z-15kv-15kvs-1.html" },
  "wohnungstuer":            { name: "Hörmann KSi 40 RC2 inkl. Zarge, weiß", haendler: "Scheurich24", url: "https://www.scheurich24.de/hoermann-ksi-40-rc-2-einfluegelige-sicherheitstuer.html" },
  "rauchmelder":             { name: "Ei Electronics Ei650 (Q-zertifiziert, 10-Jahres-Batterie)", haendler: "OBI", url: "https://www.obi.de/p/5693585/ei-electronics-rauchmelder-ei650-mit-10-jahres-batterie" },
};

/* Produktbild zu einer Option (folgt bei Farbvarianten dem Stil).
   Priorität: 1. Original-Produktbild des Händlers (Feld `bild`, direkte Bild-URL),
   2. lokales Foto in img/produkte/, 3. per onerror der Platzhalter aus OPT_BILDER. */
function optFoto(key) {
  const p = PRODUKTE[key];
  if (!p) return null;
  if (p.bild) return p.bild;
  return "img/produkte/" + key.replace(".", "_") + ".jpg";
}

/* Beispielprodukt-Hinweis als HTML-Schnipsel für manuell gebaute Pills
   (z. B. Wandfliesen matt/glänzend im Bad-Block). */
function produktHinweis(key) {
  return "";
}


