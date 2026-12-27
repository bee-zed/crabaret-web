import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type FC, type ReactNode } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import globalize from 'lib/globalize';

import { type ServerSettings, useServerSettings } from '../useServerSettings';

interface SettingsPageProps {
    id: string
    title: string
    children: (settings: ServerSettings) => ReactNode
}

/** The frame of a settings screen: its title, and what to show while the settings are on their way. */
const SettingsPage: FC<SettingsPageProps> = ({ id, title, children }) => {
    const { data, isPending } = useServerSettings();

    if (isPending) return <Loading />;

    return (
        <Page id={id} title={title} className='mainAnimatedPage type-interior'>
            <Box className='content-primary'>
                <Stack useFlexGap spacing={3} sx={{ maxWidth: 720 }}>
                    <Typography variant='h1'>{title}</Typography>
                    {data ? children(data) : <Alert severity='error'>{globalize.translate('SettingsPageLoadError')}</Alert>}
                </Stack>
            </Box>
        </Page>
    );
};

export default SettingsPage;
