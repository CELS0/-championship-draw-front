// Função da Vercel: elenco, times e sorteio compartilhados entre os aparelhos (um JSON no S3 do torneio).
// GET: qualquer um lê. POST: só confere a senha. PUT: grava, com a senha de envio.
// "etag" é a versão: uma gravação feita em cima de uma versão antiga é recusada (409) em vez de apagar a nova.
import { authorize, HOST, presign, REGION, reply } from "./_s3.mjs";

const PATH = "/jogadores/estado/torneio.json";
const MAX_BYTES = 300 * 1024;

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isText = (v, max) => typeof v === "string" && v.length <= max;

export function validState(s) {
  return (
    isObject(s) &&
    Array.isArray(s.roster) && s.roster.length > 0 && s.roster.length <= 300 &&
    s.roster.every((p) => isObject(p) && isText(p.id, 60) && p.id && isText(p.name, 120) && isText(p.photo, 2000) && Number.isInteger(p.bowl)) &&
    Array.isArray(s.teams) && s.teams.length <= 20 &&
    s.teams.every((t) => isObject(t) && (t.name === undefined || isText(t.name, 120)) && (t.logo === undefined || isText(t.logo, 2000))) &&
    isObject(s.draw) && isObject(s.draw.assigned) && Object.values(s.draw.assigned).every((t) => Number.isInteger(t) && t >= 0) &&
    (s.draw.lastId === null || isText(s.draw.lastId, 60))
  );
}

export async function GET(request) {
  const known = new URL(request.url, "http://localhost").searchParams.get("v");
  try {
    const res = await fetch(`https://${HOST}${PATH}`, { cache: "no-store" });
    // Sem permissão de listar, o S3 responde 403 quando o arquivo ainda não existe.
    if (res.status === 403 || res.status === 404) return reply(200, { etag: null });
    if (!res.ok) throw new Error(`S3 GET ${res.status}`);
    const etag = res.headers.get("etag");
    if (known && known === etag) return reply(200, { etag, same: true });
    return reply(200, { etag, state: await res.json() });
  } catch (e) {
    console.error("estado GET", e);
    return reply(502, { error: "Não deu para ler o S3." });
  }
}

export async function POST(request) {
  return authorize(request).error ?? reply(200, { ok: true });
}

export async function PUT(request) {
  const { error, keyId, secret } = authorize(request);
  if (error) return error;
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reply(413, { error: "Dados grandes demais para salvar." });
  let data;
  try { data = JSON.parse(raw); } catch { data = null; }
  if (!isObject(data) || !validState(data.state) || !(data.base === null || /^"[\w-]{1,80}"$/.test(data.base))) return reply(400, { error: "Dados inválidos." });

  const headers = { "content-type": "application/json", ...(data.base ? { "if-match": data.base } : { "if-none-match": "*" }) };
  try {
    const put = await fetch(presign({ method: "PUT", host: HOST, path: PATH, region: REGION, keyId, secret, headers }), { method: "PUT", headers, body: JSON.stringify(data.state) });
    if (put.status === 412 || put.status === 409 || put.status === 404) return reply(409, { error: "Outro aparelho salvou antes." });
    if (!put.ok) {
      console.error("estado PUT", put.status, (await put.text()).slice(0, 500));
      return reply(502, { error: "O S3 recusou a gravação. Confira a permissão da chave." });
    }
    return reply(200, { etag: put.headers.get("etag") });
  } catch (e) {
    console.error("estado PUT", e);
    return reply(502, { error: "Não deu para falar com o S3." });
  }
}
