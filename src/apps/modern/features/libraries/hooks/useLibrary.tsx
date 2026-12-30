import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { UseQueryResult } from '@tanstack/react-query';
import React, { type FC, type PropsWithChildren, createContext, useContext, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import { useGetItemsViewByType } from 'apps/modern/features/libraries/hooks/api/useItemsViewByType';
import useCurrentTab from 'hooks/useCurrentTab';
import { ItemDtoQueryResult } from 'types/base/models/item-dto-query-result';
import { LibraryViewSettings } from 'types/library';
import { LibraryTab } from 'types/libraryTab';
import { LibraryTabContent } from 'types/libraryTabContent';

import { LibraryRoutes } from '../constants/libraryRoutes';
import { isLibraryPath } from '../utils/path';
import { getViewContent } from '../utils/viewContent';
import { useAddressedViewSettings } from './useAddressedViewSettings';

interface LibraryState {
    collectionType?: CollectionType;
    content?: LibraryTabContent;
    isLibraryPath: boolean;
    id?: string;
    itemsResult?: UseQueryResult<ItemDtoQueryResult | undefined, Error>;
    viewSettings?: LibraryViewSettings;
    setViewSettings?: React.Dispatch<React.SetStateAction<LibraryViewSettings>>;
}

const DEFAULT_LIBRARY_STATE: LibraryState = {
    isLibraryPath: false
};

export const LibraryContext = createContext<LibraryState>(DEFAULT_LIBRARY_STATE);
export const useLibrary = () => useContext(LibraryContext);

export const LibraryProvider: FC<PropsWithChildren<unknown>> = ({ children }) => {
    const { pathname } = useLocation();
    const { libraryId, activeTab, settingsKey } = useCurrentTab();

    const route = useMemo(() => LibraryRoutes.find(({ path }) => path === pathname), [pathname]);
    const collectionType = route?.type;
    const isLibPath = isLibraryPath(pathname);
    const id = libraryId ?? undefined;

    const content = useMemo(() => collectionType && getViewContent(collectionType, activeTab), [collectionType, activeTab]);
    const viewType = content?.viewType;

    // Local storage requires the view type to be known upfront so default to movies if unknown
    const settingsViewType = viewType ?? LibraryTab.Movies;
    const [viewSettings, setViewSettings] = useAddressedViewSettings(
        settingsViewType, settingsKey, !!viewType, collectionType
    );

    const itemsResult = useGetItemsViewByType(
        viewType,
        libraryId,
        content?.itemType,
        viewSettings
    );

    // A page past the end makes no sense: the first one is shown
    const total = itemsResult.data?.TotalRecordCount;
    const isPastEnd = !!total && viewSettings.StartIndex >= total && !itemsResult.isPlaceholderData;
    useEffect(() => {
        if (isPastEnd) setViewSettings(settings => ({ ...settings, StartIndex: 0 }), { replace: true });
    }, [ isPastEnd, setViewSettings ]);

    const state = useMemo(() => ({
        ...DEFAULT_LIBRARY_STATE,
        collectionType,
        isLibraryPath: isLibPath,
        id,
        content,
        viewSettings,
        setViewSettings,
        itemsResult
    }), [collectionType, isLibPath, id, content, viewSettings, setViewSettings, itemsResult]);

    return (
        <LibraryContext.Provider value={state}>
            {children}
        </LibraryContext.Provider>
    );
};
