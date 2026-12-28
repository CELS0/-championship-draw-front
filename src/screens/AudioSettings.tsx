import { AudioLevels } from "../audio/sound";
import { useSound } from "../audio/useSound";

const ROWS: Array<{ key: keyof AudioLevels; label: string; hint: string; test?: "opening" | "background" | "roulette" | "reveal" }> = [
  { key: "opening", label: "Música da abertura", hint: "Toca em loop na tela de abertura (contagem regressiva).", test: "opening" },
  { key: "background", label: "Música de fundo", hint: "Toca em loop, abaixa na roleta, pausa na revelação e continua de onde parou." },
  { key: "roulette", label: "Música da roleta", hint: "Toca nos últimos 5 segundos, até a roleta parar.", test: "roulette" },
  { key: "reveal", label: "Música da revelação", hint: "Toca quando o jogador é revelado e some ao confirmar.", test: "reveal" },
  { key: "effects", label: "Efeitos", hint: "Tics da roleta, tambores, coração e impacto." },
];

/** Admin: volume geral e de cada música/efeito (salvo neste navegador). */
export function AudioSettings() {
  const sound = useSound();
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <section className="gst-audio">
      <div className="gst-section-head">
        <h2 className="display">ÁUDIO</h2>
        <p>Ajuste o volume de cada parte. As mudanças valem na hora e ficam salvas neste navegador.</p>
      </div>
      <div className="gst-audio-grid glass">
        <div className="gst-audio-row gst-audio-master">
          <div>
            <strong>Som</strong>
            <span>{sound.enabled ? "Ligado" : "Desligado"}. O navegador só toca áudio depois de um clique.</span>
          </div>
          <button className={`pill-btn ${sound.enabled ? "gst-save" : ""}`} onClick={() => sound.setEnabled(!sound.enabled)} aria-pressed={sound.enabled}>
            {sound.enabled ? "Desligar som" : "Ligar som"}
          </button>
        </div>
        <div className="gst-audio-row">
          <label htmlFor="vol-master">
            <strong>Volume geral</strong>
            <span>Mesmo controle do topo da tela do sorteio.</span>
          </label>
          <input id="vol-master" type="range" min={0} max={1} step={0.05} value={sound.volume} onChange={(e) => sound.setVolume(Number(e.target.value))} />
          <output htmlFor="vol-master">{pct(sound.volume)}</output>
          <span />
        </div>
        {ROWS.map((r) => (
          <div key={r.key} className="gst-audio-row">
            <label htmlFor={`vol-${r.key}`}>
              <strong>{r.label}</strong>
              <span>{r.hint}</span>
            </label>
            <input id={`vol-${r.key}`} type="range" min={0} max={1} step={0.05} value={sound.levels[r.key]} onChange={(e) => sound.setLevel(r.key, Number(e.target.value))} />
            <output htmlFor={`vol-${r.key}`}>{pct(sound.levels[r.key])}</output>
            {r.test ? (
              <button className="pill-btn" onClick={() => sound.preview(r.test!)}>▶ Testar</button>
            ) : r.key === "effects" ? (
              <button className="pill-btn" onClick={() => { if (!sound.enabled) sound.setEnabled(true); sound.impact(); }}>▶ Testar</button>
            ) : (
              <span />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
