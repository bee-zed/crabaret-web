import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type FC, useCallback } from 'react';

import globalize from 'lib/globalize';

import { getErrorText } from '../useServerSettings';
import { type ServerUpdate, useCheckUpdates, useSwitchUpdates, useUpdates } from '../useUpdates';
import SwitchField from './SwitchField';

const HOW_TO_INSTALL = {
    android: 'UpdateOnPhone',
    windows: 'UpdateOnWindows',
    linux: 'UpdateOnLinux'
};

const NewVersion: FC<{ update: ServerUpdate }> = ({ update: { Newest, Notes, Platform, Version } }) => (
    <Alert severity='info'>
        <Typography>{globalize.translate('UpdateAvailable', Newest, Version)}</Typography>
        <Typography variant='body2' sx={{ mt: 0.5, mb: 1 }}>{globalize.translate(HOW_TO_INSTALL[Platform])}</Typography>
        <Link href={Notes!} target='_blank' rel='noopener noreferrer'>
            {globalize.translate(Platform === 'android' ? 'UpdateNotes' : 'UpdateDownload')}
        </Link>
    </Alert>
);

/** Whether there is a newer version of the server, and whether it looks for one. Nothing is installed from here. */
const UpdatesSection: FC = () => {
    const { data: update } = useUpdates();
    const check = useCheckUpdates();
    const toggle = useSwitchUpdates();
    const onCheck = useCallback(() => check.mutate(), [ check ]);
    const onToggle = useCallback((isOn: boolean) => toggle.mutate(isOn), [ toggle ]);

    // Also on servers from before, and where a store does this
    if (!update?.Supported) return null;

    const lastLook = update.CheckedAt ?
        globalize.translate('UpdateNewest', new Date(update.CheckedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })) :
        globalize.translate('UpdateNever');
    const problem = check.isError ? getErrorText(check.error) : check.data?.Problem;

    return (
        <Stack component='section' spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Typography variant='h2'>{globalize.translate('Updates')}</Typography>
            {update.IsNewer ? <NewVersion update={update} /> : (
                <Typography>{globalize.translate('UpdateVersion', update.Version)} {lastLook}</Typography>
            )}
            {!!problem && !check.isPending && <Alert severity='warning'>{problem}</Alert>}
            {toggle.isError && <Alert severity='error'>{getErrorText(toggle.error)}</Alert>}
            <Button variant='outlined' size='large' loading={check.isPending} onClick={onCheck}>{globalize.translate('UpdateNow')}</Button>
            <SwitchField
                label={globalize.translate('UpdateDaily')}
                help={globalize.translate('UpdateDailyHelp')}
                isChecked={toggle.isPending ? toggle.variables : update.On}
                onChange={onToggle}
            />
        </Stack>
    );
};

export default UpdatesSection;
