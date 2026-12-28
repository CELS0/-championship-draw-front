import { useEffect, useState } from "react";
import { useCloud } from "../lib/cloud";
import { CloudPanel, cloudStatus } from "../ui/CloudPanel";
import { TEAMS } from "../config/tournament";
import { addPlayer, editPlayer, getPlayers, IPlay, removePlayer, restoreDefaultRoster, Stats, swapPlayers } from "../services/api";
import { clampStat, computeOverall, defaultStats, isGoalkeeper, POSITIONS, positionOf, STAT_KEYS, statLabels, statsOf } from "../lib/attributes";
import { DESIGNS, designOf } from "../lib/designs";
import { displayName, PLACEHOLDER_PHOTO, tierForPot } from "../lib/cards";
import { DownloadCard } from "../ui/DownloadCard";
import { PhotoField } from "../ui/PhotoField";
import { PlayerCard } from "../ui/PlayerCard";
import { Login, SESSION_KEY } from "../screens/AdminScreen";
import { AudioSettings } from "../screens/AudioSettings";
import { BroadcastSettings } from "../screens/BroadcastSettings";
import { TeamsSettings } from "../screens/TeamsSettings";
import { Avatar } from "./MobileApp";
import "../screens/AdminScreen.scss";

type Tab = "players" | "teams" | "audio" | "cast";
const TABS: Array<{ key: Tab; label: string }> = [
  { key: "players", label: "Jogadores" },
  { key: "teams", label: "Times" },
  { key: "audio", label: "Áudio" },
  { key: "cast", label: "Transmissão" },
];

/** Admin no celular: mesma senha e mesmas funções do computador, uma seção por vez. */
export function MobileAdmin({ onRosterChange }: { onRosterChange: () => void }) {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === "1");
  if (!authed) return <Login onOk={() => { sessionStorage.setItem(SESSION_KEY, "1"); setAuthed(true); }} />;
  return <Admin onRosterChange={onRosterChange} onLogout={() => { sessionStorage.removeItem(SESSION_KEY); setAuthed(false); }} />;
}

function Admin({ onRosterChange, onLogout }: { onRosterChange: () => void; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("players");
  const [players, setPlayers] = useState<IPlay[]>(() => [...getPlayers()]);
  const pots = Array.from(new Set(players.map((p) => p.bowl))).filter((n) => n > 0).sort((a, b) => a - b);
  const [pot, setPot] = useState(pots[0] ?? 1);
  const [moving, setMoving] = useState<IPlay | null>(null);
  const [target, setTarget] = useState(1);
  const [editing, setEditing] = useState<IPlay | "new" | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [toast, setToast] = useState("");
  const cloud = useCloud();
  const status = cloudStatus(cloud);
  const [cloudOpen, setCloudOpen] = useState(false);
  useEffect(() => setPlayers([...getPlayers()]), [cloud.epoch]);

  const newPot = (pots[pots.length - 1] ?? 0) + 1;
  const list = players.filter((p) => p.bowl === pot);
  const tier = tierForPot(pot);
  const badPots = pots.filter((n) => players.filter((p) => p.bowl === n).length !== TEAMS.length);

  function refresh(message?: string) {
    setPlayers([...getPlayers()]);
    onRosterChange();
    if (message) { setToast(message); window.setTimeout(() => setToast(""), 2500); }
  }

  function startMove(p: IPlay) {
    setMoving(p);
    setTarget(pots.find((n) => n !== p.bowl) ?? p.bowl);
  }

  function swap(other: IPlay) {
    if (!moving) return;
    swapPlayers(moving.id, other.id);
    refresh(`Trocados: ${displayName(moving.name)} → Pote ${other.bowl} · ${displayName(other.name)} → Pote ${moving.bowl}`);
    setMoving(null);
  }

  return (
    <div className="m-screen m-admin admin">
      <header className="m-header">
        <div className="m-header-left">
          <a className="m-icon-btn" href="#/" aria-label="Voltar para o início">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <div>
            <div className="m-eyebrow">ÁREA ADMIN</div>
            <h1 className="m-title tiny">{TABS.find((t) => t.key === tab)?.label.toUpperCase()}</h1>
          </div>
        </div>
        <div className="m-header-left">
          <button className={`m-pill small m-cloud-pill tone-${status.tone}`} onClick={() => setCloudOpen(true)}><i aria-hidden="true" />{status.label}</button>
          <button className="m-pill small" onClick={onLogout}>Sair</button>
        </div>
      </header>

      <div className="m-admin-tabs" role="tablist" aria-label="Seções do admin">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "on" : ""} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {tab === "players" && (
        <>
          <button className="m-add" onClick={() => setEditing("new")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Adicionar jogador
          </button>
          <div className="m-pot-chips" role="tablist" aria-label="Escolha o pote" style={{ gridTemplateColumns: `repeat(${Math.max(pots.length, 1)}, minmax(0, 1fr))` }}>
            {pots.map((n) => (
              <button key={n} role="tab" aria-selected={n === pot} aria-label={`Pote ${n}`} className={`${n === pot ? "on" : ""} ${badPots.includes(n) ? "warn" : ""}`} onClick={() => setPot(n)}>{n}</button>
            ))}
          </div>
          <section className="m-admin-pot" aria-label={`Jogadores do pote ${pot}`}>
            <div className="m-admin-pot-head">
              <span className="chip" style={{ background: tier.bg }} />
              <h2>POTE {pot}</h2>
              <span className="tier">{tier.label}</span>
              <span className={`count ${list.length === TEAMS.length ? "ok" : "bad"}`}>{list.length}/{TEAMS.length}</span>
            </div>
            <ul>
              {list.map((p) => (
                <li key={p.id}>
                  <Avatar player={p} size={42} />
                  <button className="m-admin-name" onClick={() => setEditing(p)} aria-label={`Editar ${displayName(p.name)}`}>
                    <strong>{displayName(p.name)}</strong>
                    <span>Toque para editar</span>
                  </button>
                  {isGoalkeeper(p) && <em className="m-gk">GOL</em>}
                  <button className="m-pill small" onClick={() => startMove(p)}>Trocar</button>
                </li>
              ))}
            </ul>
            {list.length !== TEAMS.length && <p className="m-warn">Cada pote precisa de {TEAMS.length} jogadores (um por time).</p>}
          </section>
          <button
            className="m-restore"
            onClick={() => {
              if (!confirmRestore) { setConfirmRestore(true); window.setTimeout(() => setConfirmRestore(false), 3000); return; }
              setConfirmRestore(false);
              restoreDefaultRoster();
              refresh("Elenco original restaurado");
            }}
          >
            {confirmRestore ? "Toque de novo para confirmar" : "Restaurar elenco original"}
          </button>
        </>
      )}

      {tab === "teams" && <div className="m-admin-panel"><TeamsSettings key={cloud.epoch} single onChange={(m) => { setToast(m); window.setTimeout(() => setToast(""), 2500); }} /></div>}
      {tab === "audio" && <div className="m-admin-panel"><AudioSettings /></div>}
      {tab === "cast" && <div className="m-admin-panel"><BroadcastSettings /><p className="m-note">O espaço do narrador aparece na tela do sorteio do computador.</p></div>}

      {cloudOpen && (
        <div className="m-sheet-backdrop" onClick={(e) => e.target === e.currentTarget && setCloudOpen(false)}>
          <div className="m-sheet" role="dialog" aria-modal="true" aria-label="Salvamento online">
            <div className="m-sheet-grip" aria-hidden="true" />
            <CloudPanel />
            <button className="m-ghost" onClick={() => setCloudOpen(false)}>Fechar</button>
          </div>
        </div>
      )}

      {moving && (
        <div className="m-sheet-backdrop" onClick={(e) => e.target === e.currentTarget && setMoving(null)}>
          <div className="m-sheet" role="dialog" aria-modal="true" aria-label="Trocar jogador de pote">
            <div className="m-sheet-grip" aria-hidden="true" />
            <div className="m-label">TROCAR DE POTE</div>
            <h2>{displayName(moving.name)} · Pote {moving.bowl}</h2>
            <p>1. Escolha o pote de destino</p>
            <div className="m-pot-chips" style={{ gridTemplateColumns: `repeat(${Math.max(pots.length, 1)}, minmax(0, 1fr))` }}>
              {pots.map((n) => (
                <button key={n} aria-label={`Pote ${n}`} disabled={n === moving.bowl} className={n === target ? "on" : ""} onClick={() => setTarget(n)}>{n}</button>
              ))}
            </div>
            <p>2. Troque com um jogador do Pote {target}</p>
            <div className="m-swap-grid">
              {players.filter((p) => p.bowl === target && target !== moving.bowl).map((p) => (
                <button key={p.id} onClick={() => swap(p)}>{displayName(p.name)}</button>
              ))}
            </div>
            <button className="m-ghost" onClick={() => setMoving(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {editing && (
        <MobileEdit
          player={editing === "new" ? null : editing}
          pots={[...pots, newPot]}
          defaultPot={pot}
          onClose={() => setEditing(null)}
          onSave={(c) => {
            if (editing === "new") {
              const created = addPlayer(c.name, c.photo, c.bowl);
              editPlayer(created.id, c);
              refresh(`${displayName(c.name)} adicionado ao Pote ${c.bowl}`);
            } else {
              editPlayer(editing.id, c);
              refresh("Jogador atualizado");
            }
            setEditing(null);
          }}
          onRemove={editing === "new" ? undefined : () => { removePlayer(editing.id); setEditing(null); refresh(`${displayName(editing.name)} removido`); }}
        />
      )}

      {toast && <div className="m-toast" role="status">{toast}</div>}
    </div>
  );
}

type Changes = { name: string; photo: string; bowl: number; position: string; stats: Stats; overall: number | undefined; design: string | undefined };

/** Edição de jogador em tela cheia, cabendo na altura do celular. */
function MobileEdit({ player, pots, defaultPot, onClose, onSave, onRemove }: {
  player: IPlay | null; pots: number[]; defaultPot: number;
  onClose: () => void; onSave: (c: Changes) => void; onRemove?: () => void;
}) {
  const base: IPlay = player ?? { id: `novo-${Date.now()}`, name: "", photo: PLACEHOLDER_PHOTO, bowl: defaultPot, is_active: true } as IPlay;
  const [name, setName] = useState(player ? displayName(player.name) : "");
  const [photo, setPhoto] = useState(player && player.photo !== PLACEHOLDER_PHOTO ? player.photo : "");
  const [sending, setSending] = useState(false);
  const [bowl, setBowl] = useState(base.bowl);
  const [position, setPosition] = useState(positionOf(base));
  const [stats, setStats] = useState<Stats>(statsOf(base));
  const [touched, setTouched] = useState(!!player?.stats);
  const [manual, setManual] = useState(player?.overall !== undefined);
  const [ovr, setOvr] = useState(player?.overall ?? computeOverall(statsOf(base), positionOf(base)));
  const [design, setDesign] = useState<string | undefined>(player?.design);
  const [confirmDel, setConfirmDel] = useState(false);
  const labels = statLabels(position);
  const auto = computeOverall(stats, position);
  const preview: IPlay = { ...base, name: name || "?", photo: photo || PLACEHOLDER_PHOTO, bowl, position, stats, overall: manual ? ovr : undefined, design };
  const current = designOf(preview);
  const di = DESIGNS.findIndex((d) => d.key === current.key);
  const step = (d: number) => setDesign(DESIGNS[(di + d + DESIGNS.length) % DESIGNS.length].key);

  const regen = (pos: string, pot: number) => { if (!touched) setStats(defaultStats({ id: base.id, bowl: pot }, pos)); };
  const setStat = (k: keyof Stats, v: number) => { setTouched(true); setStats((s) => ({ ...s, [k]: clampStat(v) })); };

  return (
    <div className="m-edit admin" role="dialog" aria-modal="true" aria-labelledby="m-edit-title">
      <form
        className="m-edit-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || sending) return;
          onSave({ name: name.trim().toUpperCase(), photo: photo.trim() || PLACEHOLDER_PHOTO, bowl, position, stats, overall: manual ? clampStat(ovr) : undefined, design });
        }}
      >
        <header className="m-header">
          <div className="m-header-left">
            <button type="button" className="m-icon-btn" onClick={onClose} aria-label="Fechar sem salvar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <h1 id="m-edit-title" className="m-title tiny">{player ? "EDITAR JOGADOR" : "NOVO JOGADOR"}</h1>
          </div>
        </header>

        <div className="m-edit-top">
          <div className="m-edit-side">
            <PlayerCard player={preview} size="reel" className="m-edit-card" />
            <DownloadCard player={preview} disabled={sending} />
          </div>
          <div className="m-edit-fields">
            <label>Nome<input value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!player} /></label>
            <PhotoField id="m-photo" label="Foto" value={photo} onChange={setPhoto} onBusy={setSending} />
            <label>Pote
              <select value={bowl} onChange={(e) => { const n = Number(e.target.value); setBowl(n); regen(position, n); }}>
                {pots.map((n) => <option key={n} value={n}>Pote {n}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="m-edit-pos" role="radiogroup" aria-label="Posição">
          {POSITIONS.map((p) => (
            <button key={p.code} type="button" role="radio" aria-checked={position === p.code}
              className={`${p.code === "GOL" ? "gk" : ""} ${position === p.code ? "on" : ""}`}
              onClick={() => { setPosition(p.code); regen(p.code, bowl); }}>
              <strong>{p.code}</strong><span>{p.name}</span>
            </button>
          ))}
        </div>

        <div className="m-edit-design">
          <span className="m-label">DESIGN</span>
          <button type="button" onClick={() => step(-1)} aria-label="Design anterior">‹</button>
          <div style={{ background: `url(${current.img}) center 85% / cover`, color: current.ink }}>{design ? current.name : `Auto · ${current.name}`}</div>
          <button type="button" onClick={() => step(1)} aria-label="Próximo design">›</button>
        </div>

        <fieldset className="m-edit-stats">
          <legend>{position === "GOL" ? "Atributos de goleiro" : "Atributos"} (1 a 99){!touched && " · provisórios"}</legend>
          {STAT_KEYS.map((k) => (
            <label key={k}>
              <span><b>{labels[k].short}</b> {labels[k].name}<em>{stats[k]}</em></span>
              <input type="range" min={1} max={99} value={stats[k]} onChange={(e) => setStat(k, Number(e.target.value))} aria-label={labels[k].name} />
            </label>
          ))}
        </fieldset>

        <div className="m-edit-ovr">
          <label className="m-check"><input type="checkbox" checked={manual} onChange={(e) => { setManual(e.target.checked); if (e.target.checked) setOvr(auto); }} />Geral manual</label>
          {manual ? (
            <input type="number" min={1} max={99} value={ovr} onChange={(e) => setOvr(clampStat(Number(e.target.value) || 1))} aria-label="Geral" />
          ) : (
            <span>Geral calculado: <b>{auto}</b></span>
          )}
        </div>

        <div className="m-edit-actions">
          {onRemove ? (
            <button type="button" className="m-danger" onClick={() => (confirmDel ? onRemove() : setConfirmDel(true))}>{confirmDel ? "Confirmar" : "Remover"}</button>
          ) : <span />}
          <button type="button" className="m-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="m-save">Salvar</button>
        </div>
      </form>
    </div>
  );
}
