import type { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import SearchRounded from '@mui/icons-material/SearchRounded';
import React, { type FC } from 'react';
import { Link } from 'react-router-dom';

import { useSearchItems } from 'apps/legacy/features/search/api/useSearchItems';
import { useSearchSuggestions } from 'apps/legacy/features/search/api/useSearchSuggestions';
import type { Section } from 'apps/legacy/features/search/types';
import MediaGrid from 'apps/modern/components/media/MediaGrid';
import MediaRow from 'apps/modern/components/media/MediaRow';
import type { CardShape } from 'apps/modern/components/media/MediaCard';
import { getDetailsUrl } from 'apps/modern/utils/media';
import globalize from 'lib/globalize';

/** Which card each kind of result is shown on. */
const SECTION_SHAPES: Record<string, CardShape> = {
    People: 'person',
    Artists: 'person',
    Episodes: 'landscape',
    HeaderVideos: 'landscape',
    Programs: 'landscape',
    Channels: 'square',
    Studios: 'landscape',
    Albums: 'square',
    Songs: 'square',
    Playlists: 'square',
    HeaderPhotoAlbums: 'square',
    Photos: 'landscape'
};

const shapeOf = (section: Section): CardShape => SECTION_SHAPES[section.title] ?? 'poster';

interface SearchViewProps {
    query: string
    parentId?: string
    collectionType?: CollectionType
}

/** Results, one row per kind; a single kind fills a grid instead. */
const SearchResultsView: FC<Required<Pick<SearchViewProps, 'query'>> & SearchViewProps> = ({ query, parentId, collectionType }) => {
    const { data, isPending } = useSearchItems(parentId, collectionType, query.trim());

    if (isPending) {
        return (
            <>
                <MediaRow title={globalize.translate('Movies')} isLoading />
                <MediaRow title={globalize.translate('Shows')} isLoading />
            </>
        );
    }

    if (!data?.length) {
        return (
            <div className='uiSearch-empty uiRise'>
                <SearchRounded className='uiSearch-emptyIcon' />
                <p>{globalize.translate('SearchResultsEmpty', query)}</p>
                {collectionType && (
                    <Link className='uiActionButton' to={`/search?query=${encodeURIComponent(query)}`}>
                        {globalize.translate('RetryWithGlobalSearch')}
                    </Link>
                )}
            </div>
        );
    }

    if (data.length === 1) {
        const [ section ] = data;
        return (
            <section className='uiSearch-single'>
                <h2 className='uiRow-title'>{globalize.translate(section.title)}</h2>
                <MediaGrid items={section.items} shape={shapeOf(section)} />
            </section>
        );
    }

    return (
        <>
            {data.map(section => (
                <MediaRow
                    key={section.title}
                    title={globalize.translate(section.title)}
                    items={section.items}
                    shape={shapeOf(section)}
                    className='uiRise'
                />
            ))}
        </>
    );
};

/** Before anything is typed: a few titles from the library to start from. */
const SearchSuggestionsView: FC<{ parentId?: string }> = ({ parentId }) => {
    const { data: suggestions, isPending } = useSearchSuggestions(parentId);

    return (
        <section className='uiSearch-suggestions'>
            <h2 className='uiRow-title'>{globalize.translate('Suggestions')}</h2>
            <div className='uiSearch-chips'>
                {isPending ?
                    Array.from({ length: 10 }, (_, i) => <span key={i} className='uiSearch-chip uiSkeleton' aria-hidden='true' />) :
                    suggestions?.map((item, index) => (
                        <Link
                            key={item.Id}
                            className='uiSearch-chip uiRise'
                            style={{ '--ui-rise-index': Math.min(index, 12) } as React.CSSProperties}
                            to={getDetailsUrl(item)}
                        >
                            {item.Name}
                        </Link>
                    ))}
            </div>
        </section>
    );
};

const SearchView: FC<SearchViewProps> = ({ query, parentId, collectionType }) => (
    <div className='uiPage uiSearch'>
        <h1 className='uiPage-title uiSearch-title'>
            {query ?
                globalize.translate('ValueSearchResultsFor', query) :
                globalize.translate('Search')}
        </h1>
        {query ?
            <SearchResultsView query={query} parentId={parentId} collectionType={collectionType} /> :
            <SearchSuggestionsView parentId={parentId} />}
    </div>
);

export default SearchView;
