import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Api } from '@jellyfin/sdk';
import { isAxiosError, type Method } from 'axios';
import { useEffect } from 'react';

import { QUERY_KEY as SYSTEM_INFO_QUERY_KEY } from 'hooks/useSystemInfo';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

export { formatBytes } from './formatBytes';

export interface ServerFolder {
    /** Missing on servers from before users could be limited to folders */
    id?: string
    name: string
    /** A LibraryKind, or one that a newer server knows */
    kind: string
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
    /** The cache of converted films: the most it may take, how long it keeps a film that nobody
     * watches, and the free space it leaves. Missing on servers from before it. */
    cacheGb?: number
    cacheDays?: number
    cacheSpareGb?: number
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
    /** The server runs on a phone, which can make smaller copies and convert films itself */
    canPrepare: boolean
    /** The server has the converter add-on to convert with. Missing on servers from before it. */
    canConvertLive?: boolean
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

/** The last measure of one size */
export interface ConverterSpeed {
    Height: number
    /** Seconds of film made for each second of work */
    Speed: number
    /** Unix seconds */
    Measured: number
    /** A smaller size is given instead, where there is one */
    TooSlow: boolean
    /** Unix seconds: when a size that is too slow is tried again. The wait grows with each slow measure in a row. */
    TriedAgain: number | null
}

/** The converter add-on: an FFmpeg that converts films */
export interface ConverterStatus {
    State: 'unavailable' | 'absent' | 'downloading' | 'testing' | 'ready' | 'failed'
    /** Already on the computer, brought by the server's package, or added from here */
    Source: 'system' | 'included' | 'added' | null
    Version: string | null
    /** Whether that FFmpeg converts a film's picture too, and why not. Missing on servers that
     * convert only the sound. */
    Pictures?: boolean
    PicturesWhy?: string | null
    /** How fast this server has converted pictures, by the size they got */
    Speeds?: ConverterSpeed[]
    DownloadBytes: number | null
    InstalledBytes: number | null
    /** While downloading: how many of the DownloadBytes are here */
    Done: number | null
    CanInstall: boolean
    /** There is a downloaded FFmpeg that can be removed, whether it is in use or not */
    Added: boolean
    /** The FFmpeg in use is the one that the server's config file names */
    Configured: boolean
    Why: string | null
    /** Where the source code and licence of the FFmpeg to download are; null when there is none */
    About: string | null
}

export type ConverterAction = 'install' | 'test' | 'remove' | 'forget';

const CONVERTER_KEY = 'Converter';

const CONVERTER_CALLS: Record<ConverterAction, [ Method, string ]> = {
    install: [ 'POST', '/Crabaret/Converter/Install' ],
    test: [ 'POST', '/Crabaret/Converter/Test' ],
    remove: [ 'DELETE', '/Crabaret/Converter' ],
    forget: [ 'DELETE', '/Crabaret/Converter/Speeds' ]
};

/** Null on servers from before the converter. Only for administrators. */
export const useConverterStatus = () => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ CONVERTER_KEY ],
        queryFn: async () => {
            try {
                return await call<ConverterStatus>(api!, 'GET', '/Crabaret/Converter');
            } catch (e) {
                if (isAxiosError(e) && e.response?.status === 404) return null;
                throw e;
            }
        },
        enabled: !!api,
        retry: false,
        // Answers are kept between visits, and this one changes without the app: ask every time
        staleTime: 0,
        // Followed only while something is happening
        refetchInterval: ({ state: { data } }) => (
            data?.State === 'downloading' || data?.State === 'testing' ? 1000 : false
        )
    });
};

/** As useConverterStatus, and asks for the settings again when the converter changes */
export const useConverter = () => {
    const queryClient = useQueryClient();
    const query = useConverterStatus();

    // What can be converted, as the settings say it, changes with the converter
    const state = query.data?.State;
    useEffect(() => {
        if (state) void queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });
    }, [ state, queryClient ]);

    return query;
};

export const useConverterAction = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (action: ConverterAction) => call(api!, ...CONVERTER_CALLS[action]),
        onSettled: () => Promise.all([ CONVERTER_KEY, QUERY_KEY ].map(key => (
            queryClient.invalidateQueries({ queryKey: [ key ] })
        )))
    });
};

/** One film in one quality, as the server's cache holds it */
export interface CachedGroup {
    Id: string
    Kind: string
    /** The item's id */
    Owner: string
    /** Null when the item is no longer in the library */
    Name: string | null
    Width: number | null
    Height: number | null
    /** Picture bits a second */
    BitRate: number | null
    HasSound: boolean | null
    Bytes: number
    /** Stored pieces */
    Pieces: number
    /** Unix seconds */
    LastUsed: number
    Pinned: boolean
    /** Somebody watches it */
    Open: boolean
}

export interface CacheReport {
    Limits: { TotalBytes: number, Days: number, SpareBytes: number }
    Bytes: number
    FreeBytes: number
    Kinds: { Kind: string, Bytes: number, LimitBytes: number }[]
    /** The most recently used first */
    Groups: CachedGroup[]
    /** What fills the cache on this server: the phone's converting, an FFmpeg that converts pictures, or nothing */
    FilledBy: 'phone' | 'ffmpeg' | null
}

export type CacheAction =
    { type: 'keep', id: string, isKept: boolean } |
    { type: 'remove', id: string } |
    { type: 'empty' };

/* Below the settings' key, so that saving a setting also asks for the cache again: a lower limit
 * makes room at once */
const CACHE_KEY = [ QUERY_KEY, 'Cache' ];

/** Null on servers from before the cache. Only for administrators. */
export const useCache = () => {
    const { api } = useApi();

    return useQuery({
        queryKey: CACHE_KEY,
        queryFn: async () => {
            try {
                return await call<CacheReport>(api!, 'GET', '/Crabaret/Cache');
            } catch (e) {
                if (isAxiosError(e) && e.response?.status === 404) return null;
                throw e;
            }
        },
        enabled: !!api,
        retry: false,
        // Films are added without the app: ask every time
        staleTime: 0,
        // Followed only while somebody watches
        refetchInterval: ({ state: { data } }) => (data?.Groups.some(group => group.Open) ? 10_000 : false)
    });
};

const cacheCall = (action: CacheAction): [ Method, string ] => {
    switch (action.type) {
        case 'keep': return [ action.isKept ? 'POST' : 'DELETE', `/Crabaret/Cache/Pin/${action.id}` ];
        case 'remove': return [ 'DELETE', `/Crabaret/Cache?group=${action.id}` ];
        case 'empty': return [ 'DELETE', '/Crabaret/Cache' ];
    }
};

export const useCacheAction = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (action: CacheAction) => call(api!, ...cacheCall(action)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: CACHE_KEY })
    });
};

export const getErrorText = (e: unknown) => (
    e instanceof Error && !isAxiosError(e) ? e.message : globalize.translate('ErrorDefault')
);
