import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemFilter } from '@jellyfin/sdk/lib/generated-client/models/item-filter';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { MediaType } from '@jellyfin/sdk/lib/generated-client/models/media-type';
import { getGenreApi } from '@jellyfin/sdk/lib/utils/api/genre-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { useQuery } from '@tanstack/react-query';
import React, { type FC, useEffect, useMemo, useRef } from 'react';

import { getLatestMediaQuery } from 'apps/legacy/features/libraries/api/useLatestMedia';
import { getNextUpQuery } from 'apps/legacy/features/libraries/api/useNextUp';
import { getResumeItemsQuery } from 'apps/legacy/features/libraries/api/useResumeItems';
import MediaCard from 'apps/modern/components/media/MediaCard';
import MediaRow from 'apps/modern/components/media/MediaRow';
import { appRouter } from 'components/router/appRouter';
import { HomeSectionType } from 'constants/homeSectionType';
import { useUserViews } from 'hooks/api/useUserViews';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { currentSettings as userSettings } from 'scripts/settings/userSettings';
import { toIsoDateOnlyString } from 'utils/date';

import { getLatestShape } from './latestShape';
import { getMoreAddress, placeRows } from './serverRows';
import { useBecauseYouWatched } from './useBecauseYouWatched';
import { useServerRows } from './useServerRows';

const MAX_SECTIONS = 10;
const LATEST_SIZE = 18;

/**
 * The order of Home for anyone who has not chosen one: something to watch first, libraries last
 * (they are always one click away in the sidebar). A saved order in Settings > Home is used as it is.
 */
const MODERN_DEFAULT_ORDER: HomeSectionType[] = [
    HomeSectionType.Resume,
    HomeSectionType.NextUp,
    HomeSectionType.LatestMedia,
    HomeSectionType.ResumeAudio,
    HomeSectionType.ResumeBook,
    HomeSectionType.LiveTv,
    HomeSectionType.SmallLibraryTiles
];

export const getHomeSectionOrder = (): HomeSectionType[] => {
    const saved = Array.from({ length: MAX_SECTIONS }, (_, i) => userSettings.get(`homesection${i}`) as HomeSectionType | undefined);
    if (!saved.some(Boolean)) return MODERN_DEFAULT_ORDER;
    return saved
        .map(section => (section === ('folders' as HomeSectionType) ? HomeSectionType.SmallLibraryTiles : section))
        .filter((section): section is HomeSectionType => !!section && section !== HomeSectionType.None);
};

const IMAGE_TYPES = [ ImageType.Primary, ImageType.Backdrop, ImageType.Thumb ];

const ResumeRow: FC<{ mediaType: MediaType, title: string }> = ({ mediaType, title }) => {
    const { api, user } = useApi();
    const { data, isPending } = useQuery(getResumeItemsQuery(api, {
        userId: user?.Id,
        limit: 16,
        fields: [ ItemFields.PrimaryImageAspectRatio, ItemFields.Overview ],
        imageTypeLimit: 1,
        enableImageTypes: IMAGE_TYPES,
        enableTotalRecordCount: false,
        mediaTypes: [ mediaType ]
    }));
    const shape = mediaType === MediaType.Video ? 'landscape' : 'square';

    return <MediaRow title={title} items={data?.Items} isLoading={isPending} shape={shape} />;
};

const NextUpRow: FC = () => {
    const { api, user } = useApi();
    const cutoff = useMemo(() => {
        const date = new Date();
        date.setDate(date.getDate() - userSettings.maxDaysForNextUp());
        return toIsoDateOnlyString(date);
    }, []);
    const { data, isPending } = useQuery(getNextUpQuery(api, {
        userId: user?.Id,
        limit: 24,
        fields: [ ItemFields.PrimaryImageAspectRatio, ItemFields.DateCreated, ItemFields.MediaSourceCount ],
        imageTypeLimit: 1,
        enableImageTypes: IMAGE_TYPES,
        enableTotalRecordCount: false,
        nextUpDateCutoff: cutoff,
        enableResumable: false,
        enableRewatching: userSettings.enableRewatchingInNextUp()
    }));

    return (
        <MediaRow
            title={globalize.translate('NextUp')}
            moreTo='/list?type=nextup'
            items={data?.Items}
            isLoading={isPending}
            shape='landscape'
        />
    );
};

const LATEST_EXCLUDED: string[] = [ CollectionType.Playlists, CollectionType.Livetv, CollectionType.Boxsets, 'channels', 'folders' ];

const ROW_SIZE = 20;
const FILMS_AND_SERIES = [ BaseItemKind.Movie, BaseItemKind.Series ];

const VIDEOS = [ BaseItemKind.Video, BaseItemKind.MusicVideo ];

const useFavorites = (types: BaseItemKind[]) => {
    const { api, user } = useApi();
    return useQuery({
        queryKey: [ 'User', user?.Id, 'Items', 'HomeFavorites', types ],
        enabled: !!api && !!user?.Id,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItems({
            userId: user!.Id!,
            includeItemTypes: types,
            filters: [ ItemFilter.IsFavorite ],
            recursive: true,
            sortBy: [ ItemSortBy.SortName ],
            limit: ROW_SIZE,
            fields: [ ItemFields.PrimaryImageAspectRatio ],
            imageTypeLimit: 1,
            enableImageTypes: IMAGE_TYPES
        }, { signal })).data.Items ?? []
    }).data;
};

/** What is marked as a favourite: films and series on posters, then home and music videos on wide cards */
const FavoritesRows: FC = () => {
    const films = useFavorites(FILMS_AND_SERIES);
    const videos = useFavorites(VIDEOS);

    return (
        <>
            <MediaRow title={globalize.translate('Favorites')} moreTo='/home?tab=1' items={films} shape='poster' />
            <MediaRow title={globalize.translate('FavoriteVideos')} moreTo='/home?tab=1' items={videos} shape='landscape' />
        </>
    );
};

const MORE_KINDS: Partial<Record<string, BaseItemKind>> = {
    [CollectionType.Movies]: BaseItemKind.Movie,
    [CollectionType.Tvshows]: BaseItemKind.Series
};

/** The rest of a library, in a new order on each visit: the row of new titles leaves out what was watched. */
const MoreRow: FC<{ view: BaseItemDto, shown: BaseItemDto[] }> = ({ view, shown }) => {
    const { api, user } = useApi();
    const kind = MORE_KINDS[view.CollectionType ?? ''];
    const { data } = useQuery({
        queryKey: [ 'ui', 'User', user?.Id, 'HomeMore', view.Id ],
        enabled: !!api && !!user?.Id && !!kind,
        staleTime: 5 * 60 * 1000,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItems({
            userId: user!.Id!,
            parentId: view.Id,
            includeItemTypes: [ kind! ],
            recursive: true,
            sortBy: [ ItemSortBy.Random ],
            // Enough to fill the row even if all the new ones are among them
            limit: ROW_SIZE + LATEST_SIZE,
            fields: [ ItemFields.PrimaryImageAspectRatio ],
            imageTypeLimit: 1,
            enableImageTypes: IMAGE_TYPES
        }, { signal })).data.Items ?? []
    });
    const items = useMemo(() => {
        const ids = new Set(shown.map(i => i.Id));
        return data?.filter(i => !ids.has(i.Id)).slice(0, ROW_SIZE);
    }, [ data, shown ]);

    return (
        <MediaRow
            title={globalize.translate('MoreFromValue', view.Name)}
            moreTo={appRouter.getRouteUrl(view, { context: view.CollectionType }).substring(1)}
            items={items}
            shape='poster'
        />
    );
};

const BecauseRows: FC = () => {
    const { rows } = useBecauseYouWatched();

    return (
        // eslint-disable-next-line react/jsx-no-useless-fragment -- a component cannot return a bare list with these types
        <>
            {rows?.map(({ watched, items }) => (
                <MediaRow
                    key={watched.id}
                    title={globalize.translate('RecommendationBecauseYouWatched', watched.name)}
                    items={items}
                    shape='poster'
                />
            ))}
        </>
    );
};

const GENRE_ROWS = 6;
/** A row with one or two titles says nothing about a genre */
const GENRE_LEAST = 3;

/** The genres with the most to choose from */
const GenreRows: FC = () => {
    const { api, user } = useApi();
    const { data } = useQuery({
        queryKey: [ 'ui', 'User', user?.Id, 'HomeGenres' ],
        enabled: !!api && !!user?.Id,
        staleTime: 5 * 60 * 1000,
        queryFn: async ({ signal }) => {
            const genres = (await getGenreApi(api!).getGenres({
                userId: user!.Id!, includeItemTypes: FILMS_AND_SERIES, limit: 24
            }, { signal })).data.Items ?? [];
            const rows = await Promise.all(genres.map(async genre => {
                const { data: found } = await getLibraryApi(api!).getItems({
                    userId: user!.Id!,
                    genreIds: [ genre.Id! ],
                    includeItemTypes: FILMS_AND_SERIES,
                    recursive: true,
                    sortBy: [ ItemSortBy.Random ],
                    limit: ROW_SIZE,
                    fields: [ ItemFields.PrimaryImageAspectRatio ],
                    imageTypeLimit: 1,
                    enableImageTypes: IMAGE_TYPES
                }, { signal });
                return { genre, items: found.Items ?? [], total: found.TotalRecordCount ?? 0 };
            }));
            return rows
                .filter(row => row.items.length >= GENRE_LEAST)
                .sort((a, b) => b.total - a.total)
                .slice(0, GENRE_ROWS);
        }
    });

    return (
        // eslint-disable-next-line react/jsx-no-useless-fragment -- a component cannot return a bare list with these types
        <>
            {data?.map(({ genre, items }) => (
                <MediaRow key={genre.Id} title={genre.Name ?? ''} items={items} shape='poster' />
            ))}
        </>
    );
};

/** The rows the server proposes. Where it proposes none, the genres take their place. */
const ServerRows: FC = () => {
    const placed = placeRows(useServerRows(), useBecauseYouWatched());

    if (placed.state === 'genres') return <GenreRows />;

    return (
        // eslint-disable-next-line react/jsx-no-useless-fragment -- a component cannot return a bare list with these types
        <>
            {placed.state === 'rows' && placed.rows.map(row => (
                <MediaRow key={row.id} title={row.title} moreTo={getMoreAddress(row)} items={row.items} shape='poster' />
            ))}
        </>
    );
};

const LatestRow: FC<{ view: BaseItemDto }> = ({ view }) => {
    const { api, user } = useApi();
    const isMusic = view.CollectionType === CollectionType.Music;
    const { data, isPending } = useQuery(getLatestMediaQuery(api, {
        userId: user?.Id,
        limit: isMusic ? 30 : LATEST_SIZE,
        fields: [ ItemFields.PrimaryImageAspectRatio ],
        imageTypeLimit: 1,
        enableImageTypes: IMAGE_TYPES,
        parentId: view.Id
    }));
    const moreTo = appRouter.getRouteUrl(view, { section: 'latest' }).substring(1);

    return (
        <>
            <MediaRow
                title={globalize.translate('LatestFromLibrary', view.Name)}
                moreTo={moreTo}
                items={data}
                isLoading={isPending}
                shape={getLatestShape(view.CollectionType)}
            />
            {data && <MoreRow view={view} shown={data} />}
        </>
    );
};

const LibrariesRow: FC<{ views: BaseItemDto[] }> = ({ views }) => (
    <MediaRow
        title={globalize.translate('HeaderMyMedia')}
        items={views}
        shape='landscape'
        renderItem={view => (
            <MediaCard
                item={view}
                shape='landscape'
                to={appRouter.getRouteUrl(view, { context: view.CollectionType }).substring(1)}
                subtitle={null}
            />
        )}
    />
);

/** Sections with no rebuilt form yet (Live TV, recordings) keep their legacy rendering, inside the new page. */
const LegacySection: FC<{ section: HomeSectionType }> = ({ section }) => {
    const ref = useRef<HTMLDivElement>(null);
    const { user } = useApi();

    useEffect(() => {
        const elem = ref.current;
        const apiClient = ServerConnections.currentApiClient();
        if (!elem || !apiClient || !user) return;
        const options = { enableOverflow: true };

        if (section === HomeSectionType.LiveTv) {
            void import('components/homesections/sections/liveTv').then(({ loadLiveTV }) => loadLiveTV(elem, apiClient, user, options));
        } else if (section === HomeSectionType.ActiveRecordings) {
            void import('components/homesections/sections/activeRecordings').then(({ loadRecordings }) => loadRecordings(elem, true, apiClient, options));
        }

        return () => {
            elem.innerHTML = '';
        };
    }, [ section, user ]);

    return <div ref={ref} className='uiLegacySection verticalSection' />;
};

/** The rows of Home, in the person's chosen order. */
const HomeSections: FC = () => {
    const { user } = useApi();
    const { data: viewsResult } = useUserViews({ userId: user?.Id });
    const views = useMemo(() => viewsResult?.Items ?? [], [ viewsResult ]);
    const order = useMemo(getHomeSectionOrder, [ user?.Id ]);
    const excluded = user?.Configuration?.LatestItemsExcludes ?? [];

    // An administrator who sees nothing has added nothing yet; anybody else has to be given something
    if (viewsResult && !views.length && !user?.Policy?.IsAdministrator) {
        return (
            <div className='uiEmpty'>
                <p>{globalize.translate('HomeNoFolders')}</p>
                <p>{globalize.translate('HomeNoFoldersHelp')}</p>
            </div>
        );
    }

    return (
        <>
            {order.map((section, index) => {
                const key = `${section}-${index}`;
                switch (section) {
                    case HomeSectionType.Resume:
                        return <ResumeRow key={key} mediaType={MediaType.Video} title={globalize.translate('HeaderContinueWatching')} />;
                    case HomeSectionType.ResumeAudio:
                        return <ResumeRow key={key} mediaType={MediaType.Audio} title={globalize.translate('HeaderContinueListening')} />;
                    case HomeSectionType.ResumeBook:
                        return <ResumeRow key={key} mediaType={MediaType.Book} title={globalize.translate('HeaderContinueReading')} />;
                    case HomeSectionType.NextUp:
                        return <NextUpRow key={key} />;
                    case HomeSectionType.LatestMedia:
                        return (
                            <React.Fragment key={key}>
                                <FavoritesRows />
                                {views
                                    .filter(v => v.Id && !excluded.includes(v.Id) && !LATEST_EXCLUDED.includes(v.CollectionType ?? ''))
                                    .map(view => <LatestRow key={view.Id} view={view} />)}
                                <BecauseRows />
                                <ServerRows />
                            </React.Fragment>
                        );
                    case HomeSectionType.SmallLibraryTiles:
                    case HomeSectionType.LibraryButtons:
                        return <LibrariesRow key={key} views={views} />;
                    case HomeSectionType.LiveTv:
                    case HomeSectionType.ActiveRecordings:
                        return <LegacySection key={key} section={section} />;
                    default:
                        return null;
                }
            })}
        </>
    );
};

export default HomeSections;
