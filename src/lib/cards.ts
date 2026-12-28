export type Tier = { key: string; label: string; bg: string; ink: string; glow: string };

/** A raridade da carta vem do pote: 1 = Lenda, 2–3 = Ouro, 4–6 = Prata, 7+ = Bronze. */
export function tierForPot(pot: number): Tier {
  if (pot === 1)
    return { key: "lenda", label: "LENDA", bg: "linear-gradient(135deg,#3A1F8A,#7B4DFF 35%,#22D3EE 70%,#FFCD1E)", ink: "#FFFFFF", glow: "rgba(123,77,255,.6)" };
  if (pot <= 3)
    return { key: "ouro", label: "OURO", bg: "linear-gradient(160deg,#FFE58A,#E9B10F 55%,#9C6A00)", ink: "#2A1A00", glow: "rgba(255,205,30,.55)" };
  if (pot <= 6)
    return { key: "prata", label: "PRATA", bg: "linear-gradient(160deg,#F4F6FA,#B9C0CC 55%,#7D8696)", ink: "#1A1E28", glow: "rgba(200,210,230,.45)" };
  return { key: "bronze", label: "BRONZE", bg: "linear-gradient(160deg,#F1C08F,#B8743A 55%,#6E3E16)", ink: "#2A1306", glow: "rgba(214,140,70,.5)" };
}

export function displayName(name: string): string {
  return name.trim().toUpperCase();
}

/** Nome como na carta modelo: só as iniciais maiúsculas. */
export const cardName = (name: string) => name.trim().toLowerCase().replace(/(^|[\s_.-])(\S)/g, (_, sep, c) => sep + c.toUpperCase());

export function initials(name: string): string {
  const w = displayName(name).split(/[\s_]+/).filter(Boolean);
  if (w.length === 0) return "?";
  return (w[0][0] + (w[1] ? w[1][0] : w[0][1] || "")).toUpperCase();
}

export const PLACEHOLDER_PHOTO = "https://torneifranca.s3.amazonaws.com/perfil.jpg";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
