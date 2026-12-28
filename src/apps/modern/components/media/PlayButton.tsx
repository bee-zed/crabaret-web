import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import ReplayRounded from '@mui/icons-material/ReplayRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import Tooltip from '@mui/material/Tooltip';
import classNames from 'classnames';
import React, { type FC } from 'react';

import { canResume, getEpisodeNumber, getProgress, getTimeLeft, type PlayOptions, playItem } from 'apps/modern/utils/media';
import globalize from 'lib/globalize';

interface PlayButtonProps {
    item: BaseItemDto
    /** The item that actually plays, when it differs (a series plays its next episode). */
    playable?: BaseItemDto
    options?: Omit<PlayOptions, 'resume'>
    size?: 'large' | 'medium'
    className?: string
    /** Adds a "Play from beginning" part to the button when the item can be resumed. */
    withRestart?: boolean
}

/**
 * The one prominent action of a screen (house rule U9): it says what will happen.
 * "Play", or "Resume · 14 min left" with the progress drawn inside the button.
 */
const PlayButton: FC<PlayButtonProps> = ({ item, playable = item, options, size = 'large', className, withRestart = false }) => {
    const resume = canResume(playable);
    const progress = resume ? getProgress(playable) : undefined;
    const verb = resume ? globalize.translate('ButtonResume') : globalize.translate('Play');
    // For a series or a season the button says which episode it starts
    const episode = playable !== item && playable.Type === BaseItemKind.Episode ? getEpisodeNumber(playable) : undefined;
    const label = [ verb, episode ].filter(Boolean).join(' ');
    const detail = resume ? getTimeLeft(playable) : undefined;

    const button = (
        <button
            type='button'
            className={classNames('uiPlayButton', `uiPlayButton-${size}`, { 'uiPlayButton-split': withRestart && resume }, className)}
            onClick={e => playItem(playable, { ...options, resume }, e.currentTarget)}
            aria-label={detail ? `${label}, ${detail}` : label}
        >
            <PlayArrowRounded className='uiPlayButton-icon' />
            <span className='uiPlayButton-text'>
                <span className='uiPlayButton-label'>{label}</span>
                {detail && <span className='uiPlayButton-detail'>{detail}</span>}
            </span>
            {progress != null && (
                <span className='uiPlayButton-progress' aria-hidden='true'>
                    <span style={{ width: `${progress}%` }} />
                </span>
            )}
        </button>
    );

    if (!withRestart || !resume) return button;

    const restartLabel = globalize.translate('PlayFromBeginning');
    return (
        <span className='uiPlayGroup'>
            {button}
            <Tooltip title={restartLabel}>
                <button
                    type='button'
                    className='uiPlayButton-restart'
                    onClick={e => playItem(playable, { ...options, resume: false }, e.currentTarget)}
                    aria-label={restartLabel}
                >
                    <ReplayRounded />
                </button>
            </Tooltip>
        </span>
    );
};

export default PlayButton;
