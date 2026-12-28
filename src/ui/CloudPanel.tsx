import { FormEvent, useState } from "react";
import { Cloud, connect, disconnect, keepLocal, loadOnline, useCloud } from "../lib/cloud";
import "./CloudPanel.scss";

export function cloudStatus(c: Cloud): { label: string; tone: "ok" | "wait" | "warn"; text: string } {
  if (c.conflict && c.connected) return { label: "Escolha a versão", tone: "warn", text: "Este aparelho e a versão online têm mudanças diferentes. Qual delas vale?" };
  if (c.error) return { label: "Sem salvar online", tone: "warn", text: `${c.error} ${c.dirty ? "As mudanças estão guardadas neste aparelho e a gravação será tentada de novo." : ""}` };
  if (c.loading) return { label: "Conectando…", tone: "wait", text: "Procurando a versão online." };
  if (c.connected) return c.dirty
    ? { label: "Salvando…", tone: "wait", text: "Enviando as mudanças para os outros aparelhos." }
    : { label: "Salvo online", tone: "ok", text: "Elenco, times e sorteio iguais em todos os aparelhos." };
  if (c.dirty) return { label: "Só neste aparelho", tone: "warn", text: c.exists ? "As mudanças daqui não aparecem nos outros aparelhos. Digite a senha de envio para salvar online." : "Nada foi salvo online ainda. Digite a senha de envio para publicar o que está neste aparelho." };
  return { label: "Só leitura", tone: "wait", text: c.exists ? "Mostrando a versão online. Para salvar mudanças feitas aqui, digite a senha de envio." : "Nada foi salvo online ainda. Digite a senha de envio para publicar o que está neste aparelho." };
}

/** Botão que só age no segundo toque, porque descarta uma das versões. */
function Confirm({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button type="button" className="cloud-btn" onClick={() => {
      if (armed) { setArmed(false); onConfirm(); return; }
      setArmed(true);
      window.setTimeout(() => setArmed(false), 3000);
    }}>{armed ? "Toque de novo para confirmar" : label}</button>
  );
}

/** Admin: situação do salvamento online, senha e escolha de versão. */
export function CloudPanel() {
  const c = useCloud();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const s = cloudStatus(c);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await action(); setPassword(""); }
    catch (e) { setError(e instanceof TypeError ? "Sem conexão com a internet." : (e as Error).message); }
    finally { setBusy(false); }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); if (password) run(() => connect(password)); };

  return (
    <section className={`cloud-panel tone-${s.tone}`} aria-label="Salvamento online">
      <div className="cloud-text" role="status">
        <strong><i aria-hidden="true" />{s.label}</strong>
        <span>{s.text}</span>
        {error && <span className="cloud-error" role="alert">{error}</span>}
      </div>
      <div className="cloud-actions">
        {!c.connected && (
          <form onSubmit={submit}>
            <input type="password" autoComplete="off" aria-label="Senha de envio" placeholder="Senha de envio" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
            <button className="cloud-btn main" disabled={busy || !password}>{busy ? "Conferindo…" : "Salvar online"}</button>
          </form>
        )}
        {c.connected && c.conflict && <Confirm label="Usar a deste aparelho" onConfirm={keepLocal} />}
        {c.exists && c.dirty && (c.conflict || !c.connected) && <Confirm label="Usar a versão online" onConfirm={() => run(loadOnline)} />}
        {c.connected && !c.conflict && <button type="button" className="cloud-btn quiet" onClick={disconnect}>Desconectar</button>}
      </div>
    </section>
  );
}

/** Fora do admin: avisa quando este aparelho não está mostrando a versão online. */
export function CloudNotice() {
  const c = useCloud();
  if (c.busy || !c.exists || !c.dirty || (c.connected && !c.conflict)) return null;
  return (
    <div className="cloud-notice" role="status">
      <span>Este aparelho está com mudanças próprias.</span>
      <Confirm label="Ver a versão online" onConfirm={() => { loadOnline().catch(() => undefined); }} />
    </div>
  );
}
