import { isSettingsPath } from './settingsNav';

const LAST_PLACE_KEY = 'ui-settings-return';
const DEFAULT_PLACE = '/home';

/** Remembers where the person was before Settings, so that "Back to Jellyfin" returns there. */
export const rememberPlace = (pathname: string, search: string) => {
    if (isSettingsPath(pathname)) return;
    try {
        sessionStorage.setItem(LAST_PLACE_KEY, pathname + search);
    } catch {
        // Storage can be unavailable (private mode); going back then leads home
    }
};

export const getLastPlace = () => {
    try {
        return sessionStorage.getItem(LAST_PLACE_KEY) ?? DEFAULT_PLACE;
    } catch {
        return DEFAULT_PLACE;
    }
};
