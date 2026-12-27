import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { findSettingsSection, isSettingsPath, SETTINGS_MENU_PATH } from 'apps/modern/features/settings/settingsNav';
import { getSectionUrl, useEditedUser } from 'apps/modern/features/settings/useSettingsGroups';
import { useUserViews } from 'hooks/api/useUserViews';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import { type Crumb, useShell } from './ShellContext';

/** Follows the document title, which pages still on the legacy view set when they load. */
const useDocumentTitle = () => {
    const [ title, setTitle ] = useState(document.title);

    useEffect(() => {
        const element = document.querySelector('title');
        if (!element) return;
        const observer = new MutationObserver(() => setTitle(document.title));
        observer.observe(element, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    }, []);

    return title;
};

/** Settings > who it affects > section, then the screen inside the section if there is one. */
const getSettingsCrumbs = (pathname: string, documentTitle: string, editedUser?: { id: string, name: string }): Crumb[] => {
    const settings = globalize.translate('Settings');
    const section = findSettingsSection(pathname);
    if (!section) return [{ label: settings }];

    const { group, item } = section;
    const groupLabel = editedUser && group.id === 'mine' ?
        globalize.translate('SettingsOfUser', editedUser.name) :
        globalize.translate(group.label);
    const itemLabel = globalize.translate(item.label);
    const isSectionScreen = pathname === item.path || item.tabs?.some(({ path }) => path === pathname);
    const crumbs: Crumb[] = [
        { label: settings, to: getSectionUrl(SETTINGS_MENU_PATH, editedUser?.id) },
        { label: groupLabel },
        { label: itemLabel, to: isSectionScreen ? undefined : item.path }
    ];

    if (!isSectionScreen && documentTitle && documentTitle !== 'Crabaret' && documentTitle !== itemLabel) {
        crumbs.push({ label: documentTitle });
    }

    return crumbs;
};

/**
 * The breadcrumb trail for the current screen (house rule R57): a section screen shows one crumb,
 * a screen inside a section shows the section as a link, then its own title.
 * Pages can set their own trail with usePageCrumbs; otherwise it comes from the route.
 */
export const useRouteCrumbs = (): Crumb[] => {
    const { crumbs } = useShell();
    const location = useLocation();
    const { user } = useApi();
    const { data: userViews } = useUserViews({ userId: user?.Id });
    const documentTitle = useDocumentTitle();
    const editedUser = useEditedUser();

    if (crumbs) return crumbs;

    const { pathname } = location;
    const params = new URLSearchParams(location.search);

    if (pathname === '/home') {
        return [{ label: globalize.translate(params.get('tab') === '1' ? 'Favorites' : 'Home') }];
    }

    if (pathname === '/search') return [{ label: globalize.translate('Search') }];

    if (isSettingsPath(pathname)) return getSettingsCrumbs(pathname, documentTitle, editedUser);

    const parentId = params.get('topParentId') ?? params.get('parentId');
    const view = parentId ? userViews?.Items?.find(v => v.Id === parentId) : undefined;
    if (view?.Name) return [{ label: view.Name }];

    // Legacy pages set the document title; the server name is the default title, which says nothing here
    const title = documentTitle && documentTitle !== 'Crabaret' ? documentTitle : '';
    return title ? [{ label: title }] : [];
};
