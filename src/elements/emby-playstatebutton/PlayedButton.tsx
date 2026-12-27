import type { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import React, { type FC, useCallback } from 'react';
import IconButton from '@mui/material/IconButton';
import CheckIcon from '@mui/icons-material/Check';

import { markWatched } from 'apps/modern/components/marking/mark';
import { ItemAction } from 'constants/itemAction';
import globalize from 'lib/globalize';

interface PlayedButtonProps {
    className?: string;
    isPlayed : boolean | undefined;
    itemId: string | null | undefined;
    itemType: string | null | undefined,
    queryKey?: QueryKey
}

const PlayedButton: FC<PlayedButtonProps> = ({
    className,
    isPlayed = false,
    itemId,
    itemType,
    queryKey
}) => {
    const queryClient = useQueryClient();
    const title = globalize.translate(isPlayed ? 'MarkNotWatched' : 'MarkWatched');

    // Marking goes the one way of the app: a whole series too can be undone
    const onClick = useCallback(async () => {
        try {
            if (!itemId) {
                throw new Error('Item has no Id');
            }

            await markWatched([ { Id: itemId, Type: itemType as BaseItemKind } ], !isPlayed);
            await queryClient.invalidateQueries({ queryKey, type: 'all', refetchType: 'active' });
        } catch (e) {
            console.error(e);
        }
    }, [itemId, itemType, isPlayed, queryClient, queryKey]);

    return (
        <IconButton
            data-action={ItemAction.None}
            title={title}
            aria-label={title}
            className={className}
            size='small'
            onClick={onClick}
        >
            <CheckIcon
                color={isPlayed ? 'error' : undefined}
            />
        </IconButton>
    );
};

export default PlayedButton;
