/** Aviso de que elenco, times ou sorteio mudaram neste aparelho (quem ouve é lib/cloud.ts). */
const listeners = new Set<() => void>();
export const onLocalChange = (fn: () => void) => { listeners.add(fn); };
export const touch = () => listeners.forEach((fn) => fn());
