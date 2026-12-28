export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <img src="/brand/icon.png" alt="" width={size * 1.3} height={size * 1.3} style={{ borderRadius: 10, boxShadow: "0 4px 14px rgba(0,0,0,.45)", objectFit: "cover" }} />
      <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 18, letterSpacing: ".14em", lineHeight: 1.05, color: "#fff" }}>
        TORNEIO
        <br />
        DOS FRANÇAS
      </div>
    </div>
  );
}
