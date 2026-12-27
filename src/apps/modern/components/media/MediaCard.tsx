import CheckRounded from '@mui/icons-material/CheckRounded';
import FolderRounded from '@mui/icons-material/FolderRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import MovieRounded from '@mui/icons-material/MovieRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import classNames from 'classnames';
import React, { type FC, type MouseEvent, type ReactNode, useCallback } from 'react';
import { Link } from 'react-router-dom';

import { canPlay, canResume, getArt, getDetailsUrl, getEpisodeLabel, getProgress, playItem } from 'apps/modern/utils/media';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import Artwork from './Artwork';
import { showItemMenu } from './itemMenu';

export type CardShape = 'poster' | 'landscape' | 'square' | 'person';

interface MediaCardProps {
    item: BaseItemDto
    shape?: CardShape
    /** Main line under the image; defaults to the item's name (the series name for an episode). */
    title?: ReactNode
    /** Second line; defaults to the year, or "S1 · E4 · Name" for an episode. */
    subtitle?: ReactNode
    /** Link target; defaults to the item's details screen. */
    to?: string
    eager?: boolean
    className?: string
}

const PERSON_KINDS: string[] = [ BaseItemKind.Person, 'Actor', 'Director', 'Writer', 'Producer', 'GuestStar', 'Composer' ];

const getDefaultTitle = (item: BaseItemDto) => (item.Type === BaseItemKind.Episode ? item.SeriesName : item.Name) ?? '';

const getDefaultSubtitle = (item: BaseItemDto) => {
    if (item.Type === BaseItemKind.Episode) {
        return [ getEpisodeLabel(item), item.Name ].filter(Boolean).join(' · ');
    }
    if (item.Type === BaseItemKind.Series && item.ProductionYear) {
        if (item.Status === 'Continuing') return globalize.translate('SeriesYearToPresent', item.ProductionYear);
        const end = item.EndDate?.substring(0, 4);
        return end && end !== String(item.ProductionYear) ? `${item.ProductionYear} – ${end}` : String(item.ProductionYear);
    }
    return item.ProductionYear ? String(item.ProductionYear) : undefined;
};

/** The width each shape asks the server for, so images are sharp without being heavy. */
const IMAGE_WIDTH: Record<CardShape, number> = { poster: 360, landscape: 560, square: 360, person: 300 };

const getFallbackIcon = (item: BaseItemDto) => {
    if (PERSON_KINDS.includes(item.Type ?? '')) return <PersonRounded />;
    if (item.IsFolder && item.Type !== BaseItemKind.Series) return <FolderRounded />;
    return <MovieRounded />;
};

/**
 * One item in a row or grid. The whole card opens the item (house rule R19); on hover or focus it lifts and shows
 * Play and More. Watched items carry a tick, series the number of episodes left, started items their progress.
 */
const MediaCard: FC<MediaCardProps> = ({ item, shape = 'poster', title, subtitle, to, eager, className }) => {
    const { api } = useApi();
    const kind = shape === 'landscape' ? 'Thumb' : 'Primary';
    const art = getArt(api, item, kind, IMAGE_WIDTH[shape]);
    const progress = getProgress(item);
    const isPlayed = item.UserData?.Played && item.Type !== BaseItemKind.Series;
    const unplayed = item.Type === BaseItemKind.Series || item.Type === BaseItemKind.Season ? item.UserData?.UnplayedItemCount : undefined;
    const name = title ?? getDefaultTitle(item);
    const secondLine = subtitle ?? getDefaultSubtitle(item);
    const isPerson = PERSON_KINDS.includes(item.Type ?? '');

    // The round sign stays; its name says whether it goes on or starts
    const playLabel = globalize.translate(canResume(item) ? 'ButtonResume' : 'Play');

    const onPlay = useCallback((e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        playItem(item, { resume: canResume(item) });
    }, [ item ]);

    const onMore = useCallback((e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        showItemMenu(item, e.currentTarget).catch(err => console.error('[MediaCard] item menu failed', err));
    }, [ item ]);

    const label = [ getDefaultTitle(item), typeof secondLine === 'string' ? secondLine : undefined ].filter(Boolean).join(', ');

    return (
        <div className={classNames('uiCard', `uiCard-${shape}`, className)}>
            <Link to={to ?? getDetailsUrl(item)} className='uiCard-link' aria-label={label}>
                <div className='uiCard-frame'>
                    <Artwork
                        art={art}
                        eager={eager}
                        fallback={(
                            <div className='uiCard-fallback'>
                                {getFallbackIcon(item)}
                                {shape !== 'person' && <span>{getDefaultTitle(item)}</span>}
                            </div>
                        )}
                    />
                    <div className='uiCard-shade' aria-hidden='true' />
                    {isPlayed && (
                        <span className='uiCard-badge uiCard-badge-played' title={globalize.translate('Played')}>
                            <CheckRounded fontSize='inherit' />
                        </span>
                    )}
                    {!!unplayed && (
                        <span className='uiCard-badge' title={globalize.translate('ValueUnplayedEpisodes', unplayed)}>
                            {unplayed}
                        </span>
                    )}
                    {progress != null && progress > 0 && progress < 100 && (
                        <span className='uiCard-progress' aria-hidden='true'><span style={{ width: `${progress}%` }} /></span>
                    )}
                </div>
                <div className='uiCard-text'>
                    <div className='uiCard-title'>{name}</div>
                    {secondLine && !isPerson && <div className='uiCard-subtitle'>{secondLine}</div>}
                    {secondLine && isPerson && <div className='uiCard-subtitle uiCard-role'>{secondLine}</div>}
                </div>
            </Link>
            {!isPerson && (
                <div className='uiCard-actions'>
                    {canPlay(item) && (
                        <button type='button' className='uiCard-action uiCard-play' onClick={onPlay} aria-label={`${playLabel} ${getDefaultTitle(item)}`} title={playLabel} tabIndex={-1}>
                            <PlayArrowRounded />
                        </button>
                    )}
                    <button type='button' className='uiCard-action' onClick={onMore} aria-label={globalize.translate('ButtonMore')}>
                        <MoreHorizRounded />
                    </button>
                </div>
            )}
        </div>
    );
};

export default MediaCard;
