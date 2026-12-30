import type { ItemCounts } from '@jellyfin/sdk/lib/generated-client/models/item-counts';
import Book from '@mui/icons-material/Book';
import Movie from '@mui/icons-material/Movie';
import MusicNote from '@mui/icons-material/MusicNote';
import MusicVideo from '@mui/icons-material/MusicVideo';
import Tv from '@mui/icons-material/Tv';
import Videocam from '@mui/icons-material/Videocam';
import VideoLibrary from '@mui/icons-material/VideoLibrary';
import Box from '@mui/material/Box';
import SvgIcon from '@mui/material/SvgIcon';
import React, { useMemo } from 'react';

import { useItemCounts } from 'apps/dashboard/features/metrics/api/useItemCounts';
import { useVideoCount } from 'apps/dashboard/features/metrics/api/useVideoCount';
import MetricCard, { type MetricCardProps } from 'apps/dashboard/features/metrics/components/MetricCard';
import Grid from '@/components/common/Grid';
import globalize from 'lib/globalize';
import { useServerSettings } from 'apps/modern/features/serverSettings/useServerSettings';

/** The server's counts, with the one they lack */
type Counts = ItemCounts & { VideoCount?: number };

interface MetricDefinition {
    key: keyof Counts
    i18n: string
}

interface CardDefinition {
    Icon: typeof SvgIcon
    metrics: MetricDefinition[]
}

const CARD_DEFINITIONS: CardDefinition[] = [
    {
        Icon: Movie,
        metrics: [{ key: 'MovieCount', i18n: 'Movies' }]
    }, {
        Icon: Tv,
        metrics: [
            { key: 'SeriesCount', i18n: 'Series' },
            { key: 'EpisodeCount', i18n: 'Episodes' }
        ]
    }, {
        Icon: MusicNote,
        metrics: [
            { key: 'AlbumCount', i18n: 'Albums' },
            { key: 'SongCount', i18n: 'Songs' }
        ]
    }, {
        Icon: MusicVideo,
        metrics: [{ key: 'MusicVideoCount', i18n: 'MusicVideos' }]
    }, {
        Icon: Videocam,
        metrics: [{ key: 'VideoCount', i18n: 'Videos' }]
    }, {
        Icon: Book,
        metrics: [{ key: 'BookCount', i18n: 'Books' }]
    }, {
        Icon: VideoLibrary,
        metrics: [{ key: 'BoxSetCount', i18n: 'Collections' }]
    }
];

const ItemCountsWidget = () => {
    const {
        data: serverCounts,
        isPending
    } = useItemCounts();
    // Home videos are counted on a server that keeps its own settings (Crabaret)
    const { data: ownSettings } = useServerSettings();
    const { data: videos } = useVideoCount(!!ownSettings);

    const cards: MetricCardProps[] = useMemo(() => {
        const counts: Counts = { ...serverCounts, VideoCount: videos };
        return CARD_DEFINITIONS
            .filter(def => (
                // Include all cards while the request is pending, but the one that may never be asked for
                def.metrics.some(({ key }) => counts[key] || (isPending && key !== 'VideoCount'))
            ))
            .map(({ Icon, metrics }) => ({
                Icon,
                metrics: metrics.map(({ i18n, key }) => ({
                    label: globalize.translate(i18n),
                    value: counts[key]
                }))
            }));
    }, [ serverCounts, videos, isPending ]);

    return (
        <Box>
            <Grid
                container
                spacing={2}
                sx={{
                    alignItems: 'stretch'
                }}
            >
                {cards.map(card => (
                    <Grid
                        key={card.metrics.map(metric => metric.label).join('-')}
                        item
                        xs={12}
                        sm={6}
                        lg={4}
                    >
                        <MetricCard {...card} />
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
};

export default ItemCountsWidget;
