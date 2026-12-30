import Add from '@mui/icons-material/Add';
import Close from '@mui/icons-material/Close';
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
import { getKindName } from '../libraryKinds';
import { getErrorText, type ServerFolder, type ServerSettings, useSaveServerSettings, useScanFolders } from '../useServerSettings';

/** What tells libraries apart. Servers from before libraries had ids have the folder only. */
const keyOf = (library: ServerFolder) => library.id ?? library.path;

interface FolderItemProps {
    library: ServerFolder
    path: string
    disabled: boolean
    /** Missing for the only folder, which goes with its library */
    onRemove?: (library: ServerFolder, path: string) => void
}

const FolderItem: FC<FolderItemProps> = ({ library, path, disabled, onRemove }) => {
    const onClick = useCallback(() => onRemove?.(library, path), [ library, path, onRemove ]);

    return (
        <ListItem
            secondaryAction={onRemove && (
                <IconButton edge='end' size='small' disabled={disabled} aria-label={globalize.translate('FolderRemovePath', path)} onClick={onClick}><Close fontSize='small' /></IconButton>
            )}
        >
            <ListItemText secondary={path} slotProps={{ secondary: { sx: { overflowWrap: 'anywhere' } } }} />
        </ListItem>
    );
};

interface LibraryItemProps {
    library: ServerFolder
    disabled: boolean
    onAddFolder: (library: ServerFolder) => void
    onRemoveFolder: (library: ServerFolder, path: string) => void
    onRemove: (library: ServerFolder) => void
}

const LibraryItem: FC<LibraryItemProps> = ({ library, disabled, onAddFolder, onRemoveFolder, onRemove }) => {
    const onAddClick = useCallback(() => onAddFolder(library), [ library, onAddFolder ]);
    const onRemoveClick = useCallback(() => onRemove(library), [ library, onRemove ]);
    const kind = getKindName(library.kind, key => globalize.translate(key));
    const paths = library.paths ?? [ library.path ];

    return (
        <li>
            <List disablePadding>
                <ListItem
                    secondaryAction={(
                        <IconButton edge='end' disabled={disabled} aria-label={globalize.translate('FolderRemove', library.name)} onClick={onRemoveClick}><DeleteOutlined /></IconButton>
                    )}
                >
                    <ListItemText primary={library.name} secondary={`${kind}, ${globalize.translate('FolderTitles', library.items ?? 0)}`} />
                </ListItem>
                <List dense disablePadding sx={{ pl: 2 }}>
                    {paths.map(path => <FolderItem key={path} library={library} path={path} disabled={disabled} onRemove={paths.length > 1 ? onRemoveFolder : undefined} />)}
                </List>
                {library.paths && (
                    <Button variant='text' startIcon={<Add />} sx={{ ml: 3, mb: 2 }} disabled={disabled} onClick={onAddClick}>{globalize.translate('FolderAdd')}</Button>
                )}
            </List>
        </li>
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
    /** The dialog is open: for a new library (null), or for another folder of this one */
    const [ adding, setAdding ] = useState<ServerFolder | null>();
    const [ removed, setRemoved ] = useState<ServerFolder>();
    const [ removedPath, setRemovedPath ] = useState<{ library: ServerFolder, path: string }>();
    const isAdding = adding !== undefined;

    const openDialog = useCallback((library: ServerFolder | null) => {
        save.reset();
        setAdding(library);
    }, [ save ]);
    const onAddLibrary = useCallback(() => openDialog(null), [ openDialog ]);
    const closeDialog = useCallback(() => setAdding(undefined), []);
    /** Saves the list with this library in place of the one it was */
    const change = useCallback((library: ServerFolder) => (
        libraries.map(other => keyOf(other) === keyOf(library) ? library : other)
    ), [ libraries ]);
    const onAdd = useCallback((library: ServerFolder) => {
        save.mutate({ libraries: adding ? change(library) : [ ...libraries, library ] }, { onSuccess: closeDialog });
    }, [ adding, change, closeDialog, libraries, save ]);
    const onKeep = useCallback(() => setRemoved(undefined), []);
    const onRemove = useCallback(() => {
        save.mutate({ libraries: libraries.filter(library => !removed || keyOf(library) !== keyOf(removed)) });
        setRemoved(undefined);
    }, [ libraries, removed, save ]);
    const onRemoveFolder = useCallback((library: ServerFolder, path: string) => setRemovedPath({ library, path }), []);
    const onKeepFolder = useCallback(() => setRemovedPath(undefined), []);
    const onConfirmFolder = useCallback(() => {
        if (removedPath) {
            const paths = (removedPath.library.paths ?? []).filter(path => path !== removedPath.path);
            save.mutate({ libraries: change({ ...removedPath.library, path: paths[0], paths }) });
        }
        setRemovedPath(undefined);
    }, [ change, removedPath, save ]);
    const onScan = useCallback(() => scan.mutate(), [ scan ]);

    return (
        <>
            <Stack direction='row' spacing={1.5}>
                <Button startIcon={<Add />} onClick={onAddLibrary}>{globalize.translate('LibraryAdd')}</Button>
                <Button variant='outlined' startIcon={<RefreshIcon />} loading={settings.scan.running || scan.isPending} loadingPosition='start' onClick={onScan}>
                    {globalize.translate('FolderScan')}
                </Button>
            </Stack>
            {libraries.length ? (
                <List>
                    {libraries.map(library => (
                        <LibraryItem
                            key={keyOf(library)}
                            library={library}
                            disabled={save.isPending}
                            onAddFolder={openDialog}
                            onRemoveFolder={onRemoveFolder}
                            onRemove={setRemoved}
                        />
                    ))}
                </List>
            ) : <Typography>{globalize.translate('FolderNone')}</Typography>}
            {settings.scan.problems.length > 0 && <Alert severity='warning'>{globalize.translate('FolderProblems', settings.scan.problems.join('; '))}</Alert>}
            {!isAdding && save.isError && <Alert severity='error'>{getErrorText(save.error)}</Alert>}
            <OnlineDetails settings={settings} />
            {isAdding && <AddFolderDialog isSaving={save.isPending} error={save.error} library={adding ?? undefined} onAdd={onAdd} onClose={closeDialog} />}
            <ConfirmDialog
                open={!!removed}
                title={globalize.translate('FolderRemove', removed?.name ?? '')}
                text={globalize.translate('FolderRemoveHelp')}
                confirmButtonText={globalize.translate('Remove')}
                confirmButtonColor='error'
                onCancel={onKeep}
                onConfirm={onRemove}
            />
            <ConfirmDialog
                open={!!removedPath}
                title={globalize.translate('FolderRemoveFrom')}
                text={globalize.translate('FolderRemoveFromHelp', removedPath?.path ?? '', removedPath?.library.name ?? '')}
                confirmButtonText={globalize.translate('Remove')}
                confirmButtonColor='error'
                onCancel={onKeepFolder}
                onConfirm={onConfirmFolder}
            />
        </>
    );
};

const renderContent = (settings: ServerSettings) => <FoldersContent settings={settings} />;

const FoldersPage: FC = () => (
    <SettingsPage id='serverFoldersPage' title={globalize.translate('HeaderLibraries')}>{renderContent}</SettingsPage>
);

export default FoldersPage;
