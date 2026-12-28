import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import React, { type FC } from 'react';

import globalize from 'lib/globalize';

/**
 * A circle that stands where the loading part will be. It is a part of the page or panel that renders it, and goes
 * with it; it never covers the window.
 */
const Loading: FC = () => (
    <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', py: 8 }}>
        <CircularProgress aria-label={globalize.translate('FetchingData')} />
    </Box>
);

export default Loading;
