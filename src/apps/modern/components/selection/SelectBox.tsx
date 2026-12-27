import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import React, { type FC } from 'react';

import globalize from 'lib/globalize';

import { startSelection, toggleSelected } from './store';
import { useSelection } from './useSelection';

import './selection.scss';

/** The checkbox on an item: seen with the pointer or focus on the item, and all the while selecting. */
const SelectBox: FC<{ item: BaseItemDto }> = ({ item }) => {
    const { active, selected } = useSelection();

    return (
        <label className='uiSelectBox'>
            <input
                type='checkbox'
                checked={selected.has(item.Id!)}
                aria-label={`${globalize.translate('Select')} ${item.Name ?? ''}`}
                onClick={e => e.stopPropagation()}
                onChange={() => (active ? toggleSelected(item) : startSelection(item))}
            />
        </label>
    );
};

export default SelectBox;
