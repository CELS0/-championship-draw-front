import { CSSProperties, useState } from "react";
import { IPlay } from "../services/api";
import { displayName, initials, PLACEHOLDER_PHOTO } from "../lib/cards";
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

/** Nome como na carta modelo: só as iniciais maiúsculas. */
const cardName = (name: string) => name.trim().toLowerCase().replace(/(^|[\s_.-])(\S)/g, (_, sep, c) => sep + c.toUpperCase());

/**
 * Carta do jogador: a arte do modelo (lib/designs.ts) com geral, posição, foto, nome e
 * atributos nas mesmas posições da carta modelo. O escudo do time fica abaixo da posição.
 */
export function PlayerCard({ player, size = "reel", shine = false, team, className = "", style }: Props) {
  const design = designOf(player);
  const look: CSSProperties = { color: design.ink, ...style };
  const [broken, setBroken] = useState(false);
  const hasPhoto = player.photo && player.photo !== PLACEHOLDER_PHOTO && !broken;
  const name = cardName(player.name);
  const pos = positionOf(player);
  const ovr = overallOf(player);
  const stats = statsOf(player);
  const labels = statLabels(pos);
  const nameClass = name.length > 14 ? "xlong" : name.length > 10 ? "long" : "";

  const club = team ? (
    <span className="pcard-club" title={team.name}><TeamBadge team={team} size={26} /></span>
  ) : (
    <span className="pcard-club" title="Torneio dos Franças"><TournamentBadge /></span>
  );

  const photo = (
    <div className="pcard-photo">
      {hasPhoto ? <img src={player.photo} alt="" onError={() => setBroken(true)} /> : <span>{initials(displayName(player.name))}</span>}
    </div>
  );

  const art = <img className="pcard-art" src={design.img} alt="" draggable={false} />;

  if (size === "mini") {
    return (
      <div className={`pcard pcard-mini ${className}`} style={look} title={design.name}>
        <div className="pcard-box">
          {art}
          {photo}
          <strong className="pcard-ovr">{ovr}</strong>
          <span className="pcard-pos">{pos}</span>
          {club}
          <div className={`pcard-name ${nameClass}`}><span>{name}</span></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`pcard pcard-${size} ${className}`} style={look}>
      <div className="pcard-box">
        {art}
        {photo}
        {shine && <div className="pcard-shine" style={{ WebkitMaskImage: `url(${design.img})`, maskImage: `url(${design.img})` }} aria-hidden="true" />}
        <strong className="pcard-ovr">{ovr}</strong>
        <span className="pcard-pos">{pos}</span>
        <div className={`pcard-name ${nameClass}`}><span>{name}</span></div>
        <div className="pcard-stats">
          {STAT_KEYS.map((k) => (
            <div key={k} className="pcard-stat">
              <span>{labels[k].short}</span>
              <strong>{stats[k]}</strong>
            </div>
          ))}
        </div>
        {club}
      </div>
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
