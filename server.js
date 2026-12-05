// Beirats-Ranking: kleiner Server ohne Framework.
// Mitglieder-Spiel:  /
// Beirats-Voting:    /beirat/<Schlüssel>   (der Link steht beim Start im Log)
// Speicher: Postgres, wenn DATABASE_URL gesetzt ist, sonst eine lokale JSON-Datei (nur zum Testen).
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const cfg = require("./data.js");

const PORT = process.env.PORT || 3000;
const SECRET = process.env.BEIRAT_KEY || (process.env.DATABASE_URL ? crypto.randomBytes(16).toString("hex") : "dev");
const KEY = crypto.createHash("sha256").update(SECRET).digest("hex").slice(0, 20); // URL-sicherer Schlüssel
const PEOPLE = new Set(cfg.people.map(p => p.id));
const QUESTIONS = new Set(cfg.questions.map(q => q.id));
const MAX_PICKS = 2; // Stimmen pro Beirat und Frage
// Fragen des Mitglieder-Spiels in der Reihenfolge aus data.js ("game"). Ohne diese Liste werden alle gespielt.
const GAME = Array.isArray(cfg.game) && cfg.game.length ? cfg.game.map(id => cfg.questions.find(q => q.id === id)).filter(Boolean) : cfg.questions;
const IN_GAME = new Set(GAME.map(q => q.id));

// ---------- Speicher ----------
function fileStore() {
  const file = path.join(__dirname, "data", "store.json");
  let d = { ballots: {}, plays: {}, settings: {} };
  try { d = Object.assign(d, JSON.parse(fs.readFileSync(file, "utf8"))); } catch (e) {}
  const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(d)); };
  return {
    async init() {},
    async ballots() { return d.ballots; },
    async putBallot(voter, picks) { d.ballots[voter] = { picks, updated: new Date().toISOString() }; save(); },
    async plays() { return Object.entries(d.plays).map(([client, picks]) => ({ client, picks })); },
    async putPlay(client, picks) { d.plays[client] = picks; save(); },
    async clearPlays() { const n = Object.keys(d.plays).length; d.plays = {}; save(); return n; },
    async getSetting(k) { return d.settings[k]; },
    async setSetting(k, v) { d.settings[k] = v; save(); }
  };
}
function pgStore(url) {
  const { Pool } = require("pg");
  const pool = new Pool({ connectionString: url, max: 5, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : undefined });
  return {
    async init() {
      await pool.query(`create table if not exists br_ballots (voter text primary key, picks jsonb not null, updated timestamptz not null default now())`);
      await pool.query(`create table if not exists br_plays (client text primary key, picks jsonb not null, updated timestamptz not null default now())`);
      await pool.query(`create table if not exists br_settings (k text primary key, v jsonb not null)`);
    },
    async ballots() {
      const r = await pool.query(`select voter, picks, updated from br_ballots`), out = {};
      r.rows.forEach(x => { out[x.voter] = { picks: x.picks, updated: x.updated }; });
      return out;
    },
    async putBallot(voter, picks) {
      await pool.query(`insert into br_ballots (voter, picks) values ($1, $2::jsonb) on conflict (voter) do update set picks = excluded.picks, updated = now()`, [voter, JSON.stringify(picks)]);
    },
    async plays() { return (await pool.query(`select client, picks from br_plays`)).rows; },
    async putPlay(client, picks) {
      await pool.query(`insert into br_plays (client, picks) values ($1, $2::jsonb) on conflict (client) do update set picks = excluded.picks, updated = now()`, [client, JSON.stringify(picks)]);
    },
    async clearPlays() { return (await pool.query(`delete from br_plays`)).rowCount; },
    async getSetting(k) { const r = await pool.query(`select v from br_settings where k = $1`, [k]); return r.rows[0] ? r.rows[0].v : undefined; },
    async setSetting(k, v) {
      await pool.query(`insert into br_settings (k, v) values ($1, $2::jsonb) on conflict (k) do update set v = excluded.v`, [k, JSON.stringify(v)]);
    }
  };
}
const store = process.env.DATABASE_URL ? pgStore(process.env.DATABASE_URL) : fileStore();

// ---------- Auswertung ----------
// Zählt die Beiratsstimmen je Frage und Person.
function councilCounts(ballots) {
  const counts = {};
  cfg.questions.forEach(q => { counts[q.id] = {}; });
  Object.entries(ballots).forEach(([voter, b]) => {
    if (!PEOPLE.has(voter) || !b || !b.picks) return;
    Object.entries(b.picks).forEach(([q, list]) => {
      if (!QUESTIONS.has(q) || !Array.isArray(list)) return;
      list.forEach(p => { if (PEOPLE.has(p) && p !== voter) counts[q][p] = (counts[q][p] || 0) + 1; });
    });
  });
  return counts;
}
// Rangliste einer Frage: nur Personen mit Stimmen. Gezeigt werden Platz 1 und ein weiterer (höchstens eine Stimme dahinter),
// bei Gleichstand an der Grenze ein dritter. Gleiche Stimmenzahl = gleicher Platz.
function ranking(c) {
  const order = cfg.people.map(p => p.id);
  const list = Object.keys(c).filter(p => c[p] > 0).sort((a, b) => c[b] - c[a] || order.indexOf(a) - order.indexOf(b));
  const ranked = list.map((p, i) => ({ p, count: c[p], rank: 1 + list.findIndex(x => c[x] === c[p]) }));
  let n = Math.min(2, ranked.length);
  if (ranked.length > n && ranked[n].count === ranked[n - 1].count) n = 3;
  // Wer mehr als eine Stimme hinter Platz 1 liegt, wird nicht gezeigt. Dann steht Platz 1 allein.
  const top = ranked.length ? ranked[0].count : 0;
  ranked.forEach((r, i) => { r.shown = i < n && top - r.count <= 1; });
  return ranked;
}
function communityCounts(plays, exclude) {
  const out = {};
  cfg.questions.forEach(q => { out[q.id] = {}; });
  plays.forEach(row => {
    if (row.client === exclude || !row.picks) return;
    Object.entries(row.picks).forEach(([q, p]) => { if (QUESTIONS.has(q) && PEOPLE.has(p)) out[q][p] = (out[q][p] || 0) + 1; });
  });
  return out;
}

// ---------- HTTP ----------
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
function send(res, code, body, type) { res.writeHead(code, { "Content-Type": type || "text/plain; charset=utf-8", "Cache-Control": "no-store" }); res.end(body); }
function json(res, code, obj) { send(res, code, JSON.stringify(obj), "application/json; charset=utf-8"); }
function sendFile(res, file, cache) {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, "Nicht gefunden");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": cache || "no-cache" });
    res.end(buf);
  });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => { size += c.length; if (size > 50000) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}
const pub = path.join(__dirname, "public");

async function handle(req, res) {
  const url = new URL(req.url, "http://x"), p = url.pathname;
  if (p === "/healthz" || p === "/ping") return send(res, 200, "ok");

  // ----- Mitglieder -----
  if (p === "/" && req.method === "GET") return sendFile(res, path.join(pub, "index.html"));
  if (p === "/api/game" && req.method === "GET") {
    const preview = url.searchParams.get("vorschau") === KEY;
    const open = !!(await store.getSetting("open"));
    const base = { door: cfg.door, people: cfg.people, open, preview, total: GAME.length };
    if (!open && !preview) return json(res, 200, Object.assign(base, { questions: [] }));
    const counts = councilCounts(await store.ballots());
    const community = communityCounts(await store.plays(), url.searchParams.get("client") || "");
    const questions = GAME.map(q => ({
      id: q.id, label: q.label, text: q.text, fun: !!q.fun,
      top: ranking(counts[q.id]).filter(r => r.shown).map(r => ({ p: r.p, rank: r.rank })),
      community: community[q.id]
    })).filter(q => q.top.length > 0);
    return json(res, 200, Object.assign(base, { questions }));
  }
  if (p === "/api/play" && req.method === "POST") {
    if (!(await store.getSetting("open"))) return json(res, 403, { error: "closed" });
    const body = await readBody(req);
    const client = String(body.client || "");
    if (!/^[A-Za-z0-9-]{8,80}$/.test(client)) return json(res, 400, { error: "client" });
    const picks = {};
    Object.entries(body.picks || {}).forEach(([q, person]) => { if (QUESTIONS.has(q) && PEOPLE.has(person)) picks[q] = person; });
    await store.putPlay(client, picks);
    return json(res, 200, { ok: true });
  }

  // ----- Beirat (nur mit Schlüssel) -----
  const m = p.match(/^\/(api\/)?beirat\/([^/]+)(\/[a-z]+)?$/);
  if (m) {
    if (m[2] !== KEY) return send(res, 404, "Nicht gefunden");
    if (!m[1] && req.method === "GET") return sendFile(res, path.join(pub, "beirat.html"));
    if (m[1] && m[3] === "/state" && req.method === "GET") {
      const ballots = await store.ballots(), counts = councilCounts(ballots);
      const results = {};
      cfg.questions.forEach(q => { results[q.id] = ranking(counts[q.id]); });
      const plays = await store.plays();
      return json(res, 200, {
        door: cfg.door, people: cfg.people, questions: cfg.questions.map(q => Object.assign({}, q, { inGame: IN_GAME.has(q.id) })), maxPicks: MAX_PICKS, gameCount: GAME.length,
        ballots, results, open: !!(await store.getSetting("open")),
        players: plays.filter(r => r.picks && Object.keys(r.picks).length > 0).length
      });
    }
    if (m[1] && m[3] === "/ballot" && req.method === "POST") {
      const body = await readBody(req), voter = String(body.voter || "");
      if (!PEOPLE.has(voter)) return json(res, 400, { error: "voter" });
      const picks = {};
      Object.entries(body.picks || {}).forEach(([q, list]) => {
        if (!QUESTIONS.has(q) || !Array.isArray(list)) return;
        const clean = [...new Set(list)].filter(x => PEOPLE.has(x) && x !== voter).slice(0, MAX_PICKS);
        if (clean.length) picks[q] = clean;
      });
      await store.putBallot(voter, picks);
      return json(res, 200, { ok: true });
    }
    // Löscht nur die Tipps der Mitglieder (zum Beispiel Testdurchläufe). Das Beirats-Voting bleibt unberührt.
    if (m[1] && m[3] === "/reset" && req.method === "POST") {
      const removed = await store.clearPlays();
      console.log(`Mitglieder-Tipps zurückgesetzt: ${removed} gelöscht`);
      return json(res, 200, { ok: true, removed });
    }
    if (m[1] && m[3] === "/open" && req.method === "POST") {
      const body = await readBody(req);
      await store.setSetting("open", !!body.open);
      return json(res, 200, { ok: true, open: !!body.open });
    }
    return send(res, 404, "Nicht gefunden");
  }

  // ----- Statische Dateien -----
  if (req.method === "GET") {
    const file = path.normalize(path.join(pub, decodeURIComponent(p)));
    if (file.startsWith(pub + path.sep) && path.extname(file)) return sendFile(res, file, p.startsWith("/img/") ? "public, max-age=3600" : "no-cache");
  }
  send(res, 404, "Nicht gefunden");
}

// Wachhalter: Im kostenlosen Render-Tarif schläft der Service nach 15 Minuten ohne Anfrage ein.
// Deshalb ruft sich die App alle 10 Minuten selbst über ihre öffentliche Adresse auf.
// Abschalten: Umgebungsvariable KEEPALIVE=0 setzen. Render setzt RENDER_EXTERNAL_URL automatisch.
function startKeepAlive() {
  const base = process.env.RENDER_EXTERNAL_URL;
  if (!base || process.env.KEEPALIVE === "0") return;
  console.log(`Wachhalter aktiv: alle 10 Minuten ${base}/ping`);
  setInterval(() => {
    fetch(base + "/ping", { cache: "no-store" })
      .then(r => console.log(`Wachhalter: ${r.status}`))
      .catch(e => console.log(`Wachhalter fehlgeschlagen: ${e.message}`));
  }, 10 * 60 * 1000);
}

store.init().then(() => {
  http.createServer((req, res) => {
    handle(req, res).catch(err => { console.error(err); if (!res.headersSent) json(res, 500, { error: "server" }); else res.end(); });
  }).listen(PORT, () => {
    console.log(`Beirats-Ranking läuft auf Port ${PORT} (${process.env.DATABASE_URL ? "Postgres" : "lokale Datei"})`);
    console.log(`Mitglieder-Link:  /`);
    console.log(`Beirats-Link:     /beirat/${KEY}`);
    startKeepAlive();
    if (!process.env.BEIRAT_KEY) console.log(`Hinweis: BEIRAT_KEY ist nicht gesetzt${process.env.DATABASE_URL ? ", der Beirats-Link ändert sich bei jedem Neustart" : " (lokaler Testmodus)"}.`);
  });
}).catch(err => { console.error("Start fehlgeschlagen:", err); process.exit(1); });
