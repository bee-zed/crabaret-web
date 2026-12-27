import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import Icon from '@mui/material/Icon';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useConfigurationPages } from 'apps/dashboard/features/plugins/api/useConfigurationPages';
import NavItem from 'apps/modern/components/shell/NavItem';
import globalize from 'lib/globalize';
import Dashboard from 'utils/dashboard';

import { getLastPlace } from '../lastPlace';
import { findSettingsSection, PLUGIN_PAGE_PATH, type SettingsGroup } from '../settingsNav';
import { getSectionUrl, useEditedUser, useSettingsGroups } from '../useSettingsGroups';

/**
 * The pages that plugins add to the menu themselves. They are listed with the server's sections.
 * Matched by address, since a plugin's page is told apart only by its name in the query.
 */
const usePluginPages = (isAdmin: boolean) => {
    const location = useLocation();
    const { data: pages, error } = useConfigurationPages({ enableInMainMenu: true }, isAdmin);
    const openPage = location.pathname === PLUGIN_PAGE_PATH ? new URLSearchParams(location.search).get('name') : null;

    useEffect(() => {
        if (error) console.error('[SettingsNavigation] unable to fetch plugin config pages', error);
    }, [ error ]);

    return (pages ?? []).map(({ Name = '', DisplayName, MenuIcon }) => ({
        to: `/${Dashboard.getPluginUrl(Name)}`,
        label: DisplayName || Name,
        icon: MenuIcon ?? 'folder',
        isOpen: !!openPage && openPage === String(Name)
    }));
};

interface SettingsNavigationProps {
    isRail: boolean
}

/**
 * The navigation while in Settings. It takes the place of the main one, with a clear way back,
 * and says for each group who its settings affect.
 */
const SettingsNavigation: FC<SettingsNavigationProps> = ({ isRail }) => {
    const { pathname, search } = useLocation();
    const scrollRef = useRef<HTMLDivElement>(null);
    const groups = useSettingsGroups();
    const editedUser = useEditedUser();
    const pluginPages = usePluginPages(groups.length > 1);
    const selectedPath = pluginPages.some(({ isOpen }) => isOpen) ? undefined : findSettingsSection(pathname)?.item.path;
    // Fixed when Settings opens, as moving between sections does not change it
    const [ backTo ] = useState(getLastPlace);
    const backLabel = globalize.translate('BackToApp');

    // The list is longer than most windows: keep the open section in view
    useEffect(() => {
        scrollRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
    }, [ groups, isRail, pathname, search ]);

    const getHeading = (group: SettingsGroup) => {
        const isOther = group.id === 'mine' && editedUser;
        return {
            label: isOther ? globalize.translate('SettingsOfUser', editedUser.name) : globalize.translate(group.label),
            help: globalize.translate(isOther ? 'SettingsOfUserHelp' : group.help)
        };
    };

    const backLink = (
        <Link to={backTo} className='uiSidebar-brand uiSidebar-back' aria-label={backLabel}>
            <span className='uiSidebar-backIcon'><ArrowBackRounded fontSize='small' /></span>
            <span className='uiSidebar-brandName'>{backLabel}</span>
        </Link>
    );

    return (
        <>
            {isRail ? <Tooltip title={backLabel} placement='right'>{backLink}</Tooltip> : backLink}

            <div ref={scrollRef} className='uiSidebar-scroll'>
                {groups.map(group => {
                    const { label, help } = getHeading(group);
                    return (
                        <div
                            key={group.id}
                            className='uiNavGroup uiNavGroup-nested'
                            role='group'
                            aria-labelledby={`ui-settings-${group.id}`}
                        >
                            <div className='uiNavGroup-heading' id={`ui-settings-${group.id}`}>
                                {label}
                                <span className='uiNavGroup-help'>{help}</span>
                            </div>
                            <div className='uiNavGroup-items'>
                                {group.items.map(({ path, label: itemLabel, shortLabel, Icon: ItemIcon }) => (
                                    <NavItem
                                        key={path}
                                        to={getSectionUrl(path, editedUser?.id)}
                                        label={globalize.translate(isRail && shortLabel ? shortLabel : itemLabel)}
                                        title={globalize.translate(itemLabel)}
                                        icon={<ItemIcon fontSize='small' />}
                                        selected={path === selectedPath}
                                        isRail={isRail}
                                    />
                                ))}
                                {group.id === 'server' && pluginPages.map(({ to, label: pageLabel, icon, isOpen }) => (
                                    <NavItem
                                        key={to}
                                        to={to}
                                        label={pageLabel}
                                        icon={<Icon fontSize='small'>{icon}</Icon>}
                                        selected={isOpen}
                                        isRail={isRail}
                                    />
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );
};

export default SettingsNavigation;
