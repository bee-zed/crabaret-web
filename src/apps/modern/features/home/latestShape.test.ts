import { describe, expect, it } from 'vitest';

import { getLatestShape } from './latestShape';

describe('getLatestShape', () => {
    it.each([
        [ 'movies', 'poster' ],
        [ 'tvshows', 'poster' ],
        [ 'music', 'square' ],
        [ 'homevideos', 'landscape' ],
        [ 'musicvideos', 'landscape' ],
        // A mixed library's view has no collection type
        [ undefined, 'poster' ],
        [ 'books', 'poster' ]
    ])('gives the row of %s %s cards', (collectionType, shape) => {
        expect(getLatestShape(collectionType)).toBe(shape);
    });
});
