import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import classNames from 'classnames';
import React, { type FC, useMemo } from 'react';
import { Link } from 'react-router-dom';

import Artwork from 'apps/modern/components/media/Artwork';
import { usePageCrumbs, usePageHero } from 'apps/modern/components/shell/ShellContext';
import { TitleArt } from 'apps/modern/features/home/Spotlight';
import { formatRuntime, getArt } from 'apps/modern/utils/media';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import DetailsActions from './DetailsActions';
import EpisodeList from './EpisodeList';
import { getAdjacent, getNextEpisode, getSeasonEpisodes, getTotalTicks, getWatchedCount } from './seasons';
import StepArrow from './StepArrow';
import useDetailsCrumbs from './useDetailsCrumbs';
import { useDetailsItem, useSeasons, useSeriesEpisodes } from './useDetailsData';

const getFacts = (season: BaseItemDto, episodes: BaseItemDto[]) => {
    const firstAired = episodes.find(e => e.PremiereDate)?.PremiereDate;
    const watched = getWatchedCount(episodes);
    return [
        season.ProductionYear ?? (firstAired ? new Date(firstAired).getFullYear() : undefined),
        episodes.length === 1 ? globalize.translate('ValueOneEpisode') : globalize.translate('ValueEpisodeCount', episodes.length),
        globalize.translate('ValueWatchedCount', watched),
        formatRuntime(getTotalTicks(episodes))
    ].filter(Boolean).map(String);
};

/** A season's own page: its cover and figures, the next episode to watch, and its episodes. */
const SeasonView: FC<{ item: BaseItemDto }> = ({ item }) => {
    const { api } = useApi();
    const { data: series } = useDetailsItem(item.SeriesId);
    const { data: all, isPending } = useSeriesEpisodes(item.SeriesId);
    const episodes = useMemo(() => getSeasonEpisodes(all ?? [], item.Id), [ all, item.Id ]);
    const next = getNextEpisode(episodes);
    const { data: seasons = [] } = useSeasons(item);
    const { previous, next: following } = getAdjacent(seasons, item.Id);
    const hasOthers = seasons.length > 1;

    usePageCrumbs(useDetailsCrumbs(item));
    usePageHero(true);

    const backdrop = getArt(api, item, 'Backdrop', 1920);
    const cover = getArt(api, item, 'Primary', 600);
    // The series' text is not the season's
    const overview = item.Overview && series && item.Overview !== series.Overview ? item.Overview : undefined;

    return (
        <div className='uiPage uiDetails uiSeasonPage'>
            <section className={classNames('uiDetailsHero', 'ui-onArt', { 'uiDetailsHero-noBackdrop': !backdrop })}>
                <div className='uiDetailsHero-stage' aria-hidden='true'>
                    <Artwork
                        art={backdrop ?? cover}
                        eager
                        className={classNames('uiDetailsHero-art', { 'uiDetailsHero-art-blurred': !backdrop })}
                    />
                    <div className='uiHero-scrim' />
                </div>

                <div className='uiDetailsHero-content'>
                    {hasOthers && <StepArrow to='previous' target={previous} label={globalize.translate('PreviousSeason')} />}
                    <div className='uiDetailsHero-poster uiDetailsHero-cover uiRise'>
                        <Artwork art={cover} eager />
                    </div>
                    <div className='uiDetailsHero-text'>
                        <h1 className='uiDetailsHero-title uiRise'>
                            <Link to={`/details?id=${item.SeriesId}&serverId=${item.ServerId}`} className='uiDetailsHero-seriesLink'>
                                <TitleArt item={item} className='uiTitleLogo-small' eager />
                            </Link>
                            <span className='uiDetailsHero-subtitle'>{item.Name}</span>
                        </h1>
                        {!isPending && (
                            <div className='uiMeta uiRise'>
                                {getFacts(item, episodes).map(fact => <span key={fact} className='uiMeta-part'>{fact}</span>)}
                            </div>
                        )}
                    </div>
                    <div className='uiDetailsHero-actions uiRise' style={{ '--ui-rise-index': 1 } as React.CSSProperties}>
                        <DetailsActions item={item} playable={next} tracks={{}} />
                    </div>
                    {hasOthers && <StepArrow to='next' target={following} label={globalize.translate('NextSeason')} />}
                </div>
            </section>

            {overview && (
                <div className='uiDetails-body'>
                    <div className='uiDetails-about'>
                        <p className='uiDetails-overview'>{overview}</p>
                    </div>
                </div>
            )}

            <section className='uiDetails-section'>
                <div className='uiDetails-sectionHeader'>
                    <h2 className='uiRow-title'>{globalize.translate('Episodes')}</h2>
                </div>
                <EpisodeList episodes={episodes} isLoading={isPending} currentId={next?.Id} />
            </section>
        </div>
    );
};

export default SeasonView;
