import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import TheatersRounded from '@mui/icons-material/TheatersRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC } from 'react';

import { openMenu } from 'apps/modern/components/media/itemMenu';
import WatchedButton from 'apps/modern/components/marking/WatchedButton';
import PlayButton from 'apps/modern/components/media/PlayButton';
import { canPlay } from 'apps/modern/utils/media';
import { playbackManager } from 'components/playback/playbackmanager';
import globalize from 'lib/globalize';

import type { TrackSelection } from './TrackPicker';
import { useUserDataToggles } from './useDetailsData';

interface ActionsProps {
    item: BaseItemDto
    playable?: BaseItemDto | null
    tracks: TrackSelection
}

/**
 * The actions under the title. One prominent Play (house rule U9); favourite, watched and "More" are icons kept together,
 * at the far right on phones. "More" opens the full command list shared with every other screen (R36).
 */
const DetailsActions: FC<ActionsProps> = ({ item, playable, tracks }) => {
    const { favorite } = useUserDataToggles(item);
    const isFavorite = !!item.UserData?.IsFavorite;
    const favoriteLabel = globalize.translate('Favorite');
    const hasTrailer = !!item.LocalTrailerCount || !!item.RemoteTrailers?.length;
    // A series or season has nothing to start until its next episode is known
    const isGroup = item.Type === BaseItemKind.Series || item.Type === BaseItemKind.Season;
    const target = playable ?? (isGroup ? undefined : item);
    const options = item.Id === target?.Id ? { ...tracks, mediaSourceId: tracks.mediaSourceId ?? item.MediaSources?.[0]?.Id } : undefined;

    return (
        <div className='uiHero-actions uiDetails-actions'>
            {target && canPlay(target) && <PlayButton item={item} playable={target} options={options} withRestart />}
            {hasTrailer && (
                <button type='button' className='uiActionButton' onClick={() => { playbackManager.playTrailers(item).catch(err => console.error('[DetailsView] trailer failed', err)); }}>
                    <TheatersRounded fontSize='small' />
                    <span>{globalize.translate('ButtonTrailer')}</span>
                </button>
            )}
            <div className='uiDetails-marks'>
                <Tooltip title={favoriteLabel}>
                    <button
                        type='button'
                        className='uiActionButton uiActionButton-icon'
                        aria-label={favoriteLabel}
                        aria-pressed={isFavorite}
                        aria-busy={favorite.isPending}
                        onClick={() => {
                            if (!favorite.isPending) favorite.mutate(isFavorite);
                        }}
                    >
                        {isFavorite ? <FavoriteRounded className='uiFavoriteOn' fontSize='small' /> : <FavoriteBorderRounded fontSize='small' />}
                    </button>
                </Tooltip>
                <WatchedButton item={item} />
                <Tooltip title={globalize.translate('ButtonMore')}>
                    <button
                        type='button'
                        className='uiActionButton uiActionButton-icon'
                        aria-label={globalize.translate('ButtonMore')}
                        aria-haspopup='menu'
                        onClick={e => openMenu(item, e.currentTarget)}
                    >
                        <MoreHorizRounded fontSize='small' />
                    </button>
                </Tooltip>
            </div>
        </div>
    );
};

export default DetailsActions;
