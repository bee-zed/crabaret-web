import Tooltip from '@mui/material/Tooltip';
import classNames from 'classnames';
import React, { type FC, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface NavItemProps {
    to: string
    label: string
    icon: ReactNode
    selected?: boolean
    isRail: boolean
    external?: boolean
    /** The full name for the rail's tooltip when `label` is a shortened one */
    title?: string
}

/** One destination in the sidebar. */
const NavItem: FC<NavItemProps> = ({ to, label, icon, selected = false, isRail, external = false, title }) => {
    const className = classNames('uiNavItem', { 'uiNavItem-selected': selected });
    const content = (
        <>
            <span className='uiNavItem-icon' aria-hidden='true'>{icon}</span>
            <span className='uiNavItem-label'>{label}</span>
        </>
    );

    const link = external ? (
        <a className={className} href={to} target='_blank' rel='noopener noreferrer'>{content}</a>
    ) : (
        <Link className={className} to={to} aria-current={selected ? 'page' : undefined}>{content}</Link>
    );

    // In the rail the label is cut short; the tooltip gives the full name
    return isRail ? (
        <Tooltip title={title ?? label} placement='right'>{link}</Tooltip>
    ) : link;
};

export default NavItem;
