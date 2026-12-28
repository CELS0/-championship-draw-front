import { useState } from "react";
import { resetTeam, TEAMS, updateTeam } from "../config/tournament";
import { TeamBadge } from "../ui/TeamBadge";

const MAX_BYTES = 1.5 * 1024 * 1024;

/** Admin: nome e logo de cada time (logo enviada do computador ou por link). */
export function TeamsSettings({ onChange, single = false }: { onChange: (message: string) => void; single?: boolean }) {
  const [, force] = useState(0);
  const [selected, setSelected] = useState(0); // celular: um time por vez
  const [error, setError] = useState<string | null>(null);
  const refresh = (message: string) => { force((n) => n + 1); onChange(message); };

  function upload(index: number, file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Escolha um arquivo de imagem (PNG, JPG, SVG ou WEBP)."); return; }
    if (file.size > MAX_BYTES) { setError("Imagem muito grande. Use uma de até 1,5 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        updateTeam(index, { logo: String(reader.result) });
        refresh(`Logo do ${TEAMS[index].name} atualizada`);
      } catch {
        setError("Não deu para salvar a imagem no navegador. Tente uma imagem menor.");
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <section className="gst-teams">
      <div className="gst-section-head">
        <h2 className="display">TIMES E LOGOS</h2>
        <p>Escolha a logo de cada time do seu computador ou cole um link. PNG com fundo transparente fica melhor.</p>
      </div>
      {error && <div className="gst-warn" role="alert">{error}</div>}
      {single && (
        <div className="gst-team-tabs" role="tablist" aria-label="Escolha o time">
          {TEAMS.map((t, i) => (
            <button key={i} role="tab" aria-selected={selected === i} className={selected === i ? "on" : ""} onClick={() => setSelected(i)}>
              <TeamBadge team={t} size={26} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="gst-teams-grid">
        {TEAMS.map((t, i) => {
          if (single && i !== selected) return null;
          const isLink = t.logo && /^https?:/.test(t.logo);
          return (
            <div key={i} className="gst-team glass">
              <div className="gst-team-preview">
                <TeamBadge team={t} size={72} />
              </div>
              <div className="gst-field">
                <label htmlFor={`team-name-${i}`}>Nome do time</label>
                <input
                  id={`team-name-${i}`}
                  defaultValue={t.name}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== t.name) { updateTeam(i, { name }); refresh("Nome do time atualizado"); }
                  }}
                />
              </div>
              <label className="pill-btn gst-upload">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>
                Escolher logo do computador
                <input type="file" accept="image/*" onChange={(e) => { upload(i, e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <div className="gst-field">
                <label htmlFor={`team-logo-${i}`}>ou link da imagem</label>
                <input
                  id={`team-logo-${i}`}
                  type="url"
                  placeholder="https://…"
                  defaultValue={isLink ? t.logo : ""}
                  onBlur={(e) => {
                    const url = e.target.value.trim();
                    if (url && url !== t.logo) { updateTeam(i, { logo: url }); refresh("Logo atualizada"); }
                  }}
                />
              </div>
              <button className="gst-team-reset" onClick={() => { resetTeam(i); refresh("Time voltou ao padrão"); }}>
                Voltar ao padrão
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
