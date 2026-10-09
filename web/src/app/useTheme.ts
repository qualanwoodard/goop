import { useEffect, useLayoutEffect, useState } from "react";

type Theme = "light" | "dark";
const storageKey = "goop-theme";
const systemThemeQuery = "(prefers-color-scheme: dark)";

function readPreference(): Theme | null {
    try {
        const value = localStorage.getItem(storageKey);
        return value === "light" || value === "dark" ? value : null;
    } catch {
        return null;
    }
}

export function getPreferredTheme(): Theme {
    return readPreference() ?? (window.matchMedia(systemThemeQuery).matches ? "dark" : "light");
}

export default function useTheme() {
    const [theme, setTheme] = useState<Theme>(getPreferredTheme);
    const [preference, setPreference] = useState<Theme | null>(readPreference);

    useLayoutEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    useEffect(() => {
        if (preference) return;
        const query = window.matchMedia(systemThemeQuery);
        const update = () => setTheme(query.matches ? "dark" : "light");
        update();
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, [preference]);

    function toggleTheme() {
        const nextTheme = theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);
        setPreference(nextTheme);
        try {
            localStorage.setItem(storageKey, nextTheme);
        } catch {
            // Keep the toggle usable when browser storage is unavailable.
        }
    }

    return { theme, toggleTheme };
}
