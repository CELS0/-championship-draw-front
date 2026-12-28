---
name: new-edition
description: Update the roster and team names for a new championship edition (players, photos, pots in src/services/api.ts; team names in Home.tsx), validate the pots, and build.
disable-model-invocation: true
---

Update the draw for a new championship edition. Input from the user: $ARGUMENTS

1. Collect what's missing. Ask for any of the following that $ARGUMENTS doesn't provide:
   - The 4 team names, in order Team1..Team4.
   - The players per pot: name and photo URL. Photos are usually `https://torneifranca.s3.amazonaws.com/<file>`.
   - Who leaves and who joins compared with the current roster.
2. Edit the `dbtes` array in `initPlayers()` in `src/services/api.ts`:
   - Each entry is `{ id: uuidv4(), name, photo, bowl: <pot>, is_active: true }`.
   - Keep the `// POTE N` section comments.
   - To remove a player, comment out the entry instead of deleting it (the repo's convention).
   - Names are uppercase.
3. Update the `team` props on `<Team1..4>` in `src/components/Home/Home.tsx`.
   - Team names use `_` instead of spaces, e.g. `Andarilhos_do_Sertão`.
4. Validate. Every pot must have **exactly 4** uncommented players, and pots must be numbered 1..N with no gaps. Otherwise `luckGetPlay()` returns undefined and the draw crashes.
   - Check with: `awk '/^ *bowl: [0-9]/{print $2}' src/services/api.ts | sort -n | uniq -c`
   - The draw has 12 slots per team, so there can be at most 12 pots.
5. Run the build:
   - `source ~/.nvm/nvm.sh && nvm use && yarn install --frozen-lockfile && yarn build`
   - Report any errors.
6. Show a summary table: pot → 4 player names, plus the team names.
   - Do not commit unless asked. The usual commit message is the edition, e.g. `2025.1`.
