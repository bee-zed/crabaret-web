import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import React, { type FC } from 'react';

import globalize from 'lib/globalize';

interface LoadingProps {
    /** Before there is an app around it, the whole window is what loads: the circle stands in its middle */
    isWholeWindow?: boolean
}

/**
 * A circle that stands where the loading part will be. It is a part of the page or panel that renders it, and goes
 * with it.
 */
const Loading: FC<LoadingProps> = ({ isWholeWindow = false }) => (
    <Box sx={isWholeWindow ?
        { position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' } :
        { display: 'flex', justifyContent: 'center', width: '100%', py: 8 }}
    >
        <CircularProgress
            // The size of the circle of a page that loads
            size={isWholeWindow ? '10vh' : undefined}
            aria-label={globalize.translate('FetchingData')}
        />
    </Box>
);

export default Loading;
