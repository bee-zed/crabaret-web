import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Home from '@mui/icons-material/Home';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LinkIcon from '@mui/icons-material/Link';
import Drawer from '@mui/material/Drawer';
import classNames from 'classnames';
import React, { type FC, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

import SettingsNavigation from 'apps/modern/features/settings/components/SettingsNavigation';
import { isSettingsPath } from 'apps/modern/features/settings/settingsNav';
import { appRouter } from 'components/router/appRouter';
import { useUserViews } from 'hooks/api/useUserViews';
import { useApi } from 'hooks/useApi';
import { useWebConfig } from 'hooks/useWebConfig';
import globalize from 'lib/globalize';

import appIcon from 'assets/brand/icon-transparent.png';

import LibraryNavIcon from './LibraryNavIcon';
import NavItem from './NavItem';
import { useShell } from './ShellContext';
import type { SidebarMode } from './useSidebarMode';

interface SidebarProps {
    mode: SidebarMode
}

const MainNavigation: FC<{ isRail: boolean }> = ({ isRail }) => {
    const { user } = useApi();
    const location = useLocation();
    const { data: userViewsData } = useUserViews({ userId: user?.Id });
    const userViews = userViewsData?.Items || [];
    const webConfig = useWebConfig();

    const params = new URLSearchParams(location.search);
    const isHome = location.pathname === '/home' && params.get('tab') !== '1';
    const isFavorites = location.pathname === '/home' && params.get('tab') === '1';
    const topParentId = params.get('topParentId') ?? params.get('parentId');

    return (
        <>
            <Link to='/home' className='uiSidebar-brand' aria-label='Crabaret'>
                <img src={appIcon} alt='' className='uiSidebar-brandMark' />
                <span className='uiSidebar-brandName'>Crabaret</span>
            </Link>

            <div className='uiSidebar-scroll'>
                <div className='uiNavGroup'>
                    <NavItem
                        to='/home'
                        label={globalize.translate('Home')}
                        icon={isHome ? <Home fontSize='small' /> : <HomeOutlined fontSize='small' />}
                        selected={isHome}
                        isRail={isRail}
                    />
                    <NavItem
                        to='/home?tab=1'
                        label={globalize.translate('Favorites')}
                        icon={isFavorites ? <Favorite fontSize='small' /> : <FavoriteBorder fontSize='small' />}
                        selected={isFavorites}
                        isRail={isRail}
                    />
                </div>

                {userViews.length > 0 && (
                    <div className='uiNavGroup uiNavGroup-nested' aria-labelledby='ui-nav-libraries'>
                        <div className='uiNavGroup-heading' id='ui-nav-libraries'>
                            {globalize.translate('HeaderLibraries')}
                        </div>
                        <div className='uiNavGroup-items'>
                            {userViews.map(view => {
                                const selected = !!topParentId && topParentId === view.Id;
                                return (
                                    <NavItem
                                        key={view.Id}
                                        to={appRouter.getRouteUrl(view, { context: view.CollectionType }).substring(1)}
                                        label={view.Name ?? ''}
                                        icon={<LibraryNavIcon view={view} selected={selected} />}
                                        selected={selected}
                                        isRail={isRail}
                                    />
                                );
                            })}
                        </div>
                    </div>
                )}

                {!!webConfig.menuLinks?.length && (
                    <div className='uiNavGroup uiNavGroup-nested'>
                        <div className='uiNavGroup-items'>
                            {webConfig.menuLinks.map(menuLink => (
                                <NavItem
                                    key={`${menuLink.name}_${menuLink.url}`}
                                    to={menuLink.url}
                                    label={menuLink.name}
                                    icon={<LinkIcon fontSize='small' />}
                                    isRail={isRail}
                                    external
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

/** The navigation for where the person is: Settings has its own, which takes the place of the main one. */
const SidebarContent: FC<{ isRail: boolean }> = ({ isRail }) => {
    const { pathname } = useLocation();
    const isSettings = isSettingsPath(pathname);

    return (
        <div key={isSettings ? 'settings' : 'main'} className={classNames('uiSidebar-content', { 'uiSidebar-content-settings': isSettings })}>
            {isSettings ? <SettingsNavigation isRail={isRail} /> : <MainNavigation isRail={isRail} />}
        </div>
    );
};

/**
 * The app's navigation. Full from 1280 px (foldable to a rail), a rail from 1024 to 1280 px,
 * and a modal drawer that slides in over a scrim below 1024 px.
 */
const Sidebar: FC<SidebarProps> = ({ mode }) => {
    const { isDrawerOpen, setDrawerOpen } = useShell();
    const location = useLocation();

    // Close the drawer whenever the person goes somewhere
    useEffect(() => {
        setDrawerOpen(false);
    }, [ location.pathname, location.search, setDrawerOpen ]);

    if (mode === 'drawer') {
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        return (
            <Drawer
                anchor='left'
                open={isDrawerOpen}
                onClose={() => setDrawerOpen(false)}
                transitionDuration={reduceMotion ? 0 : { enter: 320, exit: 220 }}
                slotProps={{
                    paper: { className: 'uiSidebar uiSidebar-drawer', component: 'nav' } as object,
                    backdrop: { className: 'uiScrim' }
                }}
            >
                <SidebarContent isRail={false} />
            </Drawer>
        );
    }

    return (
        <nav
            className={classNames('uiSidebar', 'uiSidebar-docked', { 'uiSidebar-rail': mode === 'rail' })}
            aria-label={globalize.translate('HeaderNavigation')}
        >
            <SidebarContent isRail={mode === 'rail'} />
        </nav>
    );
};

export default Sidebar;
