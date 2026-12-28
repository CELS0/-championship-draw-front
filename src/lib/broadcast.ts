import { useEffect, useState } from "react";

/** Configuração da transmissão (admin): se vai ter e quantos narradores. Salva neste navegador. */
export type Broadcast = { enabled: boolean; narrators: 1 | 2 };

const KEY = "franca-broadcast-v1";
const DEFAULT: Broadcast = { enabled: false, narrators: 1 };
const listeners = new Set<() => void>();

export function getBroadcast(): Broadcast {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v.enabled === "boolean") return { enabled: v.enabled, narrators: v.narrators === 2 ? 2 : 1 };
  } catch {
    /* valor inválido: usa o padrão */
  }
  return DEFAULT;
}

export function setBroadcast(change: Partial<Broadcast>) {
  localStorage.setItem(KEY, JSON.stringify({ ...getBroadcast(), ...change }));
  listeners.forEach((fn) => fn());
}

/** Lê a configuração e acompanha mudanças (inclusive feitas em outra aba). */
export function useBroadcast(): Broadcast {
  const [value, setValue] = useState(getBroadcast);
  useEffect(() => {
    const update = () => setValue(getBroadcast());
    const onStorage = (e: StorageEvent) => e.key === KEY && update();
    listeners.add(update);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(update);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return value;
}
