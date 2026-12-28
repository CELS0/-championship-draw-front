const PASSWORD_KEY = "franca-upload-pass";
const MAX_SIDE = 1000;

export class WrongPassword extends Error {}

// Fica no aparelho até "Desconectar": o sorteio e o admin podem estar em abas diferentes.
export const savedPassword = () => localStorage.getItem(PASSWORD_KEY) ?? "";
export const savePassword = (password: string) => localStorage.setItem(PASSWORD_KEY, password);
export const forgetPassword = () => localStorage.removeItem(PASSWORD_KEY);

/** Reduz a foto no navegador: envio rápido e carta leve. Mantém a transparência quando houver. */
async function shrink(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const el = new Image();
      el.onload = () => ok(el);
      el.onerror = () => fail(new Error("Não deu para abrir essa imagem. Use JPG, PNG ou WEBP."));
      el.src = src;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    return await new Promise<Blob>((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Não deu para preparar a imagem."))), type, 0.9)
    );
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Envia a foto para o S3 do torneio (api/foto.mjs) e devolve o link público. */
export async function uploadPhoto(file: File, password: string): Promise<string> {
  const body = await shrink(file);
  let res: Response;
  try {
    res = await fetch("/api/foto", { method: "POST", headers: { "content-type": "application/octet-stream", "x-upload-password": encodeURIComponent(password) }, body });
  } catch {
    throw new Error("Sem conexão. Tente de novo.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    forgetPassword();
    throw new WrongPassword(data.error);
  }
  if (!res.ok || !data.url) throw new Error(data.error || "Não deu para enviar a imagem.");
  savePassword(password);
  return data.url;
}
