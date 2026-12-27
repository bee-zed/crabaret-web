import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import React, { type ChangeEvent, type FC, type FormEvent, useCallback, useState } from 'react';

import globalize from 'lib/globalize';

import SettingsPage from '../components/SettingsPage';
import SwitchField from '../components/SwitchField';
import UpdatesSection from '../components/UpdatesSection';
import { getErrorText, type SaveResult, type ServerSettings, useSaveServerSettings } from '../useServerSettings';

const SavedMessage: FC<{ result: SaveResult }> = ({ result }) => {
    if (result.needsRestart) return <Alert severity='info'>{globalize.translate('ServerSettingsNeedRestart')}</Alert>;
    if (!result.restarting) return <Alert severity='success'>{globalize.translate('SettingsSaved')}</Alert>;

    const address = new URL(window.location.href);
    const isMoved = !!address.port && address.port !== String(result.port);
    address.port = String(result.port);
    address.hash = '';

    return (
        <Alert severity='success'>
            {globalize.translate('ServerSettingsRestarting')}
            {isMoved && <>{' '}<Link href={address.href}>{globalize.translate('ServerSettingsNewAddress', address.host)}</Link></>}
        </Alert>
    );
};

const GeneralForm: FC<{ settings: ServerSettings }> = ({ settings: { values } }) => {
    const save = useSaveServerSettings();
    const [ serverName, setServerName ] = useState(values.serverName);
    const [ port, setPort ] = useState(String(values.port));
    const [ discovery, setDiscovery ] = useState(values.discovery);
    const [ mediaSignIn, setMediaSignIn ] = useState(values.mediaSignIn);

    const onNameChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setServerName(e.target.value), []);
    const onPortChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setPort(e.target.value), []);
    const onSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        save.mutate({ serverName, port: Number(port), discovery, mediaSignIn });
    }, [ discovery, mediaSignIn, port, save, serverName ]);

    return (
        <form onSubmit={onSubmit}>
            <Stack spacing={3} sx={{ alignItems: 'flex-start' }}>
                <TextField
                    fullWidth
                    required
                    label={globalize.translate('LabelServerName')}
                    helperText={globalize.translate('ServerNameHelp')}
                    value={serverName}
                    onChange={onNameChange}
                    slotProps={{ htmlInput: { maxLength: 60 } }}
                />
                <SwitchField
                    label={globalize.translate('ServerDiscovery')}
                    help={globalize.translate('ServerDiscoveryHelp')}
                    isChecked={discovery}
                    onChange={setDiscovery}
                />
                <SwitchField
                    label={globalize.translate('ServerMediaSignIn')}
                    help={globalize.translate('ServerMediaSignInHelp')}
                    isChecked={mediaSignIn}
                    onChange={setMediaSignIn}
                />
                <TextField
                    fullWidth
                    required
                    type='number'
                    label={globalize.translate('ServerPort')}
                    helperText={globalize.translate('ServerPortHelp')}
                    value={port}
                    onChange={onPortChange}
                    slotProps={{ htmlInput: { min: 1024, max: 65535 } }}
                />
                {save.isError && <Alert severity='error'>{getErrorText(save.error)}</Alert>}
                {save.isSuccess && <SavedMessage result={save.data} />}
                <Button type='submit' size='large' loading={save.isPending}>{globalize.translate('Save')}</Button>
            </Stack>
        </form>
    );
};

const renderForm = (settings: ServerSettings) => (
    <>
        <GeneralForm settings={settings} />
        <UpdatesSection />
    </>
);

const GeneralPage: FC = () => (
    <SettingsPage id='serverGeneralPage' title={globalize.translate('General')}>{renderForm}</SettingsPage>
);

export default GeneralPage;
