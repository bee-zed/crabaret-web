import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

import {
    type CacheAction, getErrorText, type ServerValues, useCache, useCacheAction, useSaveServerSettings
} from '../useServerSettings';
import { type CachedFilm, type CacheText, getCacheView, LISTED_AT_FIRST } from './cacheView';

const translate = ({ key, values }: CacheText) => globalize.translate(key, ...values);

/** The three limits, saved together. The server says when one is out of range. */
const CacheForm: FC<{ values: ServerValues }> = ({ values }) => {
    const save = useSaveServerSettings();
    const [ size, setSize ] = useState(String(values.cacheGb));
    const [ days, setDays ] = useState(String(values.cacheDays));
    const [ spare, setSpare ] = useState(String(values.cacheSpareGb));

    const onSizeChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setSize(e.target.value), []);
    const onDaysChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setDays(e.target.value), []);
    const onSpareChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setSpare(e.target.value), []);
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate({ cacheGb: Number(size), cacheDays: Number(days), cacheSpareGb: Number(spare) });
    }, [ days, save, size, spare ]);

    // An empty field would be read as 0, which turns the cache off
    const isComplete = !!size && !!days && !!spare;
    const isChanged = size !== String(values.cacheGb) || days !== String(values.cacheDays) || spare !== String(values.cacheSpareGb);

    const field = (label: string, help: string, value: string, onChange: typeof onSizeChange, min: number, max: number) => (
        <TextField
            fullWidth
            required
            type='number'
            label={globalize.translate(label)}
            helperText={globalize.translate(help)}
            value={value}
            onChange={onChange}
            slotProps={{ htmlInput: { min, max } }}
        />
    );

    return (
        // Without the browser's own check, so that the server's answer is shown
        <form noValidate onSubmit={onSubmit}>
            <Stack useFlexGap spacing={2} sx={{ alignItems: 'flex-start' }}>
                {field('CacheSize', 'CacheSizeHelp', size, onSizeChange, 0, 2000)}
                {field('CacheDays', 'CacheDaysHelp', days, onDaysChange, 1, 3650)}
                {field('CacheSpare', 'CacheSpareHelp', spare, onSpareChange, 0, 2000)}
                {save.isError && <Alert severity='error' sx={{ alignSelf: 'stretch' }}>{getErrorText(save.error)}</Alert>}
                <Button type='submit' size='large' loading={save.isPending} disabled={!isComplete || !isChanged}>
                    {globalize.translate('Save')}
                </Button>
            </Stack>
        </form>
    );
};

interface FilmProps {
    film: CachedFilm
    isBusy: boolean
    onAction: (action: CacheAction) => void
}

const Film: FC<FilmProps> = ({ film: { id, name, quality, size, watched, isKept }, isBusy, onAction }) => {
    const title = name ?? globalize.translate('CacheGone');
    const onKeep = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        onAction({ type: 'keep', id, isKept: e.target.checked });
    }, [ id, onAction ]);
    const onRemove = useCallback(() => onAction({ type: 'remove', id }), [ id, onAction ]);
    const when = watched === null ?
        globalize.translate('CacheWatching') :
        globalize.translate('CacheWatched', new Date(watched).toLocaleDateString(globalize.getCurrentDateTimeLocale()));

    return (
        <ListItem sx={{ flexWrap: 'wrap', columnGap: 2 }}>
            <ListItemText
                primary={title}
                secondary={[ quality && translate(quality), size, when ].filter(Boolean).join(' · ')}
                sx={{ flex: '1 1 14rem', overflowWrap: 'anywhere' }}
            />
            <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
                <FormControlLabel
                    label={globalize.translate('CacheKeep')}
                    control={(
                        <Switch
                            checked={isKept}
                            disabled={isBusy}
                            onChange={onKeep}
                            slotProps={{ input: { 'aria-label': globalize.translate('CacheKeepName', title) } }}
                        />
                    )}
                />
                <Button
                    size='small'
                    variant='text'
                    color='error'
                    disabled={isBusy}
                    aria-label={globalize.translate('CacheRemoveName', title)}
                    onClick={onRemove}
                    // As on the page of users: the plain red is hard to read on dark
                    sx={{ color: 'error.light' }}
                >
                    {globalize.translate('Remove')}
                </Button>
            </Stack>
        </ListItem>
    );
};

/** The cache of converted films: how full it is, its limits, what is in it, and emptying it. */
const CacheSection: FC<{ values: ServerValues }> = ({ values }) => {
    const { data: report, error: loadError } = useCache();
    const { mutate, error: actionError, isPending, variables } = useCacheAction();
    const [ isAsking, setIsAsking ] = useState(false);
    const [ isShowingAll, setIsShowingAll ] = useState(false);

    const onShowAll = useCallback(() => setIsShowingAll(true), []);
    const onAsk = useCallback(() => setIsAsking(true), []);
    const onCancel = useCallback(() => setIsAsking(false), []);
    const onEmpty = useCallback(() => {
        setIsAsking(false);
        mutate({ type: 'empty' });
    }, [ mutate ]);

    // Also on servers from before the cache
    if (!report) return loadError ? <Alert severity='error'>{getErrorText(loadError)}</Alert> : null;

    const { filler, usage, percent, free, films, canEmpty } = getCacheView(report, values.convertLive);
    const listed = isShowingAll ? films : films.slice(0, LISTED_AT_FIRST);
    const title = globalize.translate('CacheTitle');
    // Shown near what was pressed: the list may be long
    const failure = actionError && <Alert severity='error'>{getErrorText(actionError)}</Alert>;
    const isEmptying = variables?.type === 'empty';

    return (
        <Stack component='section' useFlexGap spacing={2} sx={{ alignItems: 'stretch' }}>
            <Typography variant='h2'>{title}</Typography>
            <Typography>{globalize.translate('CacheHelp')}</Typography>
            <Typography>{globalize.translate('CacheEmptiesItself')}</Typography>
            <Typography>{globalize.translate(filler)}</Typography>
            <Typography role='status'>{translate(usage)} {translate(free)}</Typography>
            {percent !== null && <LinearProgress variant='determinate' value={percent} aria-label={title} />}
            <CacheForm values={values} />
            <Typography variant='h3'>{globalize.translate('CacheFilms')}</Typography>
            {!isEmptying && failure}
            {films.length ? (
                <>
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('CacheKeepHelp')}</Typography>
                    <List disablePadding>
                        {listed.map(film => <Film key={film.id} film={film} isBusy={isPending} onAction={mutate} />)}
                    </List>
                </>
            ) : <Typography>{globalize.translate('CacheNothing')}</Typography>}
            {listed.length < films.length && (
                <Button variant='text' onClick={onShowAll} sx={{ alignSelf: 'flex-start' }}>{globalize.translate('CacheShowAll')}</Button>
            )}
            {isEmptying && failure}
            <Button color='error' variant='outlined' disabled={!canEmpty || isPending} onClick={onAsk} sx={{ alignSelf: 'flex-start' }}>
                {globalize.translate('CacheEmpty')}
            </Button>
            <ConfirmDialog
                open={isAsking}
                title={globalize.translate('CacheEmptyTitle')}
                text={globalize.translate('CacheEmptyText')}
                confirmButtonText={globalize.translate('CacheEmptyConfirm')}
                confirmButtonColor='error'
                onCancel={onCancel}
                onConfirm={onEmpty}
            />
            <Divider />
        </Stack>
    );
};

export default CacheSection;
