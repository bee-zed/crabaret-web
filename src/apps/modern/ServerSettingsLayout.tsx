import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import React, { type FC, Suspense } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import Loading from 'components/loading/LoadingComponent';
import { useLocale } from 'hooks/useLocale';

import { getOwnPage, PREPARED_PATH, worksOnOwnServer } from './features/serverSettings/ownPages';
import { useServerSettings } from './features/serverSettings/useServerSettings';

/** The screen at this address: Jellyfin's, or on a server that keeps its own settings the one made for it. */
const ServerSettingsScreen: FC = () => {
    const { pathname } = useLocation();
    const { data, isPending } = useServerSettings();
    const OwnPage = getOwnPage(pathname);

    if (isPending) return <Loading />;
    // Also when the server could not be asked: Jellyfin's screens then say so themselves
    if (!data) return pathname === PREPARED_PATH ? <Navigate replace to='/dashboard' /> : <Outlet />;
    if (!worksOnOwnServer(pathname)) return <Navigate replace to='/dashboard/settings' />;

    return OwnPage ? <Suspense fallback={<Loading />}><OwnPage /></Suspense> : <Outlet />;
};

/** What the server's settings screens need around them; the modern shell provides the rest. */
export const Component: FC = () => {
    const { dateFnsLocale } = useLocale();

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={dateFnsLocale}>
            <ServerSettingsScreen />
        </LocalizationProvider>
    );
};
