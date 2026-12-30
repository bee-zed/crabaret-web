import ArrowUpwardRounded from '@mui/icons-material/ArrowUpwardRounded';
import FolderOutlined from '@mui/icons-material/FolderOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, useCallback, useState } from 'react';

import globalize from 'lib/globalize';

import { getKindHelpKey, getKindName, LIBRARY_KINDS, type LibraryKind, newLibrary } from '../libraryKinds';
import { getErrorText, type ServerFolder, useServerFolders } from '../useServerSettings';

interface FolderRowProps {
    name: string
    path: string
    isUp?: boolean
    onOpen: (path: string) => void
}

const FolderRow: FC<FolderRowProps> = ({ name, path, isUp, onOpen }) => {
    const onClick = useCallback(() => onOpen(path), [ onOpen, path ]);

    return (
        <ListItemButton onClick={onClick}>
            <ListItemIcon>{isUp ? <ArrowUpwardRounded /> : <FolderOutlined />}</ListItemIcon>
            <ListItemText primary={name} />
        </ListItemButton>
    );
};

interface AddFolderDialogProps {
    isSaving: boolean
    error: unknown
    /** Where the folder is for. Without it a new library is made, which is asked its name and kind. */
    library?: ServerFolder
    /** The new library, or `library` with the chosen folder added */
    onAdd: (folder: ServerFolder) => void
    onClose: () => void
}

/** Walks through the folders of the device the server runs on. For a new library it then asks what the chosen one holds. */
const AddFolderDialog: FC<AddFolderDialogProps> = ({ isSaving, error, library, onAdd, onClose }) => {
    const [ path, setPath ] = useState('');
    const [ chosen, setChosen ] = useState<string>();
    const [ name, setName ] = useState('');
    const [ kind, setKind ] = useState<LibraryKind>('movies');
    const { data, error: listError, isFetching } = useServerFolders(path, chosen === undefined);

    const onChoose = useCallback(() => {
        if (!data?.path) return;
        if (library) {
            onAdd({ ...library, paths: [ ...library.paths ?? [ library.path ], data.path ] });
            return;
        }
        setChosen(data.path);
        setName(data.path.split(/[\\/]/).filter(Boolean).pop() ?? '');
        setKind(/tv|show|serie/i.test(data.path) ? 'tvshows' : 'movies');
    }, [ data, library, onAdd ]);
    const onBack = useCallback(() => setChosen(undefined), []);
    const onNameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setName(e.target.value), []);
    const onKindChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setKind(e.target.value as LibraryKind), []);
    const onSubmit = useCallback(() => {
        if (chosen) onAdd(newLibrary(name, kind, chosen));
    }, [ chosen, kind, name, onAdd ]);

    let title = globalize.translate(chosen === undefined ? 'FolderChoose' : 'LibraryAdd');
    if (library) title = globalize.translate('FolderAddTo', library.name);

    return (
        <Dialog open fullWidth maxWidth='sm' onClose={onClose}>
            <DialogTitle>{title}</DialogTitle>
            {chosen === undefined ? (
                <DialogContent sx={{ height: 420 }}>
                    <Typography color='textSecondary' sx={{ overflowWrap: 'anywhere' }}>{data?.path ?? path}</Typography>
                    {isFetching && <LinearProgress />}
                    {listError ? <Alert severity='error'>{getErrorText(listError)}</Alert> : (
                        <List>
                            {data?.parent != null && <FolderRow isUp name={globalize.translate('FolderUp')} path={data.parent} onOpen={setPath} />}
                            {data?.folders.map(folder => <FolderRow key={folder.path} {...folder} onOpen={setPath} />)}
                        </List>
                    )}
                    {!!data?.videos && <Typography color='textSecondary'>{globalize.translate('FolderVideos', data.videos)}</Typography>}
                    {!!library && !!error && <Alert severity='error'>{getErrorText(error)}</Alert>}
                </DialogContent>
            ) : (
                <DialogContent>
                    <Stack spacing={3} sx={{ pt: 1 }}>
                        <Typography color='textSecondary' sx={{ overflowWrap: 'anywhere' }}>{chosen}</Typography>
                        <TextField required label={globalize.translate('LabelName')} value={name} onChange={onNameChange} slotProps={{ htmlInput: { maxLength: 60 } }} />
                        <TextField select label={globalize.translate('LabelContentType')} value={kind} onChange={onKindChange} helperText={globalize.translate(getKindHelpKey(kind))}>
                            {LIBRARY_KINDS.map(value => (
                                <MenuItem key={value} value={value}>{getKindName(value, key => globalize.translate(key))}</MenuItem>
                            ))}
                        </TextField>
                        {!!error && <Alert severity='error'>{getErrorText(error)}</Alert>}
                    </Stack>
                </DialogContent>
            )}
            <DialogActions>
                <Button variant='text' onClick={chosen === undefined ? onClose : onBack}>
                    {globalize.translate(chosen === undefined ? 'ButtonCancel' : 'ButtonBack')}
                </Button>
                {chosen === undefined ?
                    <Button disabled={!data?.path || isFetching} loading={isSaving} onClick={onChoose}>{globalize.translate('FolderUse')}</Button> :
                    <Button disabled={!name.trim()} loading={isSaving} onClick={onSubmit}>{globalize.translate('Add')}</Button>}
            </DialogActions>
        </Dialog>
    );
};

export default AddFolderDialog;
