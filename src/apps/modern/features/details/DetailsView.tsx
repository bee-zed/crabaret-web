import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import type { BaseItemPerson } from '@jellyfin/sdk/lib/generated-client/models/base-item-person';
import classNames from 'classnames';
import React, { type FC, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import Artwork from 'apps/modern/components/media/Artwork';
import MediaCard from 'apps/modern/components/media/MediaCard';
import MediaGrid from 'apps/modern/components/media/MediaGrid';
import MediaRow from 'apps/modern/components/media/MediaRow';
import MetaLine from 'apps/modern/components/media/MetaLine';
import { usePageCrumbs, usePageHero } from 'apps/modern/components/shell/ShellContext';
import { TitleArt } from 'apps/modern/features/home/Spotlight';
import { canResume, getArt, getDetailsUrl, getEpisodeLabel, getMusicLabel } from 'apps/modern/utils/media';
import { playbackManager } from 'components/playback/playbackmanager';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import DetailsActions from './DetailsActions';
import SeasonsSection from './SeasonsSection';
import { countSeasons, getAdjacent, getNextEpisode } from './seasons';
import StepArrow from './StepArrow';
import TrackPicker, { type TrackSelection } from './TrackPicker';
import useDetailsCrumbs from './useDetailsCrumbs';
import {
    useCollectionItems,
    useSeasons,
    useSeriesEpisodes,
    useSimilarItems,
    useSpecialFeatures
} from './useDetailsData';

const PEOPLE_LIMIT = 30;

const personToItem = (person: BaseItemPerson, serverId?: string | null): BaseItemDto => ({
    Id: person.Id,
    Name: person.Name,
    Type: BaseItemKind.Person,
    ServerId: serverId,
    ImageTags: person.PrimaryImageTag ? { Primary: person.PrimaryImageTag } : undefined,
    ImageBlurHashes: person.ImageBlurHashes
});

/** The facts about the item as a compact grid (house rule R25): one fact once (U19). */
const FactsGrid: FC<{ item: BaseItemDto }> = ({ item }) => {
    const people = item.People ?? [];
    const directors = people.filter(p => p.Type === 'Director');
    const writers = people.filter(p => p.Type === 'Writer');

    const personLinks = (list: BaseItemPerson[]) => list.slice(0, 4).map((p, i) => (
        <React.Fragment key={p.Id ?? p.Name}>
            {i > 0 && ', '}
            <Link to={`/details?id=${p.Id}&serverId=${item.ServerId}`} className='uiLink'>{p.Name}</Link>
        </React.Fragment>
    ));

    const facts: { label: string, value: React.ReactNode }[] = [];
    if (directors.length) facts.push({ label: globalize.translate(directors.length > 1 ? 'Directors' : 'Director'), value: personLinks(directors) });
    if (writers.length) facts.push({ label: globalize.translate(writers.length > 1 ? 'Writers' : 'Writer'), value: personLinks(writers) });
    if (item.GenreItems?.length) {
        facts.push({
            label: globalize.translate('Genres'),
            value: item.GenreItems.map((g, i) => (
                <React.Fragment key={g.Id ?? g.Name}>
                    {i > 0 && ', '}
                    <Link to={`/list?genreId=${g.Id}&serverId=${item.ServerId}&parentId=${item.ParentId ?? ''}`} className='uiLink'>{g.Name}</Link>
                </React.Fragment>
            ))
        });
    }
    if (item.Studios?.length) {
        facts.push({
            label: globalize.translate(item.Studios.length > 1 ? 'Studios' : 'Studio'),
            value: item.Studios.slice(0, 3).map((s, i) => (
                <React.Fragment key={s.Id ?? s.Name}>
                    {i > 0 && ', '}
                    <Link to={`/list?studioId=${s.Id}&serverId=${item.ServerId}`} className='uiLink'>{s.Name}</Link>
                </React.Fragment>
            ))
        });
    }
    if (item.PremiereDate && item.Type !== BaseItemKind.Series) {
        facts.push({
            label: globalize.translate('LabelReleaseDate'),
            value: new Date(item.PremiereDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
        });
    }
    if (item.OriginalTitle && item.OriginalTitle !== item.Name) {
        facts.push({ label: globalize.translate('LabelOriginalTitle'), value: item.OriginalTitle });
    }

    if (!facts.length) return null;

    return (
        <dl className='uiFacts'>
            {facts.map(f => (
                <div key={f.label} className='uiFacts-item'>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                </div>
            ))}
        </dl>
    );
};

const ScenesRow: FC<{ item: BaseItemDto }> = ({ item }) => {
    const { api } = useApi();
    const chapters = (item.Chapters ?? []).filter(c => c.ImageTag);
    if (!api || chapters.length < 2) return null;

    return (
        <MediaRow
            title={globalize.translate('HeaderScenes')}
            shape='landscape'
            items={chapters.map((c, i) => ({ Id: `${item.Id}-chapter-${i}`, Name: c.Name }))}
            renderItem={(_, i) => {
                const chapter = chapters[i];
                const url = `${api.basePath}/Items/${item.Id}/Images/Chapter/${item.Chapters!.indexOf(chapter)}?tag=${chapter.ImageTag}&maxWidth=480&quality=90`;
                const minutes = Math.floor((chapter.StartPositionTicks ?? 0) / 600_000_000);
                const seconds = Math.floor(((chapter.StartPositionTicks ?? 0) / 10_000_000) % 60);
                return (
                    <button
                        type='button'
                        className='uiCard uiCard-landscape uiScene'
                        onClick={() => playbackManager.play({ items: [ item ], startPositionTicks: chapter.StartPositionTicks ?? 0 })}
                    >
                        <div className='uiCard-frame'><Artwork art={{ url }} /></div>
                        <div className='uiCard-text'>
                            <div className='uiCard-title'>{chapter.Name}</div>
                            <div className='uiCard-subtitle'>{`${minutes}:${String(seconds).padStart(2, '0')}`}</div>
                        </div>
                    </button>
                );
            }}
        />
    );
};

interface DetailsViewProps {
    item: BaseItemDto
}

/** The details screen of a film, series, season, episode, video or collection. */
const DetailsView: FC<DetailsViewProps> = ({ item }) => {
    const { api } = useApi();
    const [ tracks, setTracks ] = useState<TrackSelection>({});
    const isSeries = item.Type === BaseItemKind.Series;
    const isEpisode = item.Type === BaseItemKind.Episode;
    const isCollection = item.Type === BaseItemKind.BoxSet;

    const { data: episodes, isPending: episodesPending } = useSeriesEpisodes(isSeries ? item.Id : item.SeriesId);
    const nextUp = useMemo(() => (isSeries ? getNextEpisode(episodes ?? []) : undefined), [ isSeries, episodes ]);
    // The neighbours of an episode, also across seasons
    const { previous, next: following } = getAdjacent(isEpisode ? episodes ?? [] : [], item.Id);
    const { data: seasons } = useSeasons(isSeries ? item : undefined);
    const { data: similar } = useSimilarItems(isEpisode ? undefined : item);
    const { data: extras } = useSpecialFeatures(item);
    const { data: children, isPending: childrenPending } = useCollectionItems(item);

    usePageCrumbs(useDetailsCrumbs(item));
    usePageHero(true);

    const backdrop = getArt(api, item, 'Backdrop', 1920);
    const poster = getArt(api, item, 'Primary', 600);
    const playable = isSeries ? nextUp : item;
    const cast = (item.People ?? []).filter(p => p.Type !== 'Director' && p.Type !== 'Writer').slice(0, PEOPLE_LIMIT);
    const tagline = item.Taglines?.[0];
    const musicLabel = getMusicLabel(item);

    return (
        <div className='uiPage uiDetails'>
            <section className={classNames('uiDetailsHero', 'ui-onArt', { 'uiDetailsHero-noBackdrop': !backdrop })}>
                <div className='uiDetailsHero-stage' aria-hidden='true'>
                    {backdrop ? (
                        <Artwork art={backdrop} eager className='uiDetailsHero-art' />
                    ) : (
                        // No backdrop: the poster, blurred large, makes the ground
                        <Artwork art={poster} eager className='uiDetailsHero-art uiDetailsHero-art-blurred' />
                    )}
                    <div className='uiHero-scrim' />
                </div>

                <div className={classNames('uiDetailsHero-content', { 'uiDetailsHero-episode': isEpisode })}>
                    {isEpisode && <StepArrow to='previous' target={previous} label={globalize.translate('PreviousEpisode')} />}
                    {!backdrop && poster && (
                        <div className='uiDetailsHero-poster uiRise'>
                            <Artwork art={poster} eager />
                        </div>
                    )}
                    <div className='uiDetailsHero-text'>
                        <h1 className='uiDetailsHero-title uiRise'>
                            {isEpisode ? (
                                <>
                                    <Link to={`/details?id=${item.SeriesId}&serverId=${item.ServerId}`} className='uiDetailsHero-seriesLink'>
                                        <TitleArt item={item} className='uiTitleLogo-small' eager />
                                    </Link>
                                    {item.SeasonId && (
                                        <Link to={`/details?id=${item.SeasonId}&serverId=${item.ServerId}`} className='uiDetailsHero-seasonLink'>
                                            {item.SeasonName}
                                        </Link>
                                    )}
                                    <span className='uiDetailsHero-subtitle'>
                                        {[ getEpisodeLabel(item), item.Name ].filter(Boolean).join(' · ')}
                                    </span>
                                </>
                            ) : (
                                <TitleArt item={item} eager />
                            )}
                        </h1>
                        {musicLabel && <p className='uiDetailsHero-tagline uiRise'>{musicLabel}</p>}
                        <MetaLine item={seasons ? { ...item, ChildCount: countSeasons(seasons) } : item} showEndsAt hideEpisodeLabel={isEpisode} className='uiRise' />
                        {tagline && <p className='uiDetailsHero-tagline uiRise'>{tagline}</p>}
                        {isSeries && nextUp && (
                            <p className='uiDetailsHero-next uiRise'>
                                {globalize.translate(canResume(nextUp) ? 'ValueContinueEpisode' : 'ValueNextEpisode', [ getEpisodeLabel(nextUp), nextUp.Name ].filter(Boolean).join(' · '))}
                            </p>
                        )}
                    </div>
                    <div className='uiDetailsHero-actions uiRise' style={{ '--ui-rise-index': 1 } as React.CSSProperties}>
                        <DetailsActions item={item} playable={playable} tracks={tracks} />
                    </div>
                    {isEpisode && <StepArrow to='next' target={following} label={globalize.translate('NextEpisode')} />}
                </div>
            </section>

            <div className='uiDetails-body uiRise' style={{ '--ui-rise-index': 2 } as React.CSSProperties}>
                <div className='uiDetails-about'>
                    {item.Overview && <p className='uiDetails-overview'>{item.Overview}</p>}
                    {(item.MediaSources?.length ?? 0) > 0 && <TrackPicker item={item} value={tracks} onChange={setTracks} />}
                </div>
                <FactsGrid item={item} />
            </div>

            {isSeries && <SeasonsSection series={item} episodes={episodes} isLoading={episodesPending} nextId={nextUp?.Id} />}

            {isCollection && (
                <section className='uiDetails-section'>
                    <div className='uiDetails-sectionHeader'>
                        <h2 className='uiRow-title'>{globalize.translate('Items')}</h2>
                    </div>
                    <div className='uiDetails-grid'>
                        <MediaGrid items={children} isLoading={childrenPending} />
                    </div>
                </section>
            )}

            <ScenesRow item={item} />

            {cast.length > 0 && (
                <MediaRow
                    title={globalize.translate('HeaderCastAndCrew')}
                    shape='person'
                    items={cast.map(p => personToItem(p, item.ServerId))}
                    renderItem={(person, i) => (
                        <MediaCard
                            item={person}
                            shape='person'
                            subtitle={cast[i].Role || globalize.translate(cast[i].Type ?? '')}
                        />
                    )}
                />
            )}

            {!!extras?.length && (
                <MediaRow
                    title={globalize.translate('SpecialFeatures')}
                    shape='landscape'
                    items={extras}
                    renderItem={extra => (
                        <MediaCard item={extra} shape='landscape' subtitle={null} to={getDetailsUrl(extra)} />
                    )}
                />
            )}

            {!!similar?.length && (
                <MediaRow title={globalize.translate('HeaderMoreLikeThis')} items={similar} />
            )}
        </div>
    );
};

/** What the details screen shows while the item loads: the same frame, in skeleton. */
export const DetailsSkeleton: FC = () => (
    <div className='uiPage uiDetails' aria-busy='true'>
        <section className='uiDetailsHero ui-onArt'>
            <div className='uiDetailsHero-stage'>
                <div className='uiSkeleton uiDetailsHero-art' style={{ borderRadius: 0 }} />
                <div className='uiHero-scrim' />
            </div>
            <div className='uiDetailsHero-content'>
                <div className='uiDetailsHero-text'>
                    <div className='uiSkeleton' style={{ width: 'min(380px, 70vw)', height: 100 }} />
                    <div className='uiSkeleton uiSkeleton-line' style={{ width: 260, marginTop: 20 }} />
                    <div className='uiHero-actions'>
                        <div className='uiSkeleton' style={{ width: 150, height: 52, borderRadius: 999 }} />
                        <div className='uiSkeleton' style={{ width: 120, height: 44, borderRadius: 999 }} />
                    </div>
                </div>
            </div>
        </section>
    </div>
);

export default DetailsView;
