import { describe, expect, it } from 'vitest';

import { chooseRows, readRows } from './serverRows';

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

const serverRow = (kind: string, ...ids: string[]) => ({
    id: kind, kind, title: kind, items: ids.map(Id => ({ Id })), more: null
});

describe('chooseRows', () => {
    it('leaves out the favourites, which Home shows itself', () => {
        const rows = [ serverRow('TopUnseen', 'a'), serverRow('Favourites', 'b') ];
        expect(chooseRows(rows).map(r => r.kind)).toEqual([ 'TopUnseen' ]);
    });

    it('leaves out a row whose every title is in the "Because you watched" rows', () => {
        const because = [ { items: [ { Id: 'a' }, { Id: 'b' } ] }, { items: [ { Id: 'c' } ] } ];
        const rows = [ serverRow('Genre', 'a', 'c'), serverRow('Recent', 'a', 'd') ];
        expect(chooseRows(rows, because).map(r => r.kind)).toEqual([ 'Recent' ]);
    });
});
