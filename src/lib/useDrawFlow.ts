import { useEffect, useRef, useState } from "react";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { displayName, prefersReducedMotion } from "./cards";
import { setCloudBusy } from "./cloud";
import { Draw } from "./useDraw";

export type Phase = "idle" | "spinning" | "landed" | "reveal";

/**
 * Fluxo de um sorteio na tela (computador e celular): girar a roleta, parar no vencedor,
 * revelar e confirmar. O resultado é decidido pela roleta (Reel) e gravado em `draw`.
 */
export function useDrawFlow(draw: Draw) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [current, setCurrent] = useState<{ player: IPlay; team: number } | null>(null);
  const [candidates, setCandidates] = useState<IPlay[]>([]);
  const [landing, setLanding] = useState<{ name: string; share: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const timer = useRef<number>();

  useEffect(() => {
    sound.preload();
    return () => clearTimeout(timer.current);
  }, []);

  // Enquanto a roleta gira, mudanças de outros aparelhos esperam.
  useEffect(() => { setCloudBusy(phase !== "idle"); }, [phase]);
  useEffect(() => () => setCloudBusy(false), []);

  const potDone = draw.potDone(draw.pot);
  const next = draw.nextPot();
  const label = draw.allDone ? "TIMES FORMADOS" : potDone ? "PRÓXIMO POTE" : "SORTEAR";

  function start() {
    if (phase !== "idle" || draw.allDone) return;
    if (potDone) {
      if (next !== undefined) {
        draw.setPot(next);
        sound.whoosh();
      }
      return;
    }
    if (prefersReducedMotion()) {
      const result = draw.pick();
      if (!result) return;
      setCurrent(result);
      setPhase("reveal");
      sound.impact();
      sound.revealMusic();
      return;
    }
    const remaining = draw.remaining();
    if (remaining.length === 0) return;
    setCurrent(null);
    setLanding(null);
    setCandidates(remaining);
    setPhase("spinning");
  }

  /** A roleta parou: vence a carta com mais área dentro da moldura. */
  function landed(winner: IPlay, share: number) {
    const result = draw.take(winner);
    if (!result) { setPhase("idle"); return; }
    setCurrent(result);
    setLanding({ name: displayName(winner.name), share });
    setPhase("landed");
    sound.impact();
    sound.revealMusic();
    timer.current = window.setTimeout(() => setPhase("reveal"), 1300);
  }

  function confirm() {
    if (!current) return;
    draw.confirm(current.player, current.team);
    setPhase("idle");
    sound.endReveal();
    if (draw.doneCount + 1 >= draw.total) sound.celebrate();
    else sound.fanfare();
  }

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    draw.reset();
  }

  return { phase, current, candidates, landing, confirmReset, label, potDone, start, landed, confirm, reset };
}
