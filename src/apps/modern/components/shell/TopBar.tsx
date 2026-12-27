import MenuRounded from '@mui/icons-material/MenuRounded';
import MenuOpenRounded from '@mui/icons-material/MenuOpenRounded';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import classNames from 'classnames';
import React, { type FC, type ReactNode, useLayoutEffect, useRef } from 'react';
import ResizeObserver from 'resize-observer-polyfill';
import { useLocation } from 'react-router-dom';

import RemotePlayButton from 'apps/modern/components/AppToolbar/RemotePlayButton';
import SyncPlayButton from 'apps/modern/components/AppToolbar/SyncPlayButton';
import { isServerSettingsPath, isSettingsPath } from 'apps/modern/features/settings/settingsNav';
import HelpButton from 'apps/dashboard/components/toolbar/HelpButton';
import globalize from 'lib/globalize';

import AccountMenu from './AccountMenu';
import Crumbs from './Crumbs';
import GlobalSearch from './GlobalSearch';
import { useShell } from './ShellContext';
import { useRouteCrumbs } from './useRouteCrumbs';
import type { SidebarMode } from './useSidebarMode';

interface TopBarProps {
    sidebarMode: SidebarMode
    /** A second row under the bar, such as a library's toolbar. */
    secondaryRow?: ReactNode
}

/**
 * The top bar: the fold or menu button at the far left (house rule R4), the breadcrumbs (R57),
 * the global search, then casting and SyncPlay, and the one account button at the trailing edge (R5).
 * It is glass once the page scrolls under it, and floats over the artwork at the top of a hero page.
 */
const TopBar: FC<TopBarProps> = ({ sidebarMode, secondaryRow }) => {
    const { hasHero, isFolded, toggleFolded, isDrawerOpen, setDrawerOpen } = useShell();
    const crumbs = useRouteCrumbs();
    const location = useLocation();
    const isSearchPage = location.pathname === '/search';
    const isScrolled = useScrollTrigger({ disableHysteresis: true, threshold: 8 });
    const isCompact = useMediaQuery('(max-width: 799px)', { noSsr: true });
    const isOverArt = hasHero && !isScrolled && !secondaryRow;
    const barRef = useRef<HTMLElement>(null);

    // Publish the bar's real height (it grows with a library toolbar) so content can start below it
    useLayoutEffect(() => {
        const el = barRef.current;
        if (!el) return;
        const update = () => document.documentElement.style.setProperty('--ui-topbar-total', `${Math.ceil(el.getBoundingClientRect().height)}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => {
            observer.disconnect();
            document.documentElement.style.removeProperty('--ui-topbar-total');
        };
    }, []);

    const isDrawer = sidebarMode === 'drawer';
    // The rail between 1024 and 1280 px cannot unfold, so the button is only for wide windows and the drawer
    const canFold = useMediaQuery('(min-width: 1280px)', { noSsr: true });
    const showNavButton = isDrawer || canFold;
    let navLabelKey = isFolded ? 'ExpandSidebar' : 'CollapseSidebar';
    if (isDrawer) navLabelKey = isDrawerOpen ? 'MenuClose' : 'MenuOpen';
    const navLabel = globalize.translate(navLabelKey);

    return (
        <header
            ref={barRef}
            className={classNames('uiTopBar', {
                'uiTopBar-glass': !isOverArt,
                'uiTopBar-overArt': isOverArt
            })}
        >
            <div className='uiTopBar-row'>
                {showNavButton && (
                    <Tooltip title={navLabel}>
                        <IconButton
                            className='uiTopBar-iconButton'
                            aria-label={navLabel}
                            aria-expanded={isDrawer ? isDrawerOpen : !isFolded}
                            onClick={() => (isDrawer ? setDrawerOpen(!isDrawerOpen) : toggleFolded())}
                        >
                            {isDrawer || isFolded ? <MenuRounded /> : <MenuOpenRounded />}
                        </IconButton>
                    </Tooltip>
                )}

                {!(isCompact && (isSearchPage || crumbs.length === 0)) && <Crumbs crumbs={crumbs} />}

                <div className='uiTopBar-spacer' />

                <GlobalSearch compact={isCompact} />

                <div className='uiTopBar-actions'>
                    {isServerSettingsPath(location.pathname) && <HelpButton />}
                    {/* Playing on other devices has no place in Settings on a phone, where the page name needs the room */}
                    {!(isCompact && isSettingsPath(location.pathname)) && (
                        <>
                            <SyncPlayButton />
                            <RemotePlayButton />
                        </>
                    )}
                    <AccountMenu />
                </div>
            </div>
            {secondaryRow}
        </header>
    );
};

export default TopBar;
