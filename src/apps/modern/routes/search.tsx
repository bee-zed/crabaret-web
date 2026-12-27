import type { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import React, { type FC, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounceValue } from 'usehooks-ts';

import SearchView from 'apps/modern/features/search/SearchView';
import { clearBackdrop } from 'components/backdrop/backdrop';
import Page from 'components/Page';
import globalize from 'lib/globalize';

import 'apps/modern/styles/media.scss';
import 'apps/modern/styles/search.scss';

/** Search results. The query is typed in the top bar's search box, which keeps it in the address. */
const Search: FC = () => {
    const [ searchParams ] = useSearchParams();
    const parentId = searchParams.get('parentId') || undefined;
    const collectionType = (searchParams.get('collectionType') || undefined) as CollectionType | undefined;
    const [ query ] = useDebounceValue(searchParams.get('query') ?? '', 250);

    useEffect(() => {
        clearBackdrop();
    }, []);

    return (
        <Page
            id='searchPage'
            title={globalize.translate('Search')}
            className='mainAnimatedPage libraryPage allLibraryPage noSecondaryNavPage'
        >
            <SearchView query={query.trim()} parentId={parentId} collectionType={collectionType} />
        </Page>
    );
};

export default Search;
