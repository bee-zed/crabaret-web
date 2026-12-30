import type { ItemCounts } from '@jellyfin/sdk/lib/generated-client/models/item-counts';
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ItemCountsWidget from './ItemCountsWidget';

const mocks = vi.hoisted(() => ({
    counts: {} as ItemCounts,
    videos: undefined as number | undefined
}));

vi.mock('apps/dashboard/features/metrics/api/useItemCounts', () => ({ useItemCounts: () => ({ data: mocks.counts, isPending: false }) }));
vi.mock('apps/dashboard/features/metrics/api/useVideoCount', () => ({ useVideoCount: () => ({ data: mocks.videos }) }));
vi.mock('apps/modern/features/serverSettings/useServerSettings', () => ({ useServerSettings: () => ({ data: {} }) }));
vi.mock('hooks/useLocale', () => ({ useLocale: () => ({ dateTimeLocale: 'en-US' }) }));
vi.mock('lib/globalize', () => ({ default: { translate: (key: string) => key } }));

describe('ItemCountsWidget', () => {
    afterEach(cleanup);

    it('shows home videos and music videos beside films', () => {
        mocks.counts = { MovieCount: 2, MusicVideoCount: 3 };
        mocks.videos = 7;
        render(<ItemCountsWidget />);

        expect(screen.getByText('Videos')).toBeTruthy();
        expect(screen.getByText('7')).toBeTruthy();
        expect(screen.getByText('MusicVideos')).toBeTruthy();
    });

    it('leaves out what there is none of', () => {
        mocks.counts = { MovieCount: 2, MusicVideoCount: 0 };
        mocks.videos = 0;
        render(<ItemCountsWidget />);

        expect(screen.queryByText('Videos')).toBeNull();
        expect(screen.queryByText('MusicVideos')).toBeNull();
    });
});
