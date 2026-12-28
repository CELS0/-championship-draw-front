import { useEffect, useState } from "react";
import { sound } from "./sound";

export function useSound() {
  const [, force] = useState(0);
  useEffect(() => sound.subscribe(() => force((n) => n + 1)), []);
  return sound;
}
