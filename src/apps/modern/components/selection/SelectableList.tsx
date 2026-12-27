import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import React, { type FC, type PropsWithChildren, useEffect, useRef } from 'react';

import { getSelection, startSelection, toggleSelected } from './store';
import { useSelectableList } from './useSelection';

/**
 * Around cards or rows that carry `data-id`: while selecting, a tap selects instead of opening. "Select" in an item's
 * menu starts here, and so does pressing and holding it on a touch screen.
 */
const SelectableList: FC<PropsWithChildren<{ items: BaseItemDto[] }>> = ({ items, children }) => {
    const root = useRef<HTMLDivElement>(null);
    const present = useRef(items);
    present.current = items;
    useSelectableList(items);

    useEffect(() => {
        const element = root.current;
        if (!element) return;
        const find = (target: EventTarget | null) => {
            const id = (target as HTMLElement | null)?.closest('[data-id]')?.getAttribute('data-id');
            return present.current.find(item => item.Id === id);
        };
        const stop = (e: Event) => {
            e.preventDefault();
            e.stopPropagation();
        };
        const onClick = (e: MouseEvent) => {
            if (!getSelection().active || (e.target as HTMLElement).closest('.uiSelectBox')) return;
            const item = find(e.target);
            if (!item) return;
            stop(e);
            toggleSelected(item);
        };
        const onHold = (e: Event) => {
            const target = e.target as HTMLElement;
            const item = find(target);
            // A held button still shows its tooltip
            if (!item || target.closest('button') || !window.matchMedia?.('(hover: none)').matches) return;
            stop(e);
            if (!getSelection().selected.has(item.Id!)) startSelection(item);
        };
        const onSelect = (e: Event) => {
            const item = find(e.target);
            if (!item) return;
            e.preventDefault();
            startSelection(item);
        };

        element.addEventListener('click', onClick, true);
        element.addEventListener('contextmenu', onHold, true);
        element.addEventListener('uiselect', onSelect);
        return () => {
            element.removeEventListener('click', onClick, true);
            element.removeEventListener('contextmenu', onHold, true);
            element.removeEventListener('uiselect', onSelect);
        };
    }, []);

    return <div ref={root} data-selectable=''>{children}</div>;
};

export default SelectableList;
