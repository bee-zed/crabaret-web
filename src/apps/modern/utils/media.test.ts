import type { Api } from '@jellyfin/sdk';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { describe, expect, it, vi } from 'vitest';

import { getArt, getMusicLabel } from './media';

// Only the pictures are looked at here: the player and the router stay out
vi.mock('components/loading/loading', () => ({ default: {} }));
vi.mock('components/playback/playbackmanager', () => ({ playbackManager: {} }));
vi.mock('components/router/appRouter', () => ({ appRouter: {} }));
vi.mock('lib/globalize', () => ({ default: {} }));
vi.mock('scripts/datetime', () => ({ default: {} }));

const api = { basePath: '' } as Api;
const wide = (item: BaseItemDto) => getArt(api, item, 'Thumb', 560)?.url.split('?')[0];

describe('getArt for a wide card', () => {
    it.each([ BaseItemKind.Video, BaseItemKind.MusicVideo ])('shows the picture of a %s before its folder\'s', type => {
        expect(wide({ Id: 'v', Type: type, ImageTags: { Primary: 'p' }, ParentThumbItemId: 'f', ParentThumbImageTag: 't' }))
            .toBe('/Items/v/Images/Primary');
        expect(wide({ Id: 'v', Type: type, ImageTags: { Primary: 'p', Thumb: 't' } })).toBe('/Items/v/Images/Thumb');
    });

    it('keeps the series\' thumb before an episode\'s still', () => {
        expect(wide({ Id: 'e', Type: BaseItemKind.Episode, ImageTags: { Primary: 'p' }, ParentThumbItemId: 's', ParentThumbImageTag: 't' }))
            .toBe('/Items/s/Images/Thumb');
    });

    it('never takes a film\'s poster for a wide card', () => {
        expect(wide({ Id: 'm', Type: BaseItemKind.Movie, ImageTags: { Primary: 'p' } })).toBeUndefined();
    });
});

describe('getMusicLabel', () => {
    const song = { Type: BaseItemKind.MusicVideo };

    it('names the artists and the album of a music video', () => {
        expect(getMusicLabel({ ...song, ArtistItems: [ { Name: 'A' }, { Name: 'B' } ], Album: 'First' })).toBe('A, B · First');
        expect(getMusicLabel({ ...song, Artists: [ 'A' ] })).toBe('A');
        expect(getMusicLabel({ ...song, Album: 'First' })).toBe('First');
    });

    it('says nothing when there is nothing, or for another kind', () => {
        expect(getMusicLabel({ ...song, ArtistItems: [] })).toBeUndefined();
        expect(getMusicLabel({ Type: BaseItemKind.Video, Album: 'First' })).toBeUndefined();
    });
});
