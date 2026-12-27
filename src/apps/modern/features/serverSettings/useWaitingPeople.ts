import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';
import { QUERY_KEY as USERS_QUERY_KEY } from 'hooks/useUsers';

import type { FolderAccess } from './useSaveUser';
import { call, QUERY_KEY as SETTINGS_QUERY_KEY } from './useServerSettings';

/** Somebody who made an account and cannot sign in until an administrator approves it */
export interface WaitingPerson {
    Id: string
    Username: string
    Name: string
    Email: string
    Since: string
}

const QUERY_KEY = 'WaitingPeople';

export const useWaitingPeople = (isEnabled: boolean) => {
    const { api } = useApi();

    return useQuery({
        queryKey: [ QUERY_KEY ],
        queryFn: () => call<WaitingPerson[]>(api!, 'GET', '/Crabaret/Waiting'),
        enabled: !!api && isEnabled,
        staleTime: 0
    });
};

/** Approves somebody for the given folders, or removes the account when none are given */
export const useDecideWaiting = () => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, access }: { id: string, access?: FolderAccess }) => (
            call<void>(api!, access ? 'POST' : 'DELETE', `/Crabaret/Waiting/${id}`, access)
        ),
        // Also after a failure: another administrator may have decided already
        onSettled: () => Promise.all([ QUERY_KEY, USERS_QUERY_KEY, SETTINGS_QUERY_KEY ].map(key => (
            queryClient.invalidateQueries({ queryKey: [ key ] })
        )))
    });
};
