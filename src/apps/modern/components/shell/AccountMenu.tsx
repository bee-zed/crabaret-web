import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import AppSettingsAlt from '@mui/icons-material/AppSettingsAlt';
import Close from '@mui/icons-material/Close';
import Download from '@mui/icons-material/Download';
import Logout from '@mui/icons-material/Logout';
import Person from '@mui/icons-material/Person';
import PhonelinkLock from '@mui/icons-material/PhonelinkLock';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import StorageOutlined from '@mui/icons-material/StorageOutlined';
import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { appHost } from 'components/apphost';
import { AppFeature } from 'constants/appFeature';
import { useUser } from 'hooks/api/useUser';
import { useApi } from 'hooks/useApi';
import { useQuickConnectEnabled } from 'hooks/useQuickConnect';
import { useUserTheme } from 'hooks/useUserTheme';
import globalize from 'lib/globalize';
import { currentSettings as userSettings } from 'scripts/settings/userSettings';
import { SYSTEM_THEME_ID } from 'scripts/themeManager';
import shell from 'scripts/shell';
import Dashboard from 'utils/dashboard';

const MENU_ID = 'ui-account-menu';

const APPEARANCES = [
    { id: SYSTEM_THEME_ID, label: 'ThemeSystem' },
    { id: 'light', label: 'ThemeLight' },
    { id: 'dark', label: 'ThemeDark' }
];

/** The person's picture, or a neutral person icon on a soft tint (house rule R6). */
export const AccountAvatar: FC<{ size?: number }> = ({ size = 34 }) => {
    const { api, user } = useApi();
    // Follows a new or removed picture at once
    const { data: savedUser } = useUser({});
    const shownUser = savedUser ?? user;
    // The address that did not load. A new picture has a new address, so it gets its own try.
    const [ failedUrl, setFailedUrl ] = useState<string>();
    const imageUrl = api && shownUser?.PrimaryImageTag ? getImageApi(api).getUserImageUrl(shownUser, { maxWidth: size * 2 }) : undefined;

    return (
        <span className='uiAvatar' style={{ width: size, height: size }}>
            {imageUrl && imageUrl !== failedUrl ? (
                <img src={imageUrl} alt='' onError={() => setFailedUrl(imageUrl)} />
            ) : (
                <Person fontSize='small' />
            )}
        </span>
    );
};

/** Appearance: System, Light or Dark, as one segmented switch (house rules R5 and R43). */
const AppearanceSwitch: FC = () => {
    const { theme } = useUserTheme();

    return (
        <div className='uiAppearance'>
            <div className='uiAppearance-label' id='ui-appearance-label'>{globalize.translate('LabelAppearance')}</div>
            <div className='uiSegmented' role='radiogroup' aria-labelledby='ui-appearance-label'>
                {APPEARANCES.map(option => (
                    <button
                        key={option.id}
                        type='button'
                        role='radio'
                        aria-checked={theme === option.id}
                        className='uiSegmented-option'
                        onClick={() => userSettings.theme(option.id)}
                    >
                        {globalize.translate(option.label)}
                    </button>
                ))}
            </div>
        </div>
    );
};

/** The one account button at the trailing edge of the top bar, and its menu. */
const AccountMenu: FC = () => {
    const { user } = useApi();
    // Follows a changed name at once
    const { data: savedUser } = useUser({});
    const { data: isQuickConnectEnabled } = useQuickConnectEnabled();
    const [ anchorEl, setAnchorEl ] = useState<HTMLElement | null>(null);
    const close = useCallback(() => setAnchorEl(null), []);

    const run = (action: () => void) => () => {
        action();
        close();
    };

    return (
        <>
            <Tooltip title={globalize.translate('UserMenu')}>
                <IconButton
                    className='uiTopBar-iconButton uiTopBar-account'
                    aria-label={globalize.translate('UserMenu')}
                    aria-controls={anchorEl ? MENU_ID : undefined}
                    aria-haspopup='true'
                    aria-expanded={anchorEl ? 'true' : undefined}
                    onClick={e => setAnchorEl(e.currentTarget)}
                >
                    <AccountAvatar />
                </IconButton>
            </Tooltip>

            <Menu
                id={MENU_ID}
                anchorEl={anchorEl}
                open={!!anchorEl}
                onClose={close}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                slotProps={{ paper: { className: 'uiAccountMenu' } }}
            >
                <div className='uiAccountMenu-header'>
                    <AccountAvatar size={44} />
                    <div>
                        <div className='uiAccountMenu-name'>{savedUser?.Name ?? user?.Name}</div>
                        {user?.Policy?.IsAdministrator && (
                            <div className='uiAccountMenu-role'>{globalize.translate('Administrator')}</div>
                        )}
                    </div>
                </div>

                <MenuItem component={Link} to='/userprofile' onClick={close}>
                    <ListItemIcon><AccountCircleOutlined fontSize='small' /></ListItemIcon>
                    <ListItemText>{globalize.translate('HeaderMyAccount')}</ListItemText>
                </MenuItem>
                <MenuItem component={Link} to='/mypreferencesmenu' onClick={close}>
                    <ListItemIcon><SettingsOutlined fontSize='small' /></ListItemIcon>
                    <ListItemText>{globalize.translate('Settings')}</ListItemText>
                </MenuItem>

                <AppearanceSwitch />

                {appHost.supports(AppFeature.DownloadManagement) && (
                    <MenuItem onClick={run(() => shell.openDownloadManager())}>
                        <ListItemIcon><Download fontSize='small' /></ListItemIcon>
                        <ListItemText>{globalize.translate('DownloadManager')}</ListItemText>
                    </MenuItem>
                )}
                {appHost.supports(AppFeature.ClientSettings) && (
                    <MenuItem onClick={run(() => shell.openClientSettings())}>
                        <ListItemIcon><AppSettingsAlt fontSize='small' /></ListItemIcon>
                        <ListItemText>{globalize.translate('ClientSettings')}</ListItemText>
                    </MenuItem>
                )}

                <Divider />
                {isQuickConnectEnabled && (
                    <MenuItem component={Link} to='/quickconnect' onClick={close}>
                        <ListItemIcon><PhonelinkLock fontSize='small' /></ListItemIcon>
                        <ListItemText>{globalize.translate('QuickConnect')}</ListItemText>
                    </MenuItem>
                )}
                {appHost.supports(AppFeature.MultiServer) && (
                    <MenuItem onClick={run(() => Dashboard.selectServer())}>
                        <ListItemIcon><StorageOutlined fontSize='small' /></ListItemIcon>
                        <ListItemText>{globalize.translate('SelectServer')}</ListItemText>
                    </MenuItem>
                )}
                <MenuItem onClick={run(() => Dashboard.logout())}>
                    <ListItemIcon><Logout fontSize='small' /></ListItemIcon>
                    <ListItemText>{globalize.translate('ButtonSignOut')}</ListItemText>
                </MenuItem>
                {appHost.supports(AppFeature.ExitMenu) && (
                    <MenuItem onClick={run(() => appHost.exit())}>
                        <ListItemIcon><Close fontSize='small' /></ListItemIcon>
                        <ListItemText>{globalize.translate('ButtonExitApp')}</ListItemText>
                    </MenuItem>
                )}
            </Menu>
        </>
    );
};

export default AccountMenu;
