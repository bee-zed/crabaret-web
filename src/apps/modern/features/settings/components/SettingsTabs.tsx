import classNames from 'classnames';
import React, { type FC } from 'react';
import { Link, useLocation } from 'react-router-dom';

import AppTabs from 'apps/dashboard/components/AppTabs';
import globalize from 'lib/globalize';

import { findSettingsSection } from '../settingsNav';
import { useSettingsGroups } from '../useSettingsGroups';

/** The screens of one settings section as a row of tabs, or the tabs that a plugin's page asks for. */
const SettingsTabs: FC = () => {
    const { pathname } = useLocation();
    const openPath = findSettingsSection(pathname)?.item.path;
    const tabs = useSettingsGroups().flatMap(({ items }) => items).find(({ path }) => path === openPath)?.tabs;
    // Screens deeper than the tabs (such as a tuner's details) keep to the breadcrumbs
    const isTabScreen = tabs?.some(({ path }) => path === pathname);

    return (
        <div className='uiSettingsTabs'>
            {tabs && isTabScreen && (
                <nav className='uiTabRow' aria-label={globalize.translate('SettingsSections')}>
                    {tabs.map(({ path, label }) => (
                        <Link
                            key={path}
                            to={path}
                            className={classNames('uiTabRow-tab', { 'uiTabRow-tab-selected': path === pathname })}
                            aria-current={path === pathname ? 'page' : undefined}
                        >
                            {globalize.translate(label)}
                        </Link>
                    ))}
                </nav>
            )}
            <AppTabs isDrawerOpen={false} />
        </div>
    );
};

export default SettingsTabs;
