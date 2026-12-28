import { useEffect, useRef, useState } from "react";
import { TEAMS } from "../config/tournament";
import { Draw } from "../lib/useDraw";
import { useDrawFlow } from "../lib/useDrawFlow";
import { useBroadcast } from "../lib/broadcast";
import { displayName, initials, PLACEHOLDER_PHOTO, prefersReducedMotion, tierForPot } from "../lib/cards";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { Logo } from "../ui/Logo";
import { TeamBadge } from "../ui/TeamBadge";
import { SoundControl } from "../ui/SoundControl";
import { PlayerCard } from "../ui/PlayerCard";
import { Reel } from "./Reel";
import "./DrawScreen.scss";

export function DrawScreen({ draw }: { draw: Draw }) {
  const { phase, current, candidates, landing, confirmReset, label, potDone, start, landed, confirm, reset } = useDrawFlow(draw);
  const confirmBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === "reveal") confirmBtn.current?.focus();
  }, [phase]);

  const pot = draw.pot;
  const tier = tierForPot(pot);
  const potPlayers = draw.inPot(pot);

  const broadcast = useBroadcast();
  const team = current ? TEAMS[current.team] : TEAMS[0];

  // Peças do controle do pote (usadas na coluna da esquerda ou na barra do modo transmissão).
  const potHead = (
    <div className="dr-pot-head">
      <div>
        <div className="dr-pot-label">POTE</div>
        <div className="dr-pot-number">{pot}</div>
      </div>
      <div className="dr-tier" style={{ background: tier.bg, color: tier.ink }}>{tier.label}</div>
    </div>
  );
  const potList = (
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
  );
  const goButton = (
    <>
      {draw.allDone ? (
        <>
          <a className="cta dr-go" href="#/times">VER TIMES FORMADOS</a>
          <a className="ghost-btn dr-go" href="#/apresentacao-times">APRESENTAÇÃO DOS TIMES</a>
        </>
      ) : (
        <button className="cta dr-go" onClick={start} disabled={phase !== "idle"}>{label}</button>
      )}
    </>
  );
  const potChips = (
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
  );
  const teamsGrid = (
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
  );

  return (
    <div className={`screen draw ${broadcast.enabled ? "is-cast" : ""}`}>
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

      {broadcast.enabled ? (
        // Modo transmissão: a coluna da esquerda é do(s) narrador(es); o pote vira uma barra sobre os times.
        <div className="dr-body is-cast">
          <aside className={`dr-cast glass ${broadcast.narrators === 2 ? "is-duo" : ""}`}>
            <NarratorArea />
          </aside>
          <div className="dr-main">
            <div className="dr-potbar glass">
              {potHead}
              {potList}
              <div className="dr-potbar-actions">
                {goButton}
                {potChips}
              </div>
            </div>
            {teamsGrid}
          </div>
        </div>
      ) : (
        <div className="dr-body">
          <aside className="dr-pot glass">
            {potHead}
            {potList}
            {goButton}
            {potChips}
          </aside>
          {teamsGrid}
        </div>
      )}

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

/**
 * Espaço quadrado reservado para a câmera de cada narrador na transmissão (ex.: OBS),
 * ligado no admin (Transmissão). Fica vazio; a legenda mostra posição e tamanho na tela
 * para encaixar a câmera por cima. Com 2 narradores, escolhe lado a lado ou empilhado,
 * o que der o quadrado maior.
 */
function NarratorArea() {
  const broadcast = useBroadcast();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const [stacked, setStacked] = useState(false);
  const count = broadcast.narrators;
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const GAP = 12;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (count === 1) {
        setSize(Math.floor(Math.min(w, h)));
        setStacked(false);
        return;
      }
      const side = Math.min((w - GAP) / 2, h);
      const stack = Math.min(w, (h - GAP) / 2);
      setStacked(stack > side);
      setSize(Math.floor(Math.max(side, stack)));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count, broadcast.enabled]);
  if (!broadcast.enabled) return null;
  return (
    <div ref={wrap} className={`dr-narrator-wrap ${stacked ? "is-stacked" : ""}`}>
      {Array.from({ length: count }, (_, i) => (
        <NarratorSpot key={i} size={size} label={count === 2 ? `NARRADOR ${i + 1}` : "NARRADOR"} />
      ))}
    </div>
  );
}

function NarratorSpot({ size, label }: { size: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const next = { x: Math.round(r.left), y: Math.round(r.top) };
    setPos((p) => (p && p.x === next.x && p.y === next.y ? p : next));
  });
  if (size <= 0) return null;
  return (
    <div ref={ref} className="dr-narrator" style={{ width: size, height: size }} aria-label={`Espaço reservado: ${label.toLowerCase()}`}>
      <i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" />
      <span className="dr-narrator-label">
        <b>● {label}</b>
        {pos && <small>x {pos.x} · y {pos.y} · {size}×{size} px</small>}
      </span>
    </div>
  );
}
