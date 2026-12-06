import http from "http";
import { WebSocketServer } from "ws";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from "tiktok-live-connector";

/* Ustawienia z panelu Render (Environment). Wszystkie poza TIKTOK_USER są opcjonalne. */
const PORT = process.env.PORT || 3000;
const VOICE = process.env.VOICE || "pl-PL-ZofiaNeural";            // głos kobiecy; męski: pl-PL-MarekNeural
const TIKTOK_USER = (process.env.TIKTOK_USER || "").replace("@", "").trim();
const EULER_KEY = process.env.EULER_API_KEY || undefined;           // opcjonalny klucz z eulerstream.com
const ORIGIN = process.env.ALLOWED_ORIGIN || "*";                   // np. https://twojanazwa.github.io

/* ===== GŁOS (Microsoft Edge TTS) ===== */
const cache = new Map();
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function synth(text) {
  if (cache.has(text)) return cache.get(text);
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(esc(text), { rate: "+5%" });
    const chunks = [];
    for await (const c of audioStream) chunks.push(c);
    const buf = Buffer.concat(chunks);
    if (!buf.length) throw new Error("pusty dźwięk");
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    cache.set(text, buf);
    return buf;
  } finally {
    try { tts.close(); } catch {}
  }
}

/* ===== HTTP: /tts?text=... oraz strona do obudzenia serwera ===== */
const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", ORIGIN);
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/tts") {
    const text = (url.searchParams.get("text") || "").trim().slice(0, 300);
    if (!text) { res.writeHead(400); return res.end("brak tekstu"); }
    try {
      const buf = await synth(text);
      res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": buf.length, "Cache-Control": "public, max-age=3600" });
      res.end(buf);
    } catch (e) {
      console.error("TTS błąd:", e.message);
      res.writeHead(500); res.end("błąd głosu");
    }
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(`Serwer działa. Klienci: ${wss.clients.size}. TikTok: ${tiktokState}`);
});

/* ===== WebSocket do strony ===== */
const wss = new WebSocketServer({ server });
const send = obj => { const m = JSON.stringify(obj); wss.clients.forEach(c => c.readyState === 1 && c.send(m)); };

/* ===== Czat z TikToka ===== */
let tiktokState = TIKTOK_USER ? "łączenie…" : "wyłączony (brak TIKTOK_USER)";
const who = d => d.user?.nickname || d.user?.uniqueId || d.user?.displayId || "ktoś";
let debugLeft = 6;   // pierwsze zdarzenia wypisz w logach Render (pomaga, gdy TikTok zmieni nazwy pól)
const debug = (n, d) => { if (debugLeft-- > 0) console.log("EVENT", n, JSON.stringify(d, (k, v) => (typeof v === "bigint" ? String(v) : v), 0).slice(0, 600)); };

function startTikTok() {
  if (!TIKTOK_USER) return;
  const conn = new TikTokLiveConnection(TIKTOK_USER, EULER_KEY ? { signApiKey: EULER_KEY } : {});

  conn.on(WebcastEvent.CHAT, d => {
    debug("chat", d);
    const text = d.comment ?? d.content;                              // zależnie od wersji pole nazywa się inaczej
    if (!text) return;                                              // pusty komentarz (np. sama naklejka) pomijamy
    send({ type: "chat", user: who(d), text: String(text) });
  });
  conn.on(WebcastEvent.GIFT, d => {
    debug("gift", d);
    const g = d.giftDetails ?? d.gift;                              // starsza i nowsza nazwa pola
    const kind = g?.giftType ?? g?.type;
    if (kind === 1 && !d.repeatEnd) return;                         // trwa seria prezentów, liczymy na końcu
    const count = d.repeatCount || 1;
    send({ type: "gift", user: who(d), gift: g?.giftName ?? g?.name ?? "prezent", count, value: (g?.diamondCount || 0) * count });
  });
  conn.on(WebcastEvent.LIKE, d => { debug("like", d); send({ type: "like", user: who(d), count: d.likeCount ?? d.count ?? 1 }); });
  conn.on(WebcastEvent.FOLLOW, d => send({ type: "follow", user: who(d) }));
  conn.on(ControlEvent.DISCONNECTED, () => { tiktokState = "rozłączony"; retry(); });
  conn.on(ControlEvent.ERROR, e => console.error("TikTok błąd:", e?.message || e));

  const retry = () => setTimeout(startTikTok, 30000);
  conn.connect()
    .then(s => { tiktokState = "połączony (room " + s.roomId + ")"; console.log(tiktokState); })
    .catch(e => { tiktokState = "czeka na live (" + (e?.message || e) + ")"; console.log(tiktokState); retry(); });
}

server.listen(PORT, () => { console.log("Serwer na porcie", PORT); startTikTok(); });
