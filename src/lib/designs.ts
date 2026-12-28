import type { IPlay } from "../services/api";
import { getPlayers } from "../services/api";

export type CardDesign = {
  key: string;
  name: string;
  /** Arte da carta sem textos (588 × 900, fundo transparente), em public/cards/. */
  img: string;
  /** Cor do texto, medida na carta modelo. */
  ink: string;
};

const d = (n: string, name: string, ink: string): CardDesign => ({ key: `modelo-${n}`, name, img: `/cards/${n}.webp`, ink });

/** 30 modelos extraídos das imagens de cartas_modelos/, na mesma ordem. */
export const DESIGNS: CardDesign[] = [
  d("01", "Cristal Azul", "#fbfbfc"),
  d("02", "Mármore e Ouro", "#4d3e14"),
  d("03", "Prisma Negro", "#f7e090"),
  d("04", "Manto Vermelho", "#fafafa"),
  d("05", "Relâmpago", "#e4e745"),
  d("06", "Hexágonos", "#ffffff"),
  d("07", "Neon", "#ddf8fb"),
  d("08", "Troféu Roxo", "#ffffff"),
  d("09", "Estrela Azul", "#ffffff"),
  d("10", "Natal", "#ffffff"),
  d("11", "Energia Rosa", "#ffffff"),
  d("12", "Ouro Facetado", "#431704"),
  d("13", "Cristal Roxo", "#ffffff"),
  d("14", "Ruínas de Ouro", "#f7e6d2"),
  d("15", "Ouro Clássico", "#431602"),
  d("16", "Mármore Triangular", "#554932"),
  d("17", "Noite Dourada", "#f1c673"),
  d("18", "Esmeralda", "#f1c774"),
  d("19", "Ouro Negro", "#f6ca75"),
  d("20", "Rocha de Fogo", "#f2e1c2"),
  d("21", "Bola Estrelada", "#ffffff"),
  d("22", "Ouro Raiado", "#3f1200"),
  d("23", "Gelo", "#ffffff"),
  d("24", "Fogo", "#ffffff"),
  d("25", "Leque Azul", "#594d2c"),
  d("26", "Triângulo Rubro", "#ffffff"),
  d("27", "Bronze Imperial", "#ffffff"),
  d("28", "Estilhaços", "#ffffff"),
  d("29", "Estádio Estrelado", "#ffffff"),
  d("30", "Seta Neon", "#ffffff"),
];

/** Baixa as artes antes da roleta, para nenhuma carta aparecer vazia no giro. */
const preloaded: HTMLImageElement[] = [];
export function preloadDesigns() {
  if (preloaded.length) return;
  DESIGNS.forEach((x) => {
    const img = new Image();
    img.src = x.img;
    preloaded.push(img);
  });
}

const BY_KEY = new Map(DESIGNS.map((x) => [x.key, x]));

/**
 * Design da carta: o escolhido no admin ou, se nenhum, distribuído automaticamente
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
