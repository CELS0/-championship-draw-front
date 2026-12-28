import type { IPlay } from "../services/api";
import { getPlayers } from "../services/api";

/** Textura desenhada por cima do fundo da carta (ver PlayerCard.scss, classes .pfx-*). */
export type CardFx = "none" | "stripes" | "rays" | "dots" | "grid" | "waves" | "cross" | "glitter" | "tiger" | "lines";
/** Recorte da carta (ver PlayerCard.scss, classes .pshape-*). */
export type CardShape = "classic" | "crown" | "flat" | "hex";

export type CardDesign = {
  key: string;
  name: string;
  /** Fundo em CSS (um ou mais gradientes). */
  bg: string;
  /** Cor do texto. */
  ink: string;
  /** Cor das linhas e da moldura. */
  accent: string;
  fx: CardFx;
  shape: CardShape;
};

const d = (key: string, name: string, bg: string, ink: string, accent: string, fx: CardFx, shape: CardShape = "classic"): CardDesign => ({ key, name, bg, ink, accent, fx, shape });

/** 38 designs originais, inspirados nos estilos de cartas de futebol (sem artes de terceiros). */
export const DESIGNS: CardDesign[] = [
  d("ouro", "Ouro Clássico", "linear-gradient(160deg,#fff1a8,#f2c94c 40%,#c99a1d 75%,#8a6510)", "#3a2600", "#7a5a10", "stripes"),
  d("ouro-raro", "Ouro Raro", "radial-gradient(120% 80% at 50% 0%,#fff6c2,#ffd23f 45%,#d39a00 80%,#8f6400)", "#2e1e00", "#8f6400", "rays", "crown"),
  d("prata", "Prata Clássica", "linear-gradient(160deg,#ffffff,#d5dbe4 45%,#9aa4b2 80%,#6b7482)", "#1a1f28", "#5b6472", "stripes"),
  d("prata-rara", "Prata Rara", "radial-gradient(120% 80% at 50% 0%,#ffffff,#e3e8ef 40%,#a9b3c1 80%,#6f7a89)", "#151a22", "#5b6472", "rays", "crown"),
  d("bronze", "Bronze Clássico", "linear-gradient(160deg,#f6cfa5,#cf8d52 45%,#9c5a26 80%,#5e3110)", "#2a1306", "#6e3e16", "stripes"),
  d("bronze-raro", "Bronze Raro", "radial-gradient(120% 80% at 50% 0%,#ffdcb8,#e09a5a 45%,#a8612b 80%,#5e3110)", "#2a1306", "#6e3e16", "rays", "crown"),
  d("noite-ouro", "Noite de Ouro", "linear-gradient(165deg,#3a3a3a,#141414 45%,#050505)", "#f5d27a", "#c9a24a", "lines"),
  d("azul-real", "Azul Real", "radial-gradient(110% 70% at 50% 10%,#3d7bff,#1238a8 50%,#06164d)", "#ffe9a8", "#ffd36b", "glitter", "crown"),
  d("lenda-branca", "Lenda Branca", "linear-gradient(160deg,#ffffff,#f4ecd8 45%,#e0cc98 85%,#c4a564)", "#5a4100", "#b8902f", "rays", "hex"),
  d("heroi-roxo", "Herói Roxo", "linear-gradient(160deg,#c56bff,#7b2ff7 45%,#3b0a8f 85%)", "#ffffff", "#f1d4ff", "grid"),
  d("neon-rosa", "Neon Rosa", "linear-gradient(160deg,#ff5fb0,#ff2d95 35%,#9b00ff 85%)", "#ffffff", "#ffe0f2", "waves"),
  d("esmeralda", "Esmeralda", "linear-gradient(160deg,#5ff0b0,#00a86b 45%,#003d2b 90%)", "#eafff4", "#b8ffdc", "cross"),
  d("rubi", "Rubi", "radial-gradient(110% 70% at 50% 10%,#ff4d5e,#b3001b 50%,#3d0008)", "#ffe3e3", "#ffb3b8", "rays"),
  d("safira", "Safira", "linear-gradient(160deg,#4f8dff,#0f52ba 45%,#001f54 90%)", "#ffffff", "#bcd6ff", "waves", "hex"),
  d("fogo", "Fogo", "radial-gradient(120% 90% at 50% 100%,#ffe066,#ffb800 30%,#ff4e00 65%,#8a1500)", "#2b0a00", "#7a1d00", "rays", "flat"),
  d("gelo", "Gelo", "linear-gradient(160deg,#ffffff,#d9f4ff 40%,#8fd8ff 80%,#3aa7e0)", "#002a40", "#2b7fae", "cross"),
  d("eletrico", "Elétrico", "linear-gradient(160deg,#16164a,#0b0b2e 55%,#02020f)", "#00f0ff", "#00b8d4", "grid", "hex"),
  d("toxico", "Tóxico", "linear-gradient(160deg,#e3ff7a,#b0fc0b 40%,#4f8a00 80%,#1b3d00)", "#0b1a00", "#2d5a00", "dots"),
  d("por-do-sol", "Pôr do Sol", "linear-gradient(170deg,#ffd194,#ff7e5f 40%,#c2457a 70%,#5b2a86)", "#ffffff", "#ffe2c4", "lines"),
  d("oceano", "Oceano", "linear-gradient(170deg,#7ee8fa,#00c6ff 35%,#0072ff 75%,#003a8c)", "#ffffff", "#d6f5ff", "waves", "flat"),
  d("galaxia", "Galáxia", "radial-gradient(60% 40% at 30% 30%,rgba(255,80,200,.55),transparent 70%),radial-gradient(60% 45% at 75% 65%,rgba(80,160,255,.5),transparent 70%),linear-gradient(160deg,#2a0a55,#12002b 60%,#05000f)", "#ffffff", "#d9c8ff", "glitter"),
  d("carbono", "Carbono", "repeating-linear-gradient(45deg,#2a2a2a 0 6px,#1c1c1c 6px 12px),linear-gradient(#1c1c1c,#0c0c0c)", "#e6e6e6", "#9a9a9a", "none", "hex"),
  d("grafite-lima", "Grafite & Lima", "linear-gradient(160deg,#444,#262626 50%,#111)", "#b0fc0b", "#86c400", "stripes"),
  d("champagne", "Champagne", "linear-gradient(160deg,#fff8ec,#f7e7ce 40%,#d4b483 85%)", "#4a3410", "#a07a3a", "dots", "crown"),
  d("ouro-rose", "Ouro Rosé", "linear-gradient(160deg,#ffe3e0,#f4b8b8 40%,#b76e79 85%)", "#3d1218", "#8c4652", "rays"),
  d("retro-90", "Retrô 90", "linear-gradient(160deg,#00d1c1,#00a5a0 40%,#6c2bd9 85%)", "#ffffff", "#fff27a", "stripes", "flat"),
  d("arco-iris", "Arco-íris", "conic-gradient(from 200deg at 50% 40%,#ff5f6d,#ffc371,#c6ff6b,#4fd1ff,#8b5cff,#ff5fd1,#ff5f6d)", "#ffffff", "#ffffff", "rays"),
  d("holografico", "Holográfico", "linear-gradient(135deg,#f6d5ff,#c9f0ff 25%,#e8ffd5 50%,#ffe9c9 75%,#f6d5ff)", "#1a1a40", "#6a5acd", "glitter", "hex"),
  d("vulcao", "Vulcão", "linear-gradient(180deg,#1a0000,#3b0505 45%,#a31500 80%,#ff5a00)", "#ffcf99", "#ff8a3d", "lines"),
  d("floresta", "Floresta", "linear-gradient(160deg,#4e8a2a,#2d5016 50%,#0f2408)", "#eaf7cf", "#b9dd85", "cross"),
  d("deserto", "Deserto", "linear-gradient(170deg,#f7dfb0,#e6c38a 40%,#a8743a 90%)", "#3a2200", "#7d5320", "waves"),
  d("tigre", "Tigre", "linear-gradient(160deg,#ffc35a,#ff9a1f 45%,#d26a00)", "#1a0d00", "#3a1d00", "tiger"),
  d("franca", "França", "linear-gradient(180deg,#0b1440 0 60%,#ffcd1e 60% 63%,#0b1440 63%)", "#ffcd1e", "#ffcd1e", "stripes", "crown"),
  d("craque", "Craque da Partida", "radial-gradient(110% 70% at 50% 10%,#2fd16b,#0b7a37 50%,#032611)", "#ecffd9", "#b0fc0b", "rays"),
  d("marmore", "Mármore", "radial-gradient(80% 30% at 20% 30%,rgba(160,160,170,.35),transparent 70%),radial-gradient(70% 25% at 80% 70%,rgba(140,140,150,.3),transparent 70%),linear-gradient(160deg,#ffffff,#eceef2 50%,#c9cdd4)", "#1f2228", "#7a808a", "waves", "flat"),
  d("prisma", "Prisma", "linear-gradient(160deg,#ff4fd8,#a23cff 40%,#333399 85%)", "#ffffff", "#ffd6f7", "grid"),
  d("aurora", "Aurora", "linear-gradient(170deg,#00ffa3,#00b8a9 30%,#6a00ff 70%,#0a0026)", "#ffffff", "#c8fff0", "waves", "hex"),
  d("diamante-negro", "Diamante Negro", "radial-gradient(100% 60% at 50% 0%,#3a3f4a,#0d0f14 60%,#000)", "#e8eef5", "#b9c3cf", "glitter", "crown"),
];

const BY_KEY = new Map(DESIGNS.map((x) => [x.key, x]));

/**
 * Design da carta: o escolhido no admin ou, se nenhum, um diferente para cada jogador
 * (pela ordem dos ids no elenco, então não muda quando o jogador troca de pote).
 */
export function designOf(player: Pick<IPlay, "id" | "design">): CardDesign {
  if (player.design && BY_KEY.has(player.design)) return BY_KEY.get(player.design)!;
  const ids = getPlayers().map((p) => p.id).sort();
  const i = ids.indexOf(player.id);
  if (i >= 0) return DESIGNS[i % DESIGNS.length];
  let h = 0;
  for (let k = 0; k < player.id.length; k++) h = (h * 31 + player.id.charCodeAt(k)) >>> 0;
  return DESIGNS[h % DESIGNS.length];
}
