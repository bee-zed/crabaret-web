import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

import { appRouter } from 'components/router/appRouter';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { queryClient } from 'utils/query/queryClient';

/**
 * Opens the item's full menu (play from here, add to playlist, edit, delete, share, ...): the same command list the
 * legacy screens use, so every action stays in one place.
 */
export const showItemMenu = async (
    item: BaseItemDto,
    anchor: HTMLElement,
    onChange?: () => void,
    /** Where the item stands in a list that can select: adds "Select" to the menu */
    onSelect?: () => void
) => {
    const [ { default: itemContextMenu } ] = await Promise.all([ import('components/itemContextMenu') ]);
    const apiClient = item.ServerId ? ServerConnections.getApiClient(item.ServerId) : ServerConnections.currentApiClient();
    if (!apiClient) return;
    const user = await apiClient.getCurrentUser();

    try {
        const result = await itemContextMenu.show({
            item,
            positionTo: anchor,
            user,
            play: true,
            queue: true,
            playAllFromHere: false,
            queueAllFromHere: false,
            deleteItem: item.CanDelete === true,
            share: true,
            onSelect
        });

        if (result?.deleted) {
            const parentId = item.SeasonId || item.SeriesId || item.ParentId;
            if (parentId) await appRouter.showItem(parentId, item.ServerId);
            else await appRouter.goHome();
        }
        if (result?.updated || result?.deleted) {
            await queryClient.invalidateQueries({ queryKey: [ 'ui' ] });
            await queryClient.invalidateQueries({ queryKey: [ 'User' ] });
            onChange?.();
        }
    } catch {
        // The person closed the menu
    }
};

/** Opens the menu from a click handler; failures are logged, never thrown. */
export const openMenu = (item: BaseItemDto, anchor: HTMLElement, onChange?: () => void, onSelect?: () => void) => {
    showItemMenu(item, anchor, onChange, onSelect).catch(err => console.error('[itemMenu] failed to open', err));
};
