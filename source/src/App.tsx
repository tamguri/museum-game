import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalState } from './localstate';
import { WINGS, WORKS, TOTAL_WORKS, TRACKS, ORDERED_WINGS, type Work } from './data';
import { img } from './images';
import { startAmbient, stopAmbient } from './music';
import { ROOM_META, ROOM_CEIL } from './roomsMeta';
import { IconLantern, IconLock, IconSparkle, IconCheck, IconHourglass, IconSoundOn, IconSoundOff, IconBulb, IconFrame, IconSunrise } from './icons';

interface Progress { decoded: string[]; hints: number; }
const EMPTY: Progress = { decoded: [], hints: 0 };

type Screen = { name: 'intro' } | { name: 'video' } | { name: 'map' } | { name: 'wing'; wing: string; intro?: boolean } | { name: 'work'; wing: string; work: string } | { name: 'finale' };

const PRAISE = ['נכון מאוד!', 'מצוין!', 'בדיוק!', 'יפה מאוד!'];
const GENTLE = ['כמעט! עוד מחשבה קטנה.', 'עוד לא — אבל אתם בדרך הנכונה.', 'לא נורא, גם האמנים הגדולים טעו.'];

const fmt = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface Hourglass { wing: string; endsAt: number; }

/* Spoiler guard: a caption hides when its words would give away a correct answer. */
const strip = (s: string) => s.replace(/[״׳"'.,()\-–—·:;!?]/g, ' ').replace(/\s+/g, ' ').trim();
const leaks = (work: Work, value: string) => {
    const toks = strip(value).split(' ').filter(t => t.length >= 3);
    return toks.length > 0 && work.questions.some(qq => {
        const ans = strip(qq.options[qq.answer]);
        return toks.some(t => ans.includes(t));
    });
};

export function App() {
    const [progress, setProgress, saved] = useLocalState<Progress>('museum-camera.v1', EMPTY);
    const [screen, setScreen] = useState<Screen>({ name: 'intro' });
    const [hourglass, setHourglass] = useState<Hourglass | null>(null);
    const [musicOn, setMusicOn] = useState(false);
    const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
    const [flip, setFlip] = useState(false);
    useEffect(() => {
        const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener('resize', on); window.addEventListener('orientationchange', on);
        window.visualViewport?.addEventListener('resize', on);
        return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); window.visualViewport?.removeEventListener('resize', on); };
    }, []);
    const portrait = vp.h > vp.w;
    const effH = portrait && screen.name !== 'intro' ? vp.w : vp.h;
    const upright = portrait && screen.name === 'intro';
    const rotated = portrait && !upright;
    const appCls = ['app', rotated ? 'forced' : '', upright ? 'upright' : '', rotated && flip ? 'flip' : '', effH <= 700 ? 'eh700' : '', effH <= 520 ? 'eh520' : '', effH <= 400 ? 'eh400' : '', effH <= 370 ? 'eh370' : ''].filter(Boolean).join(' ');
    const [now, setNow] = useState(() => Date.now());

    // Only works that still exist in the catalog count (removed works from older saves drop out).
    const decodedSet = useMemo(() => new Set(progress.decoded.filter(id => WORKS[id])), [progress.decoded]);
    const decodedCount = decodedSet.size;

    const markDecoded = (id: string) => {
        if (!decodedSet.has(id)) setProgress({ ...progress, decoded: [...progress.decoded, id] });
    };
    const addHint = () => setProgress({ ...progress, hints: progress.hints + 1 });
    const wingDone = (wingId: string) => WINGS.find(w => w.id === wingId)!.workIds.every(id => decodedSet.has(id));
    const wingCount = (wingId: string) => WINGS.find(w => w.id === wingId)!.workIds.filter(id => decodedSet.has(id)).length;
    // Every track's first chapter is open from the start (her call, Dec 8); inside a track chapters open in chain order,
    // and any chapter already started or completed stays enterable for replay.
    const TRACK_STARTS = new Set(TRACKS.map(t => t.wingIds[0]));
    const nodeUnlocked = (i: number) => i === 0 || TRACK_STARTS.has(ORDERED_WINGS[i].id) || wingDone(ORDERED_WINGS[i].id) || wingCount(ORDERED_WINGS[i].id) > 0 || wingDone(ORDERED_WINGS[i - 1].id);
    const gotoNode = (i: number) => {
        if (i >= ORDERED_WINGS.length) { setScreen({ name: 'finale' }); return; }
        setScreen({ name: 'wing', wing: ORDERED_WINGS[i].id, intro: true });
    };

    useEffect(() => {
        if (musicOn) startAmbient(); else stopAmbient();
    }, [musicOn]);

    useEffect(() => {
        if (!hourglass) return;
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [hourglass]);

    const timerRemaining = hourglass ? Math.max(0, hourglass.endsAt - now) : null;
    const timeUp = hourglass !== null && timerRemaining === 0;

    const toggleMusic = () => setMusicOn(m => !m);

    useEffect(() => { const t = window.setTimeout(() => Object.values(WORKS).forEach(w => { const im = new Image(); im.src = img(w.img); }), 1200); return () => window.clearTimeout(t); }, []);
    const [doorVideo, setDoorVideo] = useState(false);
    useEffect(() => {
        fetch(DOOR_VIDEO, { method: 'HEAD' }).then(res => { if (res.ok && (res.headers.get('content-type') || '').startsWith('video')) setDoorVideo(true); }).catch(() => {});
    }, []);
    const [arrive, setArrive] = useState(0);
    useEffect(() => { if (screen.name === 'wing') setArrive(k => k + 1); }, [screen.name === 'wing' ? (screen as any).wing : '']);
    const leaveWing = (fn: () => void) => () => { setHourglass(null); fn(); };

    return <div className={appCls} dir="rtl" style={{ ['--vw-px' as string]: `${vp.w}px`, ['--vh-px' as string]: `${vp.h}px` }}>
        {arrive > 1 && screen.name === 'wing' && <div key={arrive} className="arrive-veil" />}
        {portrait && screen.name === 'map' && <RotateHint onFlip={() => setFlip(f => !f)} />}
        {screen.name === 'intro' && <Intro onStart={async () => { const ok = await tryLandscape(); if (ok) await new Promise(res => setTimeout(res, 450)); if (!videoSeen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { videoSeen = true; setScreen({ name: 'video' }); } else setScreen({ name: 'map' }); }} hasProgress={decodedCount > 0} />}
        {screen.name === 'video' && <EntranceVideo onDone={() => setScreen({ name: 'map' })} />}
        {screen.name === 'map' && <MapScreen decodedCount={decodedCount} decodedSet={decodedSet} nodeUnlocked={nodeUnlocked}
            musicOn={musicOn} onToggleMusic={toggleMusic}
            onNode={(i) => setScreen({ name: 'wing', wing: ORDERED_WINGS[i].id, intro: true })} onFinale={() => setScreen({ name: 'finale' })} />}
        {screen.name === 'wing' && <WingScreen key={screen.wing} doorVideo={doorVideo} wingId={screen.wing} playIntro={!!screen.intro} decodedSet={decodedSet}
            timerRemaining={timerRemaining} timeUp={timeUp}
            onToggleTimer={() => {
                if (hourglass) { setHourglass(null); return; }
                const wing = WINGS.find(w => w.id === screen.wing)!;
                setHourglass({ wing: screen.wing, endsAt: Date.now() + wing.workIds.length * 60 * 1000 });
                setNow(Date.now());
            }}
            musicOn={musicOn} onToggleMusic={toggleMusic}
            onBack={leaveWing(() => setScreen({ name: 'map' }))}
            onPrev={(() => { const gi = ORDERED_WINGS.findIndex(w => w.id === screen.wing); return gi > 0 && nodeUnlocked(gi - 1) ? leaveWing(() => gotoNode(gi - 1)) : undefined; })()}
            onWork={(w) => setScreen({ name: 'work', wing: screen.wing, work: w })}
            onNext={leaveWing(() => gotoNode(ORDERED_WINGS.findIndex(w => w.id === screen.wing) + 1))} />}
        {screen.name === 'work' && <WorkScreen work={WORKS[screen.work]}
            timeUp={timeUp} timerLabel={timerRemaining !== null ? fmt(timerRemaining) : null}
            onDone={() => { markDecoded(screen.work); setScreen({ name: 'wing', wing: screen.wing }); }}
            onBack={() => setScreen({ name: 'wing', wing: screen.wing })} onHint={addHint} savedReady={saved.ready} savedMessage={saved.message} />}
        {screen.name === 'finale' && <Finale decodedCount={decodedCount} hints={progress.hints}
            onMap={() => setScreen({ name: 'map' })}
            onReplay={() => { setProgress(EMPTY); setScreen({ name: 'intro' }); }} />}
    </div>;
}

let videoSeen = false;

/* Called straight from the button tap (a user gesture): fullscreen first, then lock to landscape. Resolves true only if the lock was accepted. */
async function tryLandscape(): Promise<boolean> {
    try {
        const el = document.documentElement;
        if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        if (!o || !o.lock) return false;
        await o.lock('landscape');
        return true;
    } catch { return false; }
}

const IconRotatePhone = ({ size = 64 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="21" y="6" width="22" height="38" rx="4" />
        <path d="M30 38h4" />
        <path d="M12 50c6 8 22 10 32 3" />
        <path d="M44 53l-1-8-7 4" />
    </svg>
);

const IconFlip = ({ size = 20 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h13" /><path d="M13 5l4 4-4 4" /><path d="M20 15H7" /><path d="M11 11l-4 4 4 4" /></svg>
);

function RotateHint({ onFlip }: { onFlip: () => void }) {
    return <div className="rotate-hint" role="status">
        <span className="rotate-hint-icon"><IconRotatePhone size={30} /></span>
        <span className="rotate-hint-text">המסך לא עבר לרוחב. הפעילו סיבוב אוטומטי וסובבו את הטלפון הצידה, או המשיכו כך</span>
        <button className="tool-btn rotate-flip" onClick={onFlip} aria-label="הפיכת כיוון המסך"><IconFlip /></button>
    </div>;
}

function EntranceVideo({ onDone }: { onDone: () => void }) {
    const ref = useRef<HTMLVideoElement>(null);
    const [muted, setMuted] = useState(false);
    const [out, setOut] = useState(false);
    const doneRef = useRef(false);
    const finish = () => {
        if (doneRef.current) return;
        doneRef.current = true; setOut(true);
        window.setTimeout(onDone, 450);
    };
    useEffect(() => {
        const v = ref.current; if (!v) return;
        v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(finish); });
    }, []);
    return <div className={`screen entrance ${out ? 'out' : ''}`}>
        <video ref={ref} className="entrance-video" src="./entrance.mp4" playsInline preload="auto" muted={muted}
            onEnded={finish} onError={finish} onClick={finish} />
        <button className="tool-btn entrance-sound" onClick={() => { const m = !muted; setMuted(m); if (ref.current) ref.current.muted = m; }} aria-label={muted ? 'הפעלת צליל' : 'השתקה'}>{muted ? <IconSoundOff size={20} /> : <IconSoundOn size={20} />}</button>
        <button className="nav-back entrance-skip" onClick={finish}><span>דלגו</span><IconSkip /></button>
    </div>;
}

function Intro({ onStart, hasProgress }: { onStart: () => void; hasProgress: boolean }) {
    return <div className="screen intro gate-screen">
        <div className="gate">
            <svg className="gate-svg" viewBox="0 0 400 74" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
                <path d="M10 70 L200 8 L390 70 Z" fill="#fff" stroke="#24243b" strokeWidth="4" strokeLinejoin="round" />
                <path d="M60 62 L200 18 L340 62" fill="none" stroke="#2c4fa5" strokeWidth="3" />
                <circle cx="200" cy="44" r="11" fill="#f2b632" stroke="#24243b" strokeWidth="3" />
                <circle cx="200" cy="44" r="4" fill="#d9432f" />
                <rect x="4" y="68" width="392" height="6" fill="#24243b" />
            </svg>
            <div className="gate-body">
                <span className="gate-col" aria-hidden="true" />
                <div className="gate-center">
                    <h1 className="gate-title">אבודים<br />במוזיאון</h1>
                    <p className="gate-sub">ננעלתם בגלריה. פענחו את היצירות, והדלתות ייפתחו.</p>
                    <button className="btn-gold gate-btn" onClick={onStart}>{hasProgress ? 'המשיכו את המסע' : 'כניסה למוזיאון'}</button>
                </div>
                <span className="gate-col" aria-hidden="true" />
            </div>
            <div className="gate-step" aria-hidden="true" />
        </div>
    </div>;
}

const IconCamera = ({ size = 28 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 11h5l2-3h10l2 3h5v15H4z" /><circle cx="16" cy="18" r="5" /><path d="M24 14.5h1" /></svg>
);
const IconFilm = ({ size = 28 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="24" height="22" rx="2" /><path d="M10 5v22M22 5v22M4 11h6M4 16h6M4 21h6M22 11h6M22 16h6M22 21h6" /></svg>
);
const IconTV = ({ size = 28 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="26" height="17" rx="2.5" /><path d="M11 3.5l5 4.5 5-4.5M10 28.5h12" /></svg>
);
const TRACK_ICON = { camera: IconCamera, film: IconFilm };

function MapScreen({ decodedCount, decodedSet, nodeUnlocked, onNode, onFinale, musicOn, onToggleMusic }: {
    decodedCount: number; decodedSet: Set<string>;
    nodeUnlocked: (i: number) => boolean;
    onNode: (i: number) => void; onFinale: () => void;
    musicOn: boolean; onToggleMusic: () => void;
}) {
    const allDone = decodedCount >= TOTAL_WORKS;
    return <div className="screen map">
        <div className="map-veil">
            <div className="map-head">
            <button className={`tool-btn music-in-head ${musicOn ? "active" : ""}`} onClick={onToggleMusic} aria-label="מוזיקת רקע">{musicOn ? <IconSoundOn size={20} /> : <IconSoundOff size={20} />}</button>
                <h2>מפת המוזיאון</h2>
                <div className="progress-wrap"><div className="progress-bar" style={{ width: `${(decodedCount / TOTAL_WORKS) * 100}%` }} /></div>
                <p className="progress-text">{decodedCount} מתוך {TOTAL_WORKS} תחנות פוענחו</p>
            </div>
            <div className="tracks">
                {TRACKS.map(track => {
                    const wings = track.wingIds.map(id => WINGS.find(w => w.id === id)!);
                    const chapterDone = (w: typeof wings[number]) => w.workIds.every(id => decodedSet.has(id));
                    const doneChapters = wings.filter(chapterDone).length;
                    const TrackIcon = TRACK_ICON[track.icon];
                    return <section className="track" key={track.id}>
                        <div className="track-head">
                            <span className={`track-ic ${track.icon}`} aria-hidden="true"><TrackIcon size={20} /></span>
                            <h3>{track.name}</h3>
                            <span className="track-prog">{doneChapters}/{wings.length} פרקים</span>
                        </div>
                        <div className="chain">
                            {wings.map((wing, ci) => {
                                const gi = ORDERED_WINGS.findIndex(w => w.id === wing.id);
                                const unlocked = nodeUnlocked(gi);
                                const done = chapterDone(wing);
                                const cnt = wing.workIds.filter(id => decodedSet.has(id)).length;
                                return <React.Fragment key={wing.id}>
                                    {ci > 0 && <span className={`chain-link ${chapterDone(wings[ci - 1]) ? 'on' : ''}`} aria-hidden="true" />}
                                    <button className={`wing-card chain-card ${done ? 'done' : ''} ${unlocked ? '' : 'locked'}`}
                                        onClick={() => unlocked && onNode(gi)}>
                                        <span className="wing-icon">{done ? <IconSparkle size={22} /> : !unlocked ? <IconLock size={22} /> : <IconFrame size={22} />}</span>
                                        <span className="wing-info">
                                            <span className="wing-name">{wing.name.replace(/^אגף /, '')}</span>
                                            <bdi className="wing-years">{wing.years}</bdi>
                                        </span>
                                        <span className="wing-count">{cnt}/{wing.workIds.length}</span>
                                    </button>
                                </React.Fragment>;
                            })}
                            {track.soon && <>
                                <span className="chain-link" aria-hidden="true" />
                                <div className="wing-card chain-card soon" aria-disabled="true">
                                    <span className="wing-icon"><IconTV size={22} /></span>
                                    <span className="wing-info">
                                        <span className="wing-name">{track.soon}</span>
                                        <bdi className="wing-years">בקרוב</bdi>
                                    </span>
                                </div>
                            </>}
                        </div>
                    </section>;
                })}
            </div>
            {allDone && <button className="btn-gold finale-btn" onClick={onFinale}>כל הדלתות נפתחו! אל הזריחה ›</button>}
        </div>
    </div>;
}

const IconSkip = ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 6l6 6-6 6" /><path d="M13 6l6 6-6 6" /></svg>
);

const IconBackArrow = ({ size = 16 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15" /><path d="M13 6l6 6-6 6" /></svg>
);

const ROOMS = import.meta.glob('./assets/rooms/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const roomWide = (_n: number, _open: boolean) => '';
const roomImg = (n: number, open: boolean) => ROOMS[`./assets/rooms/r${n}-${open ? 1 : 0}.jpg`];

const DOOR_VIDEO = './door-transition.mp4';
/* Door walk-through: leaf swings open, light spills out, the camera moves through the doorway (zoom on the door), then a warm light fade.
   If public/door-transition.mp4 exists it is played full-screen instead. Tap anywhere to skip. */
function DoorFx({ rect }: { rect: { l: number; t: number; r: number; b: number } }) {
    // warm light spilling from the opening door, laid over the door's rectangle
    const w = rect.r - rect.l, h = rect.b - rect.t;
    const mx = w * 0.113, my = h * 0.018;
    const st = { left: `${rect.l - mx}%`, top: `${rect.t - my}%`, width: `${w + 2 * mx}%`, height: `${h + 2 * my}%` };
    return <div className="dt-wrap" style={st} aria-hidden="true">
        <div className="dt-spill" />
    </div>;
}
function DoorVeil({ onDone, video }: { onDone: () => void; video: boolean }) {
    return <div className={`enter-fade ${video ? 'with-video' : ''}`} onClick={onDone}>
        {video && <video className="dt-video" src={DOOR_VIDEO} autoPlay muted playsInline onEnded={onDone} onError={onDone} />}
    </div>;
}
const FX_MS = 1900;

function WingScreen({ wingId, doorVideo, playIntro, decodedSet, onBack, onPrev, onWork, onNext, timerRemaining, timeUp, onToggleTimer, musicOn, onToggleMusic }: {
    wingId: string; doorVideo: boolean; playIntro: boolean; decodedSet: Set<string>;
    onBack: () => void; onPrev?: () => void; onWork: (id: string) => void; onNext: () => void;
    timerRemaining: number | null; timeUp: boolean;
    onToggleTimer: () => void; musicOn: boolean; onToggleMusic: () => void;
}) {
    const wing = WINGS.find(w => w.id === wingId)!;
    const allDecoded = wing.workIds.every(id => decodedSet.has(id));
    const idx = WINGS.findIndex(w => w.id === wingId);
    const isLast = ORDERED_WINGS[ORDERED_WINGS.length - 1].id === wingId;
    const [leaving, setLeaving] = useState(false);
    const [intro, setIntro] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    useEffect(() => { setLeaving(false); window.clearTimeout(timer.current); }, [wingId]);
    const finish = () => { window.clearTimeout(timer.current); setLeaving(false); onNext(); };
    const startLeave = () => {
        if (leaving) { finish(); return; }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onNext(); return; }
        setLeaving(true);
        timer.current = window.setTimeout(finish, doorVideo ? 8000 : FX_MS);
    };
    const meta = ROOM_META[idx + 1];
    const doorLabelStyle = { left: `${meta.door.l - 8}%`, top: `calc(${meta.door.t + (meta.door.b - meta.door.t) * 0.3}% + 48px)`, width: `${meta.door.r - meta.door.l + 8}%`, transform: 'none' };
    const armed = timerRemaining !== null;
    const lowTime = armed && !timeUp && timerRemaining <= 30000;
    return <div className={`screen wing ${wing.id === 'w1' ? 'darkroom' : ''}`}>
        <div className={`room-stage ${leaving ? 'entering' : ''} ${intro ? 'intro-on' : ''}`} style={{ backgroundImage: `url(${roomImg(idx + 1, allDecoded)})`, ['--ceil' as string]: ROOM_CEIL[`${idx + 1}-${allDecoded ? 1 : 0}`], transformOrigin: `${(meta.door.l + meta.door.r) / 2}% ${(meta.door.t + meta.door.b) / 2}%` }}>
            {wing.workIds.map((id, i) => {
                const work = WORKS[id];
                const sl = meta.slots[i];
                const done = decodedSet.has(id);
                const caption = done || !leaks(work, work.title) ? work.title : 'יצירה לפיענוח';
                return <button key={id} className={`art-slot ${done ? 'done' : ''}`} onClick={() => onWork(id)}
                    style={{ left: `${sl.l}%`, top: `${sl.t}%`, width: `${sl.r - sl.l}%`, height: `${sl.b - sl.t}%` }} aria-label={work.title}>
                    <img src={img(work.img)} alt={work.title} />
                    {done && <span className="slot-check"><IconCheck size={14} /></span>}
                    <span className="slot-cap">{caption}</span>
                </button>;
            })}
            {leaving && !doorVideo && <DoorFx rect={meta.door} />}
            {intro && <div className="wide-intro" onClick={() => setIntro(false)} onAnimationEnd={() => setIntro(false)}
                style={{ backgroundImage: `url(${roomWide(idx + 1, allDecoded)})`, ['--ceil' as string]: ROOM_CEIL[`${idx + 1}-${allDecoded ? 1 : 0}`] }} />}
            {allDecoded
                ? <>
                    <button className="door-hit open" onClick={startLeave} aria-label="מעבר לפרק הבא"
                        style={{ left: `${meta.door.l}%`, top: `${meta.door.t}%`, width: `${meta.door.r - meta.door.l}%`, height: `${meta.door.b - meta.door.t}%` }} />
                    <div className="door-label open" style={doorLabelStyle}>{isLast ? 'הדלת האחרונה נפתחה! לחצו עליה' : 'הדלת נפתחה, לחצו עליה'} <span className="ic"><IconSparkle size={14} /></span></div>
                </>
                : <>
                    <div className="door-lock" style={{ left: `${(meta.door.l + meta.door.r) / 2}%`, top: `${meta.door.t + (meta.door.b - meta.door.t) * 0.3}%` }}><IconLock size={22} /></div>
                    <div className="door-label" style={doorLabelStyle}><span className="ic"><IconLock size={13} /></span> הדלת תיפתח כשכל היצירות באגף יפוענחו</div>
                </>}
        </div>
        {leaving && <DoorVeil video={doorVideo} onDone={finish} />}
        <div className="wing-veil">
            <header className="wing-head">
                <button className="nav-back" onClick={onBack}><IconBackArrow /> <span>למפה</span></button>
                {onPrev && <button className="nav-back nav-prev" onClick={onPrev}><IconBackArrow /> <span>לפרק הקודם</span></button>}
                <div className="placard">
                    <span className="placard-mark" aria-hidden="true"><i /><i /><i /></span>
                    <div>
                    <h2>{wing.name}</h2>
                    <bdi className="wing-years">{wing.years}</bdi>
                    </div>
                </div>
                <div className="wing-tools">
                    <button className={`tool-btn timer ${armed ? 'active' : ''} ${lowTime ? 'low' : ''}`} onClick={onToggleTimer} aria-label="שעון חול">
                        {armed ? <><IconHourglass size={15} /> {fmt(timerRemaining)}</> : <IconHourglass size={15} />}
                    </button>
                    <button className={`tool-btn ${musicOn ? 'active' : ''}`} onClick={onToggleMusic} aria-label="מוזיקת רקע">{musicOn ? <IconSoundOn size={20} /> : <IconSoundOff size={20} />}</button>
                </div>
            </header>
            {timeUp && <div className="hourglass-banner"><span className="ic"><IconHourglass size={15} /></span> שעון החול נגמר — כל הכבוד! אפשר להמשיך ללמוד בקצב שלכם.</div>}
        </div>
    </div>;
}

function WorkScreen({ work, onDone, onBack, onHint, savedReady, savedMessage, timeUp, timerLabel }: {
    work: Work; onDone: () => void; onBack: () => void; onHint: () => void; savedReady: boolean; savedMessage?: string;
    timeUp: boolean; timerLabel: string | null;
}) {
    const [qIndex, setQIndex] = useState(0);
    const [wrong, setWrong] = useState<number[]>([]);
    const [solved, setSolved] = useState(false);
    const [hintShown, setHintShown] = useState(false);
    const [stage, setStage] = useState<'quiz' | 'why' | 'decoded'>('quiz');
    const [timeUpReveal, setTimeUpReveal] = useState(false);
    const [seed] = useState(() => Math.floor(Math.random() * PRAISE.length));

    const q = work.questions[qIndex];

    // Spoiler guard: hide title/creator/year while they give away a correct answer.
    const revealAll = stage === 'decoded';
    const hideTitle = !revealAll && leaks(work, work.title);
    const hideCreator = !revealAll && leaks(work, work.creator);
    const hideYear = !revealAll && !!work.year && work.questions.some(qq => strip(qq.options[qq.answer]).includes(strip(work.year)));

    useEffect(() => {
        if (timeUp && stage === 'quiz' && !solved) {
            setSolved(true);
            setStage('why');
            setTimeUpReveal(true);
        }
    }, [timeUp, stage, solved]);

    const choose = (i: number) => {
        if (solved) return;
        if (i === q.answer) {
            setSolved(true);
            setStage('why');
        } else {
            if (!wrong.includes(i)) setWrong([...wrong, i]);
            if (!hintShown) { setHintShown(true); onHint(); }
        }
    };

    const next = () => {
        if (qIndex + 1 < work.questions.length) {
            setQIndex(qIndex + 1);
            setWrong([]);
            setSolved(false);
            setHintShown(false);
            setStage('quiz');
        } else {
            setStage('decoded');
        }
    };

    return <div className={`screen work ${WINGS[0].workIds.includes(work.id) ? 'darkroom' : ''} ${stage === 'quiz' && wrong.length > 0 ? 'oops' : ''}`}>
        <div className="work-top">
            <button className="nav-back" onClick={onBack}><IconBackArrow /> <span>לאגף</span></button>
            <div className="work-meta">
                <strong>{hideTitle ? 'יצירה לפיענוח' : work.title}</strong>
                <span>{hideCreator ? 'היוצר יתגלה בפיענוח' : work.creator}{work.year && !hideYear ? <> · <bdi>{work.year}</bdi></> : null}</span>
            </div>
            {timerLabel && <span className={`tool-btn timer chip ${timeUp ? 'low' : ''}`}><IconHourglass size={14} /> {timerLabel}</span>}
        </div>
        <div className="art-frame"><img src={img(work.img)} alt={hideTitle ? 'יצירה לפיענוח' : work.title} /></div>
        {work.linkUrl && <a className="work-link" href={work.linkUrl} target="_blank" rel="noopener noreferrer">{work.linkLabel || work.linkUrl} ↗</a>}

        {stage === 'quiz' && <div className="quiz">
            <div className="q-count">שאלה {qIndex + 1} מתוך {work.questions.length}</div>
            <p className="q-text">{q.q}</p>
            <div className="options">
                {q.options.map((opt, i) => {
                    const isWrong = wrong.includes(i);
                    return <button key={i} className={`option ${isWrong ? 'wrong' : ''}`} disabled={isWrong} onClick={() => choose(i)}>{opt}</button>;
                })}
            </div>
            {wrong.length > 0 && <p className="gentle">{GENTLE[seed % GENTLE.length]}</p>}
            {hintShown && wrong.length > 0 && <p className="hint"><span className="ic"><IconBulb size={15} /></span> {q.hint}</p>}
            {savedMessage && wrong.length === 0 ? <p className="saved-msg">{savedMessage}</p> : null}
        </div>}

        {stage === 'why' && <div className="quiz">
            {timeUpReveal
                ? <p className="timeup"><span className="ic"><IconHourglass size={15} /></span> שעון החול נגמר — הנה התשובה, כדי שתלמדו אותה:</p>
                : <p className="praise">{PRAISE[seed % PRAISE.length]} <span className="ic"><IconSparkle size={16} /></span></p>}
            <p className="why">{q.why}</p>
            <button className="btn-gold" onClick={next}>{qIndex + 1 < work.questions.length ? 'לשאלה הבאה ›' : 'פיענוח היצירה ›'}</button>
        </div>}

        {stage === 'decoded' && <div className="quiz">
            <p className="praise">היצירה פוענחה! המסגרת זוהרת <span className="ic"><IconFrame size={16} /></span></p>
            <p className="why">{work.decoded}</p>
            <button className="btn-gold" onClick={onDone}>חזרה לאגף ›</button>
        </div>}
    </div>;
}

function Finale({ decodedCount, hints, onMap, onReplay }: {
    decodedCount: number; hints: number; onMap: () => void; onReplay: () => void;
}) {
    return <div className="screen finale" style={{ backgroundImage: `url(${img('finale.jpg')})` }}>
        <div className="finale-veil">
            <div className="intro-card">
                <div className="lantern"><IconSunrise size={52} /></div>
                <h1>השמש זורחת!</h1>
                <p className="story">פענחתם {decodedCount} מתוך {TOTAL_WORKS} תחנות וכל דלתות המוזיאון נפתחו. אפשר להניח את המברשת — אתם כבר מכירים את הדרך לבד.</p>
                <p className="stats">רמזים שנלקחו בדרך: {hints}</p>
                <button className="btn-gold" onClick={onMap}>חזרה למפת המוזיאון</button>
                <button className="btn-ghost light" onClick={onReplay}>לשחק מחדש</button>
            </div>
        </div>
    </div>;
}
