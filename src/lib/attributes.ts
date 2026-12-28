import type { IPlay, Stats } from "../services/api";

/** Posições do futsal. */
export const POSITIONS: Array<{ code: string; name: string }> = [
  { code: "GOL", name: "Goleiro" },
  { code: "FIX", name: "Fixo" },
  { code: "ALA", name: "Ala" },
  { code: "PIV", name: "Pivô" },
];
export const DEFAULT_POSITION = "ALA";

export const STAT_KEYS: Array<keyof Stats> = ["rit", "fin", "pas", "con", "def", "fis"];

/** Siglas dos atributos, como na carta do FIFA em português. O goleiro tem siglas próprias. */
const LINE_LABELS: Record<keyof Stats, { short: string; name: string }> = {
  rit: { short: "RIT", name: "Ritmo" },
  fin: { short: "FIN", name: "Finalização" },
  pas: { short: "PAS", name: "Passe" },
  con: { short: "CON", name: "Condução" },
  def: { short: "DEF", name: "Defesa" },
  fis: { short: "FÍS", name: "Físico" },
};
const GK_LABELS: Record<keyof Stats, { short: string; name: string }> = {
  rit: { short: "ELA", name: "Elasticidade" },
  fin: { short: "MAN", name: "Manejo" },
  pas: { short: "CHU", name: "Chute" },
  con: { short: "REF", name: "Reflexos" },
  def: { short: "VEL", name: "Velocidade" },
  fis: { short: "POS", name: "Posicionamento" },
};

export function statLabels(position: string) {
  return position === "GOL" ? GK_LABELS : LINE_LABELS;
}

/** Peso de cada atributo no geral, por posição. */
const WEIGHTS: Record<string, Stats> = {
  GOL: { rit: 0.2, fin: 0.2, pas: 0.1, con: 0.25, def: 0.05, fis: 0.2 },
  FIX: { rit: 0.1, fin: 0.1, pas: 0.2, con: 0.1, def: 0.3, fis: 0.2 },
  ALA: { rit: 0.25, fin: 0.15, pas: 0.2, con: 0.25, def: 0.05, fis: 0.1 },
  PIV: { rit: 0.1, fin: 0.3, pas: 0.15, con: 0.15, def: 0.05, fis: 0.25 },
};

/**
 * Perfil de cada posição nos atributos provisórios (somado à base do pote).
 * Goleiro: ELA (rit), MAN (fin), CHU (pas), REF (con), VEL (def), POS (fis).
 */
const PROFILES: Record<string, Stats> = {
  GOL: { rit: 5, fin: 3, pas: -6, con: 7, def: -7, fis: 4 },
  FIX: { rit: -3, fin: -5, pas: 3, con: -2, def: 8, fis: 4 },
  ALA: { rit: 0, fin: 0, pas: 0, con: 0, def: 0, fis: 0 },
  PIV: { rit: -4, fin: 7, pas: 0, con: 0, def: -5, fis: 6 },
};

/** Características do goleiro (chaves de Stats com o significado de goleiro), para a dica no admin. */
export const GK_TRAITS = "Elasticidade, Manejo (pegar a bola), Chute/reposição, Reflexos, Velocidade e Posicionamento";

export const clampStat = (n: number) => Math.max(1, Math.min(99, Math.round(n)));

/** Número pseudoaleatório estável (0–1) a partir de um texto. */
function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Atributos provisórios quando o admin ainda não preencheu: dependem do pote
 * (pote 1 ≈ 86, cai ~3 por pote) e variam de forma estável por jogador.
 */
export function defaultStats(player: Pick<IPlay, "id" | "bowl">, position: string = DEFAULT_POSITION): Stats {
  const base = Math.max(58, 88 - (player.bowl - 1) * 3.2);
  const profile = PROFILES[position] ?? PROFILES[DEFAULT_POSITION];
  const out = {} as Stats;
  STAT_KEYS.forEach((k) => {
    out[k] = clampStat(base + profile[k] + (hash01(player.id + k) - 0.5) * 16);
  });
  return out;
}

export function positionOf(player: IPlay): string {
  return player.position || DEFAULT_POSITION;
}

export function statsOf(player: IPlay): Stats {
  return player.stats ?? defaultStats(player, positionOf(player));
}

export const isGoalkeeper = (player: IPlay) => positionOf(player) === "GOL";

export function computeOverall(stats: Stats, position: string): number {
  const w = WEIGHTS[position] ?? WEIGHTS[DEFAULT_POSITION];
  return clampStat(STAT_KEYS.reduce((sum, k) => sum + stats[k] * w[k], 0));
}

/** Geral: o valor manual do admin, ou calculado pelos atributos e pela posição. */
export function overallOf(player: IPlay): number {
  return player.overall ?? computeOverall(statsOf(player), positionOf(player));
}
