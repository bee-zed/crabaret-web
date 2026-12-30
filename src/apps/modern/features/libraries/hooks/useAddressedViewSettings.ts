import type { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { type SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import * as userSettings from 'scripts/settings/userSettings';
import type { LibraryViewSettings, ParentId } from 'types/library';
import { LibraryTab } from 'types/libraryTab';

import { changeViewSettings, hasViewParams, readViewSettings, writeViewSettings } from '../utils/address';
import { getDefaultLibraryViewSettings, getSettingsKey } from '../utils/settings';

/** Tabs that are not one list to sort, filter and page through */
const UNADDRESSED = [
    LibraryTab.Genres,
    LibraryTab.Guide,
    LibraryTab.Suggestions,
    LibraryTab.Programs,
    LibraryTab.Recordings,
    LibraryTab.Schedule,
    LibraryTab.Upcoming
];

/**
 * The kept settings, read anew as soon as another library or tab is shown: one render with the last library's values
 * would put them into this library's address.
 */
const useStoredSettings = (key: string, defaults: LibraryViewSettings) => {
    const [ version, setVersion ] = useState(0);
    const stored = useMemo(() => {
        try {
            const text = window.localStorage.getItem(key);
            return text ? JSON.parse(text) as LibraryViewSettings : defaults;
        } catch (err) {
            console.warn('[library] could not read the settings', err);
            return defaults;
        }
    // The version counts the writes
    }, [ key, defaults, version ]);

    const setStored = useCallback((value: LibraryViewSettings) => {
        window.localStorage.setItem(key, JSON.stringify(value));
        setVersion(v => v + 1);
    }, [ key ]);

    return [ stored, setStored ] as const;
};

/**
 * A library tab's settings. Sort order, filters, letter and page stand in the address. The last choice is kept, and
 * applies when the address says nothing; it is then written into the address.
 */
export const useAddressedViewSettings = (
    viewType: LibraryTab,
    settingsKey: ParentId,
    isKnownView: boolean,
    collectionType?: CollectionType
) => {
    const [ params, setParams ] = useSearchParams();
    const defaults = useMemo(
        () => getDefaultLibraryViewSettings(viewType, collectionType),
        [ viewType, collectionType ]
    );
    const [ stored, setStored ] = useStoredSettings(getSettingsKey(viewType, settingsKey), defaults);
    const pageSize = Number(userSettings.libraryPageSize(undefined)) || 0;
    const isAddressed = isKnownView && !UNADDRESSED.includes(viewType);
    const search = params.toString();

    const settings = useMemo(() => {
        if (!isAddressed) return stored;
        const address = new URLSearchParams(search);
        return hasViewParams(address) ?
            readViewSettings(address, stored, defaults, pageSize) :
            { ...stored, StartIndex: 0 };
    }, [ isAddressed, search, stored, defaults, pageSize ]);

    useEffect(() => {
        const address = new URLSearchParams(search);
        if (!isAddressed || hasViewParams(address)) return;
        const written = writeViewSettings(address, settings, pageSize);
        if (written.toString() !== search) setParams(written, { replace: true });
    }, [ isAddressed, search, settings, pageSize, setParams ]);

    // The setter keeps one identity; it works on what is shown when it is called
    const now = useRef({ settings, search });
    now.current = { settings, search };

    const setSettings = useCallback((action: SetStateAction<LibraryViewSettings>, options?: { replace: boolean }) => {
        const before = now.current.settings;
        const after = typeof action === 'function' ? action(before) : action;
        setStored({ ...after, StartIndex: 0 });
        if (!isAddressed) return;

        const change = changeViewSettings(new URLSearchParams(now.current.search), before, after, pageSize);
        now.current = { settings: after, search: change.params.toString() };
        setParams(change.params, { replace: options?.replace ?? change.replace });
    }, [ isAddressed, pageSize, setStored, setParams ]);

    return [ settings, setSettings ] as const;
};
