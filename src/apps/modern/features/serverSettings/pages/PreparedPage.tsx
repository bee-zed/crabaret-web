import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

import CacheSection from '../components/CacheSection';
import ConverterSection from '../components/ConverterSection';
import { getConvertingHelp } from '../components/converterView';
import SettingsPage from '../components/SettingsPage';
import SwitchField from '../components/SwitchField';
import {
    formatBytes, getErrorText, type ServerSettings, useConverterStatus, useDeletePrepared, useSaveServerSettings
} from '../useServerSettings';

const Progress: FC<{ converting: NonNullable<ServerSettings['converting']> }> = ({ converting: { name, percent, why } }) => {
    if (why) return <Alert severity='info'>{globalize.translate('PreparedPaused', why)}</Alert>;

    return (
        <div>
            <Typography gutterBottom>{globalize.translate('PreparedNow', name, percent)}</Typography>
            <LinearProgress variant='determinate' value={percent} aria-label={name} />
        </div>
    );
};

const PreparedContent: FC<{ settings: ServerSettings }> = ({ settings: { values, prepared, converting, canPrepare, canConvertLive } }) => {
    const save = useSaveServerSettings();
    const clear = useDeletePrepared();
    const { data: converter } = useConverterStatus();
    const [ space, setSpace ] = useState(String(values.prepareGb));
    const [ isConfirmOpen, setIsConfirmOpen ] = useState(false);

    const onSwitch = useCallback((prepare: boolean) => save.mutate({ prepare }), [ save ]);
    const onLiveSwitch = useCallback((convertLive: boolean) => save.mutate({ convertLive }), [ save ]);
    const onSpaceChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setSpace(e.target.value), []);
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate({ prepareGb: Number(space) });
    }, [ save, space ]);
    const openConfirm = useCallback(() => setIsConfirmOpen(true), []);
    const closeConfirm = useCallback(() => setIsConfirmOpen(false), []);
    const onClear = useCallback(() => {
        setIsConfirmOpen(false);
        clear.mutate();
    }, [ clear ]);
    const error = save.error ?? clear.error;

    return (
        <Stack useFlexGap spacing={3} sx={{ alignItems: 'stretch' }}>
            <ConverterSection isOnPhone={canPrepare} />
            <SwitchField
                label={globalize.translate('ConvertLiveSwitch')}
                help={globalize.translate(getConvertingHelp(converter, canPrepare).switchHelp)}
                isChecked={values.convertLive}
                isDisabled={save.isPending || !(canPrepare || canConvertLive)}
                onChange={onLiveSwitch}
            />
            <CacheSection values={values} />
            {!canPrepare && <Alert severity='info'>{globalize.translate('PreparedPhoneOnly')}</Alert>}
            <SwitchField
                label={globalize.translate('PreparedSwitch')}
                help={globalize.translate('PreparedSwitchHelp')}
                isChecked={values.prepare}
                isDisabled={save.isPending || (!canPrepare && !values.prepare)}
                onChange={onSwitch}
            />
            {!!error && <Alert severity='error'>{getErrorText(error)}</Alert>}
            {values.prepare && converting && <Progress converting={converting} />}
            {values.prepare && prepared.full && <Alert severity='warning'>{globalize.translate('PreparedFull')}</Alert>}
            <Typography>
                {globalize.translate('PreparedSummary', prepared.ready, formatBytes(prepared.bytes))}
                {values.prepare && ` ${globalize.translate('PreparedWaiting', prepared.waiting)}`}
            </Typography>
            <form onSubmit={onSubmit}>
                <Stack direction='row' spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                    <TextField
                        fullWidth
                        required
                        type='number'
                        label={globalize.translate('PreparedSpace')}
                        helperText={globalize.translate('PreparedSpaceHelp')}
                        value={space}
                        onChange={onSpaceChange}
                        slotProps={{ htmlInput: { min: 1, max: 2000 } }}
                    />
                    <Button type='submit' size='large' loading={save.isPending} disabled={space === String(values.prepareGb)}>
                        {globalize.translate('Save')}
                    </Button>
                </Stack>
            </form>
            {prepared.refused.length > 0 && (
                <div>
                    <Typography variant='h2'>{globalize.translate('PreparedRefused')}</Typography>
                    <List>
                        {prepared.refused.map(({ name, reason }) => (
                            <ListItem key={name} disableGutters><ListItemText primary={name} secondary={reason} /></ListItem>
                        ))}
                    </List>
                </div>
            )}
            {prepared.bytes > 0 && (
                <Button color='error' variant='outlined' loading={clear.isPending} onClick={openConfirm} sx={{ alignSelf: 'flex-start' }}>
                    {globalize.translate('PreparedDelete')}
                </Button>
            )}
            <ConfirmDialog
                open={isConfirmOpen}
                title={globalize.translate('PreparedDelete')}
                text={globalize.translate('PreparedDeleteHelp')}
                confirmButtonText={globalize.translate('Delete')}
                confirmButtonColor='error'
                onCancel={closeConfirm}
                onConfirm={onClear}
            />
        </Stack>
    );
};

const renderContent = (settings: ServerSettings) => <PreparedContent settings={settings} />;

const PreparedPage: FC = () => (
    <SettingsPage id='serverPreparedPage' title={globalize.translate('PreparedFilms')}>{renderContent}</SettingsPage>
);

export default PreparedPage;
