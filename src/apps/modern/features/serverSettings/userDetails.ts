import { isAxiosError } from 'axios';

import type { OwnUser } from 'types/ownUser';

export type UserDetails = Pick<OwnUser, 'Username' | 'Name' | 'Email'>;

/** Only what is different: the server leaves everything else as it is */
export const changedDetails = (user: UserDetails, to: UserDetails): UserDetails => Object.fromEntries(
    Object.entries(to)
        .map(([ key, value ]) => [ key, (value ?? '').trim() ])
        .filter(([ key, value ]) => value !== (user[key as keyof UserDetails] ?? ''))
);

/** A username that is taken or not allowed. The server says so in a sentence, and nothing else it says names the username. */
export const isUsernameError = (sent: UserDetails | undefined, e: unknown) => (
    sent?.Username !== undefined && isAxiosError(e) && /username/i.test(`${e.response?.data}`)
);
