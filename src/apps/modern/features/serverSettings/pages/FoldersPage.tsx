import Add from '@mui/icons-material/Add';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import ConfirmDialog from 'components/ConfirmDialog';
import PasswordField from 'components/password/PasswordField';
import globalize from 'lib/globalize';

import AddFolderDialog from '../components/AddFolderDialog';
import SettingsPage from '../components/SettingsPage';
import { getErrorText, type ServerFolder, type ServerSettings, useSaveServerSettings, useScanFolders } from '../useServerSettings';

const FolderItem: FC<{ folder: ServerFolder, onRemove: (folder: ServerFolder) => void }> = ({ folder, onRemove }) => {
    const onClick = useCallback(() => onRemove(folder), [ folder, onRemove ]);
    const kind = globalize.translate(folder.kind === 'movies' ? 'Movies' : 'Shows');

    return (
        <ListItem
            secondaryAction={(
                <IconButton edge='end' aria-label={globalize.translate('FolderRemove', folder.name)} onClick={onClick}><DeleteOutlined /></IconButton>
            )}
        >
            <ListItemText
                primary={folder.name}
                secondary={<>{`${kind}, ${globalize.translate('FolderTitles', folder.items ?? 0)}`}<br />{folder.path}</>}
                slotProps={{ secondary: { sx: { overflowWrap: 'anywhere' } } }}
            />
        </ListItem>
    );
};

const OnlineDetails: FC<{ settings: ServerSettings }> = ({ settings: { values, details } }) => {
    const save = useSaveServerSettings();
    const [ key, setKey ] = useState('');
    const onChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setKey(e.target.value), []);
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate({ tmdbKey: key.trim() }, { onSuccess: () => setKey('') });
    }, [ key, save ]);
    const onRemove = useCallback(() => save.mutate({ tmdbKey: '' }), [ save ]);

    return (
        <form onSubmit={onSubmit}>
            <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
                <Typography variant='h2'>{globalize.translate('OnlineDetails')}</Typography>
                <Typography>{globalize.translate('OnlineDetailsHelp')}</Typography>
                <PasswordField
                    fullWidth
                    showText={globalize.translate('ShowKey')}
                    hideText={globalize.translate('HideKey')}
                    label={globalize.translate(values.hasTmdbKey ? 'OnlineDetailsNewKey' : 'OnlineDetailsKey')}
                    placeholder={values.hasTmdbKey ? '••••••••••••••••' : undefined}
                    helperText={values.hasTmdbKey ? globalize.translate('OnlineDetailsKeySaved') : <Link href='https://www.themoviedb.org/settings/api' target='_blank' rel='noreferrer'>{globalize.translate('OnlineDetailsGetKey')}</Link>}
                    value={key}
                    onChange={onChange}
                    autoComplete='new-password'
                    slotProps={{ inputLabel: values.hasTmdbKey ? { shrink: true } : undefined }}
                />
                {details?.problem && <Alert severity='error'>{details.problem}</Alert>}
                {details && !details.problem && details.done < details.total && (
                    <Alert severity='info'>{globalize.translate('OnlineDetailsBusy', details.done, details.total)}</Alert>
                )}
                {save.isError && <Alert severity='error'>{getErrorText(save.error)}</Alert>}
                {save.isSuccess && <Alert severity='success'>{globalize.translate('SettingsSaved')}</Alert>}
                <Stack direction='row' spacing={1.5}>
                    <Button type='submit' loading={save.isPending} disabled={!key.trim()}>{globalize.translate('Save')}</Button>
                    {values.hasTmdbKey && <Button variant='text' color='error' disabled={save.isPending} onClick={onRemove}>{globalize.translate('OnlineDetailsRemoveKey')}</Button>}
                </Stack>
                <Typography variant='body2' color='textSecondary'>{globalize.translate('OnlineDetailsCredit')}</Typography>
            </Stack>
        </form>
    );
};

const FoldersContent: FC<{ settings: ServerSettings }> = ({ settings }) => {
    const { libraries } = settings.values;
    const save = useSaveServerSettings();
    const scan = useScanFolders();
    const [ isAdding, setIsAdding ] = useState(false);
    const [ removed, setRemoved ] = useState<ServerFolder>();

    const openDialog = useCallback(() => {
        save.reset();
        setIsAdding(true);
    }, [ save ]);
    const closeDialog = useCallback(() => setIsAdding(false), []);
    const onAdd = useCallback((folder: ServerFolder) => {
        save.mutate({ libraries: [ ...libraries, folder ] }, { onSuccess: closeDialog });
    }, [ closeDialog, libraries, save ]);
    const onKeep = useCallback(() => setRemoved(undefined), []);
    const onRemove = useCallback(() => {
        save.mutate({ libraries: libraries.filter(({ path }) => path !== removed?.path) });
        setRemoved(undefined);
    }, [ libraries, removed, save ]);
    const onScan = useCallback(() => scan.mutate(), [ scan ]);

    return (
        <>
            <Stack direction='row' spacing={1.5}>
                <Button startIcon={<Add />} onClick={openDialog}>{globalize.translate('FolderAdd')}</Button>
                <Button variant='outlined' startIcon={<RefreshIcon />} loading={settings.scan.running || scan.isPending} loadingPosition='start' onClick={onScan}>
                    {globalize.translate('FolderScan')}
                </Button>
            </Stack>
            {libraries.length ? (
                <List>{libraries.map(folder => <FolderItem key={folder.path} folder={folder} onRemove={setRemoved} />)}</List>
            ) : <Typography>{globalize.translate('FolderNone')}</Typography>}
            {settings.scan.problems.length > 0 && <Alert severity='warning'>{globalize.translate('FolderProblems', settings.scan.problems.join('; '))}</Alert>}
            {!isAdding && save.isError && <Alert severity='error'>{getErrorText(save.error)}</Alert>}
            <OnlineDetails settings={settings} />
            {isAdding && <AddFolderDialog isSaving={save.isPending} error={save.error} onAdd={onAdd} onClose={closeDialog} />}
            <ConfirmDialog
                open={!!removed}
                title={globalize.translate('FolderRemove', removed?.name ?? '')}
                text={globalize.translate('FolderRemoveHelp')}
                confirmButtonText={globalize.translate('Remove')}
                confirmButtonColor='error'
                onCancel={onKeep}
                onConfirm={onRemove}
            />
        </>
    );
};

const renderContent = (settings: ServerSettings) => <FoldersContent settings={settings} />;

const FoldersPage: FC = () => (
    <SettingsPage id='serverFoldersPage' title={globalize.translate('HeaderLibraries')}>{renderContent}</SettingsPage>
);

export default FoldersPage;
