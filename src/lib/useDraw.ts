import { useEffect, useMemo, useRef, useState } from "react";
import { TEAMS } from "../config/tournament";
import { touch } from "./changes";
import { DRAW_KEY } from "./cloud";
import { getBowls, getPlayers, IPlay, luckGetPlay, markDrawn, resetPlayers, takePlayer } from "../services/api";

/** O sorteio fica salvo neste navegador (sobrevive a recarregar a página) e, com a senha, online (lib/cloud.ts). */
function loadSavedDraw(players: IPlay[]): { assigned: Record<string, number>; lastId: string | null } {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAW_KEY) || "null");
    if (!saved || typeof saved.assigned !== "object") return { assigned: {}, lastId: null };
    const ids = new Set(players.map((p) => p.id));
    const assigned: Record<string, number> = {};
    Object.entries(saved.assigned as Record<string, number>).forEach(([id, t]) => {
      if (ids.has(id) && typeof t === "number" && t >= 0 && t < TEAMS.length) assigned[id] = t;
    });
    markDrawn(Object.keys(assigned));
    return { assigned, lastId: ids.has(saved.lastId) ? saved.lastId : null };
  } catch {
    return { assigned: {}, lastId: null };
  }
}

/**
 * Estado do sorteio. Com animação, quem decide é a roleta (Reel): ela para numa posição aleatória
 * e o jogador com mais área dentro da moldura é marcado com take(). Sem animação
 * (movimento reduzido), pick() usa o sorteio original: getBowls(pote) + luckGetPlay().
 * Em cada pote, o 1º sorteado vai para TEAMS[0], o 2º para TEAMS[1]…
 */
const potsOf = (players: IPlay[]) => players.map((p) => `${p.id}:${p.bowl}`).sort().join();

/** `epoch` muda quando chega uma versão nova de fora (outro aparelho ou outra aba). */
export function useDraw(rosterVersion: number, epoch: number) {
  const players = useMemo(() => [...getPlayers()], [rosterVersion, epoch]);
  const pots = useMemo(
    () => Array.from(new Set(players.map((p) => p.bowl))).filter((n) => n > 0).sort((a, b) => a - b),
    [players]
  );
  const [saved] = useState(() => loadSavedDraw(players));
  const [assigned, setAssigned] = useState<Record<string, number>>(saved.assigned);
  const [lastId, setLastId] = useState<string | null>(saved.lastId);
  const [pot, setPot] = useState(() => {
    const done = (n: number) => players.filter((p) => p.bowl === n && saved.assigned[p.id] !== undefined).length >= Math.min(TEAMS.length, players.filter((p) => p.bowl === n).length);
    return pots.find((n) => !done(n)) ?? pots[0] ?? 1;
  });

  useEffect(() => {
    localStorage.setItem(DRAW_KEY, JSON.stringify({ assigned, lastId }));
  }, [assigned, lastId]);

  const inPot = (n: number) => players.filter((p) => p.bowl === n);
  const assignedInPot = (n: number) => inPot(n).filter((p) => assigned[p.id] !== undefined).length;
  const slotsInPot = (n: number) => Math.min(TEAMS.length, inPot(n).length);
  const potDone = (n: number) => assignedInPot(n) >= slotsInPot(n);
  const total = pots.reduce((sum, n) => sum + slotsInPot(n), 0);
  const doneCount = Object.keys(assigned).length;

  function reset() {
    touch();
    resetPlayers();
    setAssigned({});
    setPot(pots[0] ?? 1);
    setLastId(null);
  }

  // Elenco mudou no admin: recomeça o sorteio se alguém entrou, saiu ou trocou de pote. Nome, foto e
  // carta não mexem no sorteio em andamento. (Na primeira montagem, mantém o sorteio salvo.)
  const roster = useRef(potsOf(players));
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const now = potsOf(players);
    if (now === roster.current) { markDrawn(Object.keys(assigned)); return; }
    roster.current = now;
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rosterVersion]);

  // Chegou uma versão de fora: mostra o sorteio dela, no pote do último sorteado.
  const seenEpoch = useRef(epoch);
  useEffect(() => {
    if (seenEpoch.current === epoch) return;
    seenEpoch.current = epoch;
    roster.current = potsOf(players);
    const next = loadSavedDraw(players);
    setAssigned(next.assigned);
    setLastId(next.lastId);
    setPot((n) => players.find((p) => p.id === next.lastId)?.bowl ?? (pots.includes(n) && Object.keys(next.assigned).length ? n : pots[0] ?? 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epoch]);

  return {
    players,
    pots,
    pot,
    setPot,
    assigned,
    lastId,
    total,
    doneCount,
    allDone: total > 0 && doneCount >= total,
    inPot,
    potDone,
    isAssigned: (p: IPlay) => assigned[p.id] !== undefined,
    teamOf: (p: IPlay) => assigned[p.id],
    teamPlayers: (t: number) => players.filter((p) => assigned[p.id] === t).sort((a, b) => a.bowl - b.bowl),
    nextPot: () => pots.find((n) => n > pot && !potDone(n)) ?? pots.find((n) => !potDone(n)),
    /** Sorteia o próximo jogador do pote atual (ainda não confirma). */
    pick(): { player: IPlay; team: number } | null {
      if (potDone(pot)) return null;
      getBowls(pot);
      const player = luckGetPlay();
      if (!player) return null;
      return { player, team: assignedInPot(pot) };
    },
    /** Jogadores do pote atual que ainda podem sair (as cartas da roleta). */
    remaining: () => inPot(pot).filter((p) => assigned[p.id] === undefined && p.is_active !== false),
    /** Registra o jogador em que a roleta parou (ainda não confirma). */
    take(player: IPlay): { player: IPlay; team: number } | null {
      if (potDone(pot)) return null;
      getBowls(pot);
      const taken = takePlayer(player.id);
      if (!taken) return null;
      return { player: taken, team: assignedInPot(pot) };
    },
    confirm(player: IPlay, team: number) {
      touch();
      setAssigned((a) => ({ ...a, [player.id]: team }));
      setLastId(player.id);
    },
    reset,
  };
}

export type Draw = ReturnType<typeof useDraw>;
