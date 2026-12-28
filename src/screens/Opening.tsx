import { useEffect, useRef, useState } from "react";
import { DRAW_DATE, DRAW_INFO, Sponsor as SponsorInfo, SPONSORS, TEAMS } from "../config/tournament";
import { useCountdown } from "../lib/useCountdown";
import { sound } from "../audio/sound";
import { Logo } from "../ui/Logo";
import { TeamBadge } from "../ui/TeamBadge";
import { SoundControl } from "../ui/SoundControl";
import "./Opening.scss";

const pad = (n: number) => String(n).padStart(2, "0");

export function Opening() {
  const c = useCountdown(DRAW_DATE);
  const wasDone = useRef(c.done);

  // Momento em que a contagem zera com a tela aberta: comemoração.
  useEffect(() => {
    sound.setScene("opening");
    return () => sound.setScene("main");
  }, []);

  useEffect(() => {
    if (c.done && !wasDone.current) sound.celebrate();
    wasDone.current = c.done;
  }, [c.done]);

  const units = [
    { value: pad(c.days), label: "DIAS" },
    { value: pad(c.hours), label: "HORAS" },
    { value: pad(c.minutes), label: "MIN" },
    { value: pad(c.seconds), label: "SEG" },
  ];

  return (
    <div className={`screen opening ${c.done ? "is-zero" : ""}`}>
      <div className="op-beam op-beam-1" aria-hidden="true" />
      <div className="op-beam op-beam-2" aria-hidden="true" />

      <header className="topbar">
        <Logo />
        <div className="op-top-right">
          <Sponsor compact />
          <SoundControl />
        </div>
      </header>

      <section className="op-main">
        <div className="op-copy">
          {!c.done ? (
            <>
              <div className="op-rise">
                <div className="eyebrow">SORTEIO OFICIAL DOS TIMES</div>
                <h1 className="display op-title">
                  TORNEIO <span>DOS FRANÇAS</span>
                </h1>
              </div>
              <div className="op-count op-rise" role="timer" aria-label="Contagem regressiva para o sorteio">
                {units.map((u) => (
                  <div key={u.label} className="op-unit glass">
                    <strong>{u.value}</strong>
                    <span>{u.label}</span>
                  </div>
                ))}
              </div>
              <p className="op-info">{DRAW_INFO}</p>
            </>
          ) : (
            <div className="op-rise">
              <div className="op-live">
                <span /> AO VIVO
              </div>
              <h1 className="display op-title op-title-zero">
                É HORA DO <span>SORTEIO!</span>
              </h1>
              <p className="op-info op-info-zero">
                {TEAMS.length} times. Que a sorte decida.
              </p>
            </div>
          )}
          <div className="op-actions">
            <a className="cta" href="#/sorteio" onClick={() => sound.whoosh()}>
              {c.done ? "COMEÇAR SORTEIO" : "ENTRAR NO SORTEIO"}
            </a>
            <a className="ghost-btn" href="#/cartas">
              Ver os jogadores
            </a>
          </div>
          <Sponsor />
        </div>

        <div className="op-stage">
          {c.done && <div className="op-rays" aria-hidden="true" />}
          <div className="op-glow" aria-hidden="true" />
          <div className="op-floor" aria-hidden="true" />
          <Star className="op-star s1" color="#FFE27A" size={34} />
          <Star className="op-star s2" color="#FFFFFF" size={24} />
          <Star className="op-star s3" color="#B0FC0B" size={20} />
          <img className="op-logo" src="/brand/logo-fade.webp" alt="Torneio Pré-Temporada França 2027" width={1024} height={1024} />
          <img className="op-tiger" src="/brand/mascote.webp" alt="Mascote do torneio" width={1140} height={1600} />
        </div>
      </section>

      <footer className="op-teams glass">
        <div className="op-teams-label">{TEAMS.length} TIMES · SORTEIO POR POTES</div>
        <div className="op-teams-list">
          {TEAMS.map((t) => (
            <div key={t.code} className="op-team">
              <TeamBadge team={t} size={40} />
              <span>{t.name}</span>
            </div>
          ))}
        </div>
        <a className="op-admin" href="#/apresentacao">Apresentação</a>
        <a className="op-admin" href="#/apresentacao-times">Apresentação dos times</a>
        <a className="op-admin" href="#/admin">Admin</a>
      </footer>
    </div>
  );
}

function Star({ className, color, size }: { className: string; color: string; size: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill={color} />
    </svg>
  );
}

/** Logo de um patrocinador dentro do seu quadro (cor da marca), com o nome em texto se a imagem faltar. */
function SponsorTile({ sponsor, className }: { sponsor: SponsorInfo; className: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`${className} ${sponsor.pad ? "is-pad" : ""}`} style={{ background: sponsor.tile, ["--glow" as string]: sponsor.glow }}>
      {!broken ? (
        <img src={sponsor.logo} alt={sponsor.name} onError={() => setBroken(true)} />
      ) : (
        <strong className="op-sponsor-text">{sponsor.name}</strong>
      )}
    </div>
  );
}

/** Patrocinadores em destaque: quadros grandes (padrão) ou selo pequeno do topo (compact). */
function Sponsor({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="op-sponsor-mini">
        <span>OFERECIMENTO</span>
        {SPONSORS.map((sp) => <SponsorTile key={sp.name} sponsor={sp} className="op-sponsor-chip" />)}
      </div>
    );
  }
  const notices = SPONSORS.filter((sp) => sp.notice);
  return (
    <div className="op-sponsor">
      <div className="op-sponsor-tag">{SPONSORS.length > 1 ? "PATROCINADORES OFICIAIS" : "PATROCINADOR OFICIAL"}</div>
      <div className="op-sponsor-row">
        {SPONSORS.map((sp) => <SponsorTile key={sp.name} sponsor={sp} className="op-sponsor-tile" />)}
      </div>
      {notices.map((sp) => <span key={sp.name} className="op-sponsor-notice">{sp.name}: {sp.notice}</span>)}
    </div>
  );
}
