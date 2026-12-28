# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Live draw screen for the "Torneio dos Franças": players are drawn pot by pot into 4 teams. It is a frontend-only Vite 2 + React 17 + TypeScript app with no backend. Desktop screens need min-width 1280px; screens up to 760px wide get the mobile version instead (see below). UI text is in pt-BR.

## Commands

- Use Node **16.20.1** (`.nvmrc`), so run `nvm use` first. The system default is Node 24, which old Vite 2 / TS 4 tooling may not handle. Install with **yarn** (`yarn.lock`), not npm.
- There are no tests and no linter. `yarn build` (`tsc && vite build`) is the only verification. Use `npx tsc --noEmit` for a quick typecheck.

## Structure

- There is no router library. `src/App.tsx` switches screens on `location.hash`: `#/` opening, `#/sorteio` draw, `#/cartas` cards, `#/times` teams, `#/admin` admin, plus two looping slideshows for a TV/projector in `screens/Presentation.tsx`: `#/apresentacao` (players, before the draw) and `#/apresentacao-times` (teams, after the draw). Both include the sponsors (`SPONSORS` in `config/tournament.ts`, logos in `public/brand/`) and the mascot (`public/brand/mascote.webp`). Draw state lives in App (`lib/useDraw.ts`), so it survives navigating between screens. The draw result is also saved to localStorage key `franca-draw-v1`, so it survives a page reload; resetting the draw or changing the roster clears it.
- Event config (countdown date, info text, the 4 teams and their colors) lives in `src/config/tournament.ts`. Team name and logo can be overridden in the admin "Times e logos" section; those overrides are saved to localStorage key `franca-teams-v1`. Uploaded logos are stored as data URLs. `TEAMS` is mutated in place by `updateTeam`. **`TEAMS` order matters:** in each pot, the 1st player drawn goes to `TEAMS[0]`, the 2nd to `TEAMS[1]`, and so on.
- The roster seed is `defaultPlayers()` in `src/services/api.ts`. Admin edits are saved to localStorage key `franca-roster-v1` and loaded by `initPlayers()` instead of the seed. "Restaurar elenco original" deletes that key.
- Card attributes (`position`, `stats`, `overall` on `IPlay`) are edited in the admin dialog and saved with the roster. Without saved stats, `lib/attributes.ts` generates stable provisional ones from the pot; `overall` is computed from stats + position unless set manually. GOL uses goalkeeper stat labels.
- Music MP3s live in the tournament S3 bucket (`MUSIC` in `config/tournament.ts`). The roulette animation syncs its clock to the countdown track so its final hit (`ROULETTE_HIT_AT`) lands on the stop. Per-track volumes are saved to localStorage key `franca-audio-v1`.
- Card art: 30 text-free templates in `public/cards/NN.webp` (588×900, extracted from the screenshots in `cartas_modelos/`), listed with their text color in `lib/designs.ts`. `PlayerCard.scss` positions the text with `px(n)`, in units of the 147×225 template. The outer card box must stay 19em × 26.8em because the roulette and mobile layouts depend on it.
- Player photos: `ui/PhotoField.tsx` accepts a link or a file. Files are shrunk in the browser (`lib/uploadPhoto.ts`) and sent to `api/foto.mjs`, a Vercel function that writes to `jogadores/` in the `torneifranca` S3 bucket and returns the public URL. It needs the Vercel env vars `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` and `UPLOAD_PASSWORD` (separate from the admin password, which is public in the bundle). `yarn dev` proxies `/api` to production.
- **Online sync** (`lib/cloud.ts`, `api/estado.mjs`): roster, teams and draw are one JSON in S3 (`jogadores/estado/torneio.json`). Every device polls it every 5 s; only devices with the upload password (`UPLOAD_PASSWORD`, kept in localStorage until "Desconectar") write. localStorage stays the base, so everything works offline. Any local mutation of those three must call `touch()` (`lib/changes.ts`). Local unsaved changes are never overwritten silently: the S3 ETag detects conflicts and the admin panel (`ui/CloudPanel.tsx`) asks which version to keep. Remote changes wait while the roulette spins. Audio and broadcast settings stay per device. `yarn dev` proxies `/api`, so saving online from localhost writes the real data.
- `ui/DemoCard.tsx` (cards screen): visitors change position, stats and design only for the PNG they download; it must never write to the roster.
- Shared S3 signing and password check for the API functions live in `api/_s3.mjs`.
- `lib/cardImage.ts` redraws the card on a canvas for the "Baixar PNG" button in the admin and on the cards screen (1176×1800; with a team, it draws the team crest). It repeats the measurements in `PlayerCard.scss`, so change both together.
- Card rarity comes only from the pot number (`lib/cards.ts` `tierForPot`): 1 = Lenda, 2–3 = Ouro, 4–6 = Prata, 7+ = Bronze.
- Admin "Transmissão" (localStorage `franca-broadcast-v1`, `lib/broadcast.ts`) switches the draw screen to a broadcast layout: the left column becomes 1 or 2 empty square spots for the narrators' cameras (overlaid in OBS), and the pot controls move to a bar above the teams.
- Sounds are generated with Web Audio in `src/audio/sound.ts`; there are no audio files. Sound starts only after a user click.

- **Mobile version** (`src/mobile/`): `useIsMobile()` (max-width 760px) makes `App` render `MobileApp` with the same routes (`#/`, `#/sorteio`, `#/cartas`, `#/times`, `#/admin`) and a bottom tab bar. Every mobile screen fits the viewport height with no scrolling (`.m-app` is `100dvh`, `overflow: hidden`), so pick a pot/team with chips or tabs instead of long lists. The draw flow logic is shared through `lib/useDrawFlow.ts` (used by `DrawScreen` too); the roulette runs with `<Reel vertical>`. Mobile admin reuses `Login`, `AudioSettings`, `BroadcastSettings` and `TeamsSettings single`; swapping pots is tap "Trocar" → target pot → player.
- Team crests live in `public/logos/` (rendered from the PDFs the user supplied).

## Gotchas

- **Never name classes or ids `ad-*`** (or `ads`, `banner`, `sponsor-ad`…): ad blockers hide them. `.ad-col` and `.ad-head` made the players vanish from the admin in the user's Chrome while a clean browser looked fine. Admin classes use the `gst-` prefix.
- **The roulette (`screens/Reel.tsx`) decides the result.** It stops at a uniformly random position over one full cycle of the remaining players (crypto RNG, shuffled order, random timing, sometimes overshoots and rolls back), measures which card has the most area inside the frame, and `useDraw.take()` → `takePlayer(id)` in `api.ts` marks that player drawn. Only the reduced-motion path still uses the original `getBowls(pot)` + `luckGetPlay()` via `useDraw.pick()`. Keep the stop uniform so every player has the same chance.
- **Each pot needs exactly `TEAMS.length` (4) players.** The admin screen warns when a pot doesn't have that many.
- The admin password (`AdminScreen.tsx`) is checked client-side only. It hides the screen from the audience; it is not real security.
- Changing the roster in admin bumps `rosterVersion`, which resets the draw only if someone was added, removed or changed pots. Seed players have fixed ids (`original-N`), so devices agree on who was drawn.
- The old UI (`components/Home`, `Luck`, `Team1–4`, `Modal`, `contexts/auth.tsx`, `App.module.scss`) is no longer rendered. `main.tsx` still wraps `AuthProvider`.
