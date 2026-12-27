import ChevronRight from '@mui/icons-material/ChevronRight';
import React, { type FC } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { useSidebarMode } from 'apps/modern/components/shell/useSidebarMode';
import { getSectionUrl, useEditedUser, useSettingsGroups } from 'apps/modern/features/settings/useSettingsGroups';
import Page from 'components/Page';
import globalize from 'lib/globalize';

const FIRST_SECTION = '/mypreferencesdisplay';

/**
 * The start of Settings. Where the sidebar is always shown it already lists the sections, so this goes straight to the
 * first one; on narrow windows this list is the way in.
 */
const Settings: FC = () => {
    const sidebarMode = useSidebarMode();
    const groups = useSettingsGroups();
    const editedUser = useEditedUser();

    if (sidebarMode !== 'drawer') {
        return <Navigate replace to={getSectionUrl(FIRST_SECTION, editedUser?.id)} />;
    }

    return (
        <Page
            id='settingsPage'
            className='mainAnimatedPage libraryPage noSecondaryNavPage uiSettingsList'
            title={globalize.translate('Settings')}
        >
            {groups.map(({ id, label, help, items }) => {
                const isOther = id === 'mine' && editedUser;
                return (
                    <section key={id} className='uiSettingsList-group' aria-labelledby={`settings-list-${id}`}>
                        <h2 id={`settings-list-${id}`}>
                            {isOther ? globalize.translate('SettingsOfUser', editedUser.name) : globalize.translate(label)}
                        </h2>
                        <p>{globalize.translate(isOther ? 'SettingsOfUserHelp' : help)}</p>
                        <ul>
                            {items.map(({ path, label: itemLabel, Icon }) => (
                                <li key={path}>
                                    <Link to={getSectionUrl(path, editedUser?.id)}>
                                        <Icon fontSize='small' aria-hidden='true' />
                                        <span>{globalize.translate(itemLabel)}</span>
                                        <ChevronRight fontSize='small' aria-hidden='true' />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                );
            })}
        </Page>
    );
};

export default Settings;
