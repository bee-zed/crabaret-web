import { describe, expect, it } from 'vitest';

import strings from 'strings/en-us.json';

import { getKindName, LIBRARY_KINDS } from './libraryKinds';

const translate = (key: string) => (strings as Record<string, string>)[key] ?? `missing ${key}`;

describe('getKindName', () => {
    it('names the five kinds', () => {
        expect(LIBRARY_KINDS.map(kind => [ kind, getKindName(kind, translate) ])).toEqual([
            [ 'movies', 'Movies' ],
            [ 'tvshows', 'Shows' ],
            [ 'homevideos', 'Home videos' ],
            [ 'musicvideos', 'Music videos' ],
            [ 'mixed', 'Mixed movies and shows' ]
        ]);
    });

    it('shows a kind it does not know as it is, never as shows', () => {
        expect(getKindName('books', translate)).toBe('books');
        expect(getKindName('constructor', translate)).toBe('constructor');
        expect(getKindName('', translate)).toBe('');
    });
});
