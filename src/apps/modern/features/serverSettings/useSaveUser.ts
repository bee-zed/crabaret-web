import type { Api } from '@jellyfin/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { QUERY_KEY as USER_QUERY_KEY } from 'hooks/api/useUser';
import { useApi } from 'hooks/useApi';
import { QUERY_KEY as USERS_QUERY_KEY } from 'hooks/useUsers';
import globalize from 'lib/globalize';
import type { OwnUser } from 'types/ownUser';

import type { UserDetails } from './userDetails';

/** The folders somebody may see, in the names of the user's policy */
export interface FolderAccess {
    EnableAllFolders: boolean
    EnabledFolders: string[]
}

/** Changes only what is given, or makes a new user when there is no id */
export const sendUser = async (api: Api, details: UserDetails & { Password?: string, Policy?: FolderAccess }, id?: string) => (
    await api.axiosInstance.post<OwnUser>(api.getUri(id ? `/Users/${id}` : '/Users/New'), details, {
        headers: { Authorization: api.authorizationHeader }
    })
).data;

export const useSaveUser = (id?: string) => {
    const { api } = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (details: UserDetails) => sendUser(api!, details, id),
        onSuccess: () => Promise.all([ USER_QUERY_KEY, USERS_QUERY_KEY ].map(key => (
            queryClient.invalidateQueries({ queryKey: [ key ] })
        )))
    });
};

/** The server says in words what is wrong with a user */
export const getUserErrorText = (e: unknown) => (
    isAxiosError(e) && typeof e.response?.data === 'string' && e.response.data ? e.response.data : globalize.translate('ErrorDefault')
);
