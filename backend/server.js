/* ============================================================
   FIXWERK Hamburg – Backend
   ------------------------------------------------------------
   Nimmt Grundriss- und Foto-Uploads entgegen, leitet sie an die
   Claude-API (Vision) weiter und liefert strukturierte Ergebnisse
   an den Kalkulator zurück.

   Endpunkte:
     GET  /health              – Statuscheck (auch für Render)
     POST /api/analyze         – Grundriss (Bild/PDF) + Beschreibung
                                 → erkannte Räume mit m²-Flächen
     POST /api/aussen-analyse  – Außenbereich-Fotos
                                 → Zustandsstufe (leicht/mittel/stark)

   Konfiguration über Umgebungsvariablen:
     ANTHROPIC_API_KEY  – Claude-API-Key. Fehlt er, läuft eine
                          Platzhalter-Logik (Demo-Ergebnisse).
     CLAUDE_MODEL       – optional, Standard: claude-sonnet-5
     ALLOWED_ORIGIN     – optional, CORS-Einschränkung aufs Frontend
   ============================================================ */

import express from "express";
import cors from "cors";
import multer from "multer";

const app = express();
const PORT = process.env.PORT || 10000;
const API_KEY = process.env.ANTHROPIC_API_KEY || "";
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5";
const ORIGIN = process.env.ALLOWED_ORIGIN || "*";

app.use(cors({ origin: ORIGIN === "*" ? true : ORIGIN.split(",") }));
app.use(express.json());

/* Uploads bleiben im Arbeitsspeicher – nichts wird auf Platte gespeichert */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 8 },
});

const RAUMTYPEN = ["wohnzimmer", "schlafzimmer", "kinderzimmer", "kueche", "flur", "bad", "gaestewc", "keller", "garage", "dachboden", "buero", "sonstig"];

/* ---------- Claude-API-Aufruf (Vision) ---------- */
async function callClaude(systemPrompt, contentBlocks, maxTokens = 1500) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: "user", content: contentBlocks }],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Claude-API-Fehler ${res.status}: ${t.slice(0, 400)}`);
  }
  const data = await res.json();
  return data.content?.map((b) => b.text || "").join("") || "";
}

/* Robustes JSON-Extrahieren aus einer Modell-Antwort */
function parseJson(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Keine JSON-Antwort gefunden");
  return JSON.parse(m[0]);
}

function fileToBlock(file) {
  const b64 = file.buffer.toString("base64");
  if (file.mimetype === "application/pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } };
  }
  const mt = ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.mimetype) ? file.mimetype : "image/jpeg";
  return { type: "image", source: { type: "base64", media_type: mt, data: b64 } };
}

/* ---------- Platzhalter-Ergebnisse (ohne API-Key / bei Fehlern) ---------- */
const DEMO_ERKANNT = [
  { typ: "wohnzimmer", qm: 21.5 },
  { typ: "schlafzimmer", qm: 14 },
  { typ: "kinderzimmer", qm: 11 },
  { typ: "kueche", qm: 9.5 },
  { typ: "bad", qm: 5.5 },
  { typ: "flur", qm: 6 },
];

/* ---------- Status ---------- */
app.get("/health", (req, res) => {
  res.json({ status: "ok", ki: API_KEY ? "aktiv" : "platzhalter", modell: API_KEY ? MODEL : null });
});

/* ---------- Grundriss-Analyse ---------- */
app.post("/api/analyze", upload.single("grundriss"), async (req, res) => {
  const beschreibung = (req.body?.beschreibung || "").slice(0, 4000);
  if (!req.file) return res.status(400).json({ error: "Kein Grundriss hochgeladen (Feld 'grundriss')." });

  if (!API_KEY) {
    return res.json({ quelle: "platzhalter", erkannt: DEMO_ERKANNT, hoehe: null, hinweis: "Kein API-Key hinterlegt – Demo-Ergebnis." });
  }

  try {
    const system = `Du bist ein Bausachverständiger und analysierst Grundrisse (Wohnungen und Häuser) für eine Sanierungskalkulation.
Arbeite gründlich und systematisch:
1. Gehe bei mehrseitigen PDFs JEDE Seite einzeln durch. Jede Seite zeigt typischerweise ein Geschoss (z. B. Kellergeschoss, Erdgeschoss, 1. Obergeschoss, Dachgeschoss). KEINE Seite und KEIN Geschoss auslassen.
2. Erfasse auf jeder Seite JEDEN beschrifteten Raum einzeln – auch kleine Räume wie WC, Abstellraum, Diele, Heizungsraum.
3. Zähle je Raum die Fenster anhand der Fenstersymbole in den Außenwänden (Unterbrechungen der Wandschraffur mit dünnen Linien) und ordne sie nach der ablesbaren Breite in Größenklassen ein.
4. Zähle je Raum die Innentüren anhand der Türsymbole (Viertelkreis-Schwenkbogen). Die Wohnungs-/Hauseingangstür NICHT mitzählen.

Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Erklärtext, in exakt diesem Format:
{
  "erkannt": [{"typ": "<raumtyp>", "name": "<originalbezeichnung aus dem plan>", "etage": "<z. B. KG, EG, 1. OG, 2. OG, DG – oder null>", "qm": <zahl>, "fensterKlein": <anzahl|null>, "fensterMittel": <anzahl|null>, "fensterGross": <anzahl|null>, "fensterBodentief": <anzahl|null>, "tueren": <anzahl|null>}, ...],
  "hoehe": <deckenhoehe in metern als zahl, oder null wenn nicht ablesbar>,
  "anmerkung": "<max 3 kurze sätze auf deutsch: was sicher ablesbar war und was geschätzt/nicht erkennbar ist>"
}
Regeln:
- "typ" MUSS einer dieser Werte sein: ${RAUMTYPEN.join(", ")}. Ordne jeden Raum dem passendsten Typ zu (z. B. Wohnen/Essen → wohnzimmer, Diele → flur, WC/Duschbad → bad oder gaestewc, Heizungs-/Abstellraum → keller oder sonstig).
- "name" ist die Beschriftung aus dem Plan (z. B. "Wohnen/Essen", "Kind 1"), damit der Eigentümer die Räume wiedererkennt.
- "qm" ist die Fläche des Raums. Nutze eingetragene Flächenangaben (auch aus Wohnflächenberechnungs-Tabellen); fehlen sie, schätze anhand von Maßketten oder Maßstab und runde auf 0,5 m².
- Fenstergrößenklassen nach Breite: fensterKlein ≈ bis 70 cm, fensterMittel ≈ 70–110 cm, fensterGross ≈ über 110 cm, fensterBodentief = raumhohe Fenster und Balkon-/Terrassentüren. Ist die Breite nicht ablesbar, zähle das Fenster als fensterMittel.
- Sind Fenster oder Türen in einem Raum NICHT erkennbar (z. B. reine Flächentabelle ohne Zeichnung), setze die betreffenden Felder auf null – NICHT auf 0 und NICHT raten.
- Balkone, Terrassen und Außenflächen NICHT als Räume aufnehmen.
- Wenn die Datei kein Grundriss ist oder nichts erkennbar ist, gib {"erkannt": [], "hoehe": null, "anmerkung": "..."} zurück.`;

    const blocks = [fileToBlock(req.file)];
    blocks.push({
      type: "text",
      text: `Analysiere diesen Grundriss.${beschreibung ? ` Zusätzliche Beschreibung des Eigentümers (kann Deckenhöhe o. Ä. enthalten): "${beschreibung}"` : ""}`,
    });

    const out = parseJson(await callClaude(system, blocks, 4000));
    /* Anzahl-Felder absichern: ganze Zahl 0–20 oder null (= nicht erkennbar) */
    const anzahl = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.min(20, Math.round(n)) : null;
    };
    const erkannt = (Array.isArray(out.erkannt) ? out.erkannt : [])
      .filter((r) => RAUMTYPEN.includes(r.typ) && Number(r.qm) > 0)
      .map((r) => ({
        typ: r.typ,
        name: typeof r.name === "string" ? r.name.slice(0, 60) : "",
        etage: typeof r.etage === "string" ? r.etage.slice(0, 20) : null,
        qm: Math.round(Number(r.qm) * 2) / 2,
        fensterKlein: anzahl(r.fensterKlein),
        fensterMittel: anzahl(r.fensterMittel),
        fensterGross: anzahl(r.fensterGross),
        fensterBodentief: anzahl(r.fensterBodentief),
        tueren: anzahl(r.tueren),
      }));

    if (!erkannt.length) {
      return res.json({ quelle: "ki", erkannt: [], hoehe: null, hinweis: out.anmerkung || "Auf der Datei konnte kein Grundriss erkannt werden." });
    }
    const hoehe = Number(out.hoehe);
    res.json({
      quelle: "ki",
      erkannt,
      hoehe: hoehe >= 2 && hoehe <= 4.5 ? hoehe : null,
      hinweis: out.anmerkung || "",
    });
  } catch (err) {
    console.error("analyze:", err.message);
    res.json({ quelle: "platzhalter", erkannt: DEMO_ERKANNT, hoehe: null, hinweis: "KI-Analyse derzeit nicht erreichbar – Demo-Ergebnis." });
  }
});

/* ---------- Außenbereich-Foto-Analyse ---------- */
app.post("/api/aussen-analyse", upload.array("fotos", 8), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: "Keine Fotos hochgeladen (Feld 'fotos')." });

  if (!API_KEY) {
    return res.json({
      quelle: "platzhalter",
      stufe: "mittel",
      einschaetzung: "Demo-Einschätzung ohne KI: Der Außenbereich wirkt sichtbar ungepflegt, aber ohne schwere Schäden – empfohlen wird die mittlere Instandsetzung.",
    });
  }

  try {
    const system = `Du bewertest Fotos eines Außenbereichs (Garten/Hof) für eine Sanierungsfirma.
Es gibt genau drei Instandsetzungsstufen:
- "leicht": gepflegt, nur Rückschnitt und Reinigung nötig
- "mittel": sichtbar ungepflegt, aber ohne schwere Schäden (Rasen erneuern, Bewuchs entfernen, Wege säubern)
- "stark": verwildert oder beschädigt (Rodung, Wegebau, größere Instandsetzung)
Antworte AUSSCHLIESSLICH mit JSON: {"stufe": "leicht"|"mittel"|"stark", "einschaetzung": "<2-3 sätze auf deutsch, sachlich, was auf den fotos zu sehen ist und warum diese stufe>"}
Es geht um eine einfache Grundinstandsetzung für Vermietung, keine Gartengestaltung. Wenn die Fotos keinen Außenbereich zeigen, wähle "mittel" und weise darauf hin.`;

    const blocks = req.files.map(fileToBlock);
    blocks.push({ type: "text", text: `Bewerte den Zustand des Außenbereichs auf ${req.files.length} Foto(s).` });

    const out = parseJson(await callClaude(system, blocks, 800));
    const stufe = ["leicht", "mittel", "stark"].includes(out.stufe) ? out.stufe : "mittel";
    res.json({ quelle: "ki", stufe, einschaetzung: out.einschaetzung || "" });
  } catch (err) {
    console.error("aussen-analyse:", err.message);
    res.json({
      quelle: "platzhalter",
      stufe: "mittel",
      einschaetzung: "KI-Bewertung derzeit nicht erreichbar – Demo-Einschätzung: mittlere Instandsetzung empfohlen. Bitte Stufe selbst prüfen.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`FIXWERK-Backend läuft auf Port ${PORT} – KI: ${API_KEY ? "aktiv (" + MODEL + ")" : "Platzhalter-Modus"}`);
});
