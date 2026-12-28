import InfoOutlined from '@mui/icons-material/InfoOutlined';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import classNames from 'classnames';
import React, { type FC, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Artwork from 'apps/modern/components/media/Artwork';
import MetaLine from 'apps/modern/components/media/MetaLine';
import PlayButton from 'apps/modern/components/media/PlayButton';
import { getNextEpisode } from 'apps/modern/features/details/seasons';
import { useDetailsItem, useSeriesEpisodes } from 'apps/modern/features/details/useDetailsData';
import { getArt, getDetailsUrl } from 'apps/modern/utils/media';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

const SLIDE_SECONDS = 9;

interface SpotlightProps {
    items: BaseItemDto[]
}

/** The title as its logo when there is one, else set in type. */
export const TitleArt: FC<{ item: BaseItemDto, className?: string, eager?: boolean }> = ({ item, className, eager }) => {
    const { api } = useApi();
    const logo = getArt(api, item, 'Logo', 800);
    const [ failed, setFailed ] = useState(false);
    const name = item.Type === 'Episode' || item.Type === 'Season' ? item.SeriesName ?? item.Name : item.Name;

    if (logo && !failed) {
        return (
            <img
                className={classNames('uiTitleLogo', className)}
                src={logo.url}
                alt={name ?? ''}
                loading={eager ? 'eager' : 'lazy'}
                onError={() => setFailed(true)}
            />
        );
    }

    return <span className={classNames('uiTitleText', className)}>{name}</span>;
};

/** The same button as on the item's page: "Resume" with a way to start over, or for a series its next episode. */
const SpotlightPlay: FC<{ item: BaseItemDto }> = ({ item }) => {
    const isSeries = item.Type === BaseItemKind.Series;
    const { data: episodes, isFetchedAfterMount: hasEpisodes } = useSeriesEpisodes(isSeries ? item.Id : undefined);
    // The film asked for anew, and nothing shown until the answer is here: an older copy could say "Play" for a film
    // that has since been stopped in, and pressing it would start over. When asking fails, the carousel's copy serves.
    const { data: film, isFetchedAfterMount: hasFilm } = useDetailsItem(isSeries ? undefined : item.Id);
    let playable: BaseItemDto | undefined;
    if (isSeries) {
        if (hasEpisodes) playable = getNextEpisode(episodes ?? []);
    } else if (hasFilm) {
        playable = film ?? item;
    }

    return playable ? <PlayButton item={playable.Type === BaseItemKind.Episode ? item : playable} playable={playable} withRestart /> : null;
};

/**
 * The top of Home: featured titles one at a time, full-bleed, the artwork crossfading from one to the next with a
 * slow push in. It pauses while the pointer or keyboard focus is on it, and the bars at the side pick a slide.
 */
const Spotlight: FC<SpotlightProps> = ({ items }) => {
    const { api } = useApi();
    // The slide shown, and the one fading away under it, which goes on zooming until it is gone
    const [ { index, leaving }, setSlide ] = useState<{ index: number, leaving?: number }>({ index: 0 });
    const [ isPaused, setPaused ] = useState(false);
    const count = items.length;
    const current = items[index % Math.max(count, 1)];

    const show = useCallback((to: number) => setSlide(slide => (
        slide.index === to ? slide : { index: to, leaving: slide.index }
    )), []);
    const next = useCallback(() => show((index + 1) % count), [ count, index, show ]);
    const onFaded = useCallback((e: React.TransitionEvent) => {
        if (e.target !== e.currentTarget || e.propertyName !== 'opacity') return;
        // Once unseen its zoom is dropped, so that it starts afresh when the slide comes round again.
        // (The event's element is read now: it is no longer in the event when the state is worked out.)
        const faded = Number((e.currentTarget as HTMLElement).dataset.slide);
        setSlide(slide => (slide.leaving === faded ? { index: slide.index } : slide));
    }, []);

    useEffect(() => {
        if (count < 2 || isPaused) return;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) return;
        const timer = window.setTimeout(next, SLIDE_SECONDS * 1000);
        return () => window.clearTimeout(timer);
    }, [ count, index, isPaused, next ]);

    if (!current) return null;

    return (
        <section
            className={classNames('uiSpotlight', 'ui-onArt', { 'uiSpotlight-paused': isPaused })}
            aria-roledescription='carousel'
            aria-label={globalize.translate('HeaderFeatured')}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className='uiSpotlight-stage' aria-hidden='true'>
                {items.map((item, i) => (
                    <div
                        key={item.Id}
                        data-slide={i}
                        className={classNames('uiSpotlight-slide', {
                            'uiSpotlight-slide-active': i === index,
                            'uiSpotlight-slide-leaving': i === leaving
                        })}
                        onTransitionEnd={onFaded}
                    >
                        <Artwork art={getArt(api, item, 'Backdrop', 1920)} eager={i === 0} className='uiSpotlight-art' />
                    </div>
                ))}
                <div className='uiHero-scrim' />
            </div>

            <div className='uiSpotlight-content' key={current.Id} aria-live='polite'>
                <h2 className='uiSpotlight-title uiRise'>
                    <Link to={getDetailsUrl(current)} className='uiSpotlight-titleLink'>
                        <TitleArt item={current} eager />
                    </Link>
                </h2>
                <MetaLine item={current} showGenres className='uiRise' />
                {current.Overview && (
                    <p className='uiSpotlight-overview uiRise' style={{ '--ui-rise-index': 1 } as React.CSSProperties}>{current.Overview}</p>
                )}
                <div className='uiHero-actions uiRise' style={{ '--ui-rise-index': 2 } as React.CSSProperties}>
                    <SpotlightPlay key={current.Id} item={current} />
                    <Link to={getDetailsUrl(current)} className='uiActionButton'>
                        <InfoOutlined fontSize='small' />
                        <span>{globalize.translate('ButtonMoreInfo')}</span>
                    </Link>
                </div>
            </div>

            {count > 1 && (
                <div className='uiSpotlight-pager' role='tablist' aria-label={globalize.translate('HeaderFeatured')}>
                    {items.map((item, i) => (
                        <button
                            key={item.Id}
                            type='button'
                            role='tab'
                            aria-selected={i === index}
                            aria-label={item.Name ?? ''}
                            className='uiSpotlight-dot'
                            onClick={() => show(i)}
                        >
                            <span
                                className='uiSpotlight-dotFill'
                                style={{ animationDuration: `${SLIDE_SECONDS}s` }}
                            />
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
};

export const SpotlightSkeleton: FC = () => (
    <section className='uiSpotlight uiSpotlight-skeleton ui-onArt' aria-hidden='true'>
        <div className='uiSpotlight-stage'>
            <div className='uiSkeleton uiSpotlight-art' />
            <div className='uiHero-scrim' />
        </div>
        <div className='uiSpotlight-content'>
            <div className='uiSkeleton' style={{ width: 'min(360px, 60vw)', height: 96 }} />
            <div className='uiSkeleton uiSkeleton-line' style={{ width: 240, marginTop: 18 }} />
            <div className='uiSkeleton uiSkeleton-line' style={{ width: 'min(520px, 70vw)', marginTop: 14 }} />
        </div>
    </section>
);

export default Spotlight;
