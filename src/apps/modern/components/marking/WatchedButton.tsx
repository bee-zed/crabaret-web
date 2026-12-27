import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import Tooltip from '@mui/material/Tooltip';
import classNames from 'classnames';
import React, { type FC, useState } from 'react';

import globalize from 'lib/globalize';

import { markWatched } from './mark';

/** Watched, as an icon: filled when it is; its name and tooltip say what pressing it does. */
const WatchedButton: FC<{ item: BaseItemDto, className?: string }> = ({ item, className }) => {
    const [ busy, setBusy ] = useState(false);
    const played = !!item.UserData?.Played;
    const label = globalize.translate(played ? 'MarkNotWatched' : 'MarkWatched');

    return (
        <Tooltip title={label}>
            <button
                type='button'
                className={classNames(className ?? 'uiActionButton uiActionButton-icon', 'uiWatched', { 'uiWatched-on': played })}
                aria-label={label}
                aria-busy={busy}
                onClick={() => {
                    if (busy) return;
                    setBusy(true);
                    markWatched([ item ], !played)
                        .catch(err => console.error('[WatchedButton] failed', err))
                        .finally(() => setBusy(false));
                }}
            >
                {played ? <CheckCircleRounded fontSize='small' /> : <CheckCircleOutlineRounded fontSize='small' />}
            </button>
        </Tooltip>
    );
};

export default WatchedButton;
