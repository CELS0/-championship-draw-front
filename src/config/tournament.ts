// Dados do evento. Edite aqui a cada edição.
import { touch } from "../lib/changes";

/** Data e hora do torneio (contagem regressiva da abertura). Horário de Brasília. */
export const DRAW_DATE = new Date("2027-01-02T08:00:00-03:00");

/** Texto exibido abaixo da contagem. */
export const DRAW_INFO = "Sábado, 2 de janeiro de 2027 · 8h";

export type Team = {
  code: string;
  name: string;
  color: string;
  ink: string;
  /** Logo do time. Coloque o arquivo em public/logos/ (PNG com fundo transparente fica melhor).
   *  Se o arquivo não existir, aparece o escudo com a sigla. */
  logo?: string;
};

/** Times padrão. Ordem importa: em cada pote, o 1º sorteado vai para o time 0, o 2º para o time 1… */
const DEFAULT_TEAMS: Team[] = [
  { code: "AS", logo: "/logos/andarilhos.png", name: "Andarilhos do Sertão", color: "#FFCD1E", ink: "#141414" },
  { code: "PAY", logo: "/logos/paysandu.png", name: "Paysandu", color: "#3BA4FF", ink: "#04162B" },
  { code: "BRA", logo: "/logos/bragantino.png", name: "Bragantino", color: "#F2F2F5", ink: "#B0101C" },
  { code: "TOL", logo: "/logos/tolima.png", name: "Tolima", color: "#C8102E", ink: "#FFE9A8" },
];

// ---- Ajustes feitos na área admin (nome e logo), salvos neste navegador ----
export const TEAMS_KEY = "franca-teams-v1";
type TeamOverride = { name?: string; logo?: string };

function loadOverrides(): TeamOverride[] {
  try {
    const list = JSON.parse(localStorage.getItem(TEAMS_KEY) || "[]");
    return Array.isArray(list) ? Array.from(list, (t) => t ?? {}) : [];
  } catch {
    return [];
  }
}

/** Times em uso (padrão + ajustes do admin). Alterado no lugar por updateTeam. */
export const TEAMS: Team[] = DEFAULT_TEAMS.map((t, i) => ({ ...t, ...loadOverrides()[i] }));

/** Nome e logo alterados no admin (o que vai para o salvamento online). */
export const savedTeamOverrides = loadOverrides;

/** Relê os ajustes salvos (depois de receber a versão online). */
export function reloadTeams() {
  const overrides = loadOverrides();
  DEFAULT_TEAMS.forEach((t, i) => { TEAMS[i] = { ...t, ...overrides[i] }; });
}

export function updateTeam(index: number, patch: TeamOverride) {
  const overrides = loadOverrides();
  overrides[index] = { ...overrides[index], ...patch };
  localStorage.setItem(TEAMS_KEY, JSON.stringify(overrides));
  Object.assign(TEAMS[index], patch);
  touch();
}

export function resetTeam(index: number) {
  const overrides = loadOverrides();
  overrides[index] = {};
  localStorage.setItem(TEAMS_KEY, JSON.stringify(overrides));
  TEAMS[index] = { ...DEFAULT_TEAMS[index] };
  touch();
}

/**
 * Patrocinadores exibidos na tela inicial e nas apresentações (nesta ordem).
 * Logos em public/brand/. "tile" é o fundo do quadro da logo; "notice" é um aviso
 * que aparece junto da marca (o de apostas é obrigatório para a Betano).
 */
export type Sponsor = { name: string; logo: string; tile: string; glow: string; pad: boolean; notice?: string };
export const SPONSORS: Sponsor[] = [
  { name: "Betano", logo: "/brand/patrocinador.png", tile: "#FF3C00", glow: "255, 60, 0", pad: false, notice: "18+ · Jogue com responsabilidade" },
  { name: "Fatal Model", logo: "/brand/patrocinador2.webp", tile: "#FFFFFF", glow: "219, 84, 87", pad: true },
];

/** Músicas do sorteio (arquivos no S3 do torneio). */
export const MUSIC = {
  /** Tela de abertura, em loop (a do site antigo, "Champions League"). */
  opening: "https://torneio-dos-francas.s3.us-east-1.amazonaws.com/assets/apresentcao.c6bdc05c.mp3",
  /** Fundo, em loop, enquanto o som estiver ligado. */
  background: "https://torneio-dos-francas.s3.us-east-1.amazonaws.com/assets/durante.cbd1b061.mp3",
  /** Roleta: toca nos últimos 5 s antes da parada. */
  roulette: "https://torneio-dos-francas.s3.us-east-1.amazonaws.com/assets/5segundos.ad5cb2b5.mp3",
  /** Revelação do jogador sorteado. */
  reveal: "https://torneio-dos-francas.s3.us-east-1.amazonaws.com/assets/musica-impactante-para-formaturas-apresentacoes-espetaculos-4-jv808tp-you_JyEwruoI.7d46c82c.mp3",
};

/**
 * Momento (em segundos) do golpe final dentro da música da roleta ("5segundos.mp3").
 * A faixa é tocada de forma que esse golpe caia exatamente quando a roleta para.
 * Batidas da contagem: 0,69 · 1,78 · 2,85 · 3,92 · 4,99 · 6,05 s.
 */
export const ROULETTE_HIT_AT = 6.05;
