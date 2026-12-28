import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Team } from "../config/tournament";
import type { IPlay, Stats } from "../services/api";
import { clampStat, defaultStats, overallOf, positionOf, POSITIONS, STAT_KEYS, statLabels, statsOf } from "../lib/attributes";
import { displayName } from "../lib/cards";
import { DESIGNS, designOf } from "../lib/designs";
import { DownloadCard } from "./DownloadCard";
import { PlayerCard } from "./PlayerCard";
import "./DemoCard.scss";

/**
 * Tela de cartas: o jogador monta uma versão demonstrativa da própria carta e baixa em PNG.
 * Nada é gravado: a carta que vale no site e no sorteio é sempre a do admin.
 */
export function DemoCard({ player, team, onClose }: { player: IPlay; team?: Team; onClose: () => void }) {
  const official = { position: positionOf(player), stats: statsOf(player), design: designOf(player).key };
  const [position, setPosition] = useState(official.position);
  const [stats, setStats] = useState<Stats>(official.stats);
  const [design, setDesign] = useState(official.design);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sameRating = position === official.position && STAT_KEYS.every((k) => stats[k] === official.stats[k]);
  const changed = !sameRating || design !== official.design;
  // O geral definido à mão no admin só vale para os atributos do admin.
  const card: IPlay = { ...player, position, stats, design, overall: sameRating ? player.overall : undefined };
  const labels = statLabels(position);
  const index = DESIGNS.findIndex((d) => d.key === design);
  const step = (n: number) => setDesign(DESIGNS[(index + n + DESIGNS.length) % DESIGNS.length].key);

  function changePosition(code: string) {
    setPosition(code);
    if (!touched) setStats(code === official.position ? official.stats : player.stats ?? defaultStats(player, code));
  }
  function restore() {
    setPosition(official.position);
    setStats(official.stats);
    setDesign(official.design);
    setTouched(false);
  }

  return createPortal(
    <div className="demo-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="demo-card" role="dialog" aria-modal="true" aria-labelledby="demo-title">
        <header>
          <div>
            <h2 id="demo-title">MONTE A CARTA DE {displayName(player.name).toUpperCase()}</h2>
            <p>Só para baixar: a carta oficial é a definida pela organização.</p>
          </div>
          <button type="button" className="demo-close" onClick={onClose} aria-label="Fechar" autoFocus>×</button>
        </header>

        <div className="demo-preview"><PlayerCard player={card} size="reel" team={team} /></div>

        <div className="demo-positions" role="radiogroup" aria-label="Posição">
          {POSITIONS.map((p) => (
            <button key={p.code} type="button" role="radio" aria-checked={position === p.code} className={position === p.code ? "on" : ""} onClick={() => changePosition(p.code)}>
              <strong>{p.code}</strong><span>{p.name}</span>
            </button>
          ))}
        </div>

        <div className="demo-design">
          <button type="button" onClick={() => step(-1)} aria-label="Modelo anterior">‹</button>
          <div>Modelo {index + 1} de {DESIGNS.length}<strong>{DESIGNS[index].name}</strong></div>
          <button type="button" onClick={() => step(1)} aria-label="Próximo modelo">›</button>
          <div className="demo-designs" role="radiogroup" aria-label="Modelo da carta">
            {DESIGNS.map((d) => (
              <button key={d.key} type="button" role="radio" aria-checked={d.key === design} aria-label={d.name} title={d.name} className={d.key === design ? "on" : ""}
                style={{ backgroundImage: `url(${d.img})` }} onClick={() => setDesign(d.key)} />
            ))}
          </div>
        </div>

        <fieldset className="demo-stats">
          <legend>{position === "GOL" ? "Atributos de goleiro" : "Atributos"} · geral {overallOf(card)}</legend>
          {STAT_KEYS.map((k) => (
            <label key={k}>
              <span>{labels[k].name}<b>{stats[k]}</b></span>
              <input type="range" min={1} max={99} value={stats[k]} onChange={(e) => { const v = clampStat(Number(e.target.value)); setTouched(true); setStats((s) => ({ ...s, [k]: v })); }} />
            </label>
          ))}
        </fieldset>

        <footer>
          <button type="button" className="demo-restore" onClick={restore} disabled={!changed}>Voltar à oficial</button>
          <DownloadCard player={card} team={team} suffix={changed ? "-demonstracao" : ""} />
        </footer>
      </div>
    </div>,
    document.body
  );
}
