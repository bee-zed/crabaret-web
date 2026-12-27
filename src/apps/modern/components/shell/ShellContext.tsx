import React, { type FC, type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/** One step of the breadcrumb trail in the top bar. The last crumb is the current screen and has no link. */
export interface Crumb {
    label: string
    to?: string
}

interface ShellState {
    /** The breadcrumbs a page has set, or undefined when the shell should work them out from the route. */
    crumbs?: Crumb[]
    setCrumbs: (crumbs?: Crumb[]) => void
    /** True when the page starts with full-bleed artwork, so the top bar floats over it. */
    hasHero: boolean
    setHasHero: (hasHero: boolean) => void
    /** The person folded the sidebar to its icon rail (wide windows only). Remembered on this device. */
    isFolded: boolean
    toggleFolded: () => void
    /** The modal navigation drawer (narrow windows) is open. */
    isDrawerOpen: boolean
    setDrawerOpen: (open: boolean) => void
}

const FOLDED_KEY = 'ui-sidebar-folded';

const ShellContext = createContext<ShellState>({
    setCrumbs: () => { /* no-op */ },
    hasHero: false,
    setHasHero: () => { /* no-op */ },
    isFolded: false,
    toggleFolded: () => { /* no-op */ },
    isDrawerOpen: false,
    setDrawerOpen: () => { /* no-op */ }
});

export const useShell = () => useContext(ShellContext);

export const ShellProvider: FC<PropsWithChildren> = ({ children }) => {
    const [ crumbs, setCrumbs ] = useState<Crumb[]>();
    const [ hasHero, setHasHero ] = useState(false);
    const [ isDrawerOpen, setDrawerOpen ] = useState(false);
    const [ isFolded, setFolded ] = useState(() => {
        try {
            return localStorage.getItem(FOLDED_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const toggleFolded = useCallback(() => {
        setFolded(folded => {
            try {
                localStorage.setItem(FOLDED_KEY, String(!folded));
            } catch {
                // Storage can be unavailable (private mode); the choice then lasts for this visit
            }
            return !folded;
        });
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle('ui-sidebar-folded', isFolded);
    }, [ isFolded ]);

    const value = useMemo(() => ({
        crumbs,
        setCrumbs,
        hasHero,
        setHasHero,
        isFolded,
        toggleFolded,
        isDrawerOpen,
        setDrawerOpen
    }), [ crumbs, hasHero, isFolded, toggleFolded, isDrawerOpen ]);

    return (
        <ShellContext.Provider value={value}>
            {children}
        </ShellContext.Provider>
    );
};

/**
 * Sets the breadcrumbs for the current page while it is shown.
 * Pass the crumbs memoised (or as primitives in deps) so the trail is not reset on every render.
 */
export const usePageCrumbs = (crumbs?: Crumb[]) => {
    const { setCrumbs } = useShell();
    const key = crumbs?.map(c => `${c.label}|${c.to ?? ''}`).join('>');

    useEffect(() => {
        if (crumbs) setCrumbs(crumbs);
        return () => setCrumbs(undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ key, setCrumbs ]);
};

/** Marks the current page as starting with full-bleed artwork (the top bar then floats over it). */
export const usePageHero = (enabled = true) => {
    const { setHasHero } = useShell();

    useEffect(() => {
        setHasHero(enabled);
        return () => setHasHero(false);
    }, [ enabled, setHasHero ]);
};
