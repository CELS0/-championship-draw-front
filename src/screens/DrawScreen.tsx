import { useEffect, useRef, useState } from "react";
import { TEAMS } from "../config/tournament";
import { Draw } from "../lib/useDraw";
import { displayName, initials, PLACEHOLDER_PHOTO, prefersReducedMotion, tierForPot } from "../lib/cards";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { Logo } from "../ui/Logo";
import { TeamBadge } from "../ui/TeamBadge";
import { SoundControl } from "../ui/SoundControl";
import { PlayerCard } from "../ui/PlayerCard";
import { Reel } from "./Reel";
import "./DrawScreen.scss";

type Phase = "idle" | "spinning" | "landed" | "reveal";

export function DrawScreen({ draw }: { draw: Draw }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [current, setCurrent] = useState<{ player: IPlay; team: number } | null>(null);
  const [candidates, setCandidates] = useState<IPlay[]>([]);
  const [landing, setLanding] = useState<{ name: string; share: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const timer = useRef<number>();
  const confirmBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    sound.preload();
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (phase === "reveal") confirmBtn.current?.focus();
  }, [phase]);

  const pot = draw.pot;
  const tier = tierForPot(pot);
  const potPlayers = draw.inPot(pot);
  const potDone = draw.potDone(pot);
  const next = draw.nextPot();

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

  const label = draw.allDone ? "TIMES FORMADOS" : potDone ? "PRÓXIMO POTE" : "SORTEAR";
  const team = current ? TEAMS[current.team] : TEAMS[0];

  return (
    <div className="screen draw">
      <header className="topbar">
        <div className="topbar-left">
          <a className="pill-btn icon-btn" href="#/" aria-label="Voltar para a abertura">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <Logo />
          <div className="eyebrow" style={{ marginLeft: 8 }}>SORTEIO AO VIVO</div>
        </div>
        <div className="topbar-right">
          <div className="dr-counter" aria-live="polite">
            <b>{draw.doneCount}</b> de {draw.total} sorteados
          </div>
          <SoundControl />
          <button className="pill-btn danger" onClick={reset} disabled={phase !== "idle"}>
            {confirmReset ? "Clique de novo para reiniciar" : "Reiniciar"}
          </button>
        </div>
      </header>

      <div className="dr-body">
        <aside className="dr-pot glass">
          <div className="dr-pot-head">
            <div>
              <div className="dr-pot-label">POTE</div>
              <div className="dr-pot-number">{pot}</div>
            </div>
            <div className="dr-tier" style={{ background: tier.bg, color: tier.ink }}>{tier.label}</div>
          </div>

          <ul className="dr-pot-list">
            {potPlayers.map((p) => {
              const t = draw.teamOf(p);
              return (
                <li key={p.id} className={t !== undefined ? "is-done" : ""}>
                  <Avatar player={p} />
                  <div>
                    <strong>{displayName(p.name)}</strong>
                    <span>{t !== undefined ? `→ ${TEAMS[t].name}` : "Aguardando"}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {draw.allDone ? (
            <>
              <a className="cta dr-go" href="#/times">VER TIMES FORMADOS</a>
              <a className="ghost-btn dr-go" href="#/apresentacao-times">APRESENTAÇÃO DOS TIMES</a>
            </>
          ) : (
            <button className="cta dr-go" onClick={start} disabled={phase !== "idle"}>{label}</button>
          )}

          <div>
            <div className="dr-pot-label" style={{ marginBottom: 8 }}>IR PARA O POTE</div>
            <div className="dr-chips">
              {draw.pots.map((n) => (
                <button
                  key={n}
                  onClick={() => phase === "idle" && draw.setPot(n)}
                  className={`${n === pot ? "is-on" : ""} ${draw.potDone(n) ? "is-full" : ""}`}
                  aria-label={`Pote ${n}`}
                  aria-current={n === pot}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="dr-teams">
          {TEAMS.map((tm, ti) => {
            const highlight = phase === "reveal" && current?.team === ti;
            return (
              <div key={tm.code} className="dr-team" style={highlight ? { borderColor: tm.color, boxShadow: `0 0 40px ${tm.color}55` } : undefined}>
                <div className="dr-team-head">
                  <TeamBadge team={tm} size={38} />
                  <h2>{tm.name}</h2>
                </div>
                {draw.pots.map((n) => {
                  const p = draw.inPot(n).find((x) => draw.teamOf(x) === ti);
                  const tr = tierForPot(n);
                  return p ? (
                    <div key={n} className={`dr-slot ${p.id === draw.lastId ? "is-new" : ""}`} style={{ background: tr.bg, color: tr.ink }}>
                      <span className="dr-slot-pot">P{n}</span>
                      <Avatar player={p} small />
                      <strong>{displayName(p.name)}</strong>
                    </div>
                  ) : (
                    <div key={n} className="dr-slot is-empty">
                      <span className="dr-slot-pot">P{n}</span>
                      <span>A definir</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
      </div>

      {phase !== "idle" && (current || phase === "spinning") && (
        <div className="dr-overlay" role="dialog" aria-modal="true" aria-label="Revelação do jogador sorteado">
          <div className="dr-overlay-glow" style={{ background: `radial-gradient(circle, ${tier.glow}, rgba(0,0,0,0) 65%)` }} aria-hidden="true" />
          {(phase === "spinning" || phase === "landed") && (
            <>
              <div className={`dr-overlay-title ${phase === "landed" ? "is-landed" : ""}`}>
                {phase === "landed" && landing ? `PAROU EM ${landing.name}` : `POTE ${pot} · SORTEANDO…`}
              </div>
              <Reel candidates={candidates} landed={phase === "landed"} onLanded={landed} />
            </>
          )}
          {phase === "reveal" && current && (
            <div className="dr-reveal">
              <PlayerCard player={current.player} team={TEAMS[current.team]} size="lg" shine className="dr-flip" />
              <div className="dr-dest">
                <div className="eyebrow">VAI PARA O TIME</div>
                <div className="dr-dest-team">
                  <TeamBadge team={team} size={86} />
                  <div className="display">{team.name}</div>
                </div>
                <button ref={confirmBtn} className="dr-confirm" onClick={confirm}>CONFIRMAR</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Avatar({ player, small = false }: { player: IPlay; small?: boolean }) {
  const [broken, setBroken] = useState(false);
  const tier = tierForPot(player.bowl);
  const ok = player.photo && player.photo !== PLACEHOLDER_PHOTO && !broken;
  return (
    <div className={`dr-avatar ${small ? "small" : ""}`} style={{ background: tier.bg, color: tier.ink }}>
      {ok ? <img src={player.photo} alt="" onError={() => setBroken(true)} /> : initials(player.name)}
    </div>
  );
}
