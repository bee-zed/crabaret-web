import { afterEach, describe, expect, it } from 'vitest';

import { addSelectableList, endSelection, getSelection, keepSelected, selectAll, startSelection, toggleSelected } from './store';

const ids = () => [ ...getSelection().selected.keys() ];

afterEach(endSelection);

describe('selecting', () => {
    it('begins with one item, and tapping adds and removes', () => {
        startSelection({ Id: 'a' });
        toggleSelected({ Id: 'b' });
        expect(ids()).toEqual([ 'a', 'b' ]);
        toggleSelected({ Id: 'a' });
        expect(ids()).toEqual([ 'b' ]);
        toggleSelected({ Id: 'b' });
        expect(getSelection().active).toBe(true);
    });

    it('selects all of the lists on the screen, each item once', () => {
        const remove = addSelectableList(() => [ { Id: 'a' }, { Id: 'b' } ]);
        startSelection({ Id: 'a' });
        selectAll();
        expect(ids()).toEqual([ 'a', 'b' ]);
        remove();
    });

    it('keeps only what failed, and ends', () => {
        startSelection({ Id: 'a' });
        toggleSelected({ Id: 'b' });
        keepSelected([ { Id: 'b' } ]);
        expect(ids()).toEqual([ 'b' ]);
        endSelection();
        expect(getSelection()).toMatchObject({ active: false });
        expect(ids()).toEqual([]);
    });
});
