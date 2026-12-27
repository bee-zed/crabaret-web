import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import globalize from 'lib/globalize';
import type { OwnUser } from 'types/ownUser';

import { changedDetails, isUsernameError } from '../userDetails';
import { getUserErrorText, useSaveUser } from '../useSaveUser';

interface UserDetailsFormProps {
    user: OwnUser
    /** Administrators may change usernames, also their own */
    canEditUsername: boolean
}

/** Somebody's own username, display name and email address, with one button for all three */
const UserDetailsForm: FC<UserDetailsFormProps> = ({ user, canEditUsername }) => {
    const save = useSaveUser(user.Id);
    const [ username, setUsername ] = useState(user.Username ?? '');
    const [ name, setName ] = useState(user.Name ?? '');
    const [ email, setEmail ] = useState(user.Email ?? '');
    const { reset } = save;
    const onUsernameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        setUsername(e.target.value);
        reset();
    }, [ reset ]);
    const onNameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setName(e.target.value), []);
    const onEmailChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value), []);

    const changed = changedDetails(user, { Username: username, Name: name, Email: email });
    const isChanged = Object.keys(changed).length > 0;
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate(changedDetails(user, { Username: username, Name: name, Email: email }));
    }, [ email, name, save, user, username ]);

    const errorText = save.isError ? getUserErrorText(save.error) : undefined;
    const usernameError = save.isError && isUsernameError(save.variables, save.error) ? errorText : undefined;
    const usernameHelp = globalize.translate(canEditUsername ? 'PersonUsernameOwn' : 'PersonUsernameSelf');

    return (
        <form onSubmit={onSubmit} className='userProfileDetails'>
            <h2>{globalize.translate('HeaderAboutYou')}</h2>
            <Stack spacing={3}>
                <TextField
                    required={canEditUsername}
                    disabled={!canEditUsername}
                    label={globalize.translate('LabelUsername')}
                    value={username}
                    onChange={onUsernameChange}
                    error={!!usernameError}
                    helperText={usernameError ?? usernameHelp}
                    slotProps={{ htmlInput: { maxLength: 40, autoCapitalize: 'none', autoComplete: 'username', spellCheck: false } }}
                />
                <TextField required label={globalize.translate('LabelDisplayName')} value={name} onChange={onNameChange} helperText={globalize.translate('PersonNameHelp')} slotProps={{ htmlInput: { maxLength: 60 } }} />
                <TextField type='email' label={globalize.translate('PersonEmail')} value={email} onChange={onEmailChange} autoComplete='email' />
                {errorText && !usernameError && <Alert severity='error'>{errorText}</Alert>}
                {save.isSuccess && <Alert severity='success'>{globalize.translate('SettingsSaved')}</Alert>}
                <Button type='submit' loading={save.isPending} disabled={!isChanged || !name.trim() || !username.trim()} sx={{ alignSelf: 'flex-start' }}>{globalize.translate('Save')}</Button>
            </Stack>
        </form>
    );
};

export default UserDetailsForm;
