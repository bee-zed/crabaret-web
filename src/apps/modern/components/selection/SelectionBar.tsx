import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import RemoveDoneRounded from '@mui/icons-material/RemoveDoneRounded';
import SelectAllRounded from '@mui/icons-material/SelectAllRounded';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { markWatched } from 'apps/modern/components/marking/mark';
import globalize from 'lib/globalize';

import { endSelection, keepSelected, selectAll } from './store';
import { useSelection } from './useSelection';

import './selection.scss';

/** What can be done with the selected items, at the foot of the screen. */
const SelectionBar: FC = () => {
    const { active, selected } = useSelection();
    const [ busy, setBusy ] = useState(false);
    const { pathname, search } = useLocation();

    // Selecting belongs to the screen it began on
    useEffect(() => endSelection, [ pathname, search ]);

    useEffect(() => {
        document.documentElement.classList.toggle('ui-selecting', active);
        if (!active) return;
        const onKeyDown = (e: KeyboardEvent) => {
            // An open menu or dialog is closed first
            const isOpen = [ ...document.querySelectorAll('[role="dialog"], [role="menu"], .dialog.opened') ]
                .some(el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible');
            if (e.key !== 'Escape' || isOpen) return;
            e.preventDefault();
            e.stopPropagation();
            endSelection();
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [ active ]);

    if (!active) return null;

    const mark = (played: boolean) => {
        setBusy(true);
        markWatched([ ...selected.values() ], played)
            .then(failed => (failed.length ? keepSelected(failed) : endSelection()))
            .catch(err => console.error('[SelectionBar] marking failed', err))
            .finally(() => setBusy(false));
    };

    const button = (label: string, icon: React.ReactNode, onClick: (e: React.MouseEvent<HTMLButtonElement>) => void, disabled = false) => (
        <Tooltip title={label}>
            <button
                type='button'
                className='uiActionButton uiActionButton-icon'
                aria-label={label}
                aria-disabled={disabled}
                onClick={e => {
                    if (!disabled) onClick(e);
                }}
            >
                {icon}
            </button>
        </Tooltip>
    );

    const none = selected.size === 0;

    return (
        <div className='uiSelectionBar' role='toolbar' aria-label={globalize.translate('Select')}>
            {button(globalize.translate('ButtonClose'), <CloseRounded />, endSelection)}
            <span className='uiSelectionBar-count' aria-live='polite'>{globalize.translate('ValueSelected', selected.size)}</span>
            {button(globalize.translate('MarkWatched'), <CheckCircleOutlineRounded />, () => mark(true), none || busy)}
            {button(globalize.translate('MarkNotWatched'), <RemoveDoneRounded />, () => mark(false), none || busy)}
            {button(globalize.translate('SelectAll'), <SelectAllRounded />, selectAll)}
            {button(globalize.translate('ButtonMore'), <MoreHorizRounded />, e => {
                const anchor = e.currentTarget;
                import('components/multiSelect/multiSelect')
                    .then(({ showMenuForItems }) => showMenuForItems([ ...selected.keys() ], anchor, endSelection))
                    .catch(err => console.error('[SelectionBar] menu failed', err));
            }, none)}
        </div>
    );
};

export default SelectionBar;
