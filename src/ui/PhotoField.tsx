import { useRef, useState } from "react";
import { savedPassword, uploadPhoto, WrongPassword } from "../lib/uploadPhoto";
import "./PhotoField.scss";

type Props = { id: string; label: string; value: string; onChange: (url: string) => void; onBusy?: (busy: boolean) => void };

/** Foto do jogador: cola um link ou envia um arquivo, que vai para o S3 do torneio e vira o link. */
export function PhotoField({ id, label, value, onChange, onBusy }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  // Arquivo esperando a senha de envio (pedida uma vez por sessão do navegador).
  const [pending, setPending] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  async function send(file: File, pass: string) {
    if (!pass) { setPending(file); setMsg(null); return; }
    setBusy(true);
    onBusy?.(true);
    setMsg({ text: "Enviando a imagem…" });
    try {
      onChange(await uploadPhoto(file, pass));
      setPending(null);
      setMsg({ text: "Imagem enviada. Agora é só salvar o jogador." });
    } catch (e) {
      setPending(e instanceof WrongPassword ? file : null);
      setMsg({ text: (e as Error).message, error: true });
    } finally {
      setPassword("");
      setBusy(false);
      onBusy?.(false);
    }
  }

  return (
    <div className="photo-field">
      <label htmlFor={id}>{label}</label>
      <div className="photo-row">
        <input id={id} value={value} onChange={(e) => { onChange(e.target.value); setMsg(null); }} placeholder="Cole um link https://…" type="url" disabled={busy} />
        <button type="button" className="photo-btn" disabled={busy} onClick={() => picker.current?.click()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>
          {busy ? "Enviando…" : "Enviar imagem"}
        </button>
        <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) send(f, savedPassword()); }} />
      </div>
      {pending && !busy && (
        <div className="photo-row">
          <input type="password" autoComplete="off" autoFocus aria-label="Senha de envio de fotos" placeholder="Senha de envio de fotos" value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (password) send(pending, password); } }} />
          <button type="button" className="photo-btn" disabled={!password} onClick={() => send(pending, password)}>Confirmar</button>
        </div>
      )}
      {msg && <p className={`photo-msg ${msg.error ? "is-error" : ""}`} role={msg.error ? "alert" : "status"}>{msg.text}</p>}
    </div>
  );
}
