// Ambient museum soundscape, synthesized with WebAudio (no audio files).
// A low warm drone with slow breathing, plus an occasional soft bell.

let ctx: AudioContext | null = null;
let cleanup: (() => void) | null = null;

function bell(context: AudioContext, dest: AudioNode) {
    const notes = [523.25, 587.33, 659.25, 783.99];
    const f = notes[Math.floor(Math.random() * notes.length)];
    const t = context.currentTime;
    const o = context.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const o2 = context.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2;
    const g = context.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.085, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    const g2 = context.createGain();
    g2.gain.value = 0.22;
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    o.start(t);
    o2.start(t);
    o.stop(t + 3.4);
    o2.stop(t + 3.4);
}

export function startAmbient(): void {
    if (ctx) return;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const context = new Ctor();
    ctx = context;

    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 820;
    filter.Q.value = 0.4;
    filter.connect(master);

    // slow breathing on the master gain
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.06;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);
    lfo.start();

    // warm detuned drone
    const oscs: OscillatorNode[] = [];
    const voices: [number, number][] = [[110, 0.05], [110.7, 0.03], [164.81, 0.034], [220, 0.022]];
    voices.forEach(([f, v]) => {
        const o = context.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = context.createGain();
        g.gain.value = v;
        o.connect(g);
        g.connect(filter);
        o.start();
        oscs.push(o);
    });

    master.gain.setTargetAtTime(0.16, context.currentTime, 1.4);

    // occasional soft bell
    let stopped = false;
    let timer = 0;
    const scheduleBell = () => {
        if (stopped) return;
        timer = window.setTimeout(() => {
            if (stopped) return;
            bell(context, master);
            scheduleBell();
        }, 8000 + Math.random() * 7000);
    };
    timer = window.setTimeout(scheduleBell, 3000);

    cleanup = () => {
        stopped = true;
        window.clearTimeout(timer);
        master.gain.setTargetAtTime(0.0001, context.currentTime, 0.25);
        window.setTimeout(() => {
            oscs.forEach(o => { try { o.stop(); } catch { /* already stopped */ } });
            try { lfo.stop(); } catch { /* already stopped */ }
            void context.close();
        }, 900);
    };
}

export function stopAmbient(): void {
    if (!ctx) return;
    const run = cleanup;
    cleanup = null;
    ctx = null;
    if (run) run();
}
