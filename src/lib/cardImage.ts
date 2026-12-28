import type { Team } from "../config/tournament";
import type { IPlay } from "../services/api";
import { cardName, displayName, initials, PLACEHOLDER_PHOTO } from "./cards";
import { designOf } from "./designs";
import { overallOf, positionOf, STAT_KEYS, statLabels, statsOf } from "./attributes";

// Desenha a carta em PNG com as mesmas medidas de ui/PlayerCard.scss: posições na escala da carta
// modelo (147 × 225) e fontes em "em". Se mudar uma medida lá, mude aqui também.
const U = 8; // pixels por unidade da carta modelo → 1176 × 1800
const EM = U / 0.1191;
const W = 147 * U;
const H = 225 * U;
const CONDENSED = '"Roboto Condensed", Roboto, sans-serif';
const NAME_FONT = '"Schibsted Grotesk", Roboto, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("Não deu para abrir uma das imagens da carta."));
    img.src = src;
  });
}

/** Baixa a imagem pelo fetch: desenhar direto o link de outro site bloquearia a exportação do canvas. */
async function loadRemote(url: string, blocked: string): Promise<HTMLImageElement> {
  let blob: Blob;
  try {
    const res = await fetch(url, { cache: "reload" });
    if (!res.ok) throw new Error();
    blob = await res.blob();
  } catch {
    throw new Error(blocked);
  }
  const src = URL.createObjectURL(blob);
  try {
    return await loadImage(src);
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Texto centralizado em x, com o meio da linha em midY, como o line-height do CSS. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, midY: number, weight: number, size: number, family: string, maxWidth = Infinity) {
  ctx.font = `${weight} ${size}px ${family}`;
  const wide = ctx.measureText(value).width;
  if (wide > maxWidth) ctx.font = `${weight} ${(size * maxWidth) / wide}px ${family}`;
  const m = ctx.measureText(value);
  ctx.fillText(value, x, midY + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
}

/** Escudo do torneio, igual ao TournamentBadge da carta (viewBox 34 × 38). */
function badge(ctx: CanvasRenderingContext2D, centerX: number, top: number, height: number) {
  const k = height / 38;
  ctx.save();
  ctx.translate(centerX - 17 * k, top);
  ctx.scale(k, k);
  ctx.fillStyle = "#FFCD1E";
  ctx.fill(new Path2D("M17 1 L32 6 V18 C32 28 25 34 17 37 C9 34 2 28 2 18 V6 Z"));
  ctx.fillStyle = "#0B0F26";
  ctx.fill(new Path2D("M17 6 L27 9.5 V18 C27 25 22.5 29.5 17 32 C11.5 29.5 7 25 7 18 V9.5 Z"));
  ctx.fillStyle = "#FFCD1E";
  ctx.font = `800 13px "Barlow Condensed", ${CONDENSED}`;
  ctx.fillText("TF", 17, 24);
  ctx.restore();
}

export async function renderCard(player: IPlay, team?: Team): Promise<Blob> {
  const design = designOf(player);
  const name = cardName(player.name);
  const pos = positionOf(player);
  const stats = statsOf(player);
  const labels = statLabels(pos);
  const hasPhoto = !!player.photo && player.photo !== PLACEHOLDER_PHOTO;
  const fonts = [`700 40px ${CONDENSED}`, `600 40px ${CONDENSED}`, `500 40px ${CONDENSED}`, `800 40px ${NAME_FONT}`, '800 40px "Barlow Condensed"'];
  const [art, photo, crest] = await Promise.all([
    loadImage(design.img),
    hasPhoto ? loadRemote(player.photo, "O site dessa foto não permite baixar. No admin, use “Enviar imagem” e tente de novo.") : null,
    team?.logo ? loadRemote(team.logo, `Não deu para abrir a logo do ${team.name}. No admin, envie a logo do computador.`) : null,
    Promise.all(fonts.map((f) => document.fonts.load(f, `${name} 0123456789`))),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(art, 0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = design.ink;

  const [px, py, pw, ph] = [37 * U, 24 * U, 104 * U, 125 * U];
  if (photo) {
    // object-fit: cover, posição center 25%, com as bordas sumindo
    const layer = document.createElement("canvas");
    layer.width = pw;
    layer.height = ph;
    const l = layer.getContext("2d")!;
    l.imageSmoothingQuality = "high";
    const k = Math.max(pw / photo.naturalWidth, ph / photo.naturalHeight);
    const [iw, ih] = [photo.naturalWidth * k, photo.naturalHeight * k];
    l.drawImage(photo, (pw - iw) / 2, (ph - ih) * 0.25, iw, ih);
    l.globalCompositeOperation = "destination-in";
    [[l.createLinearGradient(0, 0, pw, 0), 0.22], [l.createLinearGradient(0, 0, 0, ph), 0.14]].forEach(([g, start]) => {
      const fade = g as CanvasGradient;
      fade.addColorStop(0, "transparent");
      fade.addColorStop(start as number, "#000");
      fade.addColorStop(0.88, "#000");
      fade.addColorStop(1, "transparent");
      l.fillStyle = fade;
      l.fillRect(0, 0, pw, ph);
    });
    ctx.drawImage(layer, px, py);
  } else {
    ctx.globalAlpha = 0.75;
    text(ctx, initials(displayName(player.name)), px + pw / 2, py + ph / 2, 700, 5 * EM, CONDENSED);
    ctx.globalAlpha = 1;
  }

  text(ctx, String(overallOf(player)), 26 * U, 32.5 * U + 1.5 * EM, 700, 3 * EM, CONDENSED);
  text(ctx, pos, 26 * U, 56 * U + 0.75 * EM, 500, 1.5 * EM, CONDENSED);
  if (crest) {
    // object-fit: contain em 2.6em × 2.9em
    const [bw, bh] = [2.6 * EM, 2.9 * EM];
    const k = Math.min(bw / (crest.naturalWidth || bw), bh / (crest.naturalHeight || bh));
    const [cw, ch] = [(crest.naturalWidth || bw) * k, (crest.naturalHeight || bh) * k];
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 0.25 * EM;
    ctx.shadowOffsetY = 0.15 * EM;
    ctx.drawImage(crest, 26 * U - cw / 2, 71 * U + (bh - ch) / 2, cw, ch);
    ctx.restore();
  } else badge(ctx, 26 * U, 71 * U, 2.9 * EM);
  text(ctx, name, W / 2, 161 * U, 800, (name.length > 14 ? 1.2 : name.length > 10 ? 1.45 : 1.6) * EM, NAME_FONT, 131 * U);
  STAT_KEYS.forEach((k, i) => {
    const x = (7.5 + (129 / 6) * (i + 0.5)) * U;
    text(ctx, labels[k].short, x, 170 * U + 0.55 * EM, 500, 1.1 * EM, CONDENSED);
    text(ctx, String(stats[k]), x, 170 * U + (1.1 + 0.18 + 0.75) * EM, 600, 1.5 * EM, CONDENSED);
  });

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Não deu para gerar o PNG."))), "image/png"));
}

export async function downloadCard(player: IPlay, team?: Team, suffix = "") {
  const url = URL.createObjectURL(await renderCard(player, team));
  const slug = player.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const a = document.createElement("a");
  a.href = url;
  a.download = `carta-${slug || "jogador"}${suffix}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
