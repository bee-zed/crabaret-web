import React, { StrictMode, useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import AppBody from 'components/AppBody';
import CustomCss from 'components/CustomCss';
import { PUBLIC_PATHS } from 'components/router/appRouter';
import ThemeCss from 'components/ThemeCss';
import { useApi } from 'hooks/useApi';

import { ShellProvider } from './components/shell/ShellContext';
import Sidebar from './components/shell/Sidebar';
import TopBar from './components/shell/TopBar';
import { useSidebarMode } from './components/shell/useSidebarMode';
import LibraryToolbar from './features/libraries/components/LibraryToolbar';
import NoteHost from './components/marking/NoteHost';
import SelectionBar from './components/selection/SelectionBar';
import { LibraryProvider } from './features/libraries/hooks/useLibrary';
import { isLibraryPath } from './features/libraries/utils/path';
import SettingsTabs from './features/settings/components/SettingsTabs';
import { rememberPlace } from './features/settings/lastPlace';
import { isServerSettingsPath, isSettingsPath } from './features/settings/settingsNav';

import '@fontsource-variable/inter/index.css';
import './styles/tokens.scss';
import './styles/shell.scss';
import './styles/legacy.scss';
import './styles/settings.scss';
import './AppOverrides.scss';

/** Screens that fill the window themselves: the player and the play queue. */
const FULLSCREEN_PATHS = [ '/video', '/queue' ];

/** What sits under the top bar: a library's toolbar, or the tabs of a settings section. */
const getSecondaryRow = (pathname: string) => {
    if (isLibraryPath(pathname)) return <LibraryToolbar />;
    if (isSettingsPath(pathname)) return <SettingsTabs />;
};

/** The custom CSS stays off on the server's settings, so that CSS that breaks the app can still be removed there. */
const UserCustomCss = () => {
    const { pathname } = useLocation();
    return isServerSettingsPath(pathname) ? null : <CustomCss />;
};

const Shell = () => {
    const { user } = useApi();
    const location = useLocation();
    const sidebarMode = useSidebarMode();
    const contentRef = useRef<HTMLDivElement>(null);

    // Signed out there is no shell at all (house rule R54); the player fills the window
    const hasChrome = Boolean(user)
        && !PUBLIC_PATHS.includes(location.pathname)
        && !FULLSCREEN_PATHS.includes(location.pathname);

    useEffect(() => {
        document.documentElement.classList.add('modernShell');
        return () => document.documentElement.classList.remove('modernShell', 'ui-noChrome', 'ui-settings');
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle('ui-noChrome', !hasChrome);
    }, [ hasChrome ]);

    useEffect(() => {
        document.documentElement.classList.toggle('ui-settings', hasChrome && isSettingsPath(location.pathname));
        if (hasChrome) rememberPlace(location.pathname, location.search);
    }, [ hasChrome, location.pathname, location.search ]);

    // Each new screen rises in; the animation restarts without remounting the page
    useLayoutEffect(() => {
        const el = contentRef.current;
        if (!el) return;
        el.classList.remove('uiRouteEnter');
        // Reading the size restarts the animation
        el.getBoundingClientRect();
        el.classList.add('uiRouteEnter');
    }, [ location.pathname, location.search ]);

    return (
        <div className='uiShell'>
            <StrictMode>
                {hasChrome && <Sidebar mode={sidebarMode} />}
                {hasChrome && (
                    <TopBar
                        sidebarMode={sidebarMode}
                        secondaryRow={getSecondaryRow(location.pathname)}
                    />
                )}
            </StrictMode>

            {hasChrome && <div className='uiTopBar-offset' aria-hidden='true' />}

            <main className='uiShell-main'>
                <AppBody>
                    <div ref={contentRef} className='uiShell-content'>
                        <Outlet />
                    </div>
                </AppBody>
            </main>
        </div>
    );
};

export const Component = () => (
    <LibraryProvider>
        <ShellProvider>
            <Shell />
        </ShellProvider>
        <NoteHost />
        <SelectionBar />
        <ThemeCss />
        <UserCustomCss />
    </LibraryProvider>
);
