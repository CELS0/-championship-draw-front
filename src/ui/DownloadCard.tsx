import { useState } from "react";
import type { Team } from "../config/tournament";
import type { IPlay } from "../services/api";
import { downloadCard } from "../lib/cardImage";
import "./DownloadCard.scss";

/** Botão que baixa a carta em PNG, do jeito que está na tela (no admin, mesmo antes de salvar). Com `team`, sai com o escudo do time. */
export function DownloadCard({ player, team, disabled, suffix }: { player: IPlay; team?: Team; disabled?: boolean; suffix?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    try {
      await downloadCard(player, team, suffix);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="download-card">
      <button type="button" onClick={run} disabled={busy || disabled}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></svg>
        {busy ? "Gerando…" : "Baixar PNG"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
