import { describe, expect, it, vi } from 'vitest';

import { getHomeVideoQueue } from './homeVideoQueue';

const library = (photos: string[], videos: string[]) => (
    vi.fn(async (mediaType: string) => ({ Items: mediaType === 'Photo' ? photos : videos }))
);

describe('getHomeVideoQueue', () => {
    it('plays the photos where there are some, without asking for videos', async () => {
        const ask = library([ 'p' ], [ 'v' ]);

        expect((await getHomeVideoQueue(ask)).Items).toEqual([ 'p' ]);
        expect(ask).toHaveBeenCalledTimes(1);
    });

    it('plays the videos where there is no photo', async () => {
        expect((await getHomeVideoQueue(library([], [ 'v', 'w' ]))).Items).toEqual([ 'v', 'w' ]);
    });
});
