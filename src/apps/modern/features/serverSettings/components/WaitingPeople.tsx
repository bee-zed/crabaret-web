import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type FC, type FormEvent, useCallback, useState } from 'react';

import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

import { type FolderAccess, getUserErrorText } from '../useSaveUser';
import type { ServerFolder } from '../useServerSettings';
import { useDecideWaiting, type WaitingPerson } from '../useWaitingPeople';
import FolderAccessField from './FolderAccessField';

interface DecisionProps {
    person: WaitingPerson
    onClose: () => void
}

const ApproveDialog: FC<DecisionProps & { folders: ServerFolder[] }> = ({ person, folders, onClose }) => {
    const decide = useDecideWaiting();
    const [ access, setAccess ] = useState<FolderAccess>({ EnableAllFolders: false, EnabledFolders: [] });
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        decide.mutate({ id: person.Id, access }, { onSuccess: onClose });
    }, [ access, decide, onClose, person ]);

    return (
        <Dialog open fullWidth maxWidth='xs' onClose={onClose}>
            <form onSubmit={onSubmit}>
                <DialogTitle>{globalize.translate('WaitingApproveName', person.Name)}</DialogTitle>
                <DialogContent>
                    <Stack spacing={3}>
                        <FolderAccessField
                            label={globalize.translate('FolderAccess')}
                            folders={folders}
                            value={access}
                            noneText={globalize.translate('FolderAccessNone')}
                            onChange={setAccess}
                        />
                        {decide.isError && <Alert severity='error'>{getUserErrorText(decide.error)}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button variant='text' onClick={onClose}>{globalize.translate('ButtonCancel')}</Button>
                    <Button type='submit' loading={decide.isPending}>{globalize.translate('WaitingApprove')}</Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

const WaitingItem: FC<{ person: WaitingPerson, folders: ServerFolder[] }> = ({ person, folders }) => {
    const decide = useDecideWaiting();
    const [ open, setOpen ] = useState<'approve' | 'refuse'>();
    const onApprove = useCallback(() => setOpen('approve'), []);
    const onRefuse = useCallback(() => setOpen('refuse'), []);
    const onClose = useCallback(() => setOpen(undefined), []);
    const onRefuseConfirmed = useCallback(() => {
        setOpen(undefined);
        decide.mutate({ id: person.Id });
    }, [ decide, person ]);

    return (
        <ListItem sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 1 }}>
            <ListItemText
                primary={person.Name}
                secondary={[ person.Username, person.Email, new Date(person.Since).toLocaleDateString(globalize.getCurrentDateTimeLocale()) ].filter(Boolean).join(' · ')}
                sx={{ flex: '1 1 14rem', overflowWrap: 'anywhere' }}
            />
            <Stack direction='row' spacing={1}>
                <Button size='small' onClick={onApprove}>{globalize.translate('WaitingApprove')}</Button>
                <Button size='small' variant='text' color='error' loading={decide.isPending} onClick={onRefuse} sx={{ color: 'error.light' }}>{globalize.translate('WaitingRefuse')}</Button>
            </Stack>
            {decide.isError && <Alert severity='error' sx={{ width: '100%' }}>{getUserErrorText(decide.error)}</Alert>}
            {open === 'approve' && <ApproveDialog person={person} folders={folders} onClose={onClose} />}
            <ConfirmDialog
                open={open === 'refuse'}
                title={globalize.translate('WaitingRefuseName', person.Name)}
                text={globalize.translate('WaitingRefuseText')}
                confirmButtonText={globalize.translate('WaitingRefuse')}
                confirmButtonColor='error'
                onCancel={onClose}
                onConfirm={onRefuseConfirmed}
            />
        </ListItem>
    );
};

/** The people who wait for an administrator, with their number */
const WaitingPeople: FC<{ people: WaitingPerson[], folders: ServerFolder[] }> = ({ people, folders }) => (
    <section>
        <Typography variant='h2' sx={{ mb: 2 }}>{globalize.translate('WaitingCount', people.length)}</Typography>
        <List>{people.map(person => <WaitingItem key={person.Id} person={person} folders={folders} />)}</List>
    </section>
);

export default WaitingPeople;
