import { lazy } from 'react';

export const PREPARED_PATH = '/dashboard/prepared';

/** Screens made for a server that keeps its own settings. They take the place of the Jellyfin screens at the same address. */
const OWN_PAGES = new Map([
    [ '/dashboard/settings', lazy(() => import('./pages/GeneralPage')) ],
    [ '/dashboard/users', lazy(() => import('./pages/UsersPage')) ],
    [ '/dashboard/libraries', lazy(() => import('./pages/FoldersPage')) ],
    [ PREPARED_PATH, lazy(() => import('./pages/PreparedPage')) ]
]);

/** The Jellyfin screens that also do something on such a server. The others would only show settings without effect. */
const SHARED_PATHS = [ '/dashboard', '/dashboard/devices', '/dashboard/activity', '/metadata' ];

export const getOwnPage = (pathname: string) => OWN_PAGES.get(pathname.replace(/\/$/, ''));

export const worksOnOwnServer = (pathname: string) => (
    !!getOwnPage(pathname) || SHARED_PATHS.includes(pathname.replace(/\/$/, ''))
);
