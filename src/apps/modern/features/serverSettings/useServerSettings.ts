import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Api } from '@jellyfin/sdk';
import { isAxiosError, type Method } from 'axios';

import { QUERY_KEY as SYSTEM_INFO_QUERY_KEY } from 'hooks/useSystemInfo';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

export interface ServerFolder {
    /** Missing on servers from before users could be limited to folders */
    id?: string
    name: string
    kind: 'movies' | 'tvshows'
    /** The first folder */
    path: string
    /** All folders, the first one first. Missing on servers from before a library could have several. */
    paths?: string[]
    items?: number
}

export interface ServerValues {
    serverName: string
    port: number
    discovery: boolean
    mediaSignIn: boolean
    /** The key itself never leaves the server */
    hasTmdbKey: boolean
    prepare: boolean
    prepareGb: number
    convertLive: boolean
    /** Missing on servers from before it existed */
    openSignUp?: boolean
    /** New accounts wait for an administrator */
    signUpApproval?: boolean
    /** What new people see when nobody has to approve them */
    signUpAllFolders?: boolean
    signUpFolders?: string[]
    /** Missing on servers from before it existed */
    checkUpdates?: boolean
    libraries: ServerFolder[]
}

export interface ServerSettings {
    values: ServerValues
    prepared: { ready: number, bytes: number, waiting: number, full: boolean, refused: { name: string, reason: string }[] }
    converting: { name: string, percent: number, why: string } | null
    details: { done: number, total: number, problem?: string } | null
    scan: { running: boolean, finishedAt: number, problems: string[] }
    /** How many people wait for approval */
    waiting?: number
    canPrepare: boolean
    restartsItself: boolean
}

export interface FolderList {
    path: string
    parent: string | null
    videos: number
    folders: { name: string, path: string }[]
}

export interface SaveResult {
    restarting: boolean
    needsRestart: boolean
    port: number
}

export const QUERY_KEY = 'ServerSettings';

export const call = async <T>(api: Api, method: Method, path: string, data?: unknown): Promise<T> => {
    try {
        const response = await api.axiosInstance.request<T>({
            method,
            url: api.getUri(path),
            data,
            headers: { Authorization: api.authorizationHeader }
        });
        return response.data;
    } catch (e) {
        // The server explains in words what is wrong
        const reason = isAxiosError<{ error?: string }>(e) ? e.response?.data?.error : undefined;
        throw reason ? new Error(reason) : e;
    }
};

/**
 * The settings of a server that keeps them itself (Crabaret). Null on a Jellyfin server, which has its own settings screens.
 * Only for administrators.
 */
export const useServerSettings = () => {
    const { api, user } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY ],
        queryFn: async () => {
            try {
                return await call<ServerSettings>(api!, 'GET', '/Crabaret/Settings');
            } catch (e) {
                if (isAxiosError(e) && e.response?.status === 404) return null;
                throw e;
            }
        },
        enabled: !!api && !!user?.Policy?.IsAdministrator,
        retry: false,
        // Work that is going on is followed; otherwise it stays quiet, to leave the server asleep
        refetchInterval: ({ state: { data } }) => (
            data && (data.scan.running || data.values.prepare || (data.details && !data.details.problem && data.details.done < data.details.total)) ? 4000 : false
        )
    });
};

export const useSaveServerSettings = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (values: Partial<ServerValues> & { tmdbKey?: string }) => call<SaveResult>(api!, 'POST', '/Crabaret/Settings', values),
        onSuccess: () => Promise.all([ QUERY_KEY, SYSTEM_INFO_QUERY_KEY ].map(key => (
            queryClient.invalidateQueries({ queryKey: [ key ] })
        )))
    });
};

export const useDeletePrepared = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => call(api!, 'DELETE', '/Crabaret/Prepared'),
        onSettled: () => queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] })
    });
};

export const useScanFolders = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => call(api!, 'POST', '/Library/Refresh'),
        onSettled: () => queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] })
    });
};

export const useServerFolders = (path: string, isEnabled: boolean) => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY, 'Folders', path ],
        queryFn: () => call<FolderList>(api!, 'GET', `/Crabaret/Folders?path=${encodeURIComponent(path)}`),
        enabled: !!api && isEnabled,
        retry: false,
        staleTime: 0
    });
};

export const getErrorText = (e: unknown) => (
    e instanceof Error && !isAxiosError(e) ? e.message : globalize.translate('ErrorDefault')
);

export const formatBytes = (bytes: number) => (
    bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`
);
