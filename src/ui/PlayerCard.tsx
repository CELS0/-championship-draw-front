import { CSSProperties, useState } from "react";
import { IPlay } from "../services/api";
import { displayName, initials, PLACEHOLDER_PHOTO, tierForPot } from "../lib/cards";
import { designOf } from "../lib/designs";
import { overallOf, positionOf, STAT_KEYS, statLabels, statsOf } from "../lib/attributes";
import { Team } from "../config/tournament";
import { TeamBadge } from "./TeamBadge";
import "./PlayerCard.scss";

type Props = {
  player: IPlay;
  size?: "mini" | "reel" | "lg";
  shine?: boolean;
  /** Time do jogador (depois do sorteio). Sem time, a carta mostra o escudo do torneio. */
  team?: Team;
  className?: string;
  style?: CSSProperties;
};

/**
 * Carta do jogador no estilo FUT: geral e posição no canto, foto, nome e os 6 atributos.
 * O visual vem do design do jogador (lib/designs.ts); a raridade escrita vem do pote.
 */
export function PlayerCard({ player, size = "reel", shine = false, team, className = "", style }: Props) {
  const tier = tierForPot(player.bowl);
  const design = designOf(player);
  const look: CSSProperties = { color: design.ink, ["--bg" as string]: design.bg, ["--accent" as string]: design.accent, ...style };
  const lookClass = `pshape-${design.shape} pfx-${design.fx}`;
  const [broken, setBroken] = useState(false);
  const hasPhoto = player.photo && player.photo !== PLACEHOLDER_PHOTO && !broken;
  const name = displayName(player.name);
  const pos = positionOf(player);
  const ovr = overallOf(player);
  const stats = statsOf(player);
  const labels = statLabels(pos);
  const nameClass = name.length > 14 ? "xlong" : name.length > 10 ? "long" : "";

  const club = team ? (
    <span className="pcard-club" title={team.name}><TeamBadge team={team} size={size === "mini" ? 16 : 26} /></span>
  ) : (
    <span className="pcard-club" title="Torneio dos Franças"><TournamentBadge /></span>
  );

  const photo = (
    <div className="pcard-photo">
      {hasPhoto ? <img src={player.photo} alt="" onError={() => setBroken(true)} /> : <span>{initials(name)}</span>}
    </div>
  );

  if (size === "mini") {
    return (
      <div className={`pcard pcard-mini ${lookClass} ${className}`} style={look} title={design.name}>
        <div className="pcard-edge" aria-hidden="true" />
        <div className="pcard-body" aria-hidden="true" />
        <div className="pcard-mini-ovr">
          <strong>{ovr}</strong>
          <span>{pos}</span>
          {club}
        </div>
        {photo}
        <div className={`pcard-name ${nameClass}`}><span>{name}</span></div>
      </div>
    );
  }

  return (
    <div className={`pcard pcard-${size} ${lookClass} ${className}`} style={look}>
      <div className="pcard-edge" aria-hidden="true" />
      <div className="pcard-body" aria-hidden="true" />
      <div className="pcard-frame" aria-hidden="true" />
      <div className="pcard-frame inner" aria-hidden="true" />
      {shine && <div className="pcard-shine" aria-hidden="true" />}
      <div className="pcard-side">
        <strong className="pcard-ovr">{ovr}</strong>
        <span className="pcard-pos">{pos}</span>
        <span className="pcard-sep" />
        {club}
      </div>
      {photo}
      <div className={`pcard-name ${nameClass}`}><span>{name}</span></div>
      <div className="pcard-stats">
        {[STAT_KEYS.slice(0, 3), STAT_KEYS.slice(3)].map((col, i) => (
          <div key={i} className="pcard-col">
            {col.map((k) => (
              <div key={k} className="pcard-stat">
                <strong>{stats[k]}</strong>
                <span>{labels[k].short}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="pcard-tier"><span>{tier.label} · POTE {player.bowl}</span></div>
    </div>
  );
}

/** Escudo do torneio, usado como "clube" enquanto o jogador ainda não tem time. */
function TournamentBadge() {
  return (
    <svg viewBox="0 0 34 38" aria-hidden="true">
      <path d="M17 1 L32 6 V18 C32 28 25 34 17 37 C9 34 2 28 2 18 V6 Z" fill="#FFCD1E" />
      <path d="M17 6 L27 9.5 V18 C27 25 22.5 29.5 17 32 C11.5 29.5 7 25 7 18 V9.5 Z" fill="#0B0F26" />
      <text x="17" y="24" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={800} fontSize={13} fill="#FFCD1E">TF</text>
    </svg>
  );
}
