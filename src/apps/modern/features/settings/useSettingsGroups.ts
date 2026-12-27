import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import layoutManager from 'components/layoutManager';
import { useApi } from 'hooks/useApi';
import { useQuickConnectEnabled } from 'hooks/useQuickConnect';
import { useUser } from 'hooks/api/useUser';
import browser from 'scripts/browser';
import keyboardNavigation from 'scripts/keyboardNavigation';

import { PREPARED_PATH, worksOnOwnServer } from '../serverSettings/ownPages';
import { useServerSettings } from '../serverSettings/useServerSettings';
import { CONTROLS_PATH, isServerSettingsPath, QUICK_CONNECT_PATH, SETTINGS_GROUPS } from './settingsNav';

const hasControls = () => !browser.mobile && (keyboardNavigation.canEnableGamepad() || layoutManager.tv);

/**
 * The other person whose settings an administrator is editing (from `?userId=`), if any.
 * Undefined means the signed-in person is looking at their own settings.
 */
export const useEditedUser = () => {
    const { user } = useApi();
    const location = useLocation();
    const userId = isServerSettingsPath(location.pathname) ? null : new URLSearchParams(location.search).get('userId');
    const isOther = !!userId && !!user?.Id && userId !== user.Id;
    const { data } = useUser({ userId: isOther ? userId : undefined });

    return isOther ? { id: userId, name: data?.Id === userId ? data.Name ?? '' : '' } : undefined;
};

/** The groups and sections of Settings that the signed-in person can use on this device. */
export const useSettingsGroups = () => {
    const { user } = useApi();
    const { data: isQuickConnectEnabled } = useQuickConnectEnabled();
    const { data: ownSettings, isPending } = useServerSettings();
    // Until the server has answered, only what every server has is listed
    const isOwnServer = isPending || !!ownSettings;
    const isAdmin = !!user?.Policy?.IsAdministrator;

    return useMemo(() => (
        SETTINGS_GROUPS
            .filter(group => isAdmin || !group.isAdminOnly)
            .map(group => ({
                ...group,
                items: group.items.filter(({ path }) => {
                    if (path === PREPARED_PATH) return !!ownSettings;
                    if (group.isAdminOnly && isOwnServer) return worksOnOwnServer(path);
                    if (path === CONTROLS_PATH) return hasControls();
                    if (path === QUICK_CONNECT_PATH) return !!isQuickConnectEnabled;
                    return true;
                }).map(item => (isOwnServer && group.isAdminOnly ? { ...item, tabs: undefined } : item))
            }))
    ), [ isAdmin, isOwnServer, isQuickConnectEnabled, ownSettings ]);
};

/** The address of a section, keeping the person being edited on the personal ones. */
export const getSectionUrl = (path: string, editedUserId?: string) => (
    editedUserId && !isServerSettingsPath(path) ? `${path}?userId=${editedUserId}` : path
);
