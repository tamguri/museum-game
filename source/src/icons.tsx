import React from 'react';

// Hand-drawn style SVG icon set for the museum game.
// Consistent look: 1.7px round-capped strokes, currentColor, soft inner glow dot.
interface P { size?: number; className?: string; }
const base = (size = 24) => ({
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
    'aria-hidden': true,
});

export const IconLantern = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M12 3v1.6" />
        <path d="M9.2 4.6h5.6" />
        <path d="M8 7.2c0-1.2 1.8-2 4-2s4 .8 4 2" />
        <path d="M7.4 7.2h9.2l-.7 9.4c-.1 1.4-1.7 2.2-3.9 2.2s-3.8-.8-3.9-2.2L7.4 7.2z" />
        <path d="M12 9.4c-1.4 1.5-2 2.9-2 4.2 0 1.5.9 2.6 2 2.6s2-1.1 2-2.6c0-1.3-.6-2.7-2-4.2z" fill="currentColor" stroke="none" opacity=".9" />
        <path d="M9.6 20.6h4.8" />
    </svg>
);

export const IconLock = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <rect x="6" y="10.6" width="12" height="8.6" rx="2" />
        <path d="M8.6 10.6V8.2a3.4 3.4 0 0 1 6.8 0v2.4" />
        <circle cx="12" cy="14.4" r="1.1" fill="currentColor" stroke="none" />
        <path d="M12 15.4v1.6" />
    </svg>
);

export const IconSparkle = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M12 4.5c.7 3.6 2.2 5.1 5.8 5.8-3.6.7-5.1 2.2-5.8 5.8-.7-3.6-2.2-5.1-5.8-5.8 3.6-.7 5.1-2.2 5.8-5.8z" />
        <path d="M18.6 14.8c.35 1.8 1.1 2.55 2.9 2.9-1.8.35-2.55 1.1-2.9 2.9-.35-1.8-1.1-2.55-2.9-2.9 1.8-.35 2.55-1.1 2.9-2.9z" />
    </svg>
);

export const IconCheck = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <circle cx="12" cy="12" r="8.4" />
        <path d="M8.2 12.4l2.6 2.6 5-5.4" />
    </svg>
);

export const IconHourglass = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M7 4h10" />
        <path d="M7 20h10" />
        <path d="M8 4c0 4.4 2.4 5.6 4 8-1.6 2.4-4 3.6-4 8" />
        <path d="M16 4c0 4.4-2.4 5.6-4 8 1.6 2.4 4 3.6 4 8" />
        <path d="M10.4 16.4c.6-.9 2.6-.9 3.2 0l.8 1.6H9.6l.8-1.6z" fill="currentColor" stroke="none" opacity=".85" />
    </svg>
);

export const IconSoundOn = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M4.5 9.6v4.8h3.2l4.3 3.4V6.2L7.7 9.6H4.5z" />
        <path d="M15.2 9.2a4.4 4.4 0 0 1 0 5.6" />
        <path d="M17.6 7a8 8 0 0 1 0 10" />
    </svg>
);

export const IconSoundOff = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M4.5 9.6v4.8h3.2l4.3 3.4V6.2L7.7 9.6H4.5z" />
        <path d="M15.4 9.8l5 5" />
        <path d="M20.4 9.8l-5 5" />
    </svg>
);

export const IconBulb = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M12 3.8a5.4 5.4 0 0 1 3 9.9c-.7.5-1 1.2-1 2v.5h-4v-.5c0-.8-.3-1.5-1-2a5.4 5.4 0 0 1 3-9.9z" />
        <path d="M10 18.4h4" />
        <path d="M10.6 20.6h2.8" />
        <path d="M12 8.2c-1.3.3-2.1 1.2-2.3 2.4" opacity=".7" />
    </svg>
);

export const IconFrame = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <rect x="4" y="5" width="16" height="14" rx="1.2" />
        <rect x="7" y="8" width="10" height="8" rx=".6" />
        <path d="M7 14.5l2.6-2.8 2 2.1 2.2-2.3L17 14.9" opacity=".85" />
    </svg>
);

export const IconSunrise = ({ size, className }: P) => (
    <svg {...base(size)} className={className}>
        <path d="M4 18h16" />
        <path d="M7 18a5 5 0 0 1 10 0" />
        <path d="M12 6.4v2.2" />
        <path d="M6.3 9.1l1.5 1.5" />
        <path d="M17.7 9.1l-1.5 1.5" />
        <path d="M3.6 13.6h2" />
        <path d="M18.4 13.6h2" />
    </svg>
);
