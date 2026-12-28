import { useSound } from "../audio/useSound";

export function SoundControl() {
  const sound = useSound();
  return (
    <div className="pill-btn" style={{ paddingRight: sound.enabled ? 18 : 4, gap: 12 }}>
      <button
        onClick={() => sound.setEnabled(!sound.enabled)}
        aria-pressed={sound.enabled}
        aria-label={sound.enabled ? "Desligar som" : "Ligar som"}
        style={{ background: "none", border: 0, display: "flex", alignItems: "center", gap: 8, height: 42, padding: "0 10px 0 0" }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          {sound.enabled ? (
            <>
              <path d="M16 8.5a5 5 0 0 1 0 7" />
              <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
            </>
          ) : (
            <path d="M17 9l5 6M22 9l-5 6" />
          )}
        </svg>
        {sound.enabled ? "Som ligado" : "Ativar som"}
      </button>
      {sound.enabled && (
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={sound.volume}
          onChange={(e) => sound.setVolume(Number(e.target.value))}
          aria-label="Volume"
          style={{ width: 90, accentColor: "#FFCD1E" }}
        />
      )}
    </div>
  );
}
