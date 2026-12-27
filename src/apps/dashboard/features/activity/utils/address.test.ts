import { describe, expect, it } from 'vitest';

import { type ActivityAddress, DEFAULT_SORTING, readActivityAddress, writeActivityAddress } from './address';

const params = (text: string) => new URLSearchParams(text);

describe('the activity table in the address', () => {
    it('comes back as it was written, keeping what else is there', () => {
        const state: ActivityAddress = {
            sorting: [ { id: 'Name', desc: false }, { id: 'Date', desc: true } ],
            filters: [
                { id: 'Severity', value: 'Warning' },
                { id: 'Name', value: 'a & b' },
                { id: 'Date', value: [ new Date('2026-01-02T03:04:00.000Z'), undefined ] }
            ],
            pageIndex: 2
        };
        const written = writeActivityAddress(params('useractivity=true'), state);
        expect(written.get('useractivity')).toBe('true');
        expect(written.get('page')).toBe('3');
        expect(readActivityAddress(written)).toEqual(state);
    });

    it('leaves the defaults out, and can say that nothing is sorted', () => {
        expect(writeActivityAddress(params(''), { sorting: DEFAULT_SORTING, filters: [], pageIndex: 0 }).toString()).toBe('');
        expect(writeActivityAddress(params(''), { sorting: [], filters: [], pageIndex: 0 }).toString()).toBe('sort=none');
        expect(readActivityAddress(params('sort=none')).sorting).toEqual([]);
    });

    it('takes nonsense for the default', () => {
        const read = readActivityAddress(params('sort=Colour.asc&level=Loud&from=yesterday&page=-1&colour=red'));
        expect(read).toEqual({ sorting: DEFAULT_SORTING, filters: [], pageIndex: 0 });
        expect(readActivityAddress(params('sort=Name.up')).sorting).toEqual(DEFAULT_SORTING);
        expect(readActivityAddress(params('sort=Name.asc,Name.desc')).sorting).toEqual(DEFAULT_SORTING);
    });
});
