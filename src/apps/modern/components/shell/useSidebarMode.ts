import useMediaQuery from '@mui/material/useMediaQuery';

import { useShell } from './ShellContext';

export type SidebarMode = 'full' | 'rail' | 'drawer';

/** Widths where the navigation changes form (house rule R3). Kept in step with shell.scss. */
export const SIDEBAR_FULL_MIN_WIDTH = 1280;
export const SIDEBAR_RAIL_MIN_WIDTH = 1024;

/** How the sidebar is drawn at the current window width. */
export const useSidebarMode = (): SidebarMode => {
    const { isFolded } = useShell();
    const isWide = useMediaQuery(`(min-width: ${SIDEBAR_FULL_MIN_WIDTH}px)`, { noSsr: true });
    const isMedium = useMediaQuery(`(min-width: ${SIDEBAR_RAIL_MIN_WIDTH}px)`, { noSsr: true });

    if (isWide) return isFolded ? 'rail' : 'full';
    if (isMedium) return 'rail';
    return 'drawer';
};
