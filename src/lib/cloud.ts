import { useEffect, useState } from "react";
import { reloadTeams, savedTeamOverrides, TEAMS_KEY, updateTeam } from "../config/tournament";
import { getPlayers, initPlayers, ROSTER_KEY } from "../services/api";
import { onLocalChange } from "./changes";
import { forgetPassword, savedPassword, savePassword, uploadPhoto } from "./uploadPhoto";

/**
 * Elenco, times e sorteio compartilhados entre os aparelhos (api/estado.mjs).
 * - O localStorage continua sendo a base: sem internet, tudo segue funcionando no aparelho.
 * - Todo aparelho lê a versão online a cada POLL_MS. Só grava quem tem a senha de envio.
 * - "dirty": há mudança local ainda não salva online. Enquanto houver, a versão online nunca
 *   passa por cima dela sozinha; se as duas mudaram, a pessoa escolhe.
 */
export const DRAW_KEY = "franca-draw-v1";
const META_KEY = "franca-cloud-v1";
const POLL_MS = 5000;
const URL_ = "/api/estado";

type Meta = { etag: string | null; dirty: boolean };
type State = { roster: unknown[]; teams: object[]; draw: { assigned: Record<string, number>; lastId: string | null } };
type Remote = { etag: string; state: State };

const readJSON = (key: string) => {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
};
const readDraw = (): State["draw"] => {
  const d = readJSON(DRAW_KEY);
  return { assigned: d && typeof d.assigned === "object" && d.assigned ? d.assigned : {}, lastId: d?.lastId ?? null };
};

function readMeta(): Meta {
  const m = readJSON(META_KEY);
  if (m) return { etag: m.etag ?? null, dirty: !!m.dirty };
  // Aparelho de antes do salvamento online: se já tem algo próprio, não descarta sem perguntar.
  const own = !!localStorage.getItem(ROSTER_KEY) || Object.keys(readDraw().assigned).length > 0 || savedTeamOverrides().some((t) => Object.keys(t).length > 0);
  return { etag: null, dirty: own };
}
const writeMeta = (m: Meta) => localStorage.setItem(META_KEY, JSON.stringify(m));

const snapshot = (): State => ({ roster: getPlayers().map((p) => ({ ...p, is_active: true })), teams: savedTeamOverrides(), draw: readDraw() });

/** Texto que não depende da ordem das chaves, para comparar duas versões. */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

let applied: string | null = null; // versão carregada nesta aba
let remoteExists: boolean | null = null; // null: ainda não consultou
let conflict: Remote | null = null;
let error = "";
let mine = false; // a mudança pendente é desta aba (só ela grava)
let seq = 0;
let epoch = 0;
let busy = false;
let reloadLater = false;
let running = false;
let again = false;
let timer: number | undefined;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

/** Recarrega a memória a partir do localStorage e avisa as telas. */
function reload() {
  if (busy) { reloadLater = true; return; }
  reloadLater = false;
  initPlayers();
  reloadTeams();
  epoch++;
  emit();
}

function apply({ etag, state }: Remote) {
  localStorage.setItem(ROSTER_KEY, JSON.stringify(state.roster));
  localStorage.setItem(TEAMS_KEY, JSON.stringify(state.teams));
  localStorage.setItem(DRAW_KEY, JSON.stringify(state.draw));
  writeMeta({ etag, dirty: false });
  applied = etag;
  conflict = null;
  mine = false;
  reload();
}

async function call(method: string, body?: unknown, password = savedPassword()) {
  const query = method === "GET" && applied ? `?v=${encodeURIComponent(applied)}` : "";
  const res = await fetch(URL_ + query, {
    method,
    cache: "no-store",
    headers: method === "GET" ? {} : { "content-type": "application/json", "x-upload-password": encodeURIComponent(password) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!data) throw new Error("O salvamento online não respondeu.");
  return { status: res.status, data };
}

async function pull() {
  const { status, data } = await call("GET");
  if (status !== 200) throw new Error(data.error || "O salvamento online não respondeu.");
  error = "";
  remoteExists = !!data.etag;
  const meta = readMeta();
  if (!data.etag) {
    conflict = null;
    if (meta.etag) writeMeta({ ...meta, etag: null });
    return;
  }
  if (data.same) {
    // Outra aba deste navegador pode já ter salvo esta versão.
    if (conflict && meta.etag === data.etag) conflict = null;
    return;
  }
  const remote: Remote = data;
  if (!meta.dirty) { if (!busy) apply(remote); return; }
  if (canon(remote.state) === canon(snapshot())) {
    writeMeta({ etag: remote.etag, dirty: false });
    applied = remote.etag;
    conflict = null;
  } else conflict = meta.etag === remote.etag ? null : remote;
}

async function push() {
  // Logos escolhidas do computador vão para o S3: aqui só viajam links.
  const teams = savedTeamOverrides();
  for (let i = 0; i < teams.length; i++) {
    const logo = teams[i].logo;
    if (!logo?.startsWith("data:")) continue;
    const blob = await (await fetch(logo)).blob();
    updateTeam(i, { logo: await uploadPhoto(new File([blob], "logo", { type: blob.type }), savedPassword()) });
  }
  const at = seq;
  const { status, data } = await call("PUT", { base: readMeta().etag, state: snapshot() });
  if (status === 409) { await pull(); return; }
  if (status === 401) forgetPassword();
  if (status !== 200) throw new Error(data.error || "Não deu para salvar online.");
  applied = data.etag;
  remoteExists = true;
  const clean = at === seq;
  writeMeta({ etag: data.etag, dirty: !clean });
  if (clean) mine = false;
  else again = true;
}

async function sync() {
  if (running) { again = true; return; }
  if (document.hidden && !mine) return;
  running = true;
  again = false;
  try {
    await pull();
    if (mine && readMeta().dirty && savedPassword() && !conflict) { emit(); await push(); }
  } catch (e) {
    error = e instanceof TypeError ? "Sem conexão com a internet." : (e as Error).message;
  } finally {
    running = false;
    emit();
    if (again) schedule(200);
  }
}

function schedule(ms: number) {
  clearTimeout(timer);
  timer = window.setTimeout(sync, ms);
}

export function startCloud() {
  if (started) return;
  started = true;
  const meta = readMeta();
  writeMeta(meta);
  mine = meta.dirty;
  applied = meta.dirty ? null : meta.etag;
  onLocalChange(() => {
    seq++;
    mine = true;
    writeMeta({ ...readMeta(), dirty: true });
    emit();
    schedule(600); // dá tempo de o sorteio chegar ao localStorage
  });
  // Outra aba deste navegador mudou algo: acompanha, mesmo sem internet.
  let wait: number | undefined;
  window.addEventListener("storage", (e) => {
    if (e.key === META_KEY) emit();
    if (e.key !== ROSTER_KEY && e.key !== TEAMS_KEY && e.key !== DRAW_KEY) return;
    clearTimeout(wait);
    wait = window.setTimeout(reload, 200);
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  window.setInterval(sync, POLL_MS);
  sync();
}

/** Durante a roleta, nada muda por baixo do sorteio. */
export function setCloudBusy(value: boolean) {
  if (busy === value) return;
  busy = value;
  if (!busy && reloadLater) reload();
  emit();
}

/** Confere a senha e passa a salvar online. */
export async function connect(password: string) {
  const { status, data } = await call("POST", {}, password);
  if (status !== 200) throw new Error(data.error || "Não deu para conferir a senha.");
  savePassword(password);
  await pull();
  if (!remoteExists) writeMeta({ etag: null, dirty: true }); // primeira vez: publica o que está aqui
  if (readMeta().dirty) mine = true;
  emit();
  schedule(0);
}

export function disconnect() {
  forgetPassword();
  emit();
}

/** Conflito: fica com o que está neste aparelho e substitui a versão online. */
export function keepLocal() {
  if (!conflict) return;
  writeMeta({ etag: conflict.etag, dirty: true });
  applied = conflict.etag;
  conflict = null;
  mine = true;
  emit();
  schedule(0);
}

/** Descarta o que está só neste aparelho e volta para a versão online. */
export async function loadOnline() {
  applied = null;
  const { status, data } = await call("GET");
  if (status !== 200 || !data.etag) throw new Error("Não deu para carregar a versão online.");
  apply(data);
}

const read = () => ({
  epoch,
  busy,
  error,
  connected: !!savedPassword(),
  loading: remoteExists === null,
  exists: !!remoteExists,
  dirty: readMeta().dirty,
  conflict: !!conflict,
});
export type Cloud = ReturnType<typeof read>;

export function useCloud(): Cloud {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const update = () => setValue((old) => { const now = read(); return JSON.stringify(old) === JSON.stringify(now) ? old : now; });
    listeners.add(update);
    update();
    return () => { listeners.delete(update); };
  }, []);
  return value;
}
