import { describe, expect, it } from 'vitest';

import strings from 'strings/en-us.json';

import { getKindHelpKey, getKindName, guessKind, LIBRARY_KINDS, newLibrary } from './libraryKinds';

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

describe('getKindHelpKey', () => {
    it('has a line of its own for every kind', () => {
        const lines = LIBRARY_KINDS.map(kind => translate(getKindHelpKey(kind)));

        expect(new Set(lines).size).toBe(LIBRARY_KINDS.length);
        expect(lines.filter(line => line.startsWith('missing'))).toEqual([]);
    });
});

describe('newLibrary', () => {
    it('sends the trimmed name, the kind the server knows it by and the folder', () => {
        expect(newLibrary(' Holidays ', 'homevideos', '/media/Holidays')).toEqual({ name: 'Holidays', kind: 'homevideos', path: '/media/Holidays' });
        expect(LIBRARY_KINDS).toEqual([ 'movies', 'tvshows', 'homevideos', 'musicvideos', 'mixed' ]);
    });
});

describe('guessKind', () => {
    it.each([
        [ '/media/HomeVideos', 'homevideos' ],
        [ '/media/Home Movies', 'homevideos' ],
        [ 'D:\\home_video', 'homevideos' ],
        [ '/media/Music Videos', 'musicvideos' ],
        [ '/media/music-video', 'musicvideos' ],
        [ '/media/Music Videos/TV', 'musicvideos' ],
        [ '/media/TV Shows', 'tvshows' ],
        [ '/media/Series', 'tvshows' ],
        [ '/home/anna/Movies', 'movies' ],
        [ '/home/movies', 'movies' ],
        [ '/home/videos', 'movies' ],
        [ '/media/Music/Videos', 'movies' ],
        [ '/media/Mixed', 'movies' ]
    ])('takes %s for %s', (path, kind) => {
        expect(guessKind(path)).toBe(kind);
    });
});
