import { setBroadcast, useBroadcast } from "../lib/broadcast";

/** Admin: transmissão ao vivo e quantidade de narradores (reserva espaço na tela do sorteio). */
export function BroadcastSettings() {
  const b = useBroadcast();
  return (
    <section className="gst-audio">
      <div className="gst-section-head">
        <h2 className="display">TRANSMISSÃO</h2>
        <p>Com transmissão, a tela do sorteio reserva um espaço quadrado para a câmera de cada narrador. Fica salvo neste navegador.</p>
      </div>
      <div className="gst-audio-grid glass">
        <div className="gst-audio-row gst-audio-master">
          <div>
            <strong>Vai ter transmissão?</strong>
            <span>{b.enabled ? "Sim: o espaço do narrador aparece na tela do sorteio." : "Não: a tela do sorteio fica sem o espaço do narrador."}</span>
          </div>
          <div className="gst-seg" role="radiogroup" aria-label="Vai ter transmissão">
            <button role="radio" aria-checked={b.enabled} className={b.enabled ? "on" : ""} onClick={() => setBroadcast({ enabled: true })}>Sim</button>
            <button role="radio" aria-checked={!b.enabled} className={!b.enabled ? "on" : ""} onClick={() => setBroadcast({ enabled: false })}>Não</button>
          </div>
        </div>
        <div className={`gst-audio-row gst-audio-master ${b.enabled ? "" : "is-off"}`}>
          <div>
            <strong>Narradores</strong>
            <span>{b.narrators === 2 ? "Dois espaços quadrados, lado a lado ou um embaixo do outro, conforme couber melhor." : "Um espaço quadrado."}</span>
          </div>
          <div className="gst-seg" role="radiogroup" aria-label="Quantidade de narradores">
            {[1, 2].map((n) => (
              <button key={n} role="radio" aria-checked={b.narrators === n} disabled={!b.enabled}
                className={b.narrators === n ? "on" : ""} onClick={() => setBroadcast({ narrators: n as 1 | 2 })}>
                {n} {n === 1 ? "narrador" : "narradores"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
