import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { DRAW_DATE, DRAW_INFO, SPONSORS, TEAMS } from "../config/tournament";
import { Draw } from "../lib/useDraw";
import { useCountdown } from "../lib/useCountdown";
import { displayName, tierForPot } from "../lib/cards";
import { overallOf, POSITIONS, positionOf, STAT_KEYS, statLabels, statsOf } from "../lib/attributes";
import { designOf } from "../lib/designs";
import { IPlay } from "../services/api";
import { sound } from "../audio/sound";
import { Logo } from "../ui/Logo";
import { PlayerCard } from "../ui/PlayerCard";
import { SoundControl } from "../ui/SoundControl";
import { TeamBadge } from "../ui/TeamBadge";
import "./Presentation.scss";

type Slide = { key: string; ms: number; mascot?: "big" | "corner" | "none"; node: ReactNode };

const pad = (n: number) => String(n).padStart(2, "0");

/* ---------------- Moldura comum ---------------- */

/** Passa os slides em loop, com barra de progresso, controles que somem sozinhos e tela cheia. */
function Slideshow({ slides, title }: { slides: Slide[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [idle, setIdle] = useState(false);
  const idleTimer = useRef<number>();
  const slide = slides[index % slides.length];

  useEffect(() => {
    sound.setScene("opening");
    return () => sound.setScene("main");
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), slide.ms);
    return () => clearTimeout(id);
  }, [index, paused, slide.ms, slides.length]);

  // Controles e cursor somem depois de 3 s sem mexer o mouse (bom para TV/telão).
  useEffect(() => {
    const wake = () => {
      setIdle(false);
      clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setIdle(true), 3000);
    };
    wake();
    window.addEventListener("mousemove", wake);
    return () => {
      window.removeEventListener("mousemove", wake);
      clearTimeout(idleTimer.current);
    };
  }, []);

  const go = (d: number) => setIndex((i) => (i + d + slides.length) % slides.length);
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  return (
    <div className={`show ${idle ? "is-idle" : ""}`} aria-label={title}>
      <div className="show-beam b1" aria-hidden="true" />
      <div className="show-beam b2" aria-hidden="true" />

      <header className="show-top">
        <Logo />
        <div className="show-top-right">
          <div className="show-sponsor-mini">
            <span>OFERECIMENTO</span>
            {SPONSORS.map((sp) => (
              <div key={sp.name} className={`show-chip ${sp.pad ? "is-pad" : ""}`} style={{ background: sp.tile }}>
                <img src={sp.logo} alt={sp.name} />
              </div>
            ))}
          </div>
          <SoundControl />
        </div>
      </header>

      <section key={index} className="show-slide" aria-live="polite">
        {slide.node}
      </section>

      {slide.mascot === "corner" && <img className="show-mascot-corner" src="/brand/mascote.webp" alt="" aria-hidden="true" />}

      <footer className="show-bottom">
        <div className="show-progress" aria-hidden="true">
          <span key={index} style={{ animationDuration: `${slide.ms}ms`, animationPlayState: paused ? "paused" : "running" }} />
        </div>
        <div className="show-controls">
          <span className="show-count">{(index % slides.length) + 1} / {slides.length}</span>
          <button className="pill-btn" onClick={() => go(-1)} aria-label="Slide anterior">‹</button>
          <button className="pill-btn" onClick={() => setPaused((p) => !p)}>{paused ? "Continuar" : "Pausar"}</button>
          <button className="pill-btn" onClick={() => go(1)} aria-label="Próximo slide">›</button>
          <button className="pill-btn" onClick={fullscreen}>Tela cheia</button>
          <a className="pill-btn" href="#/">Sair</a>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- Slides comuns ---------------- */

const joinNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}` : names[0]);

/** Slide de patrocínio: todos os patrocinadores juntos, para nenhum ficar de fora. */
function SponsorSlide() {
  return (
    <div className="sl-sponsor">
      <div className="sl-sponsor-copy">
        <div className="sl-eyebrow orange">{SPONSORS.length > 1 ? "PATROCINADORES OFICIAIS" : "PATROCINADOR OFICIAL"}</div>
        <div className="sl-sponsor-tiles">
          {SPONSORS.map((sp) => (
            <div key={sp.name} className={`sl-sponsor-tile ${sp.pad ? "is-pad" : ""}`} style={{ background: sp.tile, ["--glow" as string]: sp.glow }}>
              <img src={sp.logo} alt={sp.name} />
            </div>
          ))}
        </div>
        <p className="sl-sponsor-thanks">Obrigado, {joinNames(SPONSORS.map((sp) => sp.name))}, por fazer o Torneio dos Franças acontecer.</p>
        {SPONSORS.filter((sp) => sp.notice).map((sp) => <span key={sp.name} className="sl-notice">{sp.name}: {sp.notice}</span>)}
      </div>
      <img className="sl-mascot" src="/brand/mascote.webp" alt="Mascote do torneio" />
    </div>
  );
}

function Countdown() {
  const c = useCountdown(DRAW_DATE);
  if (c.done) return <div className="sl-live"><span /> É HOJE!</div>;
  const units = [
    { v: pad(c.days), l: "DIAS" },
    { v: pad(c.hours), l: "HORAS" },
    { v: pad(c.minutes), l: "MIN" },
    { v: pad(c.seconds), l: "SEG" },
  ];
  return (
    <div className="sl-count" role="timer" aria-label="Contagem regressiva para o torneio">
      {units.map((u) => (
        <div key={u.l} className="glass"><strong>{u.v}</strong><span>{u.l}</span></div>
      ))}
    </div>
  );
}

function StatBars({ player }: { player: IPlay }) {
  const stats = statsOf(player);
  const labels = statLabels(positionOf(player));
  return (
    <div className="sl-stats">
      {STAT_KEYS.map((k, i) => (
        <div key={k} className="sl-stat">
          <span className="sl-stat-label"><b>{labels[k].short}</b> {labels[k].name}</span>
          <span className="sl-stat-bar"><i style={{ width: `${stats[k]}%`, animationDelay: `${0.3 + i * 0.08}s` }} /></span>
          <strong>{stats[k]}</strong>
        </div>
      ))}
    </div>
  );
}

const positionName = (code: string) => POSITIONS.find((p) => p.code === code)?.name ?? code;

/* ---------------- Apresentação dos jogadores (antes do torneio) ---------------- */

export function PlayersShow({ draw }: { draw: Draw }) {
  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [
      {
        key: "intro",
        ms: 9000,
        mascot: "none",
        node: (
          <div className="sl-intro">
            <img className="sl-logo" src="/brand/logo-fade.webp" alt="Torneio Pré-Temporada França 2027" />
            <div className="sl-intro-copy">
              <div className="sl-eyebrow">APRESENTAÇÃO OFICIAL</div>
              <h1 className="display sl-title">CONHEÇA OS <span>{draw.players.length} JOGADORES</span></h1>
              <Countdown />
              <p className="sl-info">{DRAW_INFO}</p>
            </div>
            <img className="sl-mascot" src="/brand/mascote.webp" alt="Mascote do torneio" />
          </div>
        ),
      },
      { key: "sponsor-0", ms: 7000, mascot: "none", node: <SponsorSlide /> },
    ];
    draw.pots.forEach((pot) => {
      const players = draw.inPot(pot);
      const tier = tierForPot(pot);
      list.push({
        key: `pot-${pot}`,
        ms: 6000,
        mascot: "corner",
        node: (
          <div className="sl-pot">
            <div className="sl-eyebrow">{tier.label}</div>
            <h1 className="display sl-pot-title">POTE <span>{pot}</span></h1>
            <div className="sl-pot-cards">
              {players.map((p, i) => (
                <PlayerCard key={p.id} player={p} size="reel" className="sl-pop" style={{ animationDelay: `${0.15 + i * 0.12}s` }} />
              ))}
            </div>
          </div>
        ),
      });
      players.forEach((p) => {
        const pos = positionOf(p);
        list.push({
          key: `player-${p.id}`,
          ms: 6500,
          mascot: "corner",
          node: (
            <div className="sl-player">
              <PlayerCard player={p} size="lg" shine className="sl-card-in" style={{ fontSize: "min(20px, 2.6vh)" }} />
              <div className="sl-player-copy">
                <div className="sl-eyebrow">POTE {pot} · {tier.label}</div>
                <h1 className="display sl-player-name">{displayName(p.name)}</h1>
                <div className="sl-player-meta">
                  <span className="sl-ovr"><strong>{overallOf(p)}</strong> GERAL</span>
                  <span>{positionName(pos)}</span>
                  <span>Carta {designOf(p).name}</span>
                </div>
                <StatBars player={p} />
              </div>
            </div>
          ),
        });
      });
      list.push({ key: `sponsor-${pot}`, ms: 6000, mascot: "none", node: <SponsorSlide /> });
    });
    return list;
  }, [draw]);

  return <Slideshow slides={slides} title="Apresentação dos jogadores" />;
}

/* ---------------- Apresentação dos times (depois do sorteio) ---------------- */

export function TeamsShow({ draw }: { draw: Draw }) {
  const slides = useMemo<Slide[]>(() => {
    const teams = TEAMS.map((team, t) => ({ team, players: draw.teamPlayers(t) }));
    const any = teams.some((x) => x.players.length > 0);
    const badges = (
      <div className="sl-badges">
        {TEAMS.map((t) => (
          <div key={t.code}><TeamBadge team={t} size={96} /><span>{t.name}</span></div>
        ))}
      </div>
    );
    const list: Slide[] = [
      {
        key: "intro",
        ms: 9000,
        mascot: "none",
        node: (
          <div className="sl-intro">
            <img className="sl-logo" src="/brand/logo-fade.webp" alt="Torneio Pré-Temporada França 2027" />
            <div className="sl-intro-copy">
              <div className="sl-eyebrow">{draw.allDone ? "SORTEIO CONCLUÍDO" : any ? "SORTEIO EM ANDAMENTO" : "AGUARDANDO O SORTEIO"}</div>
              <h1 className="display sl-title">{draw.allDone ? <>OS TIMES <span>ESTÃO FORMADOS</span></> : any ? <>OS TIMES <span>ESTÃO SE FORMANDO</span></> : <>OS TIMES <span>AINDA SERÃO SORTEADOS</span></>}</h1>
              {badges}
            </div>
            <img className="sl-mascot" src="/brand/mascote.webp" alt="Mascote do torneio" />
          </div>
        ),
      },
      { key: "sponsor-0", ms: 7000, mascot: "none", node: <SponsorSlide /> },
    ];
    if (any) {
      teams.forEach(({ team, players }, t) => {
        const avg = players.length ? Math.round(players.reduce((s, p) => s + overallOf(p), 0) / players.length) : 0;
        list.push({
          key: `team-${t}`,
          ms: 14000,
          mascot: "none",
          node: (
            <div className="sl-team" style={{ ["--team" as string]: team.color }}>
              <div className="sl-team-head">
                <TeamBadge team={team} size={110} />
                <div>
                  <div className="sl-eyebrow">TIME {t + 1} DE {TEAMS.length}</div>
                  <h1 className="display sl-team-name">{team.name}</h1>
                </div>
                <div className="sl-team-avg"><strong>{avg}</strong><span>GERAL MÉDIO</span></div>
              </div>
              <div className="sl-team-cards">
                {players.map((p, i) => (
                  <PlayerCard key={p.id} player={p} team={team} size="reel" className="sl-pop" style={{ animationDelay: `${0.2 + i * 0.1}s` }} />
                ))}
              </div>
            </div>
          ),
        });
        if (t % 2 === 1) list.push({ key: `sponsor-${t}`, ms: 6000, mascot: "none", node: <SponsorSlide /> });
      });
      list.push({
        key: "final",
        ms: 8000,
        mascot: "none",
        node: (
          <div className="sl-intro">
            <img className="sl-logo" src="/brand/logo-fade.webp" alt="" />
            <div className="sl-intro-copy">
              <div className="sl-eyebrow">TORNEIO DOS FRANÇAS</div>
              <h1 className="display sl-title">BOM <span>TORNEIO!</span></h1>
              {badges}
            </div>
            <img className="sl-mascot" src="/brand/mascote.webp" alt="Mascote do torneio" />
          </div>
        ),
      });
    }
    return list;
  }, [draw]);

  return <Slideshow slides={slides} title="Apresentação dos times" />;
}
