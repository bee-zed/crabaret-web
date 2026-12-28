/**
 * Notices that this sign-in was ended somewhere else (an administrator removed the device, or another program signed
 * it out) and goes to the sign-in page, also from the player.
 *
 * Jellyfin's two ways of asking the server report a refusal differently, and a paused player asks nothing at all, so
 * three things make this look: a request answered with 401 (either way), and the server closing the socket. None of
 * them is taken as proof: a restarting server closes the socket too. The server is asked once, and only 401 signs out.
 */
import { OutboundWebSocketMessageType, type WebSocketStatus } from '@jellyfin/sdk/lib/websocket';
import axios from 'axios';
import type { ApiClient } from 'jellyfin-apiclient';

import { playbackManager } from '@/components/playback/playbackmanager';
import { appRouter } from '@/components/router/appRouter';
import viewContainer from '@/components/viewContainer';
import { ServerConnections } from '@/lib/jellyfin-apiclient';
import Events from '@/utils/events';
import { queryClient } from '@/utils/query/queryClient';

const HTTP_UNAUTHORIZED = 401;

let isChecking = false;

/** Forgets the sign-in here; the server has ended it already, so there is nothing to tell it */
async function leave(apiClient: ApiClient) {
    const serverId = apiClient.serverId();

    if (playbackManager.getCurrentPlayer()) {
        await playbackManager.stop().catch((error: unknown) => {
            console.warn('[signedOutElsewhere] could not stop the player', error);
        });
    }

    const server = ServerConnections.getSavedServers().find((saved: { Id?: string }) => saved.Id === serverId);
    if (server) {
        server.AccessToken = null;
        server.UserId = null;
    }
    apiClient.setAuthenticationInfo();
    ServerConnections.getApi(serverId)?.update({ accessToken: '' });
    // This also writes the saved servers
    Events.trigger(ServerConnections, 'localusersignedout', [ { serverId } ]);

    queryClient.clear();
    viewContainer.reset();
    await appRouter.showLocalLogin(serverId);
}

async function check(apiClient: ApiClient | undefined) {
    const token = apiClient?.accessToken();
    const isSigningOut = (apiClient as (ApiClient & { isSigningOut?: boolean }) | undefined)?.isSigningOut;
    if (!apiClient || !token || isSigningOut || isChecking) return;

    isChecking = true;
    try {
        const response = await fetch(apiClient.getUrl('System/Info'), {
            headers: { Authorization: `MediaBrowser Token="${token}"` },
            cache: 'no-store'
        });
        // The person may have signed out or in again here meanwhile
        if (response.status === HTTP_UNAUTHORIZED && apiClient.accessToken() === token
            && !(apiClient as ApiClient & { isSigningOut?: boolean }).isSigningOut) await leave(apiClient);
    } catch (error) {
        // No answer says nothing about the sign-in
        console.warn('[signedOutElsewhere] could not ask the server', error);
    } finally {
        isChecking = false;
    }
}

const watched = new WeakSet<object>();

function watchSocket(apiClient: ApiClient) {
    const api = ServerConnections.getApi(apiClient.serverId());
    if (!api || watched.has(api)) return;
    watched.add(api);

    // Listening to anything makes the socket exist
    api.subscribe([ OutboundWebSocketMessageType.ServerShuttingDown ], () => { /* only the socket is wanted */ });
    // The SDK keeps the socket to itself
    const { webSocket } = api as unknown as { webSocket?: { onStatusChange: (listener: (status: WebSocketStatus | string) => void) => void } };
    webSocket?.onStatusChange(status => {
        if (status === 'disconnected') void check(ServerConnections.currentApiClient());
    });
}

const onRequestFail = function (this: ApiClient, _e: unknown, data: { status?: number }) {
    if (data.status === HTTP_UNAUTHORIZED) void check(this);
};

export function watchSignIn() {
    const watchRequests = (apiClient: ApiClient) => {
        Events.on(apiClient, 'requestfail', onRequestFail);
    };
    ServerConnections.getApiClients().forEach(watchRequests);
    Events.on(ServerConnections, 'apiclientcreated', (_e: unknown, apiClient: ApiClient) => watchRequests(apiClient));

    // The SDK's requests all go through the one shared axios
    axios.interceptors.response.use(undefined, error => {
        if (error?.response?.status === HTTP_UNAUTHORIZED) void check(ServerConnections.currentApiClient());
        return Promise.reject(error);
    });

    Events.on(ServerConnections, 'localusersignedin', () => {
        const apiClient = ServerConnections.currentApiClient();
        if (apiClient) watchSocket(apiClient);
    });
    const apiClient = ServerConnections.currentApiClient();
    if (apiClient?.accessToken()) watchSocket(apiClient);
}
