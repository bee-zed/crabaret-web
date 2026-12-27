import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';

import { changedDetails, isUsernameError } from './userDetails';

const refusal = (data: string) => new AxiosError('400', undefined, undefined, undefined, { data } as AxiosResponse);

describe('changedDetails', () => {
    const user = { Username: 'anna', Name: 'Anna', Email: '' };

    it('sends only what is different', () => {
        expect(changedDetails(user, { Username: 'anna', Name: ' Anna B ', Email: '' })).toEqual({ Name: 'Anna B' });
        expect(changedDetails(user, { ...user })).toEqual({});
    });

    it('sees a change of capitals, and an address that was taken away', () => {
        expect(changedDetails({ ...user, Email: 'a@b.c' }, { Username: 'Anna', Name: 'Anna', Email: '' })).toEqual({ Username: 'Anna', Email: '' });
    });

    it('does not mind a server that keeps no address', () => {
        expect(changedDetails({ Username: 'anna', Name: 'Anna' }, { Username: 'anna', Name: 'Anna', Email: '' })).toEqual({});
    });
});

describe('isUsernameError', () => {
    it('tells the username from the other fields', () => {
        expect(isUsernameError({ Username: 'other' }, refusal('That username is taken.'))).toBe(true);
        expect(isUsernameError({ Username: 'other', Email: 'x' }, refusal('That is not an email address.'))).toBe(false);
        expect(isUsernameError({ Email: 'x' }, refusal('That username is taken.'))).toBe(false);
        expect(isUsernameError({ Username: 'other' }, new Error('no connection'))).toBe(false);
    });
});
