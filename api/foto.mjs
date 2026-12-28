// Função da Vercel: recebe a foto do jogador e grava no S3 do torneio.
// Variáveis na Vercel: S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY e UPLOAD_PASSWORD.
// A senha é própria do envio: a do admin fica no código do site e qualquer um consegue ler.
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const HOST = "torneifranca.s3.us-east-1.amazonaws.com";
const REGION = "us-east-1";
const MAX_BYTES = 2 * 1024 * 1024;

const sha = (v) => createHash("sha256").update(v).digest();
const hmac = (key, v) => createHmac("sha256", key).update(v).digest();
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** O tipo vem do conteúdo do arquivo, não do que o navegador declarou. */
export function sniff(b) {
  if (b.length > 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
    if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ["png", "image/png"];
    if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return ["webp", "image/webp"];
  }
  return null;
}

/** URL assinada (AWS Signature V4). */
export function presign({ method, host, path, region, keyId, secret, now = new Date(), expires = 60, headers = {} }) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const scope = `${stamp.slice(0, 8)}/${region}/s3/aws4_request`;
  const all = Object.entries({ host, ...headers }).sort(([a], [b]) => (a < b ? -1 : 1));
  const signed = all.map(([k]) => k).join(";");
  const query = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${keyId}/${scope}`],
    ["X-Amz-Date", stamp],
    ["X-Amz-Expires", String(expires)],
    ["X-Amz-SignedHeaders", signed],
  ].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
  const canonical = [method, path, query, ...all.map(([k, v]) => `${k}:${v}`), "", signed, "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", stamp, scope, sha(canonical).toString("hex")].join("\n");
  const key = [stamp.slice(0, 8), region, "s3", "aws4_request"].reduce(hmac, `AWS4${secret}`);
  return `https://${host}${path}?${query}&X-Amz-Signature=${hmac(key, toSign).toString("hex")}`;
}

export async function POST(request) {
  const { S3_ACCESS_KEY_ID: keyId, S3_SECRET_ACCESS_KEY: secret, UPLOAD_PASSWORD: password } = process.env;
  if (!keyId || !secret || !password) return reply(503, { error: "O envio de fotos ainda não foi configurado na Vercel." });
  if (!timingSafeEqual(sha(request.headers.get("x-upload-password") ?? ""), sha(encodeURIComponent(password)))) return reply(401, { error: "Senha de envio incorreta." });

  if (Number(request.headers.get("content-length")) > MAX_BYTES) return reply(413, { error: "Imagem muito grande." });
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_BYTES) return reply(413, { error: "Imagem muito grande." });
  const kind = sniff(body);
  if (!kind) return reply(415, { error: "Use uma imagem JPG, PNG ou WEBP." });

  // Nome sempre novo: um envio nunca substitui uma foto que já existe.
  const path = `/jogadores/${randomUUID()}.${kind[0]}`;
  const headers = { "content-type": kind[1] };
  try {
    const put = await fetch(presign({ method: "PUT", host: HOST, path, region: REGION, keyId, secret, headers }), { method: "PUT", headers, body });
    if (!put.ok) {
      console.error("S3 PUT", put.status, (await put.text()).slice(0, 500));
      return reply(502, { error: "O S3 recusou a imagem. Confira a permissão da chave." });
    }
    const url = `https://${HOST}${path}`;
    const check = await fetch(url, { method: "HEAD" });
    if (!check.ok) return reply(502, { error: "A imagem foi salva, mas o S3 não deixa abri-la. Libere a leitura pública da pasta jogadores/." });
    return reply(200, { url });
  } catch (e) {
    console.error("S3", e);
    return reply(502, { error: "Não deu para falar com o S3. Tente de novo." });
  }
}
