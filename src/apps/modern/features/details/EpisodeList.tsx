import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import classNames from 'classnames';
import React, { type FC } from 'react';
import { Link } from 'react-router-dom';

import Artwork from 'apps/modern/components/media/Artwork';
import WatchedButton from 'apps/modern/components/marking/WatchedButton';
import { openMenu } from 'apps/modern/components/media/itemMenu';
import { canResume, formatRuntime, getArt, getDetailsUrl, getProgress, getTimeLeft, playItem } from 'apps/modern/utils/media';
import SelectBox from 'apps/modern/components/selection/SelectBox';
import { startSelection, toggleSelected } from 'apps/modern/components/selection/store';
import { useSelectableList, useSelection } from 'apps/modern/components/selection/useSelection';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

interface EpisodeListProps {
    episodes?: BaseItemDto[]
    isLoading?: boolean
    /** The episode Play starts, marked in the list. */
    currentId?: string | null
}

/**
 * A season's episodes as rows: the still (with Play on it), number and name, length and air date, the start of the
 * overview, and watched or progress. The row opens the episode.
 */
const EpisodeList: FC<EpisodeListProps> = ({ episodes, isLoading = false, currentId }) => {
    const { api } = useApi();
    const { active, selected } = useSelection();
    useSelectableList(episodes);

    if (isLoading && !episodes?.length) {
        return (
            <ol className='uiEpisodes' aria-hidden='true'>
                {Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className='uiEpisode'>
                        <div className='uiEpisode-still uiSkeleton' />
                        <div className='uiEpisode-text'>
                            <div className='uiSkeleton uiSkeleton-line' style={{ width: '40%' }} />
                            <div className='uiSkeleton uiSkeleton-line' style={{ width: '85%' }} />
                            <div className='uiSkeleton uiSkeleton-line' style={{ width: '70%' }} />
                        </div>
                    </li>
                ))}
            </ol>
        );
    }

    if (!episodes?.length) return <p className='uiEmpty'>{globalize.translate('MessageNoItemsAvailable')}</p>;

    return (
        <ol className={classNames('uiEpisodes', { 'uiEpisodes-selecting': active })}>
            {episodes.map(episode => {
                const progress = getProgress(episode);
                const runtime = formatRuntime(episode.RunTimeTicks);
                const aired = episode.PremiereDate ?
                    new Date(episode.PremiereDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) :
                    undefined;
                const resume = canResume(episode);

                return (
                    <li
                        key={episode.Id}
                        className={classNames('uiEpisode', {
                            'uiEpisode-current': episode.Id === currentId,
                            'uiEpisode-selected': selected.has(episode.Id!)
                        })}
                    >
                        <Link
                            to={getDetailsUrl(episode)}
                            className='uiEpisode-link'
                            aria-label={episode.Name ?? ''}
                            onClick={e => {
                                if (!active) return;
                                e.preventDefault();
                                toggleSelected(episode);
                            }}
                            onContextMenu={e => {
                                // Press and hold on a touch screen
                                if (!window.matchMedia?.('(hover: none)').matches) return;
                                e.preventDefault();
                                startSelection(episode);
                            }}
                        />
                        <SelectBox item={episode} />
                        <div className='uiEpisode-still'>
                            <Artwork art={getArt(api, episode, 'Thumb', 480)} />
                            <button
                                type='button'
                                className='uiEpisode-play'
                                onClick={() => playItem(episode, { resume })}
                                aria-label={`${globalize.translate(resume ? 'ButtonResume' : 'Play')} ${episode.Name ?? ''}`}
                                title={globalize.translate(resume ? 'ButtonResume' : 'Play')}
                            >
                                <PlayArrowRounded />
                            </button>
                            {progress != null && progress > 0 && progress < 100 && (
                                <span className='uiCard-progress' aria-hidden='true'><span style={{ width: `${progress}%` }} /></span>
                            )}
                        </div>
                        <div className='uiEpisode-text'>
                            <div className='uiEpisode-titleRow'>
                                <h3 className='uiEpisode-title'>
                                    {episode.IndexNumber != null && <span className='uiEpisode-number'>{episode.IndexNumber}.</span>}
                                    {episode.Name}
                                </h3>
                            </div>
                            <div className='uiEpisode-meta'>
                                {[ runtime, aired, resume ? getTimeLeft(episode) : undefined ].filter(Boolean).join(' · ')}
                            </div>
                            {episode.Overview && <p className='uiEpisode-overview'>{episode.Overview}</p>}
                        </div>
                        <div className='uiEpisode-actions'>
                            <WatchedButton item={episode} className='uiEpisode-more' />
                            <button
                                type='button'
                                className='uiEpisode-more'
                                onClick={e => openMenu(episode, e.currentTarget, undefined, () => startSelection(episode))}
                                aria-label={globalize.translate('ButtonMore')}
                            >
                                <MoreHorizRounded />
                            </button>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
};

export default EpisodeList;
