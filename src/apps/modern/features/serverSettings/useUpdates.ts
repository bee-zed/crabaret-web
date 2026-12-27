import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { useApi } from 'hooks/useApi';

import { call } from './useServerSettings';

export interface ServerUpdate {
    /** False when a store updates the server's app */
    Supported: boolean
    On: boolean
    Version: string
    Platform: 'android' | 'windows' | 'linux'
    CheckedAt: number | null
    IsNewer: boolean
    /** Only when it is newer */
    Newest: string | null
    Notes: string | null
    /** Why a check by hand found nothing, in words */
    Problem: string | null
}

const QUERY_KEY = 'ServerUpdate';

/** What the server knows about newer versions of itself. Null on servers that cannot tell. Only for administrators. */
export const useUpdates = () => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY ],
        queryFn: async () => {
            try {
                return await call<ServerUpdate>(api!, 'GET', '/Crabaret/Update');
            } catch (e) {
                if (isAxiosError(e) && e.response?.status === 404) return null;
                throw e;
            }
        },
        enabled: !!api,
        retry: false
    });
};

export const useCheckUpdates = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => call<ServerUpdate>(api!, 'POST', '/Crabaret/Update'),
        onSuccess: data => queryClient.setQueryData([ QUERY_KEY ], data)
    });
};

export const useSwitchUpdates = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (checkUpdates: boolean) => call(api!, 'POST', '/Crabaret/Settings', { checkUpdates }),
        onSettled: () => queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] })
    });
};
