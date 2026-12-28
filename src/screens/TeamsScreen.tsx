import { useMemo } from "react";
import { TEAMS } from "../config/tournament";
import { Draw } from "../lib/useDraw";
import { displayName, tierForPot } from "../lib/cards";
import { Logo } from "../ui/Logo";
import { SoundControl } from "../ui/SoundControl";
import { TeamBadge } from "../ui/TeamBadge";
import "./TeamsScreen.scss";

const CONFETTI = ["#FFCD1E", "#B0FC0B", "#3BA4FF", "#FF1E1E", "#FFFFFF"];

export function TeamsScreen({ draw }: { draw: Draw }) {
  const confetti = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({ left: `${(i * 37) % 100}%`, delay: `${-(i % 7) * 0.7}s`, dur: `${3 + (i % 4)}s`, color: CONFETTI[i % 5] })),
    []
  );

  return (
    <div className="screen teams">
      {draw.allDone &&
        confetti.map((c, i) => (
          <span key={i} className="tm-confetti" aria-hidden="true" style={{ left: c.left, background: c.color, animationDelay: c.delay, animationDuration: c.dur }} />
        ))}

      <header className="topbar">
        <div className="topbar-left">
          <a className="pill-btn icon-btn" href="#/sorteio" aria-label="Voltar para o sorteio">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <Logo />
        </div>
        <SoundControl />
      </header>

      <div className="tm-head">
        <div className="eyebrow">{draw.allDone ? "SORTEIO CONCLUÍDO" : `${draw.doneCount} DE ${draw.total} SORTEADOS`}</div>
        <h1 className="display tm-title">
          {draw.allDone ? (
            <>OS TIMES ESTÃO <span>FORMADOS!</span></>
          ) : (
            <>TIMES EM <span>FORMAÇÃO</span></>
          )}
        </h1>
      </div>

      <div className="tm-grid">
        {TEAMS.map((t, ti) => (
          <section key={t.code} className="tm-team" style={{ animationDelay: `${ti * 0.18}s`, background: `linear-gradient(180deg, ${t.color}33, rgba(255,255,255,.03) 40%)` }}>
            <div className="tm-team-head">
              <TeamBadge team={t} size={64} />
              <h2 className="display">{t.name}</h2>
            </div>
            <ol>
              {draw.pots.map((n) => {
                const p = draw.inPot(n).find((x) => draw.teamOf(x) === ti);
                const tr = tierForPot(n);
                return (
                  <li key={n} style={p ? { background: tr.bg, color: tr.ink } : undefined} className={p ? "" : "is-empty"}>
                    <span className="tm-pot">{n}</span>
                    <strong>{p ? displayName(p.name) : "A definir"}</strong>
                    {p && <span className="tm-tier">{tr.label}</span>}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
