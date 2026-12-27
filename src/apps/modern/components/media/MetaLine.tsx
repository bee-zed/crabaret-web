import StarRounded from '@mui/icons-material/StarRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import classNames from 'classnames';
import React, { type FC } from 'react';

import { formatRuntime, getEndsAt, getEpisodeLabel } from 'apps/modern/utils/media';
import globalize from 'lib/globalize';

interface MetaLineProps {
    item: BaseItemDto
    showGenres?: boolean
    showEndsAt?: boolean
    /** Leave out "S1 · E3" where the title already says it. */
    hideEpisodeLabel?: boolean
    className?: string
}

/** When it came out: the years a series ran and its season count, a film's year, an episode's air date. */
const datedParts = (item: BaseItemDto): React.ReactNode[] => {
    if (item.Type === BaseItemKind.Series) {
        const parts: React.ReactNode[] = [];
        if (item.ProductionYear) {
            parts.push(item.Status === 'Continuing' ?
                globalize.translate('SeriesYearToPresent', item.ProductionYear) :
                item.ProductionYear);
        }
        if (item.ChildCount) parts.push(globalize.translate(item.ChildCount === 1 ? 'ValueOneSeason' : 'ValueSeasonCount', item.ChildCount));
        return parts;
    }
    if (item.Type === BaseItemKind.Episode) {
        return item.PremiereDate ?
            [ new Date(item.PremiereDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) ] :
            [];
    }
    return item.ProductionYear ? [ item.ProductionYear ] : [];
};

const scorePart = (score: number) => (
    <span key='score' className='uiMeta-score' title={globalize.translate('LabelCommunityRating')}>
        <StarRounded fontSize='inherit' aria-hidden='true' />
        {score.toFixed(1)}
    </span>
);

/** The facts under a title, once each (house rule U19): year, rating, length, score, genres, end time. */
const MetaLine: FC<MetaLineProps> = ({ item, showGenres = false, showEndsAt = false, hideEpisodeLabel = false, className }) => {
    const isSeries = item.Type === BaseItemKind.Series;
    const episodeLabel = hideEpisodeLabel ? undefined : getEpisodeLabel(item);
    const runtime = isSeries ? undefined : formatRuntime(item.RunTimeTicks);
    const endsAt = showEndsAt && !isSeries ? getEndsAt(item) : undefined;

    const parts: React.ReactNode[] = [
        episodeLabel,
        ...datedParts(item),
        item.OfficialRating && <span key='rating' className='uiMeta-rating'>{item.OfficialRating}</span>,
        runtime,
        item.CommunityRating && scorePart(item.CommunityRating),
        showGenres && !!item.Genres?.length && <span key='genres' data-genres>{item.Genres.slice(0, 3).join(', ')}</span>,
        endsAt
    ].filter(Boolean);

    return (
        <div className={classNames('uiMeta', className)}>
            {parts.map(part => (
                <span
                    key={React.isValidElement(part) ? String(part.key) : String(part)}
                    className={classNames('uiMeta-part', { 'uiMeta-genres': React.isValidElement(part) && part.key === 'genres' })}
                >
                    {part}
                </span>
            ))}
        </div>
    );
};

export default MetaLine;
