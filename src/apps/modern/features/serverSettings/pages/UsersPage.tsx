import Add from '@mui/icons-material/Add';
import { getUserApi } from '@jellyfin/sdk/lib/utils/api/user-api';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import { useDeleteUser } from 'apps/dashboard/features/users/api/useDeleteUser';
import ConfirmDialog from 'components/ConfirmDialog';
import PasswordField from 'components/password/PasswordField';
import { QUERY_KEY as USER_QUERY_KEY } from 'hooks/api/useUser';
import { useApi } from 'hooks/useApi';
import { QUERY_KEY, useUsers } from 'hooks/useUsers';
import globalize from 'lib/globalize';
import type { OwnUser } from 'types/ownUser';

import FolderAccessField from '../components/FolderAccessField';
import SettingsPage from '../components/SettingsPage';
import SwitchField from '../components/SwitchField';
import WaitingPeople from '../components/WaitingPeople';
import { type FolderAccess, getUserErrorText, sendUser } from '../useSaveUser';
import { getErrorText, type ServerFolder, type ServerSettings, type ServerValues, useSaveServerSettings } from '../useServerSettings';
import { useWaitingPeople } from '../useWaitingPeople';

interface PersonDialogProps {
    /** The person to change, or nobody for a new one */
    person?: OwnUser
    /** Undefined on a server that has no limits per user */
    folders?: ServerFolder[]
    onClose: () => void
}

const PersonDialog: FC<PersonDialogProps> = ({ person, folders, onClose }) => {
    const { api, user: me } = useApi();
    const queryClient = useQueryClient();
    const deleteUser = useDeleteUser();
    const [ name, setName ] = useState(person?.Name ?? '');
    const [ username, setUsername ] = useState(person?.Username ?? '');
    const [ email, setEmail ] = useState(person?.Email ?? '');
    const [ password, setPassword ] = useState('');
    const [ isAdmin, setIsAdmin ] = useState(!!person?.Policy?.IsAdministrator);
    const [ access, setAccess ] = useState<FolderAccess>({
        EnableAllFolders: person?.Policy?.EnableAllFolders ?? true,
        EnabledFolders: person?.Policy?.EnabledFolders ?? []
    });
    const [ isDeleting, setIsDeleting ] = useState(false);
    const isMe = !!person && person.Id === me?.Id;

    const save = useMutation({
        mutationFn: async () => {
            const users = getUserApi(api!);
            const details = { Username: username.trim(), Name: name.trim() || username.trim(), Email: email.trim() };
            const saved = person ?? await sendUser(api!, { ...details, Password: password, ...(folders && { Policy: access }) });
            if (person) await sendUser(api!, details, person.Id);
            if (!saved.Id || !saved.Policy) throw new Error('the server sent no user');
            const hasOtherFolders = !!folders && !!person && !isAdmin && (
                access.EnableAllFolders !== saved.Policy.EnableAllFolders
                || access.EnabledFolders.join() !== (saved.Policy.EnabledFolders ?? []).join()
            );
            if (hasOtherFolders || isAdmin !== !!saved.Policy.IsAdministrator) {
                await users.updateUserPolicy({ userId: saved.Id, userPolicy: { ...saved.Policy, ...(folders && access), IsAdministrator: isAdmin } });
            }
            if (person && password) await users.updateUserPassword({ userId: saved.Id, updateUserPassword: { NewPw: password } });
        },
        onSuccess: onClose,
        // Also after a failure: the person may exist by then
        onSettled: () => Promise.all([ QUERY_KEY, USER_QUERY_KEY ].map(key => queryClient.invalidateQueries({ queryKey: [ key ] })))
    });

    const onNameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setName(e.target.value), []);
    const onUsernameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value), []);
    const onEmailChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value), []);
    const onPasswordChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value), []);
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate();
    }, [ save ]);
    const openConfirm = useCallback(() => setIsDeleting(true), []);
    const closeConfirm = useCallback(() => setIsDeleting(false), []);
    const onDelete = useCallback(() => {
        setIsDeleting(false);
        if (person?.Id) deleteUser.mutate({ userId: person.Id }, { onSuccess: onClose });
    }, [ deleteUser, onClose, person ]);
    const error = save.error ?? deleteUser.error;

    return (
        <Dialog open fullWidth maxWidth='xs' onClose={onClose}>
            <form onSubmit={onSubmit}>
                <DialogTitle>{person?.Name ?? globalize.translate('ButtonAddUser')}</DialogTitle>
                <DialogContent>
                    <Stack spacing={3} sx={{ pt: 1 }}>
                        <TextField required label={globalize.translate('LabelUsername')} helperText={globalize.translate('PersonUsernameHelp')} value={username} onChange={onUsernameChange} autoComplete='off' slotProps={{ htmlInput: { maxLength: 40, autoCapitalize: 'none', spellCheck: false } }} />
                        <TextField label={globalize.translate('LabelDisplayName')} helperText={globalize.translate('PersonNameHelp')} value={name} onChange={onNameChange} autoComplete='off' slotProps={{ htmlInput: { maxLength: 60 } }} />
                        <TextField type='email' label={globalize.translate('PersonEmail')} value={email} onChange={onEmailChange} autoComplete='off' />
                        <PasswordField
                            required={!person}
                            label={globalize.translate(person ? 'LabelNewPassword' : 'LabelPassword')}
                            helperText={person ? globalize.translate('PersonPasswordHelp') : undefined}
                            value={password}
                            onChange={onPasswordChange}
                            autoComplete='new-password'
                            slotProps={{ htmlInput: { minLength: 4 } }}
                        />
                        <SwitchField
                            label={globalize.translate('PersonAdmin')}
                            help={globalize.translate(isMe ? 'PersonAdminSelf' : 'PersonAdminHelp')}
                            isChecked={isAdmin}
                            isDisabled={isMe}
                            onChange={setIsAdmin}
                        />
                        {folders && !isAdmin && (
                            <FolderAccessField
                                label={globalize.translate('FolderAccess')}
                                folders={folders}
                                value={access}
                                noneText={globalize.translate('FolderAccessNone')}
                                onChange={setAccess}
                            />
                        )}
                        {!!error && <Alert severity='error'>{getUserErrorText(error)}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    {person && !isMe && (
                        <Button variant='text' color='error' loading={deleteUser.isPending} onClick={openConfirm} sx={{ mr: 'auto' }}>
                            {globalize.translate('Delete')}
                        </Button>
                    )}
                    <Button variant='text' onClick={onClose}>{globalize.translate('ButtonCancel')}</Button>
                    <Button type='submit' loading={save.isPending}>{globalize.translate(person ? 'Save' : 'Add')}</Button>
                </DialogActions>
            </form>
            <ConfirmDialog
                open={isDeleting}
                title={globalize.translate('DeleteName', person?.Name ?? '')}
                text={globalize.translate('DeleteUserConfirmation')}
                confirmButtonText={globalize.translate('Delete')}
                confirmButtonColor='error'
                onCancel={closeConfirm}
                onConfirm={onDelete}
            />
        </Dialog>
    );
};

/** What somebody may do, in a few words */
const getRole = ({ Policy: policy }: OwnUser, folders?: ServerFolder[]) => {
    if (policy?.IsAdministrator) return globalize.translate('PersonIsAdmin');
    if (!folders || policy?.EnableAllFolders !== false) return globalize.translate('PersonCanWatch');
    const names = folders.filter(({ id }) => id && policy.EnabledFolders?.includes(id)).map(({ name }) => name);
    return names.length ? globalize.translate('PersonSeesFolders', names.join(', ')) : globalize.translate('PersonSeesNothing');
};

const PersonItem: FC<{ person: OwnUser, folders?: ServerFolder[], onOpen: (person: OwnUser) => void }> = ({ person, folders, onOpen }) => {
    const onClick = useCallback(() => onOpen(person), [ onOpen, person ]);

    return (
        <ListItem disablePadding>
            <ListItemButton onClick={onClick}>
                <ListItemText
                    primary={person.Name}
                    secondary={[ person.Username, getRole(person, folders) ].filter(Boolean).join(' · ')}
                />
            </ListItemButton>
        </ListItem>
    );
};

const SignUp: FC<{ values: ServerValues }> = ({ values }) => {
    const save = useSaveServerSettings();
    // While it is being saved, the choice is shown as made
    const now = save.isPending ? { ...values, ...save.variables } : values;
    const onOpenChange = useCallback((openSignUp: boolean) => save.mutate({ openSignUp }), [ save ]);
    const onApprovalChange = useCallback((signUpApproval: boolean) => save.mutate({ signUpApproval }), [ save ]);
    const onFoldersChange = useCallback((access: FolderAccess) => (
        save.mutate({ signUpAllFolders: access.EnableAllFolders, signUpFolders: access.EnabledFolders })
    ), [ save ]);

    return (
        <>
            <SwitchField
                label={globalize.translate('OpenSignUp')}
                help={globalize.translate('OpenSignUpHelp')}
                isChecked={!!now.openSignUp}
                isDisabled={save.isPending}
                onChange={onOpenChange}
            />
            {now.openSignUp && now.signUpApproval !== undefined && (
                <SwitchField
                    label={globalize.translate('SignUpApproval')}
                    help={globalize.translate('SignUpApprovalHelp')}
                    isChecked={now.signUpApproval}
                    isDisabled={save.isPending}
                    onChange={onApprovalChange}
                />
            )}
            {now.openSignUp && now.signUpApproval === false && (
                <FolderAccessField
                    label={globalize.translate('SignUpFolders')}
                    folders={values.libraries}
                    value={{ EnableAllFolders: !!now.signUpAllFolders, EnabledFolders: now.signUpFolders ?? [] }}
                    isDisabled={save.isPending}
                    noneText={globalize.translate('SignUpFoldersNone')}
                    onChange={onFoldersChange}
                />
            )}
            {save.isError && <Alert severity='error'>{getErrorText(save.error)}</Alert>}
        </>
    );
};

const People: FC<{ settings: ServerSettings }> = ({ settings: { values, waiting } }) => {
    const { data: users } = useUsers(undefined, { forceRefresh: true });
    const { data: waitingPeople } = useWaitingPeople(waiting !== undefined);
    const [ open, setOpen ] = useState<OwnUser | 'new'>();
    const onAdd = useCallback(() => setOpen('new'), []);
    const onClose = useCallback(() => setOpen(undefined), []);
    // A server from before users could be limited sends no ids
    const folders = waiting === undefined ? undefined : values.libraries;

    return (
        <>
            {!!waitingPeople?.length && <WaitingPeople people={waitingPeople} folders={values.libraries} />}
            <Button startIcon={<Add />} onClick={onAdd} sx={{ alignSelf: 'flex-start' }}>{globalize.translate('ButtonAddUser')}</Button>
            <List>{users?.map(person => <PersonItem key={person.Id} person={person} folders={folders} onOpen={setOpen} />)}</List>
            {values.openSignUp !== undefined && <SignUp values={values} />}
            {open && <PersonDialog key={open === 'new' ? open : open.Id} person={open === 'new' ? undefined : open} folders={folders} onClose={onClose} />}
        </>
    );
};

const renderPeople = (settings: ServerSettings) => <People settings={settings} />;

const UsersPage: FC = () => (
    <SettingsPage id='serverUsersPage' title={globalize.translate('HeaderUsers')}>{renderPeople}</SettingsPage>
);

export default UsersPage;
