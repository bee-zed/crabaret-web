import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { useEffect, useRef, useSyncExternalStore } from 'react';

import { addSelectableList, getSelection, subscribeSelection } from './store';

export const useSelection = () => useSyncExternalStore(subscribeSelection, getSelection);

/** Makes a list's items part of "select all" while it is on the screen. */
export const useSelectableList = (items: BaseItemDto[] | undefined) => {
    const present = useRef(items);
    present.current = items;
    useEffect(() => addSelectableList(() => present.current ?? []), []);
};
