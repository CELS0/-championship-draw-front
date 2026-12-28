import { createPortal } from "react-dom";
import { FormEvent, useEffect, useState } from "react";
import { useCloud } from "../lib/cloud";
import { CloudPanel } from "../ui/CloudPanel";
import { TEAMS } from "../config/tournament";
import { addPlayer, editPlayer, getPlayers, IPlay, removePlayer, restoreDefaultRoster, Stats, swapPlayers } from "../services/api";
import { clampStat, computeOverall, defaultStats, GK_TRAITS, isGoalkeeper, POSITIONS, positionOf, STAT_KEYS, statLabels, statsOf } from "../lib/attributes";
import { DownloadCard } from "../ui/DownloadCard";
import { PhotoField } from "../ui/PhotoField";
import { PlayerCard } from "../ui/PlayerCard";
import { DESIGNS } from "../lib/designs";
import { displayName, initials, PLACEHOLDER_PHOTO, tierForPot } from "../lib/cards";
import { Logo } from "../ui/Logo";
import { TeamsSettings } from "./TeamsSettings";
import { AudioSettings } from "./AudioSettings";
import { BroadcastSettings } from "./BroadcastSettings";
import "./AdminScreen.scss";

// Atenção: senha no front-end não é segurança de verdade (qualquer um pode ler o código
// publicado). Serve só para esconder a área admin de quem assiste ao sorteio.
const ADMIN_PASSWORD = "202627";
export const SESSION_KEY = "franca-admin";

export function AdminScreen({ onRosterChange }: { onRosterChange: () => void }) {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === "1");
  if (!authed) return <Login onOk={() => { sessionStorage.setItem(SESSION_KEY, "1"); setAuthed(true); }} />;
  return <Admin onRosterChange={onRosterChange} onLogout={() => { sessionStorage.removeItem(SESSION_KEY); setAuthed(false); }} />;
}

export function Login({ onOk }: { onOk: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (value === ADMIN_PASSWORD) onOk();
    else { setError(true); setValue(""); }
  }
  return (
    <div className="screen admin admin-login">
      <header className="topbar">
        <a className="pill-btn" href="#/">← Voltar</a>
      </header>
      <form className="gst-login glass" onSubmit={submit}>
        <Logo />
        <h1 className="display">ÁREA ADMIN</h1>
        <label htmlFor="gst-pass">Senha</label>
        <input id="gst-pass" type="password" inputMode="numeric" autoFocus value={value} onChange={(e) => { setValue(e.target.value); setError(false); }} aria-invalid={error} aria-describedby={error ? "gst-pass-err" : undefined} />
        {error && <p id="gst-pass-err" className="gst-error" role="alert">Senha incorreta.</p>}
        <button className="cta" type="submit">ENTRAR</button>
      </form>
    </div>
  );
}

function Admin({ onRosterChange, onLogout }: { onRosterChange: () => void; onLogout: () => void }) {
  const [players, setPlayers] = useState<IPlay[]>(() => [...getPlayers()]);
  const [editing, setEditing] = useState<IPlay | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [toast, setToast] = useState("");
  const { epoch } = useCloud();
  useEffect(() => setPlayers([...getPlayers()]), [epoch]);

  const pots = Array.from(new Set(players.map((p) => p.bowl))).filter((n) => n > 0).sort((a, b) => a - b);
  const newPot = (pots[pots.length - 1] ?? 0) + 1;
  const columns = [...pots, newPot];
  const badPots = pots.filter((n) => players.filter((p) => p.bowl === n).length !== TEAMS.length);

  function refresh(message?: string) {
    setPlayers([...getPlayers()]);
    onRosterChange();
    if (message) { setToast(message); window.setTimeout(() => setToast(""), 2500); }
  }

  function swapWith(target: IPlay) {
    setOverId(null);
    if (!dragId) return;
    const p = players.find((x) => x.id === dragId);
    setDragId(null);
    if (!p || p.id === target.id) return;
    if (p.bowl === target.bowl) return;
    const message = `Trocados: ${displayName(p.name)} → Pote ${target.bowl} · ${displayName(target.name)} → Pote ${p.bowl}`;
    swapPlayers(p.id, target.id);
    refresh(message);
  }

  const dragged = players.find((x) => x.id === dragId);

  return (
    <div className="screen admin">
      <header className="topbar">
        <div className="topbar-left">
          <a className="pill-btn icon-btn" href="#/" aria-label="Voltar para a abertura">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
          <Logo />
          <div className="eyebrow" style={{ marginLeft: 8 }}>ÁREA ADMIN</div>
        </div>
        <div className="topbar-right">
          <a className="pill-btn" href="#/sorteio">Ir para o sorteio</a>
          <button className="pill-btn" onClick={onLogout}>Sair</button>
        </div>
      </header>

      <CloudPanel />

      <div className="gst-head">
        <div>
          <h1 className="display gst-title">JOGADORES E POTES</h1>
          <p className="gst-sub">{players.length} jogadores em {pots.length} potes. Arraste um jogador para cima de outro, de outro pote, para trocar os dois de lugar. Clique num jogador para editar.</p>
        </div>
        <AddForm pots={columns} onAdd={(name, photo, pot) => { addPlayer(name, photo, pot); refresh(`${displayName(name)} adicionado ao Pote ${pot}`); }} />
      </div>

      {badPots.length > 0 && (
        <div className="gst-warn" role="status">
          Cada pote precisa ter exatamente {TEAMS.length} jogadores (um por time). Confira: {badPots.map((n) => `Pote ${n}`).join(", ")}.
        </div>
      )}

      <div className="gst-board">
        {pots.map((n) => {
          const list = players.filter((p) => p.bowl === n);
          const ok = list.length === TEAMS.length;
          const tier = tierForPot(n);
          return (
            <section
              key={n}
              className="gst-col"
              aria-label={`Pote ${n}`}
            >
              <div className="gst-col-head">
                <div className="gst-col-title">
                  <span className="gst-col-chip" style={{ background: tier.bg }} />
                  {`POTE ${n}`}
                </div>
                <span className={`gst-count ${ok ? "ok" : "bad"}`}>{list.length}/{TEAMS.length}</span>
              </div>
              {list.map((p) => (
                <button
                  key={p.id}
                  className={`gst-player ${dragId === p.id ? "is-dragging" : ""} ${overId === p.id ? "is-target" : ""}`}
                  draggable
                  onDragStart={(e) => { setDragId(p.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", p.id); }}
                  onDragEnd={() => { setDragId(null); setOverId(null); }}
                  onDragOver={(e) => {
                    if (!dragged || dragged.bowl === p.bowl) return; // mesmo pote: deixa a coluna tratar
                    e.preventDefault();
                    e.stopPropagation();
                    e.dataTransfer.dropEffect = "move";
                    if (overId !== p.id) setOverId(p.id);
                  }}
                  onDragLeave={() => { if (overId === p.id) setOverId(null); }}
                  onDrop={(e) => {
                    if (!dragged || dragged.bowl === p.bowl) return;
                    e.preventDefault();
                    e.stopPropagation();
                    swapWith(p);
                  }}
                  onClick={() => setEditing(p)}
                  aria-label={`Editar ${displayName(p.name)}, pote ${p.bowl}`}
                >
                  <Avatar player={p} />
                  <span>{displayName(p.name)}</span>
                  {isGoalkeeper(p) && <em className="gst-gk-tag" title="Goleiro"><GloveIcon size={12} /> GOL</em>}
                  {overId === p.id && <em className="gst-swap">TROCAR</em>}
                  <svg className="gst-grip" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="6" r="2" /><circle cx="16" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="8" cy="18" r="2" /><circle cx="16" cy="18" r="2" /></svg>
                </button>
              ))}
              
            </section>
          );
        })}
      </div>

      <AudioSettings />

      <BroadcastSettings />

      <TeamsSettings key={epoch} onChange={(m) => { setToast(m); window.setTimeout(() => setToast(""), 2500); }} />

      <footer className="gst-foot">
        <p>Adicionar, remover ou trocar jogadores de pote reinicia o sorteio, também nos outros aparelhos. Áudio e transmissão valem só para este computador.</p>
        <button
          className="pill-btn danger"
          onClick={() => {
            if (!confirmRestore) { setConfirmRestore(true); window.setTimeout(() => setConfirmRestore(false), 3000); return; }
            setConfirmRestore(false);
            restoreDefaultRoster();
            refresh("Elenco original restaurado");
          }}
        >
          {confirmRestore ? "Clique de novo para confirmar" : "Restaurar elenco original"}
        </button>
      </footer>

      {editing && (
        <EditDialog
          player={editing}
          pots={columns}
          onClose={() => setEditing(null)}
          onSave={(changes) => { editPlayer(editing.id, changes); setEditing(null); refresh("Jogador atualizado"); }}
          onRemove={() => { removePlayer(editing.id); setEditing(null); refresh(`${displayName(editing.name)} removido`); }}
        />
      )}

      {toast && <div className="gst-toast" role="status">{toast}</div>}
    </div>
  );
}

function AddForm({ pots, onAdd }: { pots: number[]; onAdd: (name: string, photo: string, pot: number) => void }) {
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
  const [pot, setPot] = useState(pots[0] ?? 1);
  const [sending, setSending] = useState(false);
  return (
    <form
      className="gst-add glass"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || sending) return;
        onAdd(name.trim().toUpperCase(), photo.trim(), pot);
        setName("");
        setPhoto("");
      }}
    >
      <div className="gst-field">
        <label htmlFor="add-name">Nome</label>
        <input id="add-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: JOÃO" required />
      </div>
      <div className="gst-field wide">
        <PhotoField id="add-photo" label="Foto (opcional)" value={photo} onChange={setPhoto} onBusy={setSending} />
      </div>
      <div className="gst-field">
        <label htmlFor="add-pot">Pote</label>
        <select id="add-pot" value={pot} onChange={(e) => setPot(Number(e.target.value))}>
          {pots.map((n) => <option key={n} value={n}>Pote {n}</option>)}
        </select>
      </div>
      <button className="cta gst-add-btn" type="submit" disabled={sending}>ADICIONAR</button>
    </form>
  );
}

type EditChanges = { name: string; photo: string; bowl: number; position: string; stats: Stats; overall: number | undefined; design: string | undefined };

function EditDialog({ player, pots, onClose, onSave, onRemove }: {
  player: IPlay; pots: number[]; onClose: () => void;
  onSave: (c: EditChanges) => void; onRemove: () => void;
}) {
  const [name, setName] = useState(displayName(player.name));
  const [photo, setPhoto] = useState(player.photo === PLACEHOLDER_PHOTO ? "" : player.photo);
  const [sending, setSending] = useState(false);
  const [bowl, setBowl] = useState(player.bowl);
  const [position, setPosition] = useState(positionOf(player));
  const [stats, setStats] = useState<Stats>(statsOf(player));
  const [manualOvr, setManualOvr] = useState(player.overall !== undefined);
  const [ovr, setOvr] = useState(player.overall ?? computeOverall(statsOf(player), positionOf(player)));
  const [design, setDesign] = useState<string | undefined>(player.design);
  const [confirmDel, setConfirmDel] = useState(false);
  // Atributos ainda provisórios (nunca salvos nem mexidos): acompanham a posição e o pote.
  const [statsTouched, setStatsTouched] = useState(!!player.stats);
  const changePosition = (pos: string) => {
    setPosition(pos);
    if (!statsTouched) setStats(defaultStats({ id: player.id, bowl }, pos));
  };
  const options = pots.includes(player.bowl) ? pots : [...pots, player.bowl].sort((a, b) => a - b);
  const autoOvr = computeOverall(stats, position);
  const labels = statLabels(position);
  const preview: IPlay = { ...player, name: name || "?", photo: photo || PLACEHOLDER_PHOTO, bowl, position, stats, overall: manualOvr ? ovr : undefined, design };
  const setStat = (k: keyof Stats, v: string) => {
    setStatsTouched(true);
    setStats((s) => ({ ...s, [k]: v === "" ? 1 : clampStat(Number(v)) }));
  };
  return createPortal(
    <div className="admin gst-admin-portal"><div className="gst-modal" role="dialog" aria-modal="true" aria-labelledby="gst-edit-title" onKeyDown={(e) => e.key === "Escape" && onClose()} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="gst-dialog gst-dialog-wide glass" onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && !sending) onSave({ name: name.trim().toUpperCase(), photo: photo.trim() || PLACEHOLDER_PHOTO, bowl, position, stats, overall: manualOvr ? clampStat(ovr) : undefined, design });
      }}>
        <div className="gst-edit-layout">
          <div className="gst-edit-preview">
            <PlayerCard player={preview} size="reel" />
            <span>Prévia da carta</span>
            <DownloadCard player={preview} disabled={sending} />
          </div>
          <div className="gst-edit-fields">
            <h2 id="gst-edit-title" className="display">EDITAR JOGADOR</h2>
            <div className="gst-field">
              <label htmlFor="ed-name">Nome</label>
              <input id="ed-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
            </div>
            <div className="gst-field">
              <PhotoField id="ed-photo" label="Foto" value={photo} onChange={setPhoto} onBusy={setSending} />
            </div>
            <div className="gst-field">
              <label htmlFor="ed-pot">Pote</label>
              <select id="ed-pot" value={bowl} onChange={(e) => {
                const n = Number(e.target.value);
                setBowl(n);
                if (!statsTouched) setStats(defaultStats({ id: player.id, bowl: n }, position));
              }}>
                {options.map((n) => <option key={n} value={n}>Pote {n}</option>)}
              </select>
            </div>
            <div className="gst-field">
              <label id="ed-pos-label">Posição</label>
              <div className="gst-positions" role="radiogroup" aria-labelledby="ed-pos-label">
                {POSITIONS.map((p) => (
                  <button key={p.code} type="button" role="radio" aria-checked={position === p.code}
                    className={`gst-pos ${p.code === "GOL" ? "gk" : ""} ${position === p.code ? "on" : ""}`}
                    onClick={() => changePosition(p.code)}>
                    {p.code === "GOL" && <GloveIcon size={20} />}
                    <strong>{p.code}</strong>
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
              {position === "GOL" && (
                <p className="gst-gk-note">
                  <GloveIcon size={16} /> Goleiro: a carta usa os atributos de goleiro, {GK_TRAITS}, e o geral é calculado com os pesos de goleiro.
                </p>
              )}
            </div>
            <div className="gst-field">
              <label>Design da carta · {design ? DESIGNS.find((x) => x.key === design)?.name : "Automático (distribuído entre os jogadores)"}</label>
              <div className="gst-designs" role="radiogroup" aria-label="Design da carta">
                <button type="button" role="radio" aria-checked={!design} className={`gst-design auto ${!design ? "on" : ""}`} onClick={() => setDesign(undefined)} title="Automático">AUTO</button>
                {DESIGNS.map((x) => (
                  <button key={x.key} type="button" role="radio" aria-checked={design === x.key} title={x.name}
                    className={`gst-design ${design === x.key ? "on" : ""}`}
                    style={{ backgroundImage: `url(${x.img})` }} onClick={() => setDesign(x.key)}>
                    <span>{x.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <fieldset className="gst-stats">
              <legend>{position === "GOL" ? "Atributos de goleiro" : "Atributos"} (1 a 99){!statsTouched && <em> · provisórios, gerados pelo pote e pela posição</em>}</legend>
              {STAT_KEYS.map((k) => (
                <div key={k} className="gst-stat">
                  <label htmlFor={`ed-${k}`}><strong>{labels[k].short}</strong> {labels[k].name}</label>
                  <input type="range" min={1} max={99} value={stats[k]} onChange={(e) => setStat(k, e.target.value)} aria-label={labels[k].name} />
                  <input id={`ed-${k}`} type="number" min={1} max={99} value={stats[k]} onChange={(e) => setStat(k, e.target.value)} />
                </div>
              ))}
            </fieldset>
            <div className="gst-ovr">
              <label className="gst-check">
                <input type="checkbox" checked={manualOvr} onChange={(e) => { setManualOvr(e.target.checked); if (e.target.checked) setOvr(autoOvr); }} />
                Definir o geral manualmente
              </label>
              {manualOvr ? (
                <input type="number" min={1} max={99} value={ovr} onChange={(e) => setOvr(clampStat(Number(e.target.value) || 1))} aria-label="Geral" />
              ) : (
                <span>Geral calculado: <strong>{autoOvr}</strong> (pelos atributos e pela posição)</span>
              )}
            </div>
          </div>
        </div>
        <div className="gst-dialog-actions">
          <button type="button" className="pill-btn danger" onClick={() => (confirmDel ? onRemove() : setConfirmDel(true))}>
            {confirmDel ? "Confirmar remoção" : "Remover jogador"}
          </button>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" className="pill-btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="pill-btn gst-save">Salvar</button>
          </div>
        </div>
      </form>
    </div></div>,
    document.body,
  );
}

function Avatar({ player, big = false }: { player: IPlay; big?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  const tier = tierForPot(player.bowl);
  const ok = player.photo && player.photo !== PLACEHOLDER_PHOTO && broken !== player.photo;
  return (
    <span className={`gst-avatar ${big ? "big" : ""}`} style={{ background: tier.bg, color: tier.ink }}>
      {ok ? <img src={player.photo} alt="" draggable={false} onError={() => setBroken(player.photo)} /> : initials(player.name || "?")}
    </span>
  );
}

/** Luva de goleiro (ícone). */
export function GloveIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 21h9v-3.2l3.6-4.6a1.6 1.6 0 0 0-2.5-2L15.5 13V5a1.5 1.5 0 0 0-3 0v5h-.5V3.5a1.5 1.5 0 0 0-3 0V10h-.5V5a1.5 1.5 0 0 0-3 0v6H5V8a1.5 1.5 0 0 0-3 0v6.5c0 2.5 1.8 4.6 5 5V21z" />
    </svg>
  );
}
