// Contatore: sincronizzazione delle date tra dispositivi.
// POST /api/sync con "Authorization: Bearer <codice>" e {voci, canc}: unisce i dati ricevuti con quelli
// salvati (per ogni data vince la modifica più recente) e restituisce l'elenco unito.
// Il codice non viene salvato: la chiave del database è il suo hash.
const MAX_VOCI = 500, MAX_BYTE = 200000, TENUTA = 90 * 864e5;
const CODICE = /^[A-Z2-7]{25}$/, FEED = /^[A-Z2-7]{32}$/;
const A32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const casuale = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => A32[b % 32]).join("");
const chiaveFeed = async id => "f:" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("contatore-feed:" + id)));

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const chiave = async codice => "u:" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("contatore:" + codice)));
const risposta = (corpo, stato = 200) => Response.json(corpo, { status: stato, headers: { "Cache-Control": "no-store" } });

function voce(v, adesso) {
  if (!v || typeof v !== "object" || !/^[\w-]{1,40}$/.test(String(v.id))) return null;
  const nome = typeof v.nome === "string" ? v.nome.trim().slice(0, 60) : "";
  if (!nome || !/^\d{4}-\d{2}-\d{2}$/.test(v.data) || Number.isNaN(Date.parse(v.data))) return null;
  const ora = typeof v.ora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.ora) ? v.ora : "";
  return { id: String(v.id), nome, data: v.data, ora, annuale: v.annuale === true, colore: typeof v.colore === "string" ? v.colore.slice(0, 12) : "petrolio", mod: modifica(v.mod, adesso) };
}
// un orologio sbagliato non deve poter bloccare una data per sempre: al massimo un giorno nel futuro
const modifica = (m, adesso) => (Number.isFinite(m) ? Math.max(0, Math.min(m, adesso + 864e5)) : 0);

export function unisci(arrivo, salvato, adesso = Date.now()) {
  const mappa = new Map();
  const aggiungi = (id, mod, v) => {
    const prima = mappa.get(id);
    if (!prima || mod > prima.mod || (mod === prima.mod && !v && prima.v)) mappa.set(id, { mod, v });
  };
  for (const fonte of [salvato, arrivo]) {
    for (const x of (Array.isArray(fonte?.voci) ? fonte.voci : []).slice(0, MAX_VOCI)) { const v = voce(x, adesso); if (v) aggiungi(v.id, v.mod, v); }
    for (const c of (Array.isArray(fonte?.canc) ? fonte.canc : []).slice(0, MAX_VOCI * 2)) {
      if (c && /^[\w-]{1,40}$/.test(String(c.id))) aggiungi(String(c.id), modifica(c.mod, adesso), null);
    }
  }
  const voci = [], canc = [];
  for (const [id, { mod, v }] of mappa) {
    if (v) voci.push(v);
    else if (mod > adesso - TENUTA) canc.push({ id, mod });
  }
  return { voci: voci.slice(0, MAX_VOCI), canc };
}

export default {
  async fetch(richiesta, env) {
    const url = new URL(richiesta.url);
    // sola lettura: GET /api/feed/<identificativo> restituisce le date senza id interni né modifiche
    if (url.pathname.startsWith("/api/feed/")) {
      if (richiesta.method !== "GET") return risposta({ errore: "Metodo non consentito" }, 405);
      const id = url.pathname.slice(10).toUpperCase();
      if (!FEED.test(id)) return risposta({ errore: "Non trovato" }, 404);
      const k = await env.DATI.get(await chiaveFeed(id)), dati = k && await env.DATI.get(k, "json");
      if (!dati) return risposta({ errore: "Non trovato" }, 404);
      return risposta({ voci: dati.voci.map(({ nome, data, ora, annuale, colore }) => ({ nome, data, ora, annuale, colore })) });
    }
    if (url.pathname !== "/api/sync" && url.pathname !== "/api/feed") return risposta({ errore: "Non trovato" }, 404);
    if (richiesta.method !== "POST") return risposta({ errore: "Metodo non consentito" }, 405);
    const codice = (richiesta.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").replace(/[-\s]/g, "").toUpperCase();
    if (!CODICE.test(codice)) return risposta({ errore: "Codice non valido" }, 401);
    let corpo = {};
    if (url.pathname === "/api/sync") {
      const testo = await richiesta.text();
      if (testo.length > MAX_BYTE) return risposta({ errore: "Troppi dati" }, 413);
      try { corpo = JSON.parse(testo); } catch { return risposta({ errore: "Richiesta non valida" }, 400); }
    }
    const k = await chiave(codice), salvato = await env.DATI.get(k, "json");
    if (url.pathname === "/api/feed") { // crea (o con ?nuovo=1 sostituisce) l'indirizzo di sola lettura
      if (!salvato) return risposta({ errore: "Codice non trovato" }, 404);
      let id = salvato.feed;
      if (!FEED.test(id || "") || url.searchParams.has("nuovo")) {
        if (id) await env.DATI.delete(await chiaveFeed(id));
        id = casuale(32);
        await env.DATI.put(await chiaveFeed(id), k);
        await env.DATI.put(k, JSON.stringify({ ...salvato, feed: id }));
      }
      return risposta({ id });
    }
    if (!salvato && url.searchParams.has("collega")) return risposta({ errore: "Codice non trovato" }, 404);
    const unito = unisci(corpo, salvato || { voci: [], canc: [] });
    await env.DATI.put(k, JSON.stringify(salvato?.feed ? { ...unito, feed: salvato.feed } : unito));
    return risposta(unito);
  },
};
