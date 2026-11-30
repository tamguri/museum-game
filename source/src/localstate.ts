import { useState } from 'react';

// Standalone shim for @instinct/files useLocalState: persists to localStorage.
export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void, { ready: boolean; message?: string }] {
    const [value, setValue] = useState<T>(() => {
        try {
            const raw = window.localStorage.getItem(key);
            return raw ? (JSON.parse(raw) as T) : initial;
        } catch {
            return initial;
        }
    });
    const set = (v: T) => {
        setValue(v);
        try {
            window.localStorage.setItem(key, JSON.stringify(v));
        } catch { /* storage full/blocked: keep in memory */ }
    };
    return [value, set, { ready: true, message: 'ההתקדמות נשמרת בדפדפן שלכם.' }];
}
