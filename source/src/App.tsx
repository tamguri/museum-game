import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalState } from './localstate';
import { WINGS, WORKS, TOTAL_WORKS, type Work } from './data';
import { img } from './images';
import { startAmbient, stopAmbient } from './music';

interface Progress { decoded: string[]; hints: number; }
const EMPTY: Progress = { decoded: [], hints: 0 };

type Screen = { name: 'intro' } | { name: 'map' } | { name: 'wing'; wing: string } | { name: 'work'; wing: string; work: string } | { name: 'finale' };

const PRAISE = ['נכון מאוד!', 'מצוין!', 'בדיוק!', 'יפה מאוד!'];
const GENTLE = ['כמעט! עוד מחשבה קטנה.', 'עוד לא — אבל אתם בדרך הנכונה.', 'לא נורא, גם האמנים הגדולים טעו.'];

const fmt = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface Hourglass { wing: string; endsAt: number; }

export function App() {
    const [progress, setProgress, saved] = useLocalState<Progress>('museum-camera.v1', EMPTY);
    const [screen, setScreen] = useState<Screen>({ name: 'intro' });
    const [hourglass, setHourglass] = useState<Hourglass | null>(null);
    const [musicOn, setMusicOn] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const decodedSet = useMemo(() => new Set(progress.decoded), [progress.decoded]);
    const decodedCount = progress.decoded.length;

    const markDecoded = (id: string) => {
        if (!decodedSet.has(id)) setProgress({ ...progress, decoded: [...progress.decoded, id] });
    };
    const addHint = () => setProgress({ ...progress, hints: progress.hints + 1 });
    const wingDone = (wingId: string) => WINGS.find(w => w.id === wingId)!.workIds.every(id => decodedSet.has(id));
    const wingUnlocked = (i: number) => i === 0 || wingDone(WINGS[i - 1].id);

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

    const leaveWing = (fn: () => void) => () => { setHourglass(null); fn(); };

    return <div className="app" dir="rtl">
        {screen.name === 'intro' && <Intro onStart={() => setScreen({ name: 'map' })} hasProgress={decodedCount > 0} />}
        {screen.name === 'map' && <MapScreen decodedSet={decodedSet} decodedCount={decodedCount} wingDone={wingDone} wingUnlocked={wingUnlocked}
            musicOn={musicOn} onToggleMusic={toggleMusic}
            onWing={(w) => setScreen({ name: 'wing', wing: w })} onFinale={() => setScreen({ name: 'finale' })} />}
        {screen.name === 'wing' && <WingScreen wingId={screen.wing} decodedSet={decodedSet}
            timerRemaining={timerRemaining} timeUp={timeUp}
            onToggleTimer={() => {
                if (hourglass) { setHourglass(null); return; }
                const wing = WINGS.find(w => w.id === screen.wing)!;
                setHourglass({ wing: screen.wing, endsAt: Date.now() + wing.workIds.length * 60 * 1000 });
                setNow(Date.now());
            }}
            musicOn={musicOn} onToggleMusic={toggleMusic}
            onBack={leaveWing(() => setScreen({ name: 'map' }))}
            onWork={(w) => setScreen({ name: 'work', wing: screen.wing, work: w })}
            onNext={leaveWing(() => {
                const idx = WINGS.findIndex(w => w.id === screen.wing);
                if (idx === WINGS.length - 1) setScreen({ name: 'finale' });
                else setScreen({ name: 'wing', wing: WINGS[idx + 1].id });
            })} />}
        {screen.name === 'work' && <WorkScreen work={WORKS[screen.work]}
            timeUp={timeUp} timerLabel={timerRemaining !== null ? fmt(timerRemaining) : null}
            onDone={() => { markDecoded(screen.work); setScreen({ name: 'wing', wing: screen.wing }); }}
            onBack={() => setScreen({ name: 'wing', wing: screen.wing })} onHint={addHint} savedReady={saved.ready} savedMessage={saved.message} />}
        {screen.name === 'finale' && <Finale decodedCount={decodedCount} hints={progress.hints}
            onMap={() => setScreen({ name: 'map' })}
            onReplay={() => { setProgress(EMPTY); setScreen({ name: 'intro' }); }} />}
    </div>;
}

function Intro({ onStart, hasProgress }: { onStart: () => void; hasProgress: boolean }) {
    return <div className="screen intro" style={{ backgroundImage: `url(${img('hero.jpg')})` }}>
        <div className="intro-veil">
            <div className="intro-card">
                <div className="lantern">🏮</div>
                <h1>אבודים במוזיאון</h1>
                <p className="tagline">פרק המצלמה · תרבות חזותית</p>
                <p className="story">ננעלתם במוזיאון אחרי שעות הלימודים. בין המסדרונות החשוכים מחכות {TOTAL_WORKS} תחנות — וכל אחת מהן שומרת על דלת. פענחו את סודותיהן, והפנס יוביל אתכם אל היציאה.</p>
                <button className="btn-gold" onClick={onStart}>{hasProgress ? 'המשיכו את המסע' : 'התחילו את המסע'}</button>
                <p className="hintline">בכל יצירה מחכות שתי שאלות. אין ציונים — רק אור. רוצים אתגר עדין? בכל אגף מחכה שעון חול ⏳ אופציונלי.</p>
            </div>
        </div>
    </div>;
}

function MapScreen({ decodedSet, decodedCount, wingDone, wingUnlocked, onWing, onFinale, musicOn, onToggleMusic }: {
    decodedSet: Set<string>; decodedCount: number;
    wingDone: (id: string) => boolean; wingUnlocked: (i: number) => boolean;
    onWing: (id: string) => void; onFinale: () => void;
    musicOn: boolean; onToggleMusic: () => void;
}) {
    const allDone = decodedCount >= TOTAL_WORKS;
    return <div className="screen map" style={{ backgroundImage: `url(${img('corridor.jpg')})` }}>
        <div className="map-veil">
            <button className="tool-btn music-float" onClick={onToggleMusic} aria-label="מוזיקת רקע">{musicOn ? '🎵' : '🔇'}</button>
            <div className="map-head">
                <h2>מפת המוזיאון</h2>
                <div className="progress-wrap"><div className="progress-bar" style={{ width: `${(decodedCount / TOTAL_WORKS) * 100}%` }} /></div>
                <p className="progress-text">{decodedCount} מתוך {TOTAL_WORKS} תחנות פוענחו</p>
            </div>
            <div className="wing-list">
                {WINGS.map((wing, i) => {
                    const unlocked = wingUnlocked(i);
                    const done = wingDone(wing.id);
                    const count = wing.workIds.filter(id => decodedSet.has(id)).length;
                    return <button key={wing.id} className={`wing-card ${done ? 'done' : ''} ${unlocked ? '' : 'locked'}`}
                        onClick={() => unlocked && onWing(wing.id)}>
                        <span className="wing-icon">{done ? '✨' : unlocked ? '🏮' : '🔒'}</span>
                        <span className="wing-info">
                            <span className="wing-name">{wing.name}</span>
                            <bdi className="wing-years">{wing.years}</bdi>
                        </span>
                        <span className="wing-count">{count}/{wing.workIds.length}</span>
                    </button>;
                })}
            </div>
            {allDone && <button className="btn-gold finale-btn" onClick={onFinale}>כל הדלתות נפתחו! אל הזריחה ›</button>}
        </div>
    </div>;
}

function WingScreen({ wingId, decodedSet, onBack, onWork, onNext, timerRemaining, timeUp, onToggleTimer, musicOn, onToggleMusic }: {
    wingId: string; decodedSet: Set<string>;
    onBack: () => void; onWork: (id: string) => void; onNext: () => void;
    timerRemaining: number | null; timeUp: boolean;
    onToggleTimer: () => void; musicOn: boolean; onToggleMusic: () => void;
}) {
    const wing = WINGS.find(w => w.id === wingId)!;
    const allDecoded = wing.workIds.every(id => decodedSet.has(id));
    const idx = WINGS.findIndex(w => w.id === wingId);
    const isLast = idx === WINGS.length - 1;
    const [leaving, setLeaving] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    useEffect(() => { setLeaving(false); window.clearTimeout(timer.current); }, [wingId]);
    const finish = () => { window.clearTimeout(timer.current); setLeaving(false); onNext(); };
    const startLeave = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onNext(); return; }
        setLeaving(true);
        timer.current = window.setTimeout(finish, 4600);
    };
    const armed = timerRemaining !== null;
    const lowTime = armed && !timeUp && timerRemaining <= 30000;
    return <div className="screen wing" style={{ backgroundImage: `url(${img('corridor.jpg')})` }}>
        <div className="wing-veil">
            <header className="wing-head">
                <button className="btn-ghost" onClick={onBack}>‹ למפה</button>
                <div>
                    <h2>{wing.name}</h2>
                    <bdi className="wing-years">{wing.years}</bdi>
                </div>
                <div className="wing-tools">
                    <button className={`tool-btn timer ${armed ? 'active' : ''} ${lowTime ? 'low' : ''}`} onClick={onToggleTimer} aria-label="שעון חול">
                        {armed ? `⏳ ${fmt(timerRemaining)}` : '⏳'}
                    </button>
                    <button className={`tool-btn ${musicOn ? 'active' : ''}`} onClick={onToggleMusic} aria-label="מוזיקת רקע">{musicOn ? '🎵' : '🔇'}</button>
                </div>
            </header>
            <div className={`frames ${wing.workIds.length > 5 ? 'many' : ''}`}>
                {wing.workIds.map(id => {
                    const work = WORKS[id];
                    const done = decodedSet.has(id);
                    return <button key={id} className={`frame ${done ? 'done' : ''}`} onClick={() => onWork(id)}>
                        <img src={img(work.img)} alt={work.title} />
                        {done && <span className="frame-glow">✓</span>}
                    </button>;
                })}
            </div>
            {timeUp && <div className="hourglass-banner">⏳ שעון החול נגמר — כל הכבוד! אפשר להמשיך ללמוד בקצב שלכם.</div>}
            <div className="door-area">
                {allDecoded
                    ? <>
                        <div className="door-sign">{isLast ? 'הדלת האחרונה נפתחה! ✨' : 'הדלת פתוחה — לאגף הבא ›'}</div>
                        <button className="door open" onClick={startLeave} style={{ backgroundImage: `url(${img('door.jpg')})` }} aria-label="מעבר לאגף הבא" />
                    </>
                    : <>
                        <div className="door-sign locked">🔒 הדלת תיפתח כשהאגף כולו יפוענח</div>
                        <div className="door closed" style={{ backgroundImage: `url(${img('door.jpg')})` }} />
                    </>}
            </div>
            {leaving && <div className="door-anim" onClick={finish}>
                <div className="da3-world">
                    <div className="da3-beyond" style={{ backgroundImage: `url(${img('corridor.jpg')})` }} />
                    <div className="da3-floor" />
                    <div className="da3-ceiling" />
                    <div className="da3-sidewall left"><span className="da3-frame f1" /><span className="da3-frame f2" /></div>
                    <div className="da3-sidewall right"><span className="da3-frame f1" /><span className="da3-frame f2" /></div>
                    <div className="da3-back">
                        <div className="da3-glow" />
                        <div className="da3-wpiece wl" />
                        <div className="da3-wpiece wr" />
                        <div className="da3-wpiece wt" />
                        <div className="da3-door" style={{ backgroundImage: `url(${img('door.jpg')})` }} />
                    </div>
                </div>
                <div className="da-dark" />
                <span className="da-skip">הקשה לדילוג</span>
            </div>}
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

    return <div className="screen work">
        <div className="work-top">
            <button className="btn-ghost" onClick={onBack}>‹ לאגף</button>
            <div className="work-meta">
                <strong>{work.title}</strong>
                <span>{work.creator}{work.year ? <> · <bdi>{work.year}</bdi></> : null}</span>
            </div>
            {timerLabel && <span className={`tool-btn timer chip ${timeUp ? 'low' : ''}`}>⏳ {timerLabel}</span>}
            {work.optional && <span className="badge-optional">רשות</span>}
        </div>
        <div className="art-frame"><img src={img(work.img)} alt={work.title} /></div>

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
            {hintShown && wrong.length > 0 && <p className="hint">💡 {q.hint}</p>}
            {savedMessage ? <p className="saved-msg">{savedMessage}</p> : null}
        </div>}

        {stage === 'why' && <div className="quiz">
            {timeUpReveal
                ? <p className="timeup">⏳ שעון החול נגמר — הנה התשובה, כדי שתלמדו אותה:</p>
                : <p className="praise">{PRAISE[seed % PRAISE.length]} ✨</p>}
            <p className="why">{q.why}</p>
            <button className="btn-gold" onClick={next}>{qIndex + 1 < work.questions.length ? 'לשאלה הבאה ›' : 'פיענוח היצירה ›'}</button>
        </div>}

        {stage === 'decoded' && <div className="quiz">
            <p className="praise">היצירה פוענחה! המסגרת זוהרת 🖼️</p>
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
                <div className="lantern">🌅</div>
                <h1>השמש זורחת!</h1>
                <p className="story">פענחתם {decodedCount} מתוך {TOTAL_WORKS} תחנות וכל דלתות המוזיאון נפתחו. הפנס יכול לנוח — אתם כבר מכירים את הדרך לבד.</p>
                <p className="stats">רמזים שנלקחו בדרך: {hints}</p>
                <button className="btn-gold" onClick={onMap}>חזרה למפת המוזיאון</button>
                <button className="btn-ghost light" onClick={onReplay}>לשחק מחדש</button>
            </div>
        </div>
    </div>;
}
