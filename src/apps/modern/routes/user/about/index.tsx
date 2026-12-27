import ExpandMore from '@mui/icons-material/ExpandMore';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import React, { type FC, useCallback, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

const SOURCE = 'https://github.com/bee-zed/crabaret';

/** A text that comes with the web app, loaded when somebody opens it */
const LicenceText: FC<{ title: string, file: string }> = ({ title, file }) => {
    const [ isOpen, setIsOpen ] = useState(false);
    const onChange = useCallback((_e: unknown, isExpanded: boolean) => setIsOpen(isExpanded), []);
    const { data, isError } = useQuery({
        queryKey: [ 'LicenceText', file ],
        queryFn: async () => {
            const response = await fetch(file);
            const text = await response.text();
            // Some servers answer with the start page for files that are not there
            if (!response.ok || text.trimStart().startsWith('<')) throw new Error(file);
            return text;
        },
        enabled: isOpen,
        // Too long to be kept between visits
        gcTime: 0,
        retry: false
    });

    return (
        <Accordion expanded={isOpen} onChange={onChange} slotProps={{ transition: { unmountOnExit: true } }}>
            <AccordionSummary expandIcon={<ExpandMore />}>{title}</AccordionSummary>
            <AccordionDetails>
                {isError && <Alert severity='error'>{globalize.translate('AboutNoText')}</Alert>}
                {!isError && !data && <Loading />}
                {data && (
                    <Box
                        component='pre'
                        tabIndex={0}
                        aria-label={title}
                        sx={{ m: 0, maxHeight: '60vh', overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 13, lineHeight: 1.5 }}
                    >
                        {data}
                    </Box>
                )}
            </AccordionDetails>
        </Accordion>
    );
};

/** What this is, where its code is, and the licences of everything in it. For everybody, not only administrators. */
const About: FC = () => {
    const { api } = useApi();
    const { data: version } = useQuery({
        queryKey: [ 'CrabaretVersion' ],
        queryFn: async () => (await api!.axiosInstance.get<{ Version: string }>(api!.getUri('/Crabaret/Version'))).data.Version,
        enabled: !!api,
        retry: false
    });

    return (
        <Page id='aboutPage' title={globalize.translate('About')} className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'>
            <div className='padded-left padded-right padded-bottom-page'>
                <Stack useFlexGap spacing={2} sx={{ maxWidth: 720, mx: 'auto' }}>
                    <div>
                        <Typography variant='h1'>Crabaret</Typography>
                        {version && <Typography color='text.secondary'>{globalize.translate('AboutVersion', version)}</Typography>}
                    </div>
                    <Typography>{globalize.translate('AboutLicence')}</Typography>
                    <Typography>{globalize.translate('AboutOrigin')}</Typography>
                    <Typography>{globalize.translate('AboutTmdb')}</Typography>
                    <Typography>
                        {globalize.translate('AboutSource')}{': '}
                        <Link href={SOURCE} target='_blank' rel='noopener noreferrer'>{SOURCE.replace('https://', '')}</Link>
                    </Typography>
                    <Typography variant='h2'>{globalize.translate('AboutLicences')}</Typography>
                    <div>
                        <LicenceText title={globalize.translate('AboutGpl', '2')} file='gpl-2.txt' />
                        <LicenceText title={globalize.translate('AboutGpl', '3')} file='gpl-3.txt' />
                        <LicenceText title={globalize.translate('AboutParts')} file='licences.txt' />
                    </div>
                </Stack>
            </div>
        </Page>
    );
};

export default About;
