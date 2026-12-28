import { ReactNode, useEffect, useState } from "react";
import { DRAW_DATE, DRAW_INFO, SPONSORS, TEAMS } from "../config/tournament";
import { Draw } from "../lib/useDraw";
import { useDrawFlow } from "../lib/useDrawFlow";
import { useCountdown } from "../lib/useCountdown";
import { displayName, initials, PLACEHOLDER_PHOTO, tierForPot } from "../lib/cards";
import { overallOf } from "../lib/attributes";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { useSound } from "../audio/useSound";
import { CloudNotice } from "../ui/CloudPanel";
import { DownloadCard } from "../ui/DownloadCard";
import { PlayerCard } from "../ui/PlayerCard";
import { TeamBadge } from "../ui/TeamBadge";
import { Reel } from "../screens/Reel";
import { MobileAdmin } from "./MobileAdmin";
import "./Mobile.scss";

/**
 * Versão de celular (telas de até 760 px): as mesmas funções do computador, em telas
 * que cabem inteiras na altura do aparelho, sem rolagem, com barra de navegação embaixo.
 */
export function MobileApp({ route, draw, onRosterChange }: { route: string; draw: Draw; onRosterChange: () => void }) {
  let screen: ReactNode;
  let tab = route;
  switch (route) {
    case "sorteio":
      screen = <MDraw draw={draw} />;
      break;
    case "cartas":
      screen = <MCards draw={draw} />;
      break;
    case "times":
      screen = <MTeams draw={draw} />;
      break;
    case "admin":
      return (
        <div className="m-app">
          <MobileAdmin onRosterChange={onRosterChange} />
        </div>
      );
    default:
      tab = "";
      screen = <MHome />;
  }
  return (
    <div className="m-app">
      <CloudNotice />
      <main className="m-main">{screen}</main>
      <MNav active={tab} />
    </div>
  );
}

/* ---------------- Peças comuns ---------------- */

const NAV = [
  { route: "", label: "Início", icon: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /> },
  { route: "sorteio", label: "Sorteio", icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  { route: "cartas", label: "Cartas", icon: <><rect x="4" y="3" width="11" height="15" rx="2" /><path d="M9 21h9a2 2 0 0 0 2-2V8" /></> },
  { route: "times", label: "Times", icon: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /> },
];

function MNav({ active }: { active: string }) {
  return (
    <nav className="m-nav" aria-label="Navegação">
      {NAV.map((n) => (
        <a key={n.route} href={`#/${n.route}`} className={active === n.route ? "on" : ""} aria-current={active === n.route ? "page" : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{n.icon}</svg>
          {n.label}
        </a>
      ))}
    </nav>
  );
}

function SoundButton() {
  const s = useSound();
  return (
    <button className="m-icon-btn" onClick={() => s.setEnabled(!s.enabled)} aria-pressed={s.enabled} aria-label={s.enabled ? "Desligar som" : "Ligar som"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" />
        {s.enabled ? <><path d="M16 8.5a5 5 0 0 1 0 7" /><path d="M18.5 6a8.5 8.5 0 0 1 0 12" /></> : <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}

function BackButton({ href = "#/", label = "Voltar para o início" }: { href?: string; label?: string }) {
  return (
    <a className="m-icon-btn" href={href} aria-label={label}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </a>
  );
}

export function Avatar({ player, size = 34 }: { player: IPlay; size?: number }) {
  const [broken, setBroken] = useState(false);
  const tier = tierForPot(player.bowl);
  const ok = player.photo && player.photo !== PLACEHOLDER_PHOTO && !broken;
  return (
    <span className="m-avatar" style={{ width: size, height: size, background: tier.bg, color: tier.ink, fontSize: size * 0.4 }} aria-hidden="true">
      {ok ? <img src={player.photo} alt="" onError={() => setBroken(true)} /> : initials(player.name)}
    </span>
  );
}

function TeamTabs({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  return (
    <div className="m-team-tabs" role="tablist" aria-label="Escolha o time">
      {TEAMS.map((t, i) => (
        <button key={t.code} role="tab" aria-selected={selected === i} className={selected === i ? "on" : ""} style={selected === i ? { borderColor: t.color } : undefined} onClick={() => onSelect(i)}>
          <TeamBadge team={t} size={24} />
          <span>{t.name.split(" ")[0]}</span>
        </button>
      ))}
    </div>
  );
}

function PotChips({ pots, value, onPick, isFull, disabled }: { pots: number[]; value: number; onPick: (n: number) => void; isFull?: (n: number) => boolean; disabled?: boolean }) {
  return (
    <div className="m-pot-chips" role="tablist" aria-label="Escolha o pote" style={{ gridTemplateColumns: `repeat(${Math.max(pots.length, 1)}, minmax(0, 1fr))` }}>
      {pots.map((n) => (
        <button key={n} role="tab" aria-selected={n === value} aria-label={`Pote ${n}`} disabled={disabled}
          className={`${n === value ? "on" : ""} ${isFull?.(n) ? "full" : ""}`} onClick={() => onPick(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Início ---------------- */

function MHome() {
  const c = useCountdown(DRAW_DATE);
  useEffect(() => {
    sound.setScene("opening");
    return () => sound.setScene("main");
  }, []);
  const pad = (n: number) => String(n).padStart(2, "0");
  const notice = SPONSORS.find((s) => s.notice);
  return (
    <div className="m-screen m-home">
      <header className="m-header">
        <div className="m-brand">
          <img src="/brand/icon.png" alt="" width={36} height={36} />
          <span>TORNEIO<br />DOS FRANÇAS</span>
        </div>
        <SoundButton />
      </header>

      <div className="m-hero">
        <img className="m-hero-logo" src="/brand/logo-fade.webp" alt="Torneio Pré-Temporada França 2027" />
        <img className="m-hero-mascot" src="/brand/mascote.webp" alt="Mascote do torneio" />
      </div>

      <div>
        <div className="m-eyebrow">SORTEIO OFICIAL DOS TIMES</div>
        <h1 className="m-title">TORNEIO <span>DOS FRANÇAS</span></h1>
      </div>

      {c.done ? (
        <div className="m-live">● É HOJE!</div>
      ) : (
        <div className="m-count" role="timer" aria-label="Contagem regressiva para o sorteio">
          {[[pad(c.days), "DIAS"], [pad(c.hours), "HORAS"], [pad(c.minutes), "MIN"], [pad(c.seconds), "SEG"]].map(([v, l]) => (
            <div key={l}><strong>{v}</strong><span>{l}</span></div>
          ))}
        </div>
      )}
      <p className="m-date">{DRAW_INFO}</p>

      <div className="m-ctas">
        <a className="m-cta" href="#/sorteio">ENTRAR NO SORTEIO</a>
        <a className="m-ghost" href="#/cartas">Ver os jogadores</a>
      </div>

      <section className="m-sponsors" aria-label="Patrocinadores">
        <div className="m-eyebrow orange">{SPONSORS.length > 1 ? "PATROCINADORES OFICIAIS" : "PATROCINADOR OFICIAL"}</div>
        <div className="m-sponsor-row">
          {SPONSORS.map((sp) => (
            <div key={sp.name} className={`m-sponsor ${sp.pad ? "is-pad" : ""}`} style={{ background: sp.tile, ["--glow" as string]: sp.glow }}>
              <img src={sp.logo} alt={sp.name} />
            </div>
          ))}
        </div>
        <div className="m-sponsor-foot">
          <span>{notice ? `${notice.name}: ${notice.notice}` : ""}</span>
          <a href="#/admin">Admin</a>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Sorteio ---------------- */

function MDraw({ draw }: { draw: Draw }) {
  const flow = useDrawFlow(draw);
  const { phase, current } = flow;
  const [teamTab, setTeamTab] = useState(0);
  const pot = draw.pot;
  const tier = tierForPot(pot);
  const team = TEAMS[teamTab];

  // Depois de revelar, mostra o time que recebeu o jogador.
  useEffect(() => {
    if (phase === "reveal" && current) setTeamTab(current.team);
  }, [phase, current]);

  return (
    <div className="m-screen m-draw">
      <header className="m-header">
        <div className="m-header-left">
          <BackButton />
          <div>
            <div className="m-eyebrow">● SORTEIO AO VIVO</div>
            <div className="m-counter"><b>{draw.doneCount}</b> de {draw.total} sorteados</div>
          </div>
        </div>
        <div className="m-header-left">
          <SoundButton />
          <button className={`m-icon-btn ${flow.confirmReset ? "danger" : ""}`} onClick={flow.reset} disabled={phase !== "idle"}
            aria-label={flow.confirmReset ? "Toque de novo para reiniciar o sorteio" : "Reiniciar o sorteio"}>
            {flow.confirmReset ? <span className="m-reset-confirm">OK?</span> : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
            )}
          </button>
        </div>
      </header>

      <section className="m-pot" aria-label="Pote atual">
        <div className="m-pot-head">
          <div>
            <div className="m-label">POTE</div>
            <div className="m-pot-number">{pot}</div>
          </div>
          <div className="m-tier" style={{ background: tier.bg, color: tier.ink }}>{tier.label}</div>
        </div>
        <ul className="m-pot-list">
          {draw.inPot(pot).map((p) => {
            const t = draw.teamOf(p);
            return (
              <li key={p.id} className={t !== undefined ? "done" : ""}>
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
          <a className="m-cta" href="#/times">VER TIMES FORMADOS</a>
        ) : (
          <button className="m-cta" onClick={flow.start} disabled={phase !== "idle"}>{flow.label}</button>
        )}
        <PotChips pots={draw.pots} value={pot} onPick={(n) => phase === "idle" && draw.setPot(n)} isFull={draw.potDone} disabled={phase !== "idle"} />
      </section>

      <section className="m-draw-teams" aria-label="Times">
        <TeamTabs selected={teamTab} onSelect={setTeamTab} />
        <div className="m-slots-box" style={{ borderColor: team.color }}>
          <div className="m-slots-head">
            <strong>{team.name}</strong>
            <span>{draw.teamPlayers(teamTab).length} de {draw.pots.length}</span>
          </div>
          <div className="m-slots">
            {draw.pots.map((n) => {
              const p = draw.inPot(n).find((x) => draw.teamOf(x) === teamTab);
              const tr = tierForPot(n);
              return p ? (
                <div key={n} className={`m-slot ${p.id === draw.lastId ? "new" : ""}`} style={{ background: tr.bg, color: tr.ink }}>
                  <span>P{n}</span><strong>{displayName(p.name)}</strong>
                </div>
              ) : (
                <div key={n} className="m-slot empty"><span>P{n}</span>A definir</div>
              );
            })}
          </div>
        </div>
      </section>

      {phase !== "idle" && (current || phase === "spinning") && (
        <div className="m-overlay" role="dialog" aria-modal="true" aria-label="Sorteio do jogador">
          <div className="m-overlay-glow" style={{ background: `radial-gradient(circle, ${tier.glow}, rgba(0,0,0,0) 65%)` }} aria-hidden="true" />
          {(phase === "spinning" || phase === "landed") && (
            <>
              <div className="m-eyebrow">● AO VIVO</div>
              <h2 className={`m-overlay-title ${phase === "landed" ? "landed" : ""}`}>
                {phase === "landed" && flow.landing ? `PAROU EM ${flow.landing.name}` : `POTE ${pot} · SORTEANDO…`}
              </h2>
              <Reel vertical candidates={flow.candidates} landed={phase === "landed"} onLanded={flow.landed} />
              <p className="m-overlay-hint">Vence a carta com mais área dentro da moldura.</p>
            </>
          )}
          {phase === "reveal" && current && (
            <div className="m-reveal">
              <div className="m-eyebrow">POTE {current.player.bowl} · {tierForPot(current.player.bowl).label}</div>
              <PlayerCard player={current.player} team={TEAMS[current.team]} size="reel" shine className="m-flip" />
              <div className="m-dest">
                <div className="m-label">VAI PARA O TIME</div>
                <div className="m-dest-team">
                  <TeamBadge team={TEAMS[current.team]} size={56} />
                  <strong>{TEAMS[current.team].name}</strong>
                </div>
                <button className="m-confirm" onClick={flow.confirm} autoFocus>CONFIRMAR</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Cartas ---------------- */

function MCards({ draw }: { draw: Draw }) {
  const [pot, setPot] = useState(draw.pots[0] ?? 1);
  const [open, setOpen] = useState<IPlay | null>(null);
  const teamFor = (p: IPlay) => { const t = draw.teamOf(p); return t === undefined ? undefined : TEAMS[t]; };
  const tier = tierForPot(pot);
  const list = draw.inPot(pot);
  return (
    <div className="m-screen m-cards">
      <header>
        <div className="m-eyebrow">{draw.total} JOGADORES · {draw.pots.length} POTES</div>
        <h1 className="m-title small">CARTAS DOS <span>JOGADORES</span></h1>
      </header>
      <PotChips pots={draw.pots} value={pot} onPick={setPot} />
      <div className="m-cards-head">
        <h2>POTE {pot} · {tier.label}</h2>
        <span>Toque na carta para baixar</span>
      </div>
      <div className="m-cards-grid">
        {list.map((p) => (
          <button key={p.id} className="m-card-btn" onClick={() => setOpen(p)} aria-label={`Abrir a carta de ${displayName(p.name)}`}>
            <PlayerCard player={p} size="reel" team={teamFor(p)} />
          </button>
        ))}
      </div>
      {open && (
        <div className="m-sheet-backdrop" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="m-sheet m-card-sheet" role="dialog" aria-modal="true" aria-label={`Carta de ${displayName(open.name)}`}>
            <div className="m-sheet-grip" aria-hidden="true" />
            <PlayerCard player={open} size="reel" team={teamFor(open)} />
            <DownloadCard player={open} team={teamFor(open)} />
            <button className="m-ghost" onClick={() => setOpen(null)}>Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Times ---------------- */

function MTeams({ draw }: { draw: Draw }) {
  const [sel, setSel] = useState(0);
  const team = TEAMS[sel];
  const players = draw.teamPlayers(sel);
  const any = draw.doneCount > 0;
  const avg = players.length ? Math.round(players.reduce((s, p) => s + overallOf(p), 0) / players.length) : null;
  return (
    <div className="m-screen m-teams" style={{ ["--team" as string]: team.color }}>
      <header>
        <div className="m-eyebrow">{draw.allDone ? "SORTEIO CONCLUÍDO" : any ? "SORTEIO EM ANDAMENTO" : "AGUARDANDO O SORTEIO"}</div>
        <h1 className="m-title small">{draw.allDone ? <>TIMES <span>FORMADOS</span></> : <>OS <span>TIMES</span></>}</h1>
      </header>
      <TeamTabs selected={sel} onSelect={setSel} />
      <section className="m-team-box" aria-label={team.name}>
        <div className="m-team-head">
          <TeamBadge team={team} size={58} />
          <div>
            <div className="m-label">TIME {sel + 1} DE {TEAMS.length}</div>
            <h2>{team.name}</h2>
          </div>
          <div className="m-team-avg"><strong>{avg ?? "–"}</strong><span>GERAL MÉDIO</span></div>
        </div>
        <ol className="m-team-list" style={{ gridTemplateRows: `repeat(${Math.max(draw.pots.length, 1)}, minmax(0, 1fr))` }}>
          {draw.pots.map((n) => {
            const p = draw.inPot(n).find((x) => draw.teamOf(x) === sel);
            const tr = tierForPot(n);
            return p ? (
              <li key={n} style={{ background: tr.bg, color: tr.ink }}>
                <span className="pot">P{n}</span>
                <Avatar player={p} size={28} />
                <strong>{displayName(p.name)}</strong>
                <span className="ovr">{overallOf(p)}</span>
              </li>
            ) : (
              <li key={n} className="empty"><span className="pot">P{n}</span>A definir</li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
