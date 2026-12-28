// Peças comuns das funções da Vercel que falam com o S3 (o "_" evita que este arquivo vire uma rota).
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const HOST = "torneifranca.s3.us-east-1.amazonaws.com";
export const REGION = "us-east-1";

export const sha = (v) => createHash("sha256").update(v).digest();
const hmac = (key, v) => createHmac("sha256", key).update(v).digest();
export const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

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

/** Confere configuração e senha de envio. Devolve a resposta de erro ou as chaves. */
export function authorize(request) {
  const { S3_ACCESS_KEY_ID: keyId, S3_SECRET_ACCESS_KEY: secret, UPLOAD_PASSWORD: password } = process.env;
  if (!keyId || !secret || !password) return { error: reply(503, { error: "O envio ainda não foi configurado na Vercel." }) };
  if (!timingSafeEqual(sha(request.headers.get("x-upload-password") ?? ""), sha(encodeURIComponent(password)))) return { error: reply(401, { error: "Senha de envio incorreta." }) };
  return { keyId, secret };
}
