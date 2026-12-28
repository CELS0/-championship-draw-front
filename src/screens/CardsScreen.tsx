import { TEAMS } from "../config/tournament";
import { useState } from "react";
import { IPlay } from "../services/api";
import { displayName, tierForPot } from "../lib/cards";
import { designOf, DESIGNS } from "../lib/designs";
import { sound } from "../audio/sound";
import { Logo } from "../ui/Logo";
import { SoundControl } from "../ui/SoundControl";
import { DemoCard } from "../ui/DemoCard";
import { PlayerCard } from "../ui/PlayerCard";
import "./CardsScreen.scss";


export function CardsScreen({ players, pots, teamOf }: { players: IPlay[]; pots: number[]; teamOf: (p: IPlay) => number | undefined }) {
  const teamFor = (p: IPlay) => { const t = teamOf(p); return t === undefined ? undefined : TEAMS[t]; };
  const [selId, setSelId] = useState<string | null>(players[0]?.id ?? null);
  const [demo, setDemo] = useState(false);
  const sel = players.find((p) => p.id === selId) ?? players[0];

  return (
    <div className="screen cards">
      <header className="topbar">
        <div className="topbar-left">
          <a className="pill-btn icon-btn" href="#/" aria-label="Voltar para a abertura">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <Logo />
        </div>
        <div className="topbar-right">
          <a className="pill-btn" href="#/sorteio">Ir para o sorteio</a>
          <SoundControl />
        </div>
      </header>

      <div className="cd-head">
        <div>
          <div className="eyebrow">ELENCO DO SORTEIO</div>
          <h1 className="display cd-title">OS {players.length} JOGADORES</h1>
        </div>
        <div className="cd-legend-note">
          <strong>{DESIGNS.length} modelos</strong>
          <span>Cada jogador com a sua carta · escolha no admin</span>
        </div>
      </div>

      <div className="cd-body">
        <div className="cd-grid" style={{ gridTemplateColumns: `repeat(${Math.max(pots.length, 1)}, minmax(0, 1fr))` }}>
          {pots.map((n) => (
            <div key={n} className="cd-col">
              {players
                .filter((p) => p.bowl === n)
                .map((p) => (
                  <button
                    key={p.id}
                    className={`cd-mini ${p.id === sel?.id ? "is-on" : ""}`}
                    onClick={() => {
                      setSelId(p.id);
                      sound.whoosh();
                    }}
                    aria-pressed={p.id === sel?.id}
                    aria-label={`Ver carta de ${displayName(p.name)}`}
                  >
                    <PlayerCard player={p} team={teamFor(p)} size="mini" />
                  </button>
                ))}
              <div className="cd-col-label">POTE {n}</div>
            </div>
          ))}
        </div>

        {sel && (
          <aside className="cd-detail glass">
            <PlayerCard key={sel.id} player={sel} team={teamFor(sel)} size="lg" shine className="cd-flip" />
            <button className="pill-btn cd-download" onClick={() => setDemo(true)}>Baixar PNG</button>
            <dl className="cd-facts">
              <div><dt>Design</dt><dd>{designOf(sel).name}</dd></div>
              <div><dt>Raridade</dt><dd>{tierForPot(sel.bowl).label}</dd></div>
              <div><dt>Pote</dt><dd>{sel.bowl}</dd></div>
              <div><dt>Time</dt><dd>{teamFor(sel)?.name ?? "Definido no sorteio"}</dd></div>
            </dl>
            <p className="cd-note">A raridade vem do pote. O design da carta pode ser trocado no admin.</p>
          </aside>
        )}
      </div>
      {demo && sel && <DemoCard key={sel.id} player={sel} team={teamFor(sel)} onClose={() => setDemo(false)} />}
    </div>
  );
}
