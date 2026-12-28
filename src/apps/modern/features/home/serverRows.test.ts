import { describe, expect, it } from 'vitest';

import { readRows } from './serverRows';

const row = (more: unknown = null) => ({
    Id: 'genre-comedy', Kind: 'Genre', Title: 'More Comedy', Subject: 'Comedy', Items: [ { Id: 'a' } ], More: more
});

describe('readRows', () => {
    it('reads a row', () => {
        expect(readRows({ Rows: [ row({ Genres: 'Comedy' }) ] })).toEqual([
            { id: 'genre-comedy', kind: 'Genre', title: 'More Comedy', items: [ { Id: 'a' } ], more: { Genres: 'Comedy' } }
        ]);
    });

    it.each([ undefined, null, '', '<!doctype html>', 5, [], {}, { Rows: null }, { Rows: {} }, { Rows: 'x' } ])(
        'gives no rows for %j', answer => {
            expect(readRows(answer)).toEqual([]);
        });

    it('leaves out rows that cannot be drawn', () => {
        const rows = [ null, 7, {}, { ...row(), Id: 3 }, { ...row(), Title: null }, { ...row(), Items: null },
            { ...row(), Items: [] }, { ...row(), Items: [ null, {} ] } ];
        expect(readRows({ Rows: rows })).toEqual([]);
    });

    it.each([ null, undefined, 'x', [], {}, { Years: 1990 } ])('gives no list to link to for %j', more => {
        expect(readRows({ Rows: [ row(more) ] })[0].more).toBeNull();
    });
});
