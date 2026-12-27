import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import React, { type FC } from 'react';

import MediaCard from 'apps/modern/components/media/MediaCard';
import MediaGrid from 'apps/modern/components/media/MediaGrid';
import globalize from 'lib/globalize';

import EpisodeList from './EpisodeList';
import { getSeasonEpisodes, getWatchedCount } from './seasons';
import { useSeasons } from './useDetailsData';

/** "1 episode", "12 episodes · 3 watched" */
const getCounts = (episodes: BaseItemDto[]) => {
    const watched = getWatchedCount(episodes);
    return [
        episodes.length === 1 ? globalize.translate('ValueOneEpisode') : globalize.translate('ValueEpisodeCount', episodes.length),
        watched > 0 && watched < episodes.length ? globalize.translate('ValueWatchedCount', watched) : undefined
    ].filter(Boolean).join(' · ');
};

interface SeasonsSectionProps {
    series: BaseItemDto
    episodes?: BaseItemDto[]
    isLoading: boolean
    /** The episode the main button starts */
    nextId?: string | null
}

/** A series' seasons, each with its cover and how far the person is; a series with one season lists its episodes. */
const SeasonsSection: FC<SeasonsSectionProps> = ({ series, episodes = [], isLoading, nextId }) => {
    const { data: seasons, isPending } = useSeasons(series);
    const pending = isPending || isLoading;

    if (!pending && !seasons?.length && !episodes.length) return null;

    // One season, or episodes in none: there is nothing to choose between
    const single = !isPending && (seasons?.length ?? 0) <= 1;

    return (
        <section className='uiDetails-section'>
            <div className='uiDetails-sectionHeader'>
                <h2 className='uiRow-title'>{globalize.translate(single ? 'Episodes' : 'Seasons')}</h2>
            </div>
            {single ? (
                <EpisodeList episodes={episodes} isLoading={pending} currentId={nextId} />
            ) : (
                <div className='uiDetails-grid uiSeasons'>
                    {pending && !seasons ? <MediaGrid isLoading skeletonCount={4} /> : (
                        <div className='uiGrid uiGrid-poster'>
                            {seasons?.map(season => (
                                <MediaCard key={season.Id} item={season} subtitle={getCounts(getSeasonEpisodes(episodes, season.Id))} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default SeasonsSection;
