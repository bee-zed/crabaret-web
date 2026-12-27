import React from 'react';
import { Navigate, RouteObject } from 'react-router-dom';

import ConnectionRequired from 'components/ConnectionRequired';
import { ASYNC_ADMIN_ROUTES } from './_asyncRoutes';
import { toAsyncPageRoute } from 'components/router/AsyncRoute';
import { toViewManagerPageRoute } from 'components/router/LegacyRoute';
import { LEGACY_ADMIN_ROUTES } from './_legacyRoutes';
import ServerContentPage from 'components/ServerContentPage';
import ErrorBoundary from 'components/router/ErrorBoundary';

export const DASHBOARD_APP_PATHS = {
    Dashboard: 'dashboard',
    MetadataManager: 'metadata',
    PluginConfig: 'configurationpage'
};

/** The dashboard's screens without a layout, so that the modern app can show them in its own shell. */
export const DASHBOARD_PAGE_ROUTES: RouteObject[] = [
    {
        path: DASHBOARD_APP_PATHS.Dashboard,
        children: [
            ...ASYNC_ADMIN_ROUTES.map(toAsyncPageRoute),
            ...LEGACY_ADMIN_ROUTES.map(toViewManagerPageRoute),
            {
                path: 'plugins/catalog',
                element: <Navigate replace to='/dashboard/plugins' />
            }
        ],
        errorElement: <ErrorBoundary pageClasses={[ 'type-interior' ]} />
    },

    /* NOTE: The metadata editor might deserve a dedicated app in the future */
    toViewManagerPageRoute({
        path: DASHBOARD_APP_PATHS.MetadataManager,
        pageProps: {
            controller: 'edititemmetadata',
            view: 'edititemmetadata.html'
        }
    }),

    {
        path: DASHBOARD_APP_PATHS.PluginConfig,
        element: <ServerContentPage view='/web/configurationpage' />
    }
];

export const DASHBOARD_APP_ROUTES: RouteObject[] = [
    {
        element: <ConnectionRequired level='admin' />,
        children: [
            {
                lazy: () => import('../AppLayout'),
                children: DASHBOARD_PAGE_ROUTES
            }
        ]
    }
];
