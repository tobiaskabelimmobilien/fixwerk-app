/* ============================================================
   FIXWERK Hamburg – Sanierungskalkulator
   Weg A: manuelle Raum-für-Raum-Eingabe
   Weg B: Grundriss-Upload mit KI-Assistent (Demo-Simulation)
   Preise: zentral in js/preise.js
   ============================================================ */

"use strict";

/* ---------------- Zustand ---------------- */
const state = {
  stil: "hell",          // feste Stillinie "Nordisch Hell" (helle Eichenholzoptik)
  weg: null,             // "a" | "b"
  rooms: [],             // Raumobjekte, siehe newRoom()
  sicherungskasten: false,
  entkernung: false,   // objektweite Entkernung & Entsorgung (€/m² Wohnfläche)
  wohnungstuer: false, // neue Haustür (einmalig pro Objekt)
  wohnungstuerFarbe: "weiss", // Farbe der Haustür: "weiss" | "anthrazit" (ohne Aufpreis)
  wandEntfernen: 0,    // Grundriss: Anzahl nichttragender Wände, die entfernt werden
  durchbruch: 0,       // Grundriss: Anzahl neuer Türöffnungen in nichttragenden Wänden
  aussen: { aktiv: false, qm: 0, stufe: null, fotos: [] },
  kontakt: null,         // { name, firma, email, tel } – Pflicht, bevor der Gesamtpreis gezeigt wird
};
let roomIdSeq = 1;

/* Neuer Raum mit Vorauswahl gemäß Stil */
function newRoom(typ, qm) {
  const d = STILE[state.stil].defaults;
  const nass = RAUMTYPEN[typ].nass;
  qm = qm || (nass ? 5 : 15);
  const heizVorschlag = PREISE.heizkoerper.vorschlag(qm); // Vorbelegung: 1 neuer Heizkörper in der vorgeschlagenen Größe
  return {
    id: roomIdSeq++,
    typ, qm,
    name: "",                               // eigene Bezeichnung, z. B. "Keller-Werkstatt" (optional)
    hoehe: 2.5,                             // Deckenhöhe in m (Standard-Annahme, änderbar)
    nassSanieren: nass,                     // Nassbereich-Fliesenpaket (fester Standard)
    nasswandArt: nass ? "matt" : null,      // Wandfliesen weiß: "matt" | "glaenzend" (ohne Aufpreis)
    fugenfarbe: nass ? "weiss" : null,      // Fugen: "weiss" | "hellgrau" (ohne Aufpreis)
    duschMass: nass ? "80" : null,          // Duschwannen-Maß: "80" (80×80) | "100" (100×100), ohne Aufpreis
    boden: nass ? null : d.boden,           // vinyl | vinylklick | schleifOel | fliesen | null (= nicht erneuern)
    fussleisten: nass ? null : d.fussleisten, // kunststoff | holz | null (nass: Fliesensockel, keine Leisten)
    badewanne: false,                       // Badewanne zusätzlich zur Dusche (nur Nassräume)
    waschbecken: nass ? d.waschbecken : null,
    wc: nass ? d.wc : null,
    dusche: nass ? (typ === "bad" ? d.dusche : null) : null,
    duscharmatur: nass ? (typ === "bad" ? d.duscharmatur : null) : null,
    waende: nass ? null : d.waende,         // Wandbehandlung (nass: über Fliesenpaket abgedeckt)
    /* Heizkörper: frei kombinierbare Anzahlen je Variante –
       z. B. 1× lackieren + 2× mittel neu + 1× groß neu im selben Raum */
    heizLack: 0,                            // Anzahl: vorhandene aufarbeiten & lackieren
    heizKlein: heizVorschlag === "klein" ? 1 : 0,   // Anzahl neue Heizkörper klein (bis 12 m²)
    heizMittel: heizVorschlag === "mittel" ? 1 : 0, // Anzahl neue Heizkörper mittel (bis 20 m²)
    heizGross: heizVorschlag === "gross" ? 1 : 0,   // Anzahl neue Heizkörper groß (über 20 m²)
    heizAusfuehrung: d.heizQualitaet,       // "basic" | "premium" – gilt für alle neuen Heizkörper des Raums
    rauchmelder: (typ === "schlafzimmer" || typ === "kinderzimmer" || typ === "flur") ? 1 : 0,
    badluefter: nass,                       // Abluft/Feuchteschutz im Nassbereich
    /* Fenster: frei kombinierbare Anzahlen je typischer Größe */
    fensterKlein: 0,                        // ca. 60 × 80 cm
    fensterMittel: typ === "flur" ? 0 : 1,  // Standard ca. 100 × 120 cm
    fensterGross: 0,                        // ca. 120 × 140 cm
    fensterBodentief: 0,                    // ca. 100 × 210 cm
    fensterArt: d.fenster,
    fensterFarbe: d.fensterFarbe,           // "weiss" | "anthrazit" (ohne Aufpreis)
    fensterbank: d.fensterbank,             // kunststoff | null (= Fensterbänke belassen); neue Bänke immer Kunststoff
    tuerAnzahl: 1,
    tuerArt: d.tuer,
    tuergriff: d.tuergriff,                 // matt | glanz | null (= Griffe belassen)
    steckdosen: Math.max(2, Math.round(qm / 4)),
    schalter: typ === "flur" ? 2 : 1,
    leitungen: false,
  };
}

/* ---------------- Kalkulation ---------------- */
/* Feldnamen der Fenstergrößen-Zähler (Reihenfolge klein → bodentief) */
const FENSTER_FELDER = { klein: "fensterKlein", mittel: "fensterMittel", gross: "fensterGross", bodentief: "fensterBodentief" };
function fensterGesamt(r) { return Object.values(FENSTER_FELDER).reduce((a, f) => a + (r[f] || 0), 0); }
/* Anzahl neuer Heizkörper (ohne Lackieren) */
function heizNeuGesamt(r) { return (r.heizKlein || 0) + (r.heizMittel || 0) + (r.heizGross || 0); }
/* Premium-Zuschlag je nach gewählter Ausführung des Raums */
function heizZuschlag(r) { return (PREISE.heizkoerper.qualitaet[r.heizAusfuehrung] || PREISE.heizkoerper.qualitaet.basic).zuschlag; }

/* Liefert Positionen [{kat, label, sum}] für einen Raum */
function calcRoom(r) {
  const P = PREISE, pos = [];
  if (r.boden) {
    pos.push({ kat: "Bodenbelag", label: `${P.boden.optionen[r.boden].label} (${r.qm} m²)`, sum: r.qm * P.boden.optionen[r.boden].preis });
    /* Bodenausgleich: beim verklebten Vinyl bereits im Preis enthalten (ausgleichInklusive),
       beim Aufarbeiten nicht nötig – nur bei den übrigen neuen Belägen separat */
    if (!P.boden.optionen[r.boden].aufarbeiten && !P.boden.optionen[r.boden].ausgleichInklusive && !P.boden.optionen[r.boden].ohneAusgleich)
      pos.push({ kat: "Bodenbelag", label: `Bodenausgleich (${r.qm} m²)`, sum: r.qm * P.bodenausgleich.preis });
  }
  if (r.fussleisten && !RAUMTYPEN[r.typ].nass) {
    const lfm = P.fussleisten.lfm(r.qm);
    pos.push({ kat: "Bodenbelag", label: `Fußleisten ${P.fussleisten.optionen[r.fussleisten].label} (ca. ${lfm} lfm)`, sum: lfm * P.fussleisten.optionen[r.fussleisten].preis });
  }
  if (r.nassSanieren && RAUMTYPEN[r.typ].nass) {
    const wand = P.nasswand.wandFaktor(r.qm, r.hoehe);
    pos.push({ kat: "Nassbereich Fliesen", label: `Bodenausgleich (${r.qm} m²)`, sum: r.qm * P.bodenausgleich.preis });
    pos.push({ kat: "Nassbereich Fliesen", label: `Boden hellgrau ${P.nassboden.format(r.qm)} (${r.qm} m²)`, sum: r.qm * P.nassboden.preis });
    pos.push({ kat: "Nassbereich Fliesen", label: `Wände ${P.nasswand.arten[r.nasswandArt] || "Weiß matt"}, Fugen ${(P.nasswand.fugen[r.fugenfarbe] || "Weiß").toLowerCase()} (ca. ${wand} m²)`, sum: wand * P.nasswand.preis });
  }
  if (r.waschbecken) pos.push({ kat: "Waschbecken", label: P.waschbecken.optionen[r.waschbecken].label, sum: P.waschbecken.optionen[r.waschbecken].preis });
  if (r.wc) pos.push({ kat: "WC", label: P.wc.optionen[r.wc].label, sum: P.wc.optionen[r.wc].preis });
  if (r.dusche) {
    pos.push({ kat: "Dusche", label: `${P.dusche.optionen[r.dusche].label}${r.dusche === "wanne" ? ` (${P.dusche.optionen.wanne.masse[r.duschMass] || "80 × 80 cm"})` : ""}`, sum: P.dusche.optionen[r.dusche].preis });
    if (r.duscharmatur) pos.push({ kat: "Dusche", label: P.duscharmatur.optionen[r.duscharmatur].label, sum: P.duscharmatur.optionen[r.duscharmatur].preis });
  }
  if (r.badewanne && RAUMTYPEN[r.typ].nass) pos.push({ kat: "Badewanne", label: P.badewanne.label, sum: P.badewanne.preis });
  if (r.waende && !RAUMTYPEN[r.typ].nass) {
    const wand = P.nasswand.wandFaktor(r.qm, r.hoehe);
    const o = P.waende.optionen[r.waende];
    pos.push({ kat: "Wände & Decken", label: `${o.label} (ca. ${wand} m² Wand + ${r.qm} m² Decke)`, sum: wand * o.preis + r.qm * P.waende.optionen.streichen.preis });
  }
  /* Heizkörper: Varianten frei kombinierbar – Lackieren + neue je Größe */
  if (r.heizLack > 0) pos.push({ kat: "Heizkörper", label: `${r.heizLack}× ${P.heizkoerperLack.label}`, sum: r.heizLack * P.heizkoerperLack.preis });
  if (heizNeuGesamt(r) > 0) {
    const qual = P.heizkoerper.qualitaet[r.heizAusfuehrung] || P.heizkoerper.qualitaet.basic;
    [["klein", r.heizKlein], ["mittel", r.heizMittel], ["gross", r.heizGross]].forEach(([g, n]) => {
      if (n > 0) pos.push({ kat: "Heizkörper", label: `${n}× Heizkörper neu (${P.heizkoerper.optionen[g].label.toLowerCase()}) · ${qual.label}`, sum: n * (P.heizkoerper.optionen[g].preis + qual.zuschlag) });
    });
  }
  /* Fenster: Anzahlen je typischer Größe, Preis = Verglasungs-Grundpreis × Größenfaktor */
  const fZahl = fensterGesamt(r);
  if (fZahl > 0) {
    const farbe = (P.fenster.farben[r.fensterFarbe] || P.fenster.farben.weiss).label;
    Object.entries(FENSTER_FELDER).forEach(([g, feld]) => {
      const n = r[feld] || 0;
      if (n > 0) pos.push({ kat: "Fenster", label: `${n}× Fenster ${P.fenster.optionen[r.fensterArt].label}, ${farbe} – ${P.fenster.groessen[g].label}`, sum: n * P.fenster.preisFuer(r.fensterArt, g) });
    });
    if (r.fensterbank) pos.push({ kat: "Fenster", label: `${fZahl}× Fensterbank ${P.fensterbaenke.optionen[r.fensterbank].label}`, sum: fZahl * P.fensterbaenke.optionen[r.fensterbank].preis });
  }
  const elektrikSum = r.steckdosen * P.elektrik.steckdose.preis + r.schalter * P.elektrik.lichtschalter.preis + (r.leitungen ? r.qm * P.elektrik.leitungenQm.preis + r.steckdosen * P.elektrik.leitungenSteckdose.preis : 0);
  if (elektrikSum > 0) {
    const teile = [`${r.steckdosen} Steckdosen`, `${r.schalter} Schalter`];
    if (r.leitungen) teile.push("inkl. Leitungsaustausch");
    pos.push({ kat: "Elektrik", label: teile.join(", "), sum: elektrikSum });
  }
  if (r.tuerAnzahl > 0) {
    pos.push({ kat: "Türen", label: `${r.tuerAnzahl}× ${P.tueren.optionen[r.tuerArt].label}`, sum: r.tuerAnzahl * P.tueren.optionen[r.tuerArt].preis });
    if (r.tuergriff) pos.push({ kat: "Türen", label: `${r.tuerAnzahl}× Türgriff ${P.tuergriffe.optionen[r.tuergriff].label}`, sum: r.tuerAnzahl * P.tuergriffe.optionen[r.tuergriff].preis });
  }
  if (r.rauchmelder > 0) pos.push({ kat: "Sicherheit & Lüftung", label: `${r.rauchmelder}× Rauchmelder`, sum: r.rauchmelder * P.rauchmelder.preis });
  if (r.badluefter && RAUMTYPEN[r.typ].nass) pos.push({ kat: "Sicherheit & Lüftung", label: P.badluefter.label, sum: P.badluefter.preis });
  return pos;
}

function roomSum(r) { return calcRoom(r).reduce((a, p) => a + p.sum, 0); }

/* Anzeigename eines Raums: eigene Bezeichnung vor Typ-Label */
function roomLabel(r) { return r.name ? `${r.name} (${RAUMTYPEN[r.typ].label})` : RAUMTYPEN[r.typ].label; }

function calcAll() {
  const rooms = state.rooms.map(r => ({ room: r, pos: calcRoom(r), sum: roomSum(r) }));
  const extra = [];
  if (state.entkernung) {
    const qmGesamt = state.rooms.reduce((a, r) => a + r.qm, 0);
    if (qmGesamt > 0) extra.push({ kat: "Entkernung & Entsorgung", label: `${PREISE.entkernung.label} (${qmGesamt} m²)`, sum: qmGesamt * PREISE.entkernung.preis });
  }
  if (state.sicherungskasten) extra.push({ kat: "Elektrik", label: "Neuer Sicherungskasten (Objekt)", sum: PREISE.elektrik.sicherungskasten.preis });
  if (state.wohnungstuer) extra.push({ kat: "Haustür", label: `${PREISE.wohnungstuer.label} · ${(PREISE.wohnungstuer.farben[state.wohnungstuerFarbe] || PREISE.wohnungstuer.farben.weiss).label}`, sum: PREISE.wohnungstuer.preis });
  if (state.wandEntfernen > 0) extra.push({ kat: "Grundrissänderung", label: `${state.wandEntfernen}× ${PREISE.grundriss.wandEntfernen.label}`, sum: state.wandEntfernen * PREISE.grundriss.wandEntfernen.preis });
  if (state.durchbruch > 0) extra.push({ kat: "Grundrissänderung", label: `${state.durchbruch}× ${PREISE.grundriss.durchbruch.label}`, sum: state.durchbruch * PREISE.grundriss.durchbruch.preis });
  if (state.aussen.aktiv && state.aussen.stufe && state.aussen.qm > 0) {
    const o = PREISE.aussen.optionen[state.aussen.stufe];
    extra.push({ kat: "Außenbereich", label: `${o.label} (${state.aussen.qm} m²)`, sum: state.aussen.qm * o.preis });
  }
  const katSum = {};
  rooms.forEach(r => r.pos.forEach(p => { katSum[p.kat] = (katSum[p.kat] || 0) + p.sum; }));
  extra.forEach(p => { katSum[p.kat] = (katSum[p.kat] || 0) + p.sum; });
  const total = rooms.reduce((a, r) => a + r.sum, 0) + extra.reduce((a, p) => a + p.sum, 0);
  return { rooms, extra, katSum, total };
}

/* ---------------- Navigation ---------------- */
function gotoStep(n) {
  document.querySelectorAll(".calc-panel").forEach(p => p.classList.remove("visible"));
  document.getElementById(`panel-${n}`).classList.add("visible");
  document.querySelectorAll("#progress .p-step").forEach(s => {
    const k = +s.dataset.step;
    s.classList.toggle("active", k === n);
    s.classList.toggle("done", k < n);
  });
  if (n === 2) renderRooms();
  if (n === 4) renderResult();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => gotoStep(+b.dataset.back)));

/* ---------------- Schritt 1: Eingabeweg ---------------- */
(function initWeg() {
  document.querySelectorAll("[data-weg]").forEach(t => t.addEventListener("click", () => {
    document.querySelectorAll("[data-weg]").forEach(x => x.classList.remove("selected"));
    t.classList.add("selected");
    state.weg = t.dataset.weg;
    document.getElementById("wegb-area").style.display = state.weg === "b" ? "block" : "none";
    document.getElementById("to-step-2").style.display = state.weg === "a" ? "inline-block" : "none";
  }));
  document.getElementById("to-step-2").addEventListener("click", () => {
    if (state.rooms.length === 0) {
      // Sinnvoller Start: typische Wohnung anlegen
      ["wohnzimmer", "schlafzimmer", "kueche", "bad", "flur"].forEach(t => state.rooms.push(newRoom(t)));
    }
    gotoStep(2);
  });
})();

/* ---------------- Schritt 2: Raum-Editor ---------------- */
/* Items: [wert, label, preis-anzeige, bild, beschreibung]
   Darstellung immer von günstig (links) nach teuer (rechts) –
   die Sortierung übernimmt optPills(); manuelle pills()-Aufrufe
   übergeben die Items bereits in aufsteigender Preisreihenfolge. */
function pills(items, selectedValue, dataAttrs, allowNone) {
  /* Item-Position 6 (optional): Produktfoto-Pfad. Liegt das Foto noch nicht in
     img/produkte/, fällt die Anzeige per onerror auf den Platzhalter zurück. */
  let html = items.map(([val, label, sub, img, desc, foto]) =>
    `<button class="opt-pill ${img ? "with-img" : ""} ${selectedValue === val ? "selected" : ""}" ${dataAttrs} data-val="${val}">${img ? `<span class="pill-img"><img src="${foto || img}"${foto ? ` onerror="this.onerror=null;this.src='${img}'"` : ""} alt="" loading="lazy"></span>` : ""}<span class="pill-text">${label}${desc ? ` <span class="pill-desc">${desc}</span>` : ""}${sub ? ` <span class="p">${sub}<em class="komplett">Komplettpreis inkl. Material &amp; Arbeit</em></span>` : ""}</span></button>`).join("");
  if (allowNone) html += `<button class="opt-pill none ${selectedValue == null ? "selected" : ""}" ${dataAttrs} data-val=""><span class="pill-text">${allowNone}</span></button>`;
  return html;
}
function optPills(kat, selected, room, field, allowNone) {
  const items = Object.entries(PREISE[kat].optionen)
    .sort((a, b) => a[1].preis - b[1].preis) // günstig links → teuer rechts
    .map(([k, o]) => [k, o.label, euro(o.preis), OPT_BILDER[`${kat}.${k}`], o.desc, optFoto(`${kat}.${k}`, state.stil)]);
  return pills(items, selected, `data-room="${room.id}" data-field="${field}"`, allowNone);
}
function counter(room, field, value) {
  return `<div class="counter" data-room="${room.id}" data-field="${field}">
    <button type="button" data-delta="-1">−</button>
    <input type="number" min="0" value="${value}">
    <button type="button" data-delta="1">+</button>
  </div>`;
}

function renderRooms() {
  const list = document.getElementById("room-list");
  const openIds = new Set([...list.querySelectorAll(".room-card.open")].map(c => +c.dataset.room));

  list.innerHTML = state.rooms.map(r => {
    const nass = RAUMTYPEN[r.typ].nass;
    const heizVorschlag = PREISE.heizkoerper.vorschlag(r.qm);
    return `<div class="room-card ${openIds.has(r.id) ? "open" : ""}" data-room="${r.id}">
      <div class="room-head" data-toggle="${r.id}">
        <span class="room-title">${roomLabel(r)} · ${r.qm} m² · DH ${String(r.hoehe).replace(".", ",")} m</span>
        <span class="room-sum">${euro(roomSum(r))}</span>
        <span class="chev">▾</span>
      </div>
      <div class="room-body">
        <div class="field-row">
          <div class="field" style="max-width:190px"><label>Raumtyp</label>
            <select data-room="${r.id}" data-field="typ">${Object.entries(RAUMTYPEN).map(([k, t]) => `<option value="${k}" ${r.typ === k ? "selected" : ""}>${t.label}</option>`).join("")}</select>
          </div>
          <div class="field" style="max-width:200px"><label>Eigene Bezeichnung (optional)</label>
            <input type="text" placeholder="z. B. Werkstatt, Zimmer Ost" value="${r.name.replace(/"/g, "&quot;")}" data-room="${r.id}" data-field="name">
          </div>
          <div class="field" style="max-width:140px"><label>Fläche (m²)</label>
            <input type="number" min="1" step="0.5" value="${r.qm}" data-room="${r.id}" data-field="qm">
          </div>
          <div class="field" style="max-width:150px"><label>Deckenhöhe (m)</label>
            <input type="number" min="2" max="4.5" step="0.05" value="${r.hoehe}" data-room="${r.id}" data-field="hoehe">
          </div>
          <div class="field" style="display:flex;align-items:flex-end"><button class="room-remove" data-remove="${r.id}">Raum entfernen</button></div>
        </div>

        ${nass ? `
        <div class="kat-block">
          <h4 class="kat-title">Bad &amp; Sanitär</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Nassbereich-Fliesenpaket (fester Standard)</span><span class="hint">Boden hellgrau ${PREISE.nassboden.preis} €/m² (verklebt) – Format automatisch: ${PREISE.nassboden.format(r.qm)} bei ${r.qm} m² Bad · Wände Weiß ${PREISE.nasswand.preis} €/m² · zzgl. Bodenausgleich ${PREISE.bodenausgleich.preis} €/m²</span></div>
            <div class="opt-pills">${pills([["1", "Komplett neu fliesen"]], r.nassSanieren ? "1" : null, `data-room="${r.id}" data-field="nassSanieren"`, "Nicht erneuern")}</div>
          </div>
          ${r.nassSanieren ? `
          <div class="opt-group"><div class="opt-label"><span>Wandfliesen (immer weiß)</span><span class="hint">Oberfläche wählbar – ohne Aufpreis</span></div>
            <div class="opt-pills">${pills([
              ["matt", "Weiß matt", null, OPT_BILDER.nasswand, produktHinweis("nasswand.matt"), optFoto("nasswand.matt")],
              ["glaenzend", "Weiß glänzend", null, OPT_BILDER.nasswand, produktHinweis("nasswand.glaenzend"), optFoto("nasswand.glaenzend")],
            ], r.nasswandArt, `data-room="${r.id}" data-field="nasswandArt"`)}</div></div>
          <div class="opt-group"><div class="opt-label"><span>Fugenfarbe</span><span class="hint">Boden &amp; Wand – ohne Aufpreis</span></div>
            <div class="opt-pills">${pills([
              ["weiss", "Weiß"],
              ["hellgrau", "Hellgrau"],
            ], r.fugenfarbe, `data-room="${r.id}" data-field="fugenfarbe"`)}</div></div>
          ` : ""}
          <div class="opt-group"><div class="opt-label"><span>Waschbecken</span></div>
            <div class="opt-pills">${optPills("waschbecken", r.waschbecken, r, "waschbecken", "Keins")}</div></div>
          <div class="opt-group"><div class="opt-label"><span>WC</span></div>
            <div class="opt-pills">${optPills("wc", r.wc, r, "wc", "Keins")}</div></div>
          <div class="opt-group"><div class="opt-label"><span>Dusche</span><span class="hint">Entweder mit moderner Duschwanne (80 × 80 oder 100 × 100 cm) – oder komplett gefliest mit bodengleichem Einstieg</span></div>
            <div class="opt-pills">${optPills("dusche", r.dusche, r, "dusche", "Keine")}</div></div>
          ${r.dusche === "wanne" ? `
          <div class="opt-group"><div class="opt-label"><span>Maß der Duschwanne</span><span class="hint">ohne Aufpreis</span></div>
            <div class="opt-pills">${pills([
              ["80", "80 × 80 cm"],
              ["100", "100 × 100 cm"],
            ], r.duschMass, `data-room="${r.id}" data-field="duschMass"`)}</div></div>
          ` : ""}
          ${r.dusche ? `
          <div class="opt-group"><div class="opt-label"><span>Duscharmatur</span><span class="hint">Fester Standard: Aufputz-Armatur mit Regendusche – jederzeit unkompliziert austauschbar, im Sinne des Kapitalanlegers</span></div>
            <div class="opt-pills">${optPills("duscharmatur", r.duscharmatur, r, "duscharmatur")}</div></div>
          ` : ""}
          <div class="opt-group"><div class="opt-label"><span>Badewanne</span><span class="hint">Zusätzlich zur Dusche – Stahl-Email inkl. Schürze &amp; Wannenarmatur</span></div>
            <div class="opt-pills">${pills([["1", "Badewanne einbauen", euro(PREISE.badewanne.preis), OPT_BILDER.badewanne, PREISE.badewanne.desc, optFoto("badewanne", state.stil)]], r.badewanne ? "1" : null, `data-room="${r.id}" data-field="badewanne"`, "Keine Wanne")}</div></div>
          <div class="opt-group"><div class="opt-label"><span>Badlüfter</span><span class="hint">Abluft für zuverlässigen Feuchteschutz – schützt die neue Sanierung vor Schimmel</span></div>
            <div class="opt-pills">${pills([["1", "Badlüfter einbauen", euro(PREISE.badluefter.preis), OPT_BILDER.badluefter, PREISE.badluefter.desc || "Abluft gegen Feuchte – schützt die neue Sanierung vor Schimmel", optFoto("badluefter", state.stil)]], r.badluefter ? "1" : null, `data-room="${r.id}" data-field="badluefter"`, "Kein Lüfter")}</div></div>
        </div>
        ` : `
        <div class="kat-block">
          <h4 class="kat-title">Boden</h4>
          <div class="opt-group"><div class="opt-label"><span>Bodenbelag</span><span class="hint">Verklebtes Vinyl: wenn nötig, Bodenausgleich mit Nivelliermasse bereits inklusive · Klick-Vinyl günstiger, da ohne Bodenausgleich · alternativ Dielen/Parkett schleifen &amp; ölen (ohne Ausgleich) oder Bodenfliesen, z. B. für Küche und Flur (zzgl. Bodenausgleich ${PREISE.bodenausgleich.preis} €/m²)</span></div>
            <div class="opt-pills">${optPills("boden", r.boden, r, "boden", "Nicht erneuern")}</div></div>
          <div class="opt-group"><div class="opt-label"><span>Fußleisten</span><span class="hint">Laufmeter geschätzt aus dem Raumumfang (für ${r.qm} m²: ca. ${PREISE.fussleisten.lfm(r.qm)} lfm)</span></div>
            <div class="opt-pills">${pills(Object.entries(PREISE.fussleisten.optionen).sort((a, b) => a[1].preis - b[1].preis).map(([k, o]) => [k, o.label, `${o.preis} €/lfm`, OPT_BILDER[`fussleisten.${k}`], o.desc, optFoto(`fussleisten.${k}`, state.stil)]), r.fussleisten, `data-room="${r.id}" data-field="fussleisten"`, "Keine neuen Leisten")}</div></div>
        </div>
        <div class="kat-block">
          <h4 class="kat-title">Wände &amp; Decken</h4>
          <div class="opt-group"><div class="opt-label"><span>Wandbehandlung</span><span class="hint">Preis je m² Wandfläche (geschätzt aus Umfang × Deckenhöhe) · Decke streichen immer enthalten</span></div>
            <div class="opt-pills">${optPills("waende", r.waende, r, "waende", "Nicht behandeln")}</div></div>
        </div>
        `}

        <div class="kat-block">
          <h4 class="kat-title">Heizung</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Heizkörper</span><span class="hint">Frei kombinierbar: vorhandene aufarbeiten &amp; lackieren und/oder neue je Größe – z. B. 1× lackieren + 2× mittel neu</span></div>
            <div class="field-row" style="margin:8px 0 10px; flex-wrap:wrap">
              <div class="field" style="max-width:190px"><label>Lackieren statt tauschen · ${euro(PREISE.heizkoerperLack.preis)}/Stk.</label>${counter(r, "heizLack", r.heizLack)}</div>
              <div class="field" style="max-width:190px"><label>Neu klein (bis 12 m²) · ${euro(PREISE.heizkoerper.optionen.klein.preis + heizZuschlag(r))}/Stk.</label>${counter(r, "heizKlein", r.heizKlein)}</div>
              <div class="field" style="max-width:190px"><label>Neu mittel (bis 20 m²) · ${euro(PREISE.heizkoerper.optionen.mittel.preis + heizZuschlag(r))}/Stk.</label>${counter(r, "heizMittel", r.heizMittel)}</div>
              <div class="field" style="max-width:190px"><label>Neu groß (über 20 m²) · ${euro(PREISE.heizkoerper.optionen.gross.preis + heizZuschlag(r))}/Stk.</label>${counter(r, "heizGross", r.heizGross)}</div>
            </div>
            <p class="hint" style="margin:0 0 10px">Größen-Vorschlag für ${r.qm} m²: ${PREISE.heizkoerper.optionen[heizVorschlag].label.toLowerCase()}</p>
            ${heizNeuGesamt(r) > 0 ? `
            <div class="opt-label"><span>Ausführung der neuen Heizkörper</span></div>
            <div class="opt-pills">${pills([
              ["basic", PREISE.heizkoerper.qualitaet.basic.label, "Neupreis je Größe", OPT_BILDER["heizkoerper.basic"], "Neuer Kompaktheizkörper – der solide Standard-Austausch"],
              ["premium", PREISE.heizkoerper.qualitaet.premium.label, `+ ${PREISE.heizkoerper.qualitaet.premium.zuschlag} €/Stk.`, OPT_BILDER["heizkoerper.premium"], "Planheizkörper mit glatter Front – die Premium-Variante"],
            ], r.heizAusfuehrung, `data-room="${r.id}" data-field="heizAusfuehrung"`)}</div>` : ""}
          </div>
        </div>

        <div class="kat-block">
          <h4 class="kat-title">Fenster</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Fenster (Kunststoff)</span><span class="hint">Typische Größen frei kombinierbar – Preis je nach Größe und Verglasung</span></div>
            <div class="opt-pills">${optPills("fenster", r.fensterArt, r, "fensterArt")}</div>
            <div class="field-row" style="margin:12px 0 10px; flex-wrap:wrap">
              ${Object.entries(FENSTER_FELDER).map(([g, feld]) => `<div class="field" style="max-width:200px"><label>${PREISE.fenster.groessen[g].label} · ${euro(PREISE.fenster.preisFuer(r.fensterArt, g))}/Stk.</label>${counter(r, feld, r[feld])}</div>`).join("")}
            </div>
            <p class="hint" style="margin:10px 0 0">Unser Tipp: Ob 2- oder 3-fach-Verglasung – und welche Voraussetzungen die neuen Fenster sonst noch mitbringen müssen – sollte vorab mit einem Energieberater besprochen werden. Ist keiner vorhanden, ziehen wir gerne unseren eigenen Energieberater hinzu.</p>
          </div>
          ${fensterGesamt(r) > 0 ? `
          <div class="opt-group"><div class="opt-label"><span>Fensterfarbe</span><span class="hint">ohne Aufpreis</span></div>
            <div class="opt-pills">${pills([
              ["weiss", "Weiß"],
              ["anthrazit", "Anthrazit"],
            ], r.fensterFarbe, `data-room="${r.id}" data-field="fensterFarbe"`)}</div></div>
          <div class="opt-group"><div class="opt-label"><span>Fensterbänke innen</span><span class="hint">Je Fenster eine neue Innenfensterbank – neue Fensterbänke immer in Kunststoff</span></div>
            <div class="opt-pills">${optPills("fensterbaenke", r.fensterbank, r, "fensterbank", "Belassen")}</div></div>` : ""}
        </div>

        <div class="kat-block">
          <h4 class="kat-title">Innentüren</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Türen</span></div>
            <div class="field-row" style="margin:8px 0 10px"><div class="field" style="max-width:160px"><label>Anzahl</label>${counter(r, "tuerAnzahl", r.tuerAnzahl)}</div></div>
            <div class="opt-pills">${optPills("tueren", r.tuerArt, r, "tuerArt")}</div>
          </div>
          ${r.tuerAnzahl > 0 ? `
          <div class="opt-group"><div class="opt-label"><span>Türgriffe</span><span class="hint">Je Tür eine neue Drückergarnitur inkl. Rosetten</span></div>
            <div class="opt-pills">${optPills("tuergriffe", r.tuergriff, r, "tuergriff", "Belassen")}</div></div>` : ""}
        </div>

        <div class="kat-block">
          <h4 class="kat-title">Elektrik</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Steckdosen, Schalter &amp; Leitungen</span><span class="hint">Leitungsaustausch: 38 €/m² + 45 € je Steckdose</span></div>
            <div class="field-row" style="margin:8px 0 10px">
              <div class="field" style="max-width:160px"><label>Steckdosen</label>${counter(r, "steckdosen", r.steckdosen)}</div>
              <div class="field" style="max-width:160px"><label>Lichtschalter</label>${counter(r, "schalter", r.schalter)}</div>
            </div>
            <div class="opt-pills">${pills([["1", "Leitungen komplett austauschen"]], r.leitungen ? "1" : null, `data-room="${r.id}" data-field="leitungen"`, "Leitungen belassen")}</div>
          </div>
        </div>

        <div class="kat-block">
          <h4 class="kat-title">Sicherheit</h4>
          <div class="opt-group">
            <div class="opt-label"><span>Rauchmelder</span><span class="hint">Pflicht in Schlaf-, Kinderzimmern &amp; Fluren · ${PREISE.rauchmelder.preis} €/Stück inkl. Montage</span></div>
            <div class="field-row" style="margin:8px 0 0"><div class="field" style="max-width:160px"><label>Anzahl</label>${counter(r, "rauchmelder", r.rauchmelder)}</div></div>
          </div>
        </div>
      </div>
    </div>`;
  }).join("");

  // Raum hinzufügen
  document.getElementById("add-room-bar").innerHTML =
    `<span class="small muted" style="margin-right:6px">Raum hinzufügen:</span>` +
    Object.entries(RAUMTYPEN).map(([k, t]) => `<button class="btn btn-ghost btn-sm" data-add="${k}">+ ${t.label}</button>`).join("");

  // Sicherungskasten
  document.getElementById("sk-preis").textContent = euro(PREISE.elektrik.sicherungskasten.preis);
  document.getElementById("sk-pills").innerHTML = pills([["1", "Ja, erneuern"]], state.sicherungskasten ? "1" : null, `data-sk="1"`, "Nein");

  // Entkernung & Entsorgung (objektweit, €/m² Wohnfläche)
  document.getElementById("ek-preis").textContent = `${PREISE.entkernung.preis} €/m² Wohnfläche – Altbeläge, Altsanitär & Bauschutt raus, inkl. Container & Entsorgung`;
  document.getElementById("ek-pills").innerHTML = pills([["1", "Ja, entkernen & entsorgen", null, OPT_BILDER.entkernung]], state.entkernung ? "1" : null, `data-ek="1"`, "Nein, übernehmen wir selbst");

  // Haustür (einmalig pro Objekt)
  document.getElementById("wt-preis").textContent = `${euro(PREISE.wohnungstuer.preis)} inkl. Demontage, Zarge & Montage`;
  document.getElementById("wt-pills").innerHTML =
    pills([["1", "Ja, neue Haustür einbauen", euro(PREISE.wohnungstuer.preis), OPT_BILDER.wohnungstuer, PREISE.wohnungstuer.desc, optFoto("wohnungstuer", state.stil)]], state.wohnungstuer ? "1" : null, `data-wt="1"`, "Nein, Tür bleibt") +
    (state.wohnungstuer ? `
    <div class="opt-label" style="margin-top:10px"><span>Farbe der Haustür</span><span class="hint">ohne Aufpreis</span></div>
    <div class="opt-pills">${pills([["weiss", "Weiß"], ["anthrazit", "Anthrazit"]], state.wohnungstuerFarbe, `data-wtfarbe="1"`)}</div>` : "");

  // Grundrissänderungen (nichttragende Wände)
  document.getElementById("gr-wand-preis").textContent = `${euro(PREISE.grundriss.wandEntfernen.preis)} je Wand`;
  document.getElementById("gr-db-preis").textContent = `${euro(PREISE.grundriss.durchbruch.preis)} je Öffnung`;
  document.getElementById("gr-wand").value = state.wandEntfernen;
  document.getElementById("gr-durchbruch").value = state.durchbruch;

  bindRoomEvents();
}

function bindRoomEvents() {
  const list = document.getElementById("room-list");

  list.querySelectorAll("[data-toggle]").forEach(h => h.addEventListener("click", () =>
    h.closest(".room-card").classList.toggle("open")));

  list.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", (e) => {
    e.stopPropagation();
    state.rooms = state.rooms.filter(r => r.id !== +b.dataset.remove);
    renderRooms();
  }));

  list.querySelectorAll("select[data-field], input[data-field='qm'], input[data-field='hoehe'], input[data-field='name']").forEach(el => el.addEventListener("change", () => {
    const r = state.rooms.find(x => x.id === +el.dataset.room);
    if (el.dataset.field === "qm") {
      r.qm = Math.max(1, parseFloat(el.value) || 1); // Heizkörper-Größenvorschlag wird beim Rendern neu berechnet
    } else if (el.dataset.field === "hoehe") {
      r.hoehe = Math.min(4.5, Math.max(2, parseFloat(el.value) || 2.5));
    } else if (el.dataset.field === "name") {
      r.name = el.value.trim().slice(0, 40);
    } else if (el.dataset.field === "typ") {
      const neu = newRoom(el.value, r.qm);
      neu.id = r.id;
      neu.hoehe = r.hoehe;
      neu.name = r.name;
      Object.assign(r, neu);
    }
    renderRooms();
  }));

  // Options-Pills
  list.querySelectorAll(".opt-pill[data-room]").forEach(p => p.addEventListener("click", () => {
    const r = state.rooms.find(x => x.id === +p.dataset.room);
    const f = p.dataset.field, v = p.dataset.val;
    if (f === "nassSanieren" || f === "leitungen" || f === "badluefter" || f === "badewanne") r[f] = v === "1";
    else r[f] = v === "" ? null : v;
    /* Wird das Fliesenpaket aktiviert, Vorauswahl für Wandfliesen & Fugen sicherstellen */
    if (f === "nassSanieren" && r.nassSanieren) { r.nasswandArt = r.nasswandArt || "matt"; r.fugenfarbe = r.fugenfarbe || "weiss"; }
    /* Wird eine Dusche gewählt, braucht sie auch eine Armatur-Vorauswahl (Stil-Default) */
    if (f === "dusche" && r.dusche && !r.duscharmatur) r.duscharmatur = STILE[state.stil].defaults.duscharmatur;
    /* Duschwanne braucht ein Maß (Vorauswahl 80 × 80) */
    if (f === "dusche" && r.dusche === "wanne" && !r.duschMass) r.duschMass = "80";
    renderRooms();
  }));

  // Zähler
  list.querySelectorAll(".counter[data-room]").forEach(c => {
    const r = () => state.rooms.find(x => x.id === +c.dataset.room);
    const f = c.dataset.field;
    const input = c.querySelector("input");
    c.querySelectorAll("[data-delta]").forEach(b => b.addEventListener("click", () => {
      r()[f] = Math.max(0, (r()[f] || 0) + (+b.dataset.delta));
      renderRooms();
    }));
    input.addEventListener("change", () => { r()[f] = Math.max(0, parseInt(input.value) || 0); renderRooms(); });
  });

  document.querySelectorAll("#add-room-bar [data-add]").forEach(b => b.addEventListener("click", () => {
    state.rooms.push(newRoom(b.dataset.add));
    renderRooms();
    const card = document.querySelector(`.room-card[data-room="${roomIdSeq - 1}"]`);
    if (card) card.classList.add("open");
  }));

  document.querySelectorAll("#sk-pills .opt-pill").forEach(p => p.addEventListener("click", () => {
    state.sicherungskasten = p.dataset.val === "1";
    renderRooms();
  }));

  document.querySelectorAll("#ek-pills .opt-pill").forEach(p => p.addEventListener("click", () => {
    state.entkernung = p.dataset.val === "1";
    renderRooms();
  }));

  document.querySelectorAll("#wt-pills .opt-pill").forEach(p => p.addEventListener("click", () => {
    if (p.dataset.wtfarbe) state.wohnungstuerFarbe = p.dataset.val;
    else state.wohnungstuer = p.dataset.val === "1";
    renderRooms();
  }));
}

/* Grundriss-Zähler (statische Inputs, daher nur einmal binden) */
(function initGrundriss() {
  const wand = document.getElementById("gr-wand");
  const db = document.getElementById("gr-durchbruch");
  wand.addEventListener("change", () => { state.wandEntfernen = Math.max(0, parseInt(wand.value) || 0); });
  db.addEventListener("change", () => { state.durchbruch = Math.max(0, parseInt(db.value) || 0); });
})();
document.getElementById("to-step-3").addEventListener("click", () => {
  if (state.rooms.length === 0) { alert("Bitte legen Sie mindestens einen Raum an."); return; }
  gotoStep(3);
});

/* ---------------- Schritt 3: Außenbereich ---------------- */
(function initAussen() {
  const toggle = document.getElementById("aussen-toggle");
  const render = () => {
    toggle.innerHTML = pills([["1", "Ja, Außenbereich instand setzen"]], state.aussen.aktiv ? "1" : null, `data-at="1"`, "Kein Außenbereich");
    document.getElementById("aussen-detail").style.display = state.aussen.aktiv ? "block" : "none";
    document.getElementById("aussen-stufe").innerHTML = pills(
      Object.entries(PREISE.aussen.optionen).map(([k, o]) => [k, o.label, `${o.preis} €/m²`]),
      state.aussen.stufe, `data-as="1"`);
    toggle.querySelectorAll(".opt-pill").forEach(p => p.addEventListener("click", () => {
      state.aussen.aktiv = p.dataset.val === "1"; render();
    }));
    document.querySelectorAll("#aussen-stufe .opt-pill").forEach(p => p.addEventListener("click", () => {
      state.aussen.stufe = p.dataset.val; render();
    }));
  };
  render();
  document.getElementById("aussen-qm").addEventListener("change", (e) => {
    state.aussen.qm = Math.max(0, parseFloat(e.target.value) || 0);
  });

  /* Foto-Upload mit Demo-Zustandseinschätzung */
  const drop = document.getElementById("foto-drop");
  const input = document.getElementById("foto-file");
  drop.addEventListener("click", () => input.click());
  ["dragover", "dragleave", "drop"].forEach(ev => drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.toggle("drag", ev === "dragover");
    if (ev === "drop") handleFotos(e.dataTransfer.files);
  }));
  input.addEventListener("change", () => handleFotos(input.files));

  let aussenFotoFiles = [];
  async function handleFotos(files) {
    [...files].forEach(f => { state.aussen.fotos.push(f.name); aussenFotoFiles.push(f); });
    document.getElementById("foto-preview").innerHTML =
      state.aussen.fotos.map(n => `<div class="thumb">📷 ${n}</div>`).join("");

    /* Echte KI-Bewertung über das Backend (js/config.js); Fallback: Demo */
    const base = (window.FIXWERK_API_BASE || "").replace(/\/$/, "");
    const box = document.getElementById("foto-assessment");
    if (base) {
      box.innerHTML = `<div class="notice-success" style="margin-top:14px"><strong>Einschätzung des Assistenten:</strong> Fotos werden ausgewertet …</div>`;
      try {
        const fd = new FormData();
        aussenFotoFiles.slice(0, 8).forEach(f => fd.append("fotos", f));
        const res = await fetch(`${base}/api/aussen-analyse`, { method: "POST", body: fd });
        if (!res.ok) throw new Error(`Backend-Fehler ${res.status}`);
        const out = await res.json();
        const o = PREISE.aussen.optionen[out.stufe] ? out.stufe : "mittel";
        state.aussen.stufe = o;
        box.innerHTML = `
          <div class="notice-success" style="margin-top:14px">
            <strong>Einschätzung des Assistenten${out.quelle === "ki" ? "" : " (Demo)"}:</strong> ${out.einschaetzung}
            Vorgeschlagene Stufe: <strong>„${PREISE.aussen.optionen[o].label}“</strong>.
            Bitte prüfen Sie die vorgeschlagene Stufe und geben Sie die ungefähre Fläche an.
          </div>`;
        render();
        return;
      } catch (e) {
        console.warn("Foto-KI nicht erreichbar, nutze Demo-Einschätzung:", e);
      }
    }
    /* DEMO-Fallback: simulierte Bewertung, schlägt die mittlere Stufe vor. */
    const vorschlag = "mittel";
    state.aussen.stufe = state.aussen.stufe || vorschlag;
    box.innerHTML = `
      <div class="notice-success" style="margin-top:14px">
        <strong>Einschätzung des Assistenten (Demo):</strong> Auf Basis der Fotos wirkt der Außenbereich
        <strong>sichtbar ungepflegt, aber ohne schwere Schäden</strong> – wir empfehlen die Stufe
        „Mittlere Instandsetzung“ (Rasen erneuern, Bewuchs entfernen, Wege säubern).
        Es geht dabei um eine einfache, saubere Grundinstandsetzung – keine Gartengestaltung.
        Bitte prüfen Sie die vorgeschlagene Stufe und geben Sie die ungefähre Fläche an.
      </div>`;
    render();
  }
})();
document.getElementById("to-step-4").addEventListener("click", () => {
  if (state.aussen.aktiv && (!state.aussen.stufe || !state.aussen.qm)) {
    alert("Bitte geben Sie für den Außenbereich Fläche und Umfang an – oder wählen Sie „Kein Außenbereich“.");
    return;
  }
  gotoStep(4);
});

/* ---------------- Schritt 4: Kontakt-Schranke + Ergebnis ---------------- */
/* Der Gesamtpreis wird erst angezeigt, nachdem Kontaktdaten eingegeben wurden.
   Der Kostenvoranschlag geht dann innerhalb weniger Minuten per E-Mail raus
   (Demo: Versand wird bei Inbetriebnahme angebunden). */
document.getElementById("kontakt-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.kontakt = {
    name: document.getElementById("kg-name").value.trim(),
    firma: document.getElementById("kg-firma").value.trim(),
    email: document.getElementById("kg-email").value.trim(),
    tel: document.getElementById("kg-tel").value.trim(),
  };
  /* Anfrage-Modal mit denselben Daten vorbefüllen */
  document.getElementById("af-name").value = state.kontakt.name;
  document.getElementById("af-firma").value = state.kontakt.firma;
  document.getElementById("af-email").value = state.kontakt.email;
  document.getElementById("af-tel").value = state.kontakt.tel;
  renderResult();
});

/* ---------------- Spar-Empfehlungen (Nachjustieren) ----------------
   Basierend auf unserer Erfahrung: Wo lässt sich am meisten sparen,
   ohne dass bei der Vermietung Rendite verloren geht?
   Jeder Tipp kennt seine Ersparnis und kann per Klick übernommen werden. */
let sparTipps = [];
function calcSparTipps() {
  const P = PREISE, tipps = [];
  state.rooms.forEach(r => {
    if (r.wc === "wand") tipps.push({
      ersparnis: P.wc.optionen.wand.preis - P.wc.optionen.stand.preis,
      titel: `Stand-WC statt wandhängendem WC – ${roomLabel(r)}`,
      grund: "Ein Stand-WC ist schnell gesetzt. Das wandhängende WC braucht ein Vorwandelement und deutlich mehr Arbeitszeit – auf die erzielbare Miete wirkt sich der Unterschied aus unserer Erfahrung nicht aus.",
      apply: () => { r.wc = "stand"; },
    });
    if (r.dusche === "gefliest") tipps.push({
      ersparnis: P.dusche.optionen.gefliest.preis - P.dusche.optionen.wanne.preis,
      titel: `Dusche mit moderner Duschwanne statt komplett gefliest – ${roomLabel(r)}`,
      grund: "Die komplett geflieste, bodengleiche Dusche erfordert einen aufwendigen Bodenaufbau mit Abdichtung. Für die normale Vermietung reicht die moderne Duschwanne (80 × 80 oder 100 × 100 cm) völlig aus.",
      apply: () => { r.dusche = "wanne"; r.duschMass = r.duschMass || "80"; },
    });
    if (fensterGesamt(r) > 0 && r.fensterArt === "dreifach") tipps.push({
      ersparnis: Object.entries(FENSTER_FELDER).reduce((a, [g, feld]) => a + (r[feld] || 0) * (P.fenster.preisFuer("dreifach", g) - P.fenster.preisFuer("zweifach", g)), 0),
      titel: `2-fach- statt 3-fach-Verglasung – ${roomLabel(r)}`,
      grund: "2-fach-Verglasung erfüllt in der Bestandssanierung meist alle Anforderungen. Die Mehrkosten der 3-fach-Verglasung holen Sie über die Miete selten wieder herein.",
      apply: () => { r.fensterArt = "zweifach"; },
    });
    if (r.tuerAnzahl > 0 && r.tuerArt !== "lack") tipps.push({
      ersparnis: r.tuerAnzahl * (P.tueren.optionen[r.tuerArt].preis - P.tueren.optionen.lack.preis),
      titel: `Türen aufarbeiten & lackieren statt austauschen – ${roomLabel(r)}`,
      grund: "Sind die vorhandenen Türblätter und Zargen intakt, wirkt eine frisch lackierte Tür wie neu – für einen Bruchteil der Kosten. Kein Renditeverlust bei der Vermietung.",
      apply: () => { r.tuerArt = "lack"; },
    });
    if (heizNeuGesamt(r) > 0) {
      const zuschlag = heizZuschlag(r);
      tipps.push({
        ersparnis: [["klein", r.heizKlein], ["mittel", r.heizMittel], ["gross", r.heizGross]].reduce((a, [g, n]) => a + (n || 0) * (P.heizkoerper.optionen[g].preis + zuschlag - P.heizkoerperLack.preis), 0),
        titel: `Heizkörper lackieren statt tauschen – ${roomLabel(r)}`,
        grund: "Funktionierende Heizkörper müssen nicht raus. Aufarbeiten und lackieren sieht gepflegt aus und spart den kompletten Neupreis – Mieter zahlen für neue Heizkörper keine höhere Miete.",
        apply: () => { r.heizLack += heizNeuGesamt(r); r.heizKlein = 0; r.heizMittel = 0; r.heizGross = 0; },
      });
      if (r.heizAusfuehrung === "premium") tipps.push({
        ersparnis: heizNeuGesamt(r) * P.heizkoerper.qualitaet.premium.zuschlag,
        titel: `Basic- statt Premium-Heizkörper – ${roomLabel(r)}`,
        grund: "Der Kompaktheizkörper (Basic) heizt genauso gut wie der Planheizkörper – der Aufpreis ist reine Optik ohne Mietwirkung.",
        apply: () => { if (r.heizAusfuehrung === "premium") r.heizAusfuehrung = "basic"; },
      });
    }
    if (r.waende && r.waende !== "streichen" && !RAUMTYPEN[r.typ].nass) {
      const wand = P.nasswand.wandFaktor(r.qm, r.hoehe);
      tipps.push({
        ersparnis: Math.round(wand * (P.waende.optionen[r.waende].preis - P.waende.optionen.streichen.preis)),
        titel: `Wände nur streichen statt „${P.waende.optionen[r.waende].label}“ – ${roomLabel(r)}`,
        grund: "Glatt gestrichene weiße Wände (Q2) sind der Vermietungsstandard. Tapezieren oder Verputzen kostet je m² deutlich mehr, ohne die Miete zu erhöhen.",
        apply: () => { r.waende = "streichen"; },
      });
    }
    if (r.fussleisten === "holz" && !RAUMTYPEN[r.typ].nass) tipps.push({
      ersparnis: PREISE.fussleisten.lfm(r.qm) * (P.fussleisten.optionen.holz.preis - P.fussleisten.optionen.kunststoff.preis),
      titel: `Kunststoff- statt Holz-Fußleisten – ${roomLabel(r)}`,
      grund: "Weiße Kunststoffleisten sehen montiert fast identisch aus, sind unempfindlicher und günstiger je Laufmeter – Mieter bemerken den Unterschied nicht.",
      apply: () => { r.fussleisten = "kunststoff"; },
    });
    if (r.tuerAnzahl > 0 && r.tuergriff === "glanz") tipps.push({
      ersparnis: r.tuerAnzahl * (P.tuergriffe.optionen.glanz.preis - P.tuergriffe.optionen.matt.preis),
      titel: `Matte statt Hochglanz-Türgriffe – ${roomLabel(r)}`,
      grund: "Gebürsteter Edelstahl ist unempfindlicher gegen Fingerabdrücke und günstiger – auf die Miete hat die Griffoptik keinen Einfluss.",
      apply: () => { r.tuergriff = "matt"; },
    });
    if (r.leitungen) tipps.push({
      ersparnis: Math.round(r.qm * P.elektrik.leitungenQm.preis + r.steckdosen * P.elektrik.leitungenSteckdose.preis),
      titel: `Leitungen belassen – ${roomLabel(r)}`,
      grund: "Nur sinnvoll, wenn die Bestandsleitungen geprüft und in Ordnung sind. Dann ist der Leitungsaustausch der größte vermeidbare Einzelposten in der Elektrik.",
      apply: () => { r.leitungen = false; },
    });
  });
  if (state.entkernung) {
    const qmGesamt = state.rooms.reduce((a, r) => a + r.qm, 0);
    tipps.push({
      ersparnis: Math.round(qmGesamt * PREISE.entkernung.preis),
      titel: "Entkernung in Eigenleistung",
      grund: "Altbeläge und Bauschutt selbst zu entfernen ist die klassische Eigenleistung für Kapitalanleger – hier braucht es keine Fachfirma, nur Zeit und einen Container.",
      apply: () => { state.entkernung = false; },
    });
  }
  return tipps.filter(t => t.ersparnis >= 50).sort((a, b) => b.ersparnis - a.ersparnis);
}

function renderResult() {
  const gate = document.getElementById("kontakt-gate");
  const final = document.getElementById("result-final");
  if (!state.kontakt) { gate.style.display = "block"; final.style.display = "none"; return; }
  gate.style.display = "none";
  final.style.display = "block";
  const { rooms, extra, katSum, total } = calcAll();
  const qmGesamt = state.rooms.reduce((a, r) => a + r.qm, 0);
  const m3Gesamt = Math.round(state.rooms.reduce((a, r) => a + r.qm * r.hoehe, 0) * 10) / 10;
  document.getElementById("print-date").textContent = new Date().toLocaleDateString("de-DE");

  document.getElementById("result-area").innerHTML = `
    <div class="email-promise no-print" style="margin-bottom:22px">Danke, ${state.kontakt.name}! Ihr Kostenvoranschlag ist unterwegs – Sie erhalten ihn innerhalb weniger Minuten per E-Mail an ${state.kontakt.email}.<span class="sub">Hinweis: In dieser Demo-Version wird noch keine E-Mail versendet – der Versand wird bei der Inbetriebnahme angebunden. Sie können den Kostenvoranschlag unten auch direkt als PDF herunterladen.</span></div>
    <div class="result-summary">
      <div>
        <div class="small" style="color:#a5a9b1">Geschätzte Sanierungskosten · ${state.rooms.length} Räume · ${qmGesamt} m² · ${String(m3Gesamt).replace(".", ",")} m³ umbauter Raum · Stillinie Nordisch Hell</div>
        <div class="total">${euro(total)} <small>unverbindliche Schätzung – Komplettpreise inkl. Arbeitszeit &amp; Material</small></div>
      </div>
      <div style="text-align:right"><div class="small" style="color:#a5a9b1">entspricht ca.</div><div style="font-size:1.3rem;font-weight:700">${qmGesamt ? euro(total / qmGesamt) : "–"} / m²</div></div>
    </div>

    <div class="result-table-wrap">
      <h3>Kosten je Raum</h3>
      ${rooms.map(({ room, pos, sum }) => `
        <details class="room-detail" open>
          <summary><span>${roomLabel(room)} (${room.qm} m² · Deckenhöhe ${String(room.hoehe).replace(".", ",")} m)</span><span>${euro(sum)}</span></summary>
          <div class="rd-body">
            <div class="rd-line"><span class="muted">Umbauter Raum: ca. ${String(Math.round(room.qm * room.hoehe * 10) / 10).replace(".", ",")} m³</span><span></span></div>
            ${pos.map(p => `<div class="rd-line"><span>${p.kat}: ${p.label}</span><span>${euro(p.sum)}</span></div>`).join("") || '<div class="rd-line"><span class="muted">Keine Leistungen gewählt</span><span></span></div>'}</div>
        </details>`).join("")}
      ${extra.length ? `
        <details class="room-detail" open>
          <summary><span>Objektweite Leistungen</span><span>${euro(extra.reduce((a, p) => a + p.sum, 0))}</span></summary>
          <div class="rd-body">${extra.map(p => `<div class="rd-line"><span>${p.kat}: ${p.label}</span><span>${euro(p.sum)}</span></div>`).join("")}</div>
        </details>` : ""}

      <h3>Kosten je Kategorie</h3>
      <table class="price-table">
        <thead><tr><th>Kategorie</th><th style="text-align:right">Summe</th></tr></thead>
        <tbody>
          ${Object.entries(katSum).map(([k, s]) => `<tr><td>${k}</td><td class="price" style="text-align:right">${euro(s)}</td></tr>`).join("")}
          <tr><td style="font-weight:800">Gesamtsumme</td><td class="price" style="text-align:right;font-weight:800">${euro(total)}</td></tr>
        </tbody>
      </table>
    </div>

    ${(sparTipps = calcSparTipps()).length ? `
    <div class="spar-block no-print">
      <h3>Kostenvoranschlag zu hoch? Hier lässt sich am meisten sparen.</h3>
      <p class="muted small" style="margin-bottom:14px">Empfehlungen auf Basis unserer Erfahrung: Diese Positionen kosten viel Geld, bringen bei der Vermietung aber <strong>keine zusätzliche Rendite</strong>. Mit einem Klick übernehmen Sie die günstigere Variante – die Kalkulation wird sofort neu berechnet. Über „Angaben ändern“ können Sie außerdem jederzeit zurück und Vergessenes ergänzen.</p>
      ${sparTipps.map((t, i) => `
        <div class="spar-tipp">
          <div class="spar-info">
            <strong>${t.titel}</strong>
            <p class="small muted">${t.grund}</p>
          </div>
          <div class="spar-action">
            <span class="spar-betrag">− ${euro(t.ersparnis)}</span>
            <button class="btn btn-outline btn-sm" data-spar="${i}">Übernehmen</button>
          </div>
        </div>`).join("")}
      <p class="small muted" style="margin-top:12px">Mögliche Gesamtersparnis, wenn Sie alle Empfehlungen übernehmen: <strong>${euro(sparTipps.reduce((a, t) => a + t.ersparnis, 0))}</strong> <button class="btn btn-ghost btn-sm" data-spar="alle">Alle übernehmen</button></p>
    </div>` : `
    <div class="spar-block no-print">
      <h3>Schlanker geht es kaum.</h3>
      <p class="muted small">Ihre Kalkulation nutzt bereits durchgehend die wirtschaftlichsten Optionen – hier gibt es aus unserer Erfahrung kein nennenswertes Sparpotenzial mehr ohne Qualitätsverlust.</p>
    </div>`}`;

  /* Spar-Tipps: Klick übernimmt die günstigere Option und rechnet neu */
  document.querySelectorAll("[data-spar]").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.spar === "alle") sparTipps.forEach(t => t.apply());
    else sparTipps[+b.dataset.spar].apply();
    renderResult();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));
}

/* PDF: Druckdialog mit Druck-Stylesheet (Nutzer wählt „Als PDF sichern“) */
document.getElementById("btn-pdf").addEventListener("click", () => window.print());

/* Anfrage-Modal */
const modal = document.getElementById("modal-anfrage");
document.getElementById("btn-anfrage").addEventListener("click", () => modal.classList.add("visible"));
document.getElementById("modal-close").addEventListener("click", () => modal.classList.remove("visible"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("visible"); });
/* Baustellenfotos: Pflicht bei jeder Anfrage (mind. 2), damit wir vorab einen
   Eindruck der Baustelle bekommen. Demo: Dateien bleiben lokal im Browser –
   der Upload wird zusammen mit dem E-Mail-Versand bei Inbetriebnahme angebunden. */
const MIN_FOTOS = 2;
let anfrageFotos = [];
const fotoInput = document.getElementById("af-fotos");
const fotoPreview = document.getElementById("af-foto-preview");

function renderFotoPreview() {
  fotoPreview.innerHTML = anfrageFotos.map((f, i) => `
    <div class="foto-thumb"><img src="${f.url}" alt="Baustellenfoto ${i + 1}">
    <button type="button" data-foto-del="${i}" title="Foto entfernen">×</button></div>`).join("");
  fotoPreview.querySelectorAll("[data-foto-del]").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.fotoDel;
    URL.revokeObjectURL(anfrageFotos[i].url);
    anfrageFotos.splice(i, 1);
    renderFotoPreview();
  }));
}

fotoInput.addEventListener("change", () => {
  Array.from(fotoInput.files).forEach(file => {
    if (!file.type.startsWith("image/")) return;
    anfrageFotos.push({ file, url: URL.createObjectURL(file) });
  });
  fotoInput.value = ""; /* erlaubt mehrfaches Hinzufügen in mehreren Schritten */
  renderFotoPreview();
});

document.getElementById("anfrage-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (anfrageFotos.length < MIN_FOTOS) {
    alert(`Bitte laden Sie mindestens ${MIN_FOTOS} Fotos der Baustelle hoch – so können wir uns vorab einen Eindruck verschaffen. Handyfotos reichen völlig.`);
    return;
  }
  modal.classList.remove("visible");
  document.getElementById("anfrage-ok").innerHTML = `
    <div class="notice-success no-print">Vielen Dank, <strong>${document.getElementById("af-name").value}</strong>!
    Ihre Kalkulation über ${euro(calcAll().total)} wurde als Anfrage vorgemerkt – inklusive ${anfrageFotos.length} Baustellenfotos. Wir melden uns innerhalb eines Werktags unter ${document.getElementById("af-email").value}.<br>
    <span class="small muted">Hinweis: In dieser Demo-Version werden E-Mail und Fotos noch nicht übertragen – der Versand wird bei der Inbetriebnahme angebunden.</span></div>`;
});

/* ============================================================
   WEG B – Grundriss-Upload mit KI-Assistent (DEMO-SIMULATION)
   ============================================================
   >>> ANSCHLUSS-STELLE FÜR DIE ECHTE KI <<<
   Für die Live-Version wird analyzeFloorplan() durch einen Aufruf an ein
   kleines Backend ersetzt (z. B. /api/analyze), das den Grundriss + die
   Beschreibung an die Claude-API übergibt und ein JSON mit erkannten
   Räumen/Flächen sowie offenen Rückfragen zurückliefert. Die Regeln:
   - NIEMALS raten oder stillschweigend Standardoptionen unterstellen.
   - Für jede fehlende Pflichtangabe eine gezielte Rückfrage stellen.
   - Erst rechnen, wenn alle Räume vollständig belegt sind.
   Der komplette Rückfragen-Dialogfluss unten bleibt dabei unverändert –
   nur die Quelle der erkannten Räume/Fragen wechselt von Demo zu echt.
   ============================================================ */

function analyzeFloorplan(fileName, beschreibung) {
  /* DEMO: simulierte Grundriss-Erkennung einer typischen 3-Zimmer-Wohnung.
     Live: hier stattdessen fetch("/api/analyze", { body: FormData }) */
  const erkannt = [
    { typ: "wohnzimmer", qm: 21.5 },
    { typ: "schlafzimmer", qm: 14 },
    { typ: "kinderzimmer", qm: 11 },
    { typ: "kueche", qm: 9.5 },
    { typ: "bad", qm: 5.5 },
    { typ: "flur", qm: 6 },
  ];

  /* Leichtgewichtige Auswertung der Freitext-Beschreibung */
  const t = (beschreibung || "").toLowerCase();
  /* Deckenhöhe aus Beschreibung lesen, z. B. "Deckenhöhe 2,60 m" oder "2,60 m hoch" */
  const hm = t.match(/deckenh[öo]he[^\d]{0,15}(\d[.,]\d{1,2})/) || t.match(/(\d[.,]\d{1,2})\s*m\s*(?:deckenh[öo]he|raumh[öo]he|hoch)/);
  const hints = {
    hoehe: hm ? parseFloat(hm[1].replace(",", ".")) : null,
    bodenGlobal: t.includes("vinyl")
      ? (t.includes("klick") || t.includes("trittschall") ? "vinylklick" : "vinyl")
      : null,
    duschBodengleich: t.includes("bodengleich") || t.includes("niedriger einstieg") || t.includes("ebenerdig") || (t.includes("gefliest") && t.includes("dusch")),
    duschWanne: t.includes("duschwanne") || t.includes("duschtasse"),
    fenster3: t.includes("3-fach") || t.includes("dreifach"),
    fenster2: t.includes("2-fach") || t.includes("zweifach"),
    fensterAnthrazit: t.includes("anthrazit"),
    leitungen: t.includes("leitung"),
    elektrikKomplett: t.includes("elektrik komplett") || t.includes("komplett inkl"),
    wcWand: t.includes("wandhängend") || t.includes("wandhaengend"),
    wcStand: t.includes("stand-wc") || t.includes("stand wc"),
    waende: t.includes("verputz") ? "verputzen"
      : t.includes("vlies") ? "vlies"
      : t.includes("raufaser") ? "raufaser"
      : (t.includes("streichen") || t.includes("weiß streichen")) ? "streichen" : null,
    heizLack: /heizk[öo]rper[^.;,]*lackier|lackier[^.;,]*heizk[öo]rper/.test(t),
    tuerLack: /t[üu]r(en)?[^.;,]*lackier|lackier[^.;,]*t[üu]r/.test(t),
    entkernung: t.includes("entkern") || t.includes("entrümpel") || t.includes("entruempel"),
  };
  return { erkannt, hints };
}

/* ---- Chat-Grundgerüst ---- */
const chatBody = document.getElementById("chat-body");
const chatInputRow = document.getElementById("chat-input-row");
const chatInput = document.getElementById("chat-input");
let currentQuestion = null;
let questionQueue = [];
let wegBData = null;

function addMsg(who, html, options) {
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.innerHTML = html;
  if (options && options.length) {
    const wrap = document.createElement("div");
    wrap.className = "msg-options";
    options.forEach(o => {
      const b = document.createElement("button");
      b.className = "opt-pill";
      b.textContent = o.label;
      b.addEventListener("click", () => answerQuestion(o.value, o.label));
      wrap.appendChild(b);
    });
    div.appendChild(wrap);
  }
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
  return div;
}
function addTyping() {
  const d = addMsg("ai", '<span class="typing"><i></i><i></i><i></i></span>');
  return () => d.remove();
}
function aiSay(html, options, delay = 700) {
  return new Promise(res => {
    const stop = addTyping();
    setTimeout(() => { stop(); addMsg("ai", html, options); res(); }, delay);
  });
}

/* ---- Upload-Zone Grundriss ---- */
(function initPlanUpload() {
  const drop = document.getElementById("plan-drop");
  const input = document.getElementById("plan-file");
  let planFile = null;
  drop.addEventListener("click", () => input.click());
  ["dragover", "dragleave", "drop"].forEach(ev => drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.toggle("drag", ev === "dragover");
    if (ev === "drop" && e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  }));
  input.addEventListener("change", () => input.files.length && setFile(input.files[0]));
  function setFile(f) {
    planFile = f;
    document.getElementById("plan-preview").innerHTML = `<div class="thumb">▤ ${f.name}</div>`;
  }

  document.getElementById("start-analyse").addEventListener("click", async () => {
    if (!planFile) { alert("Bitte laden Sie zuerst einen Grundriss hoch (Bild oder PDF)."); return; }
    document.getElementById("start-analyse").style.display = "none";
    document.getElementById("ai-chat").style.display = "flex";
    startChat(planFile, document.getElementById("plan-desc").value);
  });
})();

/* ---- Backend-Anbindung: echte Grundriss-Analyse (Claude API) ----
   Basis-URL steht in js/config.js (FIXWERK_API_BASE). Ist sie leer oder
   das Backend nicht erreichbar, greift die Demo-Simulation unten. */
async function analyzeFloorplanRemote(file, beschreibung) {
  const base = (window.FIXWERK_API_BASE || "").replace(/\/$/, "");
  if (!base) return null;
  const fd = new FormData();
  fd.append("grundriss", file);
  fd.append("beschreibung", beschreibung || "");
  const res = await fetch(`${base}/api/analyze`, { method: "POST", body: fd });
  if (!res.ok) throw new Error(`Backend-Fehler ${res.status}`);
  return res.json();
}

/* ---- Dialog-Logik mit Rückfragen ---- */
async function startChat(planFile, beschreibung) {
  const fileName = planFile.name;
  /* 1. Versuch: echtes Backend (KI). 2. Fallback: Demo-Simulation. */
  let erkannt = null, remoteHoehe = null, quelle = "demo", remoteHinweis = "";
  try {
    const stopTyping = addTyping();
    const remote = await analyzeFloorplanRemote(planFile, beschreibung).finally(stopTyping);
    if (remote && Array.isArray(remote.erkannt) && remote.erkannt.length) {
      erkannt = remote.erkannt.filter(r => RAUMTYPEN[r.typ] && r.qm > 0);
      remoteHoehe = remote.hoehe || null;
      quelle = remote.quelle === "ki" ? "ki" : "demo";
      remoteHinweis = remote.hinweis || "";
    } else if (remote && remote.quelle === "ki") {
      /* KI hat geantwortet, aber keine Räume erkannt (z. B. kein Grundriss) */
      await aiSay(`Auf der Datei <strong>${fileName}</strong> konnte ich leider keinen Grundriss mit Räumen erkennen.${remote.hinweis ? `<br><em>${remote.hinweis}</em>` : ""}<br><br>Bitte laden Sie einen besser lesbaren Grundriss hoch (Foto oder PDF) – oder nutzen Sie oben <strong>Weg A (manuelle Eingabe)</strong>.`, null, 1200);
      document.getElementById("start-analyse").style.display = "";
      return;
    }
  } catch (e) {
    console.warn("KI-Backend nicht erreichbar, nutze Demo-Simulation:", e);
  }

  /* Hinweise aus der Freitext-Beschreibung werden immer lokal ausgewertet */
  const demo = analyzeFloorplan(fileName, beschreibung);
  const hints = demo.hints;
  if (!erkannt) erkannt = demo.erkannt;
  if (remoteHoehe && !hints.hoehe) hints.hoehe = remoteHoehe;
  /* Hat die KI Fenster/Türen je Raum mitgeliefert? Dann entfallen die Pauschal-Rückfragen dazu. */
  const fSumme = (r) => (r.fensterKlein ?? 0) + (r.fensterMittel ?? 0) + (r.fensterGross ?? 0) + (r.fensterBodentief ?? 0);
  const fErkannt = (r) => [r.fensterKlein, r.fensterMittel, r.fensterGross, r.fensterBodentief].some(v => v != null);
  const kiFenster = quelle === "ki" && erkannt.some(r => fErkannt(r) && fSumme(r) > 0);
  const kiTueren = quelle === "ki" && erkannt.some(r => r.tueren != null);
  wegBData = { erkannt, hints, antworten: {}, kiFenster, kiTueren };

  await aiSay(quelle === "ki"
    ? `Ich habe Ihren Grundriss <strong>${fileName}</strong> mit KI-Unterstützung analysiert – bei mehrseitigen PDFs Seite für Seite, Geschoss für Geschoss.${remoteHinweis ? ` <em>(${remoteHinweis})</em>` : ""}`
    : `Ich habe Ihren Grundriss <strong>${fileName}</strong> analysiert. <em>(Hinweis: In dieser Vorschau-Version ist die Grundriss-Erkennung simuliert – der Ablauf inklusive aller Rückfragen entspricht der späteren Live-Version.)</em>`, null, 1400);
  await aiSay(`Erkannt habe ich <strong>${erkannt.length} Räume</strong>:<br>` +
    erkannt.map(r => {
      const zusatz = [];
      if (fErkannt(r)) zusatz.push(`${fSumme(r)} Fenster`);
      if (r.tueren != null) zusatz.push(`${r.tueren} Tür${r.tueren === 1 ? "" : "en"}`);
      return `• ${r.etage ? `<strong>${r.etage}</strong> · ` : ""}${RAUMTYPEN[r.typ].label}${r.name && r.name.toLowerCase() !== RAUMTYPEN[r.typ].label.toLowerCase() ? ` („${r.name}")` : ""} – ca. ${r.qm} m²${zusatz.length ? ` · ${zusatz.join(", ")}` : ""}`;
    }).join("<br>") +
    `<br><br>Ihre Beschreibung habe ich damit abgeglichen. Bevor ich eine Summe berechne, kläre ich alle offenen Punkte – ich unterstelle grundsätzlich keine Standardoptionen, ohne nachzufragen.`, null, 1600);

  buildQuestionQueue();
  nextQuestion();
}

function buildQuestionQueue() {
  const { erkannt, hints } = wegBData;
  const A = wegBData.antworten;
  questionQueue = [];
  const q = (id, text, options, allowText, wenn) => questionQueue.push({ id, text, options, allowText, wenn });

  /* Regel 2: Deckenhöhe – aus Grundriss meist nicht ablesbar; ohne Angabe wird nachgefragt */
  if (hints.hoehe && hints.hoehe >= 2 && hints.hoehe <= 4.5) A.hoehe = String(hints.hoehe);
  else q("hoehe",
    `Aus dem Grundriss ist die <strong>Deckenhöhe</strong> nicht ablesbar, und in Ihrer Beschreibung habe ich keine Angabe gefunden. Wie hoch sind die Räume? (Wichtig für Wandfliesen und die Berechnung des umbauten Raums – Sie können unten auch einen genauen Wert eintippen, z. B. 2,55)`,
    [
      { label: "2,40 m", value: "2.4" },
      { label: "2,50 m", value: "2.5" },
      { label: "2,60 m", value: "2.6" },
    ], true);

  /* Regel 1+3: Bodenwahl je Wohnraum, falls nicht aus Beschreibung ableitbar */
  erkannt.filter(r => !RAUMTYPEN[r.typ].nass).forEach(r => {
    let vorbelegt = null;
    if (hints.bodenGlobal) vorbelegt = hints.bodenGlobal;
    if (vorbelegt) { A[`boden_${r.typ}`] = vorbelegt; return; }
    q(`boden_${r.typ}`,
      `Zum <strong>${RAUMTYPEN[r.typ].label}</strong> (ca. ${r.qm} m²) fehlt mir die Bodenwahl. Welcher Belag soll es sein? (Beim verklebten Vinyl ist der Bodenausgleich bereits inklusive; beim Klick-System und beim Aufarbeiten entfällt er – hier wird der Untergrund nicht ausgeglichen.)`,
      [
        { label: `Vinylboden verklebt (${PREISE.boden.optionen.vinyl.preis} €/m², inkl. Bodenausgleich)`, value: "vinyl" },
        { label: `Vinylboden Klick inkl. Trittschalldämmung (${PREISE.boden.optionen.vinylklick.preis} €/m², ohne Bodenausgleich)`, value: "vinylklick" },
        { label: `Dielen/Parkett schleifen + ölen (${PREISE.boden.optionen.schleifOel.preis} €/m², ohne Ausgleich)`, value: "schleifOel" },
        { label: `Bodenfliesen hellgrau (${PREISE.boden.optionen.fliesen.preis} €/m², zzgl. Bodenausgleich)`, value: "fliesen" },
        { label: "Boden nicht erneuern", value: "" },
      ]);
  });

  /* Wände & Decken (Wohnräume) – Streichen, Tapezieren oder Verputzen */
  if (hints.waende) A.waende = hints.waende;
  else q("waende", `Sollen die <strong>Wände und Decken</strong> in den Wohnräumen mitgemacht werden? (Preis je m² Wandfläche, Decke streichen ist jeweils enthalten.)`, [
    { label: `Streichen weiß (${PREISE.waende.optionen.streichen.preis} €/m²)`, value: "streichen" },
    { label: `Raufaser + streichen (${PREISE.waende.optionen.raufaser.preis} €/m²)`, value: "raufaser" },
    { label: `Vliestapete (${PREISE.waende.optionen.vlies.preis} €/m²)`, value: "vlies" },
    { label: `Glatt verputzen Q3 (${PREISE.waende.optionen.verputzen.preis} €/m²)`, value: "verputzen" },
    { label: "Wände nicht behandeln", value: "" },
  ]);

  /* Regel 3: Bad-Pflichtangaben */
  if (hints.duschBodengleich) A.dusche = "gefliest";
  else if (hints.duschWanne) A.dusche = "wanne";
  else q("dusche", `Zum <strong>Badezimmer</strong>: Welche Duschvariante wünschen Sie?`, [
    { label: `Moderne Duschwanne, 80 × 80 oder 100 × 100 cm (${euro(PREISE.dusche.optionen.wanne.preis)})`, value: "wanne" },
    { label: `Komplett gefliest, bodengleich (${euro(PREISE.dusche.optionen.gefliest.preis)})`, value: "gefliest" },
    { label: "Keine Dusche", value: "" },
  ]);

  /* Armatur gehört zur Dusche – fester Standard: Aufputz mit Regendusche (jederzeit unkompliziert austauschbar), keine Rückfrage nötig */
  A.duscharmatur = "aufputz";

  if (hints.wcWand) A.wc = "wand";
  else if (hints.wcStand) A.wc = "stand";
  else q("wc", `Welches <strong>WC</strong> soll eingebaut werden?`, [
    { label: `Wandhängend (${euro(PREISE.wc.optionen.wand.preis)})`, value: "wand" },
    { label: `Stand-WC (${euro(PREISE.wc.optionen.stand.preis)})`, value: "stand" },
    { label: "Kein neues WC", value: "" },
  ]);

  q("waschbecken", `Und das <strong>Waschbecken</strong> im Bad?`, [
    { label: `Klein (${euro(PREISE.waschbecken.optionen.klein.preis)})`, value: "klein" },
    { label: `Mittel (${euro(PREISE.waschbecken.optionen.mittel.preis)})`, value: "mittel" },
    { label: `Großzügig (${euro(PREISE.waschbecken.optionen.gross.preis)})`, value: "gross" },
    { label: "Keins", value: "" },
  ]);

  /* Regel 5: Fenster */
  if (hints.fenster3) A.fensterArt = "dreifach";
  else if (hints.fenster2) A.fensterArt = "zweifach";
  else q("fensterArt", `Zu den <strong>Fenstern</strong> (immer Kunststoff, Farbe Weiß oder Anthrazit) habe ich keine Angabe zur Verglasung gefunden. Welche Ausführung? <em>Tipp: Ob 2- oder 3-fach – und welche weiteren Voraussetzungen die Fenster mitbringen müssen – am besten vorab mit einem Energieberater klären. Ist keiner vorhanden, ziehen wir gerne unseren eigenen hinzu.</em>`, [
    { label: `2-fach verglast (${euro(PREISE.fenster.optionen.zweifach.preis)}/Stk. in Standardgröße)`, value: "zweifach" },
    { label: `3-fach verglast (${euro(PREISE.fenster.optionen.dreifach.preis)}/Stk. in Standardgröße)`, value: "dreifach" },
    { label: "Fenster nicht erneuern", value: "" },
  ]);
  if (hints.fensterAnthrazit) A.fensterFarbe = "anthrazit";
  /* Fensteranzahl nur erfragen, wenn die KI sie nicht bereits aus dem Grundriss gezählt hat */
  if (!wegBData.kiFenster) q("fensterAnzahl", `Wie viele <strong>Fenster</strong> sollen insgesamt erneuert werden? (Aus dem Grundriss ist die Anzahl nicht sicher ablesbar.) Ich rechne zunächst mit der Standardgröße ca. 100 × 120 cm – die typischen Größen (klein, Standard, groß, bodentief) können Sie anschließend je Raum in der Übersicht anpassen.`, [
    { label: "5", value: "5" }, { label: "6", value: "6" }, { label: "7", value: "7" },
  ], true);

  /* Regel 5: Türen – neu oder aufarbeiten & lackieren */
  if (hints.tuerLack) A.tuerArt = "lack";
  else q("tuerArt", `Welche <strong>Innentüren</strong> wünschen Sie? Alternativ arbeiten wir vorhandene Türen auf und lackieren sie – deutlich günstiger als der Austausch.`, [
    { label: `Kassettentüren neu (${euro(PREISE.tueren.optionen.kassette.preis)}/Stk.)`, value: "kassette" },
    { label: `Glatte weiße Türen neu (${euro(PREISE.tueren.optionen.glatt.preis)}/Stk.)`, value: "glatt" },
    { label: `Leichtbau-Türblatt neu, Stahlzarge bleibt &amp; wird lackiert (${euro(PREISE.tueren.optionen.blatt.preis)}/Stk.)`, value: "blatt" },
    { label: `Vorhandene Türen lackieren (${euro(PREISE.tueren.optionen.lack.preis)}/Stk.)`, value: "lack" },
    { label: "Türen nicht anfassen", value: "" },
  ]);

  /* Regel 5: Elektrik-Umfang */
  if (hints.leitungen || hints.elektrikKomplett) A.elektrik = "komplett";
  else q("elektrik", `Zur <strong>Elektrik</strong>: In welchem Umfang soll erneuert werden?`, [
    { label: "Komplett inkl. Leitungsaustausch", value: "komplett" },
    { label: "Nur Steckdosen & Schalter", value: "teilweise" },
    { label: "Keine Elektrikarbeiten", value: "" },
  ]);
  q("sicherungskasten", `Soll ein <strong>neuer Sicherungskasten</strong> gesetzt werden? (${euro(PREISE.elektrik.sicherungskasten.preis)}, einmalig pro Objekt)`, [
    { label: "Ja", value: "1" }, { label: "Nein", value: "" },
  ]);

  /* Heizkörper: neu (Basic/Premium) oder aufarbeiten & lackieren */
  if (hints.heizLack) A.heizung = "lack";
  else q("heizung", `Was soll mit den <strong>Heizkörpern</strong> passieren? Neue gibt es als Basic (Kompaktheizkörper) oder Premium (Planheizkörper mit glatter Front, + ${PREISE.heizkoerper.qualitaet.premium.zuschlag} €/Stk.) – die passende Größe schlage ich je Raum anhand der Fläche vor. Alternativ arbeiten wir die vorhandenen auf und lackieren sie.`, [
    { label: "Neu – Basic (Kompaktheizkörper)", value: "basic" },
    { label: "Neu – Premium (Planheizkörper)", value: "premium" },
    { label: `Vorhandene lackieren (${euro(PREISE.heizkoerperLack.preis)}/Stk.)`, value: "lack" },
    { label: "Nicht anfassen", value: "" },
  ]);

  /* Weitere Leistungen */
  q("rauchmelder", `<strong>Rauchmelder</strong> sind in Schlaf-, Kinderzimmern und Fluren Pflicht. Sollen wir sie gleich mit montieren? (${euro(PREISE.rauchmelder.preis)}/Stück)`, [
    { label: "Ja, bitte montieren", value: "1" },
    { label: "Nein, sind vorhanden", value: "" },
  ]);
  q("badluefter", `Empfehlung fürs Bad: ein <strong>Badlüfter</strong> (Abluft) schützt die frische Sanierung zuverlässig vor Feuchteschäden und Schimmel. Mit einbauen? (${euro(PREISE.badluefter.preis)})`, [
    { label: "Ja, einbauen", value: "1" },
    { label: "Nein", value: "" },
  ]);
  if (hints.entkernung) A.entkernung = "1";
  else q("entkernung", `Soll das Objekt vor Sanierungsbeginn <strong>entkernt</strong> werden? Wir entfernen Altbeläge, Altsanitär und Bauschutt inklusive Container und Entsorgung (${PREISE.entkernung.preis} €/m² Wohnfläche).`, [
    { label: "Ja, entkernen & entsorgen", value: "1" },
    { label: "Nein, übernehmen wir selbst", value: "" },
  ]);
}

function nextQuestion() {
  /* Fragen überspringen, deren Voraussetzung entfallen ist (z. B. Armatur ohne Dusche) */
  while (questionQueue.length && questionQueue[0].wenn && !questionQueue[0].wenn()) questionQueue.shift();
  if (questionQueue.length === 0) { finishChat(); return; }
  currentQuestion = questionQueue.shift();
  addMsg("ai", currentQuestion.text, currentQuestion.options);
  chatInputRow.style.display = currentQuestion.allowText ? "flex" : "none";
  if (currentQuestion.allowText) chatInput.focus();
  chatBody.scrollTop = chatBody.scrollHeight;
}

function answerQuestion(value, label) {
  if (!currentQuestion) return;
  addMsg("user", label);
  wegBData.antworten[currentQuestion.id] = value;
  currentQuestion = null;
  chatInputRow.style.display = "none";
  setTimeout(nextQuestion, 450);
}

document.getElementById("chat-send").addEventListener("click", sendChatText);
chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendChatText(); });
function sendChatText() {
  const v = chatInput.value.trim();
  if (!v || !currentQuestion) return;
  const num = parseFloat(v.replace(",", "."));
  if (currentQuestion.id === "fensterAnzahl") {
    if (isNaN(num) || num < 0) {
      addMsg("user", v);
      aiSay("Das habe ich nicht als Zahl verstanden – bitte geben Sie die ungefähre Anzahl der Fenster als Zahl an.");
      chatInput.value = "";
      return;
    }
    chatInput.value = "";
    answerQuestion(String(Math.round(num)), String(Math.round(num)));
  } else if (currentQuestion.id === "hoehe") {
    if (isNaN(num) || num < 2 || num > 4.5) {
      addMsg("user", v);
      aiSay("Das habe ich nicht als plausible Deckenhöhe verstanden – bitte geben Sie einen Wert zwischen 2,00 und 4,50 m an, z. B. 2,55.");
      chatInput.value = "";
      return;
    }
    chatInput.value = "";
    answerQuestion(String(num), `${String(num).replace(".", ",")} m`);
  }
}

/* Alle Angaben vollständig → Räume anlegen und in die Raumübersicht wechseln */
async function finishChat() {
  const { erkannt, antworten: A } = wegBData;
  state.rooms = [];
  roomIdSeq = 1;

  const hoehe = Math.min(4.5, Math.max(2, parseFloat(A.hoehe) || 2.5));
  erkannt.forEach(e => {
    const r = newRoom(e.typ, e.qm);
    r.hoehe = hoehe;
    /* Vom Grundriss erkannte Details übernehmen (Name/Etage, Fenster je Größe, Türen) */
    if (e.name && e.name.toLowerCase() !== RAUMTYPEN[e.typ].label.toLowerCase()) r.name = e.name + (e.etage ? ` (${e.etage})` : "");
    else if (e.etage) r.name = `${RAUMTYPEN[e.typ].label} (${e.etage})`;
    if ([e.fensterKlein, e.fensterMittel, e.fensterGross, e.fensterBodentief].some(v => v != null)) {
      r.fensterKlein = e.fensterKlein || 0;
      r.fensterMittel = e.fensterMittel || 0;
      r.fensterGross = e.fensterGross || 0;
      r.fensterBodentief = e.fensterBodentief || 0;
    }
    if (e.tueren != null) r.tuerAnzahl = e.tueren;
    const nass = RAUMTYPEN[e.typ].nass;
    if (!nass) {
      r.boden = A[`boden_${e.typ}`] || null;
      r.waende = A.waende || null;
    }
    if (nass) {
      r.dusche = e.typ === "bad" ? (A.dusche || null) : null;
      r.duscharmatur = r.dusche ? (A.duscharmatur || null) : null;
      r.wc = A.wc || null;
      r.waschbecken = e.typ === "bad" ? (A.waschbecken || null) : r.waschbecken;
    }
    r.fensterArt = A.fensterArt || r.fensterArt;
    r.fensterFarbe = A.fensterFarbe || r.fensterFarbe;
    r.tuerArt = A.tuerArt || r.tuerArt;
    if (A.tuerArt === "") r.tuerAnzahl = 0;
    if (A.fensterArt === "") { r.fensterKlein = 0; r.fensterMittel = 0; r.fensterGross = 0; r.fensterBodentief = 0; }
    /* Heizkörper: je Raum 1 Stück – lackieren oder neu in der vorgeschlagenen Größe */
    r.heizLack = 0; r.heizKlein = 0; r.heizMittel = 0; r.heizGross = 0;
    if (A.heizung === "lack") r.heizLack = 1;
    else if (A.heizung) {
      r.heizAusfuehrung = A.heizung;
      const g = PREISE.heizkoerper.vorschlag(r.qm);
      if (g === "klein") r.heizKlein = 1; else if (g === "mittel") r.heizMittel = 1; else r.heizGross = 1;
    }
    r.rauchmelder = A.rauchmelder === "1" ? r.rauchmelder : 0;
    if (nass) r.badluefter = A.badluefter === "1";
    if (A.elektrik === "") { r.steckdosen = 0; r.schalter = 0; r.leitungen = false; }
    else r.leitungen = A.elektrik === "komplett";
    state.rooms.push(r);
  });

  state.entkernung = A.entkernung === "1";

  /* Fallback ohne KI-Fensterzählung: angegebene Gesamtanzahl proportional zur
     Raumgröße verteilen – als Standardgröße (ca. 100 × 120 cm); je Raum anpassbar */
  const gesamtFenster = parseInt(A.fensterAnzahl) || 0;
  if (!wegBData.kiFenster && A.fensterArt !== "" && gesamtFenster > 0) {
    const wohn = state.rooms.filter(r => r.typ !== "flur");
    const qmSumme = wohn.reduce((a, r) => a + r.qm, 0);
    let vergeben = 0;
    wohn.forEach((r, i) => {
      r.fensterKlein = 0; r.fensterGross = 0; r.fensterBodentief = 0;
      r.fensterMittel = i === wohn.length - 1 ? gesamtFenster - vergeben : Math.max(1, Math.round(gesamtFenster * r.qm / qmSumme));
      vergeben += r.fensterMittel;
    });
    state.rooms.filter(r => r.typ === "flur").forEach(r => { r.fensterKlein = 0; r.fensterMittel = 0; r.fensterGross = 0; r.fensterBodentief = 0; });
  }

  state.sicherungskasten = A.sicherungskasten === "1";

  const { total } = calcAll();
  await aiSay(`Alle Angaben sind vollständig – ich habe <strong>${state.rooms.length} Räume</strong> angelegt. Die grobe Schätzung liegt bei <strong>${euro(total)}</strong>.<br><br>In der Raumübersicht können Sie jetzt jede Position prüfen und innerhalb unserer festen Optionen anpassen.`, null, 1200);
  addMsg("ai", `<button class="btn btn-primary btn-sm" onclick="gotoStep(2)">Zur Raumübersicht →</button>`);
}

/* ---------------- Start ---------------- */
gotoStep(1);
