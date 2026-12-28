# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Live draw screen for the "Torneio dos Franças": players are drawn pot by pot into 4 teams. It is a frontend-only, desktop-only (min-width 1280px) Vite 2 + React 17 + TypeScript app with no backend. UI text is in pt-BR.

## Commands

- Use Node **16.20.1** (`.nvmrc`), so run `nvm use` first. The system default is Node 24, which old Vite 2 / TS 4 tooling may not handle. Install with **yarn** (`yarn.lock`), not npm.
- There are no tests and no linter. `yarn build` (`tsc && vite build`) is the only verification. Use `npx tsc --noEmit` for a quick typecheck.

## Structure

- There is no router library. `src/App.tsx` switches screens on `location.hash`: `#/` opening, `#/sorteio` draw, `#/cartas` cards, `#/times` teams, `#/admin` admin, plus two looping slideshows for a TV/projector in `screens/Presentation.tsx`: `#/apresentacao` (players, before the draw) and `#/apresentacao-times` (teams, after the draw). Both include the sponsor (`SPONSOR` in `config/tournament.ts`, logo `public/brand/patrocinador.png`) and the mascot (`public/brand/mascote.webp`). Draw state lives in App (`lib/useDraw.ts`), so it survives navigating between screens. The draw result is also saved to localStorage key `franca-draw-v1`, so it survives a page reload; resetting the draw or changing the roster clears it.
- Event config (countdown date, info text, the 4 teams and their colors) lives in `src/config/tournament.ts`. Team name and logo can be overridden in the admin "Times e logos" section; those overrides are saved to localStorage key `franca-teams-v1`. Uploaded logos are stored as data URLs. `TEAMS` is mutated in place by `updateTeam`. **`TEAMS` order matters:** in each pot, the 1st player drawn goes to `TEAMS[0]`, the 2nd to `TEAMS[1]`, and so on.
- The roster seed is `defaultPlayers()` in `src/services/api.ts`. Admin edits are saved to localStorage key `franca-roster-v1` and loaded by `initPlayers()` instead of the seed. "Restaurar elenco original" deletes that key.
- Card attributes (`position`, `stats`, `overall` on `IPlay`) are edited in the admin dialog and saved with the roster. Without saved stats, `lib/attributes.ts` generates stable provisional ones from the pot; `overall` is computed from stats + position unless set manually. GOL uses goalkeeper stat labels.
- Music MP3s live in the tournament S3 bucket (`MUSIC` in `config/tournament.ts`). The roulette animation syncs its clock to the countdown track so its final hit (`ROULETTE_HIT_AT`) lands on the stop. Per-track volumes are saved to localStorage key `franca-audio-v1`.
- Card rarity comes only from the pot number (`lib/cards.ts` `tierForPot`): 1 = Lenda, 2–3 = Ouro, 4–6 = Prata, 7+ = Bronze.
- Sounds are generated with Web Audio in `src/audio/sound.ts`; there are no audio files. Sound starts only after a user click.

## Gotchas

- **The roulette (`screens/Reel.tsx`) decides the result.** It stops at a uniformly random position over one full cycle of the remaining players (crypto RNG, shuffled order, random timing, sometimes overshoots and rolls back), measures which card has the most area inside the frame, and `useDraw.take()` → `takePlayer(id)` in `api.ts` marks that player drawn. Only the reduced-motion path still uses the original `getBowls(pot)` + `luckGetPlay()` via `useDraw.pick()`. Keep the stop uniform so every player has the same chance.
- **Each pot needs exactly `TEAMS.length` (4) players.** The admin screen warns when a pot doesn't have that many.
- The admin password (`AdminScreen.tsx`) is checked client-side only. It hides the screen from the audience; it is not real security.
- Changing the roster in admin bumps `rosterVersion`, which resets the draw.
- The old UI (`components/Home`, `Luck`, `Team1–4`, `Modal`, `contexts/auth.tsx`, `App.module.scss`) is no longer rendered. `main.tsx` still wraps `AuthProvider`.
