import { useEffect, useMemo, useRef } from "react";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { PlayerCard } from "../ui/PlayerCard";

const WINDOW = 1200; // largura da janela da roleta (horizontal)
const STEP = 214; // largura da carta (190) + espaço (24)
const HALF = 95;
// Vertical (celular): altura da carta (268) + espaço (22); a altura da janela é medida na tela.
const STEP_V = 290;
const HALF_V = 134;
const FIRST = 2; // carta centralizada no início
const CARDS = 56; // cartas na fita
const LAND_FROM = 34; // a parada é sorteada a partir desta carta

type Props = {
  candidates: IPlay[];
  landed: boolean;
  /** Chamado quando a roleta para: o jogador com mais área na moldura e essa área em %. */
  onLanded: (winner: IPlay, share: number) => void;
  /** Celular em pé: as cartas passam de cima para baixo. */
  vertical?: boolean;
};

/** Número aleatório em [0, 1) do gerador criptográfico do navegador. */
function random(): number {
  const buf = new Uint32Array(1);
  window.crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}
const rand = (min: number, max: number) => min + random() * (max - min);

/** Embaralha (Fisher–Yates) para a ordem das cartas não entregar nada. */
function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const hermite = (x: number) => 3 * x * x - 2 * x * x * x;

type Path = { total: number; at: (ms: number) => number; end: number };

/**
 * Giro com final imprevisível, em "posição de carta" (k = carta k centralizada):
 *  1. giro e freada suave (Hermite) até perto do ponto de parada;
 *  2. rastejada desacelerando até parar;
 *  3. às vezes passa do ponto e, depois de uma pausa, volta para trás até o ponto final,
 *     sem nunca deixar a carta seguinte com mais área (a volta não troca o vencedor).
 * Todos os tempos têm alguns milissegundos aleatórios.
 */
function buildPath(start: number, end: number): Path {
  // A volta nunca troca o vencedor: na pausa, a carta com mais área na moldura continua sendo
  // a mesma do ponto final (o ponto passado fica antes da metade da carta seguinte).
  const room = Math.round(end) + 0.46 - end; // quanto dá para avançar sem a próxima carta passar a ter mais área
  const rollBack = room > 0.12 && random() < 0.5;
  const over = rollBack ? room * rand(0.45, 1) : 0; // quanto passa do ponto antes de voltar
  const stop1 = end + over;
  const t1 = rand(4400, 5600); // giro + freada
  const t2 = rand(2300, 3300); // rastejada até parar
  const d = rand(0.8, 1.05); // cartas percorridas na rastejada
  const v1 = (2 * d) / t2; // velocidade no início da rastejada (para em t2)
  const L = stop1 - d - start;
  const v0 = (3 * L) / t1 - 2 * v1;
  const pause = rollBack ? rand(180, 520) : 0;
  const tb = rollBack ? rand(650, 1250) : 0; // volta
  return {
    total: t1 + t2 + pause + tb,
    end,
    at(ms) {
      if (ms <= 0) return start;
      if (ms < t1) {
        const x = ms / t1;
        return start + L * hermite(x) + t1 * v0 * (x - 2 * x * x + x * x * x) + t1 * v1 * (x * x * x - x * x);
      }
      if (ms < t1 + t2) {
        const tau = ms - t1;
        return start + L + v1 * tau - (0.5 * v1 * tau * tau) / t2;
      }
      if (ms < t1 + t2 + pause) return stop1;
      const x = Math.min(1, (ms - t1 - t2 - pause) / Math.max(1, tb));
      return stop1 - over * hermite(x);
    },
  };
}

/**
 * Roleta horizontal. O resultado é decidido por ela: a parada é sorteada uniformemente
 * ao longo de uma volta inteira de cartas (todos com a mesma chance) e, ao parar,
 * vence a carta com mais área dentro da moldura. Depois ela encaixa no centro.
 */
export function Reel({ candidates, landed, onLanded, vertical = false }: Props) {
  const seq = useMemo(() => {
    const order = shuffle(candidates);
    return Array.from({ length: CARDS }, (_, i) => order[i % order.length]);
  }, [candidates]);

  const strip = useRef<HTMLDivElement>(null);
  const frameEl = useRef<HTMLDivElement>(null);
  const windowEl = useRef<HTMLDivElement>(null);
  const win = useRef(vertical ? 600 : WINDOW);
  const xAt = (k: number) => (vertical ? win.current / 2 - (k * STEP_V + HALF_V) : WINDOW / 2 - (k * STEP + HALF));
  const move = (px: number) => (vertical ? `translateY(${px}px)` : `translateX(${px}px)`);

  useEffect(() => {
    // Parada uniforme numa volta inteira: cada jogador ocupa exatamente 1 carta de largura dela.
    if (vertical && windowEl.current) win.current = windowEl.current.clientHeight;
    const end = LAND_FROM - 0.5 + random() * candidates.length;
    const path = buildPath(FIRST, end);
    const total = path.total;
    const stopSuspenseFx = sound.suspense(total);
    sound.startRoulette(total);
    const stopSuspense = (natural = false) => { stopSuspenseFx(); sound.stopRoulette(natural); };
    let start = performance.now();
    let lastCard = FIRST;
    let lastPos = FIRST;
    let lastTime = start;
    let raf = 0;
    let done = false;

    const paint = (pos: number, now: number) => {
      const el = strip.current;
      if (!el) return;
      el.style.transform = move(xAt(pos));
      // Borrão de movimento proporcional à velocidade (cartas por segundo).
      const speed = Math.abs(pos - lastPos) / Math.max(1, now - lastTime) * 1000;
      el.style.filter = speed > 3 ? `blur(${Math.min(5, (speed - 3) * 0.35).toFixed(2)}px)` : "none";
      lastPos = pos;
      lastTime = now;
      // "Tic" quando uma carta cruza o centro (para frente ou na volta).
      const card = Math.round(pos);
      if (card !== lastCard) {
        lastCard = card;
        sound.tick(Math.min(1, (now - start) / total));
      }
    };

    /** Mede, na tela, quanto de cada carta está dentro da moldura e devolve a de maior área. */
    const measure = (): { index: number; share: number } => {
      const frame = frameEl.current!.getBoundingClientRect();
      const cards = Array.from(strip.current!.children) as HTMLElement[];
      let best = { index: Math.round(end), share: 0 };
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const w = Math.max(0, Math.min(r.right, frame.right) - Math.max(r.left, frame.left));
        const h = Math.max(0, Math.min(r.bottom, frame.bottom) - Math.max(r.top, frame.top));
        const share = (w * h) / (r.width * r.height);
        if (share > best.share) best = { index: i, share };
      });
      return best;
    };

    /** Depois de decidir, desliza a carta vencedora para o centro da moldura. */
    const settle = (from: number, to: number) => {
      const t0 = performance.now();
      const dur = 450;
      const step = (now: number) => {
        const x = Math.min(1, (now - t0) / dur);
        paint(from + (to - from) * hermite(x), now);
        if (x < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const frame = (now: number) => {
      // Sincroniza com a música da roleta: corrige o relógio aos poucos (máx. 6 ms por quadro).
      const music = sound.rouletteClock(total);
      if (music !== null) {
        const diff = now - start - music;
        if (Math.abs(diff) > 4) start += Math.max(-6, Math.min(6, diff * 0.2));
      }
      const ms = now - start;
      if (ms >= total) {
        paint(path.end, now);
        if (strip.current) strip.current.style.filter = "none";
        done = true;
        stopSuspense(true);
        const { index, share } = measure();
        onLanded(seq[index], Math.round(share * 100));
        settle(path.end, index);
        return;
      }
      paint(path.at(ms), now);
      raf = requestAnimationFrame(frame);
    };

    paint(FIRST, start);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (!done) stopSuspense();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`reel ${vertical ? "is-vertical" : ""}`} aria-hidden="true">
      <div ref={windowEl} className="reel-window">
        <div ref={strip} className="reel-strip" style={{ transform: move(xAt(FIRST)) }}>
          {seq.map((p, i) => (
            <PlayerCard key={i} player={p} size="reel" />
          ))}
        </div>
      </div>
      <div ref={frameEl} className={`reel-frame ${landed ? "is-landed" : ""}`} />
      <div className="reel-arrow top" />
      <div className="reel-arrow bottom" />
    </div>
  );
}
