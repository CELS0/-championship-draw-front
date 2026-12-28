// Trilha e efeitos originais gerados com Web Audio (sem arquivos de áudio).
// Clima de cinema/transmissão: graves profundos, tímpanos, tensão dissonante e reverberação.
// O áudio só liga depois de um clique do usuário, como exigem os navegadores.

import { MUSIC, ROULETTE_HIT_AT } from "../config/tournament";

type Listener = () => void;

export type AudioLevels = { opening: number; background: number; roulette: number; reveal: number; effects: number };
export type TrackKey = "opening" | "background" | "roulette" | "reveal";
const ALL_TRACKS: TrackKey[] = ["opening", "background", "roulette", "reveal"];
export type Scene = "opening" | "main";
const LEVELS_KEY = "franca-audio-v1";
const DEFAULT_LEVELS: AudioLevels = { opening: 0.6, background: 0.7, roulette: 0.7, reveal: 0.8, effects: 0.5 }; // mesmos padrões do site antigo

function loadLevels(): AudioLevels {
  try {
    return { ...DEFAULT_LEVELS, ...JSON.parse(localStorage.getItem(LEVELS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_LEVELS };
  }
}

// Tom da trilha: Mi (E). Frequências em Hz.
const E1 = 41.2, E2 = 82.4, F2 = 87.3, B2 = 123.5, E3 = 164.8, BB2 = 116.5;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private verb: GainNode | null = null; // envio para a reverberação
  private listeners = new Set<Listener>();
  enabled = false;
  volume = Number(localStorage.getItem("sound-volume") ?? "0.8");
  levels: AudioLevels = loadLevels();

  // Músicas (arquivos MP3), tocadas com <audio>.
  private tracks: Partial<Record<TrackKey, HTMLAudioElement>> = {};
  private fades: Partial<Record<TrackKey, number>> = {};
  private gain: Record<TrackKey, number> = { opening: 1, background: 1, roulette: 1, reveal: 1 };
  private scene: Scene = "main"; // fades/abaixar
  private rouletteTimer = 0;

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }
  private emit() { this.listeners.forEach((fn) => fn()); }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const C = window.AudioContext || (window as any).webkitAudioContext;
      if (!C) return null;
      const a: AudioContext = new C();
      this.ctx = a;

      // master → compressor → saída (evita estourar quando tudo toca junto)
      const comp = a.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.25;
      comp.connect(a.destination);
      this.master = a.createGain();
      this.master.gain.value = this.volume * this.levels.effects;
      this.master.connect(comp);

      // Reverberação de ginásio: resposta ao impulso gerada (ruído decaindo).
      const conv = a.createConvolver();
      const len = a.sampleRate * 2.8;
      const ir = a.createBuffer(2, len, a.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      conv.buffer = ir;
      const ret = a.createGain(); ret.gain.value = 0.45;
      this.verb = a.createGain();
      this.verb.connect(conv).connect(ret).connect(this.master);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) {
      this.ensure();
      this.swell();
      const loop = this.loopKey();
      this.gain[loop] = 1;
      this.play(loop, true);
    } else {
      ALL_TRACKS.forEach((k) => this.tracks[k]?.pause());
      clearTimeout(this.rouletteTimer);
    }
    this.emit();
  }

  /** Volume geral (controle do topo da tela). */
  setVolume(v: number) {
    this.volume = v;
    localStorage.setItem("sound-volume", String(v));
    this.applyVolumes();
    this.emit();
  }

  /** Volume de cada parte (área admin). */
  setLevel(key: keyof AudioLevels, v: number) {
    this.levels = { ...this.levels, [key]: v };
    localStorage.setItem(LEVELS_KEY, JSON.stringify(this.levels));
    this.applyVolumes();
    this.emit();
  }

  private applyVolumes() {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume * this.levels.effects, this.ctx.currentTime, 0.05);
    (Object.keys(this.tracks) as TrackKey[]).forEach((k) => {
      const el = this.tracks[k];
      if (el) el.volume = Math.max(0, Math.min(1, this.volume * this.levels[k] * this.gain[k]));
    });
  }

  private track(key: TrackKey): HTMLAudioElement {
    let el = this.tracks[key];
    if (!el) {
      el = new Audio(MUSIC[key]);
      el.preload = "auto";
      el.loop = key === "background" || key === "opening";
      this.tracks[key] = el;
    }
    return el;
  }

  /** Música em loop da tela atual. */
  private loopKey(): TrackKey {
    return this.scene === "opening" ? "opening" : "background";
  }

  /** Troca a música em loop: "opening" na tela de abertura, "main" (fundo) nas demais. */
  setScene(scene: Scene) {
    if (scene === this.scene) return;
    const prev = this.loopKey();
    this.scene = scene;
    const next = this.loopKey();
    if (!this.enabled) return;
    this.fade(prev, 0, 700, true);
    this.gain[next] = 0;
    this.play(next, true);
    this.fade(next, 1, 1200);
  }

  /** Pré-carrega as músicas (chamar ao abrir a tela do sorteio). */
  preload() {
    ALL_TRACKS.forEach((k) => this.track(k));
  }

  private play(key: TrackKey, keepPosition = false) {
    if (!this.enabled) return;
    const el = this.track(key);
    clearInterval(this.fades[key]);
    if (!keepPosition) el.currentTime = 0;
    this.applyVolumes();
    el.play().catch(() => { /* navegador bloqueou: toca após o próximo clique */ });
  }

  /** Leva o volume de uma música até `to` (0–1) em `ms`; pausa se chegar a 0 e `pause`. */
  private fade(key: TrackKey, to: number, ms: number, pause = false) {
    clearInterval(this.fades[key]);
    const from = this.gain[key];
    const steps = Math.max(1, Math.round(ms / 50));
    let i = 0;
    this.fades[key] = window.setInterval(() => {
      i++;
      this.gain[key] = from + (to - from) * (i / steps);
      this.applyVolumes();
      if (i >= steps) {
        clearInterval(this.fades[key]);
        if (pause && to === 0) this.tracks[key]?.pause();
      }
    }, 50);
  }

  /** Testar uma música na área admin (toca alguns segundos). */
  preview(key: TrackKey) {
    if (!this.enabled) this.setEnabled(true);
    if (key === this.loopKey()) return; // já está tocando
    this.gain[key] = 1;
    this.play(key);
    window.setTimeout(() => this.fade(key, 0, 800, true), 6000);
  }

  /** A música da roleta vai tocar? (som ligado e volume dela acima de zero) */
  rouletteMusicOn() {
    return this.enabled && this.levels.roulette > 0;
  }

  /**
   * Início da roleta: abaixa o fundo e agenda a música da roleta do começo,
   * de forma que o golpe final (ROULETTE_HIT_AT) caia exatamente na parada.
   */
  startRoulette(totalMs: number) {
    if (!this.enabled) return;
    this.fade("background", 0.2, 600);
    clearTimeout(this.rouletteTimer);
    this.gain.roulette = 1;
    const el = this.track("roulette");
    const lead = totalMs - ROULETTE_HIT_AT * 1000;
    if (lead <= 0) {
      el.currentTime = -lead / 1000;
      this.play("roulette", true);
    } else {
      el.pause();
      el.currentTime = 0;
      this.rouletteTimer = window.setTimeout(() => this.play("roulette", true), lead);
    }
  }

  /**
   * Tempo da roleta (ms desde o início) segundo o relógio da música, para sincronizar a animação.
   * Retorna null enquanto a música não estiver tocando.
   */
  rouletteClock(totalMs: number): number | null {
    const el = this.tracks.roulette;
    if (!el || el.paused || el.currentTime <= 0 || !this.rouletteMusicOn()) return null;
    return totalMs - ROULETTE_HIT_AT * 1000 + el.currentTime * 1000;
  }

  /** natural = a roleta parou: deixa o golpe final soar até o fim. Senão (cancelado), some rápido. */
  stopRoulette(natural = false) {
    clearTimeout(this.rouletteTimer);
    if (!natural && this.tracks.roulette && !this.tracks.roulette.paused) this.fade("roulette", 0, 350, true);
  }


  /** Jogador revelado: música da revelação. */
  revealMusic() {
    if (!this.enabled) return;
    this.fade("background", 0, 400, true); // fundo pausa e depois continua de onde parou
    this.gain.reveal = 1;
    this.play("reveal");
  }

  /** Confirmou o jogador: a revelação some aos poucos e o fundo volta. */
  endReveal() {
    if (this.tracks.reveal && !this.tracks.reveal.paused) this.fade("reveal", 0, 1800, true);
    if (this.enabled) {
      this.fade("background", 1, 2000);
      this.play("background", true);
    }
  }

  private out(): AudioContext | null {
    if (!this.enabled) return null;
    return this.ensure();
  }

  /** Liga um nó à saída seca e, se wet > 0, à reverberação. */
  private route(node: AudioNode, wet = 0) {
    if (!this.master || !this.ctx) return;
    node.connect(this.master);
    if (wet > 0 && this.verb) {
      const g = this.ctx.createGain(); g.gain.value = wet;
      node.connect(g).connect(this.verb);
    }
  }

  private noiseBuffer(a: AudioContext, seconds: number) {
    const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * seconds)), a.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  /** Rajada de ruído filtrado com envelope. */
  private noise(t: number, dur: number, type: BiquadFilterType, freq: number, vol: number, q = 0.8, wet = 0.2, attack = 0.005) {
    const a = this.ctx; if (!a) return;
    const s = a.createBufferSource(); s.buffer = this.noiseBuffer(a, dur + 0.05);
    const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); this.route(g, wet); s.start(t); s.stop(t + dur + 0.05);
  }

  /** Tímpano: corpo grave com queda de afinação + pele (ruído abafado). */
  private timpani(t: number, vol: number, freq = 65) {
    const a = this.ctx; if (!a) return;
    const o = a.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(freq * 1.5, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g); this.route(g, 0.35); o.start(t); o.stop(t + 1);
    this.noise(t, 0.25, "lowpass", 400, vol * 0.5, 0.7, 0.3);
  }

  /** "Braaam" de trailer: serras graves saturadas num filtro que fecha devagar. */
  private braam(t: number, vol: number, dur = 3.5) {
    const a = this.ctx; if (!a) return;
    const shaper = a.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(2.5 * x); }
    shaper.curve = curve;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    shaper.connect(f).connect(g); this.route(g, 0.5);
    [E1, E2, B2, E3].forEach((fr, i) => {
      [-6, 6].forEach((cents) => {
        const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.detune.value = cents + i;
        const og = a.createGain(); og.gain.value = 0.25;
        o.connect(og).connect(shaper); o.start(t); o.stop(t + dur + 0.1);
      });
    });
    // Sub-grave que "afunda".
    const sub = a.createOscillator(); sub.type = "sine";
    sub.frequency.setValueAtTime(55, t); sub.frequency.exponentialRampToValueAtTime(28, t + 1.4);
    const sg = a.createGain(); sg.gain.setValueAtTime(vol * 2.2, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    sub.connect(sg); this.route(sg); sub.start(t); sub.stop(t + 2);
  }

  /** Ao ligar o som: um crescendo grave e curto. */
  private swell() {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    this.noise(t, 1.4, "lowpass", 900, 0.12, 0.7, 0.5, 1.1);
    this.timpani(t + 1.1, 0.35);
  }

  /** Clique mecânico, seco e grave, a cada carta que passa no centro da roleta. */
  tick(progress = 0) {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    this.noise(t, 0.035, "bandpass", 1500, 0.09 + progress * 0.08, 2.5, 0.12);
    const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.05);
    const g = a.createGain(); g.gain.setValueAtTime(0.14 + progress * 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); this.route(g, 0.1); o.start(t); o.stop(t + 0.08);
  }

  /**
   * Trilha de suspense da roleta (duração em ms). Retorna uma função que corta tudo.
   * Termina um instante antes da parada, deixando um respiro de silêncio antes do impacto.
   */
  suspense(durationMs: number): () => void {
    const a = this.out(); if (!a) return () => {};
    const t0 = a.currentTime;
    const dur = durationMs / 1000;
    const end = t0 + dur - 0.12;
    // Tambores e coração só até a música da contagem entrar (para não brigarem com as batidas dela).
    const rhythmEnd = this.rouletteMusicOn() ? Math.max(0, dur - ROULETTE_HIT_AT - 0.1) : dur - 0.3;
    const stops: Array<() => void> = [];
    const fadeOut = (g: GainNode, nodes: Array<AudioScheduledSourceNode>) => () => {
      const now = a.currentTime;
      g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0.0001, now, 0.04);
      nodes.forEach((n) => { try { n.stop(now + 0.3); } catch { /* já parado */ } });
    };

    // 1) Drone sub-grave pulsando.
    const subG = a.createGain(); subG.gain.setValueAtTime(0.0001, t0); subG.gain.exponentialRampToValueAtTime(0.22, t0 + 1.2);
    const sub = a.createOscillator(); sub.type = "sine"; sub.frequency.value = E1;
    const trem = a.createOscillator(); trem.frequency.setValueAtTime(1.2, t0); trem.frequency.linearRampToValueAtTime(3.5, end);
    const tremG = a.createGain(); tremG.gain.value = 0.08;
    trem.connect(tremG).connect(subG.gain);
    sub.connect(subG); this.route(subG); sub.start(t0); trem.start(t0);
    stops.push(fadeOut(subG, [sub, trem]));

    // 2) Acorde dissonante (Mi–Fá–Si♭) que vai abrindo.
    const cl = a.createBiquadFilter(); cl.type = "lowpass"; cl.Q.value = 2;
    cl.frequency.setValueAtTime(180, t0); cl.frequency.exponentialRampToValueAtTime(1800, end);
    const clG = a.createGain(); clG.gain.setValueAtTime(0.0001, t0); clG.gain.exponentialRampToValueAtTime(0.06, end);
    cl.connect(clG); this.route(clG, 0.45);
    const cluster = [E2, F2, BB2, E3].map((fr) => { const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.connect(cl); o.start(t0); return o; });
    stops.push(fadeOut(clG, cluster));

    // 3) Agudo de cordas tenso (segunda menor) com vibrato, bem baixo.
    const hiG = a.createGain(); hiG.gain.setValueAtTime(0.0001, t0); hiG.gain.exponentialRampToValueAtTime(0.012, end);
    const vib = a.createOscillator(); vib.frequency.value = 5.5; const vibG = a.createGain(); vibG.gain.value = 6;
    vib.connect(vibG);
    const highs = [1318.5, 1396.9].map((fr) => { const o = a.createOscillator(); o.type = "sine"; o.frequency.value = fr; vibG.connect(o.frequency); o.connect(hiG); o.start(t0); return o; });
    this.route(hiG, 0.6); vib.start(t0);
    stops.push(fadeOut(hiG, [...highs, vib]));

    // 4) Rufar de tímpanos acelerando e crescendo.
    let tt = 0.2, gap = 0.55;
    while (tt < rhythmEnd - 0.05) {
      const p = tt / dur;
      this.timpani(t0 + tt, 0.12 + p * 0.33, 62 + p * 6);
      tt += gap; gap = Math.max(0.07, gap * 0.9);
    }

    // 5) Coração batendo a partir da metade, cada vez mais rápido.
    let beat = dur * 0.45, bgap = 0.85;
    while (beat < rhythmEnd) {
      [0, 0.17].forEach((off, i) => {
        const o = a.createOscillator(); o.type = "sine"; o.frequency.value = i ? 48 : 55;
        const g = a.createGain(); const bt = t0 + beat + off;
        g.gain.setValueAtTime(0.0001, bt); g.gain.exponentialRampToValueAtTime(i ? 0.28 : 0.4, bt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, bt + 0.2);
        o.connect(g); this.route(g); o.start(bt); o.stop(bt + 0.25);
      });
      beat += bgap; bgap = Math.max(0.42, bgap * 0.86);
    }

    // 6) Torcida segurando a respiração (murmúrio que cresce, abafado).
    const crowd = a.createBufferSource(); crowd.buffer = this.noiseBuffer(a, 3); crowd.loop = true;
    const cf = a.createBiquadFilter(); cf.type = "lowpass"; cf.frequency.setValueAtTime(400, t0); cf.frequency.linearRampToValueAtTime(1200, end);
    const cg = a.createGain(); cg.gain.setValueAtTime(0.02, t0); cg.gain.linearRampToValueAtTime(0.1, end);
    crowd.connect(cf).connect(cg); this.route(cg, 0.3); crowd.start(t0);
    stops.push(fadeOut(cg, [crowd]));

    // 7) Prato "ao contrário" crescendo nos últimos 1,8 s e cortando seco.
    const rev = a.createBufferSource(); rev.buffer = this.noiseBuffer(a, 2);
    const rf = a.createBiquadFilter(); rf.type = "highpass"; rf.frequency.value = 3500;
    const rg = a.createGain();
    const rs = Math.max(t0, end - 1.8);
    rg.gain.setValueAtTime(0.0001, rs); rg.gain.exponentialRampToValueAtTime(0.22, end); rg.gain.setValueAtTime(0.0001, end + 0.01);
    rev.connect(rf).connect(rg); this.route(rg, 0.4); rev.start(rs); rev.stop(end + 0.05);

    // Silêncio súbito antes da revelação.
    [subG, clG, hiG, cg].forEach((g) => g.gain.setTargetAtTime(0.0001, end, 0.03));

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      stops.forEach((stop) => stop());
    };
  }

  /** Revelação: impacto de trailer + prato escuro + torcida explodindo. */
  impact() {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    this.braam(t, 0.32, 3.6);
    this.timpani(t, 0.7, 55);
    this.noise(t, 2.8, "bandpass", 6000, 0.12, 0.5, 0.5);
    this.noise(t + 0.12, 4, "bandpass", 700, 0.3, 0.3, 0.4, 0.25);
    this.noise(t + 0.12, 3.5, "bandpass", 1800, 0.1, 0.5, 0.4, 0.3);
  }

  /** Confirmação do jogador no time: golpe grave curto + aplausos. */
  fanfare() {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    this.braam(t, 0.16, 1.2);
    this.timpani(t, 0.45, 70);
    for (let i = 0; i < 14; i++) this.noise(t + 0.05 + Math.random() * 1.2, 0.05, "bandpass", 2200 + Math.random() * 1500, 0.06, 1.5, 0.4);
  }

  /** Transição. */
  whoosh() {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    const s = a.createBufferSource(); s.buffer = this.noiseBuffer(a, 0.7);
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.5;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2200, t + 0.35); f.frequency.exponentialRampToValueAtTime(500, t + 0.6);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    s.connect(f).connect(g); this.route(g, 0.4); s.start(t); s.stop(t + 0.7);
  }

  cheer(delay = 0) {
    const a = this.out(); if (!a) return;
    this.noise(a.currentTime + delay, 3.5, "bandpass", 800, 0.3, 0.3, 0.4, 0.3);
  }

  /** Fim do sorteio: dois impactos + tímpanos + torcida longa. */
  celebrate() {
    const a = this.out(); if (!a) return;
    const t = a.currentTime;
    this.braam(t, 0.3, 2.5);
    [0, 0.25, 0.5].forEach((d, i) => this.timpani(t + d, 0.5 + i * 0.1, 60 + i * 8));
    this.braam(t + 0.75, 0.34, 4.5);
    this.noise(t + 0.2, 6, "bandpass", 750, 0.35, 0.3, 0.45, 0.4);
    this.noise(t + 0.2, 5, "bandpass", 1900, 0.12, 0.5, 0.45, 0.5);
  }
}

export const sound = new SoundEngine();
