import Events from 'utils/events';
import { EventType } from 'constants/eventType';

import { getDefaultTheme, getThemes as getConfiguredThemes } from './settings/webSettings';

let currentThemeId;
let requestedThemeId;

/** The theme id that follows the device's light or dark setting. */
export const SYSTEM_THEME_ID = 'auto';

const darkSchemeQuery = typeof window !== 'undefined' && window.matchMedia ?
    window.matchMedia('(prefers-color-scheme: dark)') :
    null;

/** Resolves the System theme to Light or Dark for this device now; any other id is returned as is. */
export function resolveThemeId(id) {
    if (id !== SYSTEM_THEME_ID) return id;
    return darkSchemeQuery && !darkSchemeQuery.matches ? 'light' : 'dark';
}

/** Calls the listener whenever the device switches between light and dark. Returns the unsubscribe function. */
export function onSystemSchemeChange(listener) {
    if (!darkSchemeQuery?.addEventListener) return () => { /* not supported */ };
    darkSchemeQuery.addEventListener('change', listener);
    return () => darkSchemeQuery.removeEventListener('change', listener);
}

function getThemes() {
    return getConfiguredThemes();
}

function getThemeStylesheetInfo(id) {
    return getThemes().then(themes => {
        let theme;

        if (id) {
            theme = themes.find(currentTheme => {
                return currentTheme.id === id;
            });
        }

        if (!theme) {
            theme = getDefaultTheme();
        }

        return theme;
    });
}

function setTheme(requestedId) {
    requestedThemeId = requestedId;
    const id = resolveThemeId(requestedId);

    return new Promise(function (resolve) {
        if (currentThemeId && currentThemeId === id) {
            resolve();
            return;
        }

        getThemeStylesheetInfo(id).then(function (info) {
            if (currentThemeId && currentThemeId === info.id) {
                resolve();
                return;
            }

            currentThemeId = info.id;

            // set the theme attribute for mui
            document.documentElement.setAttribute('data-theme', info.id);

            // set the meta theme color
            document.getElementById('themeColor').content = info.color;

            Events.trigger(document, EventType.THEME_CHANGE, [ info.id ]);
        });
    });
}

// Follow the device live while the System theme is chosen
onSystemSchemeChange(() => {
    if (requestedThemeId === SYSTEM_THEME_ID) void setTheme(SYSTEM_THEME_ID);
});

export default {
    getThemes,
    setTheme
};
