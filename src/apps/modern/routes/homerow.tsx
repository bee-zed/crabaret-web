import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Toolbar from '@mui/material/Toolbar';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import React, { type FC, type SetStateAction, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import { readMoreAddress } from 'apps/modern/features/home/serverRows';
import ItemsView from 'apps/modern/features/libraries/components/ItemsView';
import Pagination from 'apps/modern/features/libraries/components/Pagination';
import { LibraryContext } from 'apps/modern/features/libraries/hooks/useLibrary';
import { getDefaultLibraryViewSettings } from 'apps/modern/features/libraries/utils/settings';
import { clearBackdrop } from 'components/backdrop/backdrop';
import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import * as userSettings from 'scripts/settings/userSettings';
import type { ItemDtoQueryResult } from 'types/base/models/item-dto-query-result';
import type { LibraryViewSettings } from 'types/library';
import { LibraryTab } from 'types/libraryTab';

import 'apps/modern/styles/media.scss';
// The first card lines up with the page's edge, as in a library also when this page is the first one opened
import 'elements/emby-scroller/emby-scroller.scss';

const CONTENT = { viewType: LibraryTab.Mixed };

/** The cards, the paging and the loading cards are those of a library. */
const RowList: FC = () => {
    const { api, user } = useApi();
    const [ params, setParams ] = useSearchParams();
    const { title, query, page } = readMoreAddress(params);
    // Zero for everything at once
    const pageSize = Number(userSettings.libraryPageSize(undefined)) || 0;
    const startIndex = (page - 1) * pageSize;

    useEffect(() => {
        clearBackdrop();
    }, []);

    const itemsResult = useQuery({
        queryKey: [ 'User', user?.Id, 'Items', 'HomeServerRow', query, startIndex, pageSize ],
        enabled: !!api && !!user?.Id && !!query,
        placeholderData: keepPreviousData,
        queryFn: async ({ signal }) => (await api!.axiosInstance.get<ItemDtoQueryResult>(api!.getUri(`/Users/${user!.Id}/Items`), {
            params: {
                ...query,
                StartIndex: startIndex,
                Limit: pageSize || undefined,
                Fields: 'PrimaryImageAspectRatio',
                ImageTypeLimit: 1,
                EnableImageTypes: 'Primary,Backdrop,Thumb'
            },
            headers: { Authorization: api!.authorizationHeader },
            signal
        })).data
    });

    const viewSettings = useMemo(
        () => ({ ...getDefaultLibraryViewSettings(LibraryTab.Mixed), StartIndex: startIndex }),
        [ startIndex ]
    );

    const setViewSettings = useCallback((action: SetStateAction<LibraryViewSettings>, replace = false) => {
        const next = typeof action === 'function' ? action(viewSettings) : action;
        const nextPage = pageSize ? Math.floor(next.StartIndex / pageSize) + 1 : 1;
        setParams(before => {
            const result = new URLSearchParams(before);
            if (nextPage > 1) result.set('page', String(nextPage));
            else result.delete('page');
            return result;
        }, { replace });
    }, [ viewSettings, pageSize, setParams ]);

    const total = itemsResult.data?.TotalRecordCount ?? 0;

    // A page past the end makes no sense: the first one is shown
    const isPastEnd = !!total && startIndex >= total && !itemsResult.isPlaceholderData;
    useEffect(() => {
        if (isPastEnd) setViewSettings(settings => ({ ...settings, StartIndex: 0 }), true);
    }, [ isPastEnd, setViewSettings ]);

    const library = useMemo(() => ({
        isLibraryPath: false,
        content: CONTENT,
        viewSettings,
        setViewSettings,
        // An address without a query lists nothing
        itemsResult: query ? itemsResult : { ...itemsResult, isPending: false, data: undefined } as typeof itemsResult
    }), [ viewSettings, setViewSettings, query, itemsResult ]);

    const isPaged = !!pageSize && pageSize < total;
    const count = isPaged ?
        globalize.translate('ListPaging', startIndex + 1, Math.min(startIndex + pageSize, total), total) :
        total;

    return (
        <Page
            id='homeRowPage'
            // An address typed without one must not show the last page's
            title={title || globalize.translate('MessageNothingHere')}
            className='mainAnimatedPage libraryPage noSecondaryNavPage'
        >
            <Toolbar variant='dense' className='uiLibraryToolbar padded-left padded-right'>
                {!!total && <Chip label={count} />}
                <Box sx={{ flexGrow: 1 }} />
                {isPaged && (
                    <Pagination
                        setLibraryViewSettings={setViewSettings}
                        index={startIndex}
                        pageSize={pageSize}
                        total={total}
                        disabled={itemsResult.isPlaceholderData}
                    />
                )}
            </Toolbar>
            {itemsResult.isError && !itemsResult.data ? (
                <div className='uiEmpty'>
                    <p>{globalize.translate('ErrorDefault')}</p>
                </div>
            ) : (
                <LibraryContext.Provider value={library}>
                    <ItemsView />
                </LibraryContext.Provider>
            )}
        </Page>
    );
};

/**
 * The whole of a home screen row the server proposed; the address holds the row's title and query. Another row is
 * another page: nothing of the last one, neither its cards nor its title, may stay.
 */
const HomeRow: FC = () => {
    const [ params ] = useSearchParams();
    const { title, query } = readMoreAddress(params);

    return <RowList key={JSON.stringify([ title, query ])} />;
};

export default HomeRow;
