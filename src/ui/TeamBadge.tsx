import { useState } from "react";
import { Team } from "../config/tournament";

/** Logo do time (public/logos/…) ou, se não houver, escudo com a sigla. */
export function TeamBadge({ team, size = 40 }: { team: Team; size?: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  const box = { width: size, height: size * 1.12, flexShrink: 0 };

  if (team.logo && broken !== team.logo) {
    return (
      <img
        src={team.logo}
        alt=""
        onError={() => setBroken(team.logo ?? null)}
        style={{ ...box, objectFit: "contain", filter: "drop-shadow(0 4px 10px rgba(0,0,0,.45))" }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        ...box,
        background: team.color,
        color: team.ink,
        clipPath: "var(--shield)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--display)",
        fontWeight: 800,
        fontSize: size * 0.36,
      }}
    >
      {team.code}
    </div>
  );
}
