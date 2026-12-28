// Função da Vercel: recebe a foto do jogador e grava no S3 do torneio.
// Variáveis na Vercel: S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY e UPLOAD_PASSWORD.
// A senha é própria do envio: a do admin fica no código do site e qualquer um consegue ler.
import { randomUUID } from "node:crypto";
import { authorize, HOST, presign, REGION, reply } from "./_s3.mjs";

const MAX_BYTES = 2 * 1024 * 1024;

/** O tipo vem do conteúdo do arquivo, não do que o navegador declarou. */
export function sniff(b) {
  if (b.length > 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
    if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ["png", "image/png"];
    if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return ["webp", "image/webp"];
  }
  return null;
}

export async function POST(request) {
  const { error, keyId, secret } = authorize(request);
  if (error) return error;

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
