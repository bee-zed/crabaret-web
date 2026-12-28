import { OutboundWebSocketMessageType } from '@jellyfin/sdk/lib/websocket';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, type FC } from 'react';

import { EventType } from 'constants/eventType';
import { useApi } from 'hooks/useApi';
import Events from 'utils/events';

/** Component that handles mapping events to query client actions. */
const QueryClientEventHandler: FC = () => {
    const queryClient = useQueryClient();
    const { api, user } = useApi();

    const clearQueries = useCallback(() => (
        queryClient.clear()
    ), [queryClient]);

    const invalidateItemQueries = useCallback(() => (
        queryClient.invalidateQueries({
            queryKey: ['User', user?.Id, 'Items']
        })
    ), [queryClient, user?.Id]);

    useEffect(() => {
        Events.on(document, EventType.LANGUAGE_CHANGE, clearQueries);

        return () => {
            Events.off(document, EventType.LANGUAGE_CHANGE, clearQueries);
        };
    }, [clearQueries]);

    useEffect(() => {
        Events.on(document, EventType.REFRESH_NEEDED, invalidateItemQueries);

        return () => {
            Events.off(document, EventType.REFRESH_NEEDED, invalidateItemQueries);
        };
    }, [invalidateItemQueries]);

    useEffect(() => (
        api?.subscribe([OutboundWebSocketMessageType.UserDataChanged], invalidateItemQueries)
    ), [api, invalidateItemQueries]);

    // The server says so after a scan that found something else: a library or a folder added or
    // removed, or new files. Every list may show it, also views in the sidebar and rows on home,
    // and they are kept over a reload, so all are asked again.
    useEffect(() => (
        api?.subscribe([OutboundWebSocketMessageType.LibraryChanged], () => {
            void queryClient.invalidateQueries();
        })
    ), [api, queryClient]);

    return null;
};

export default QueryClientEventHandler;
