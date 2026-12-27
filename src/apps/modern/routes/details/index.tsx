import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import React, { type FC, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

import DetailsView, { DetailsSkeleton } from 'apps/modern/features/details/DetailsView';
import PersonView from 'apps/modern/features/details/PersonView';
import SeasonView from 'apps/modern/features/details/SeasonView';
import { useDetailsItem } from 'apps/modern/features/details/useDetailsData';
import { clearBackdrop } from 'components/backdrop/backdrop';
import Page from 'components/Page';
import ViewManagerPage from 'components/viewManager/ViewManagerPage';

import 'apps/modern/styles/media.scss';
import 'apps/modern/styles/details.scss';

/**
 * Kinds of item the rebuilt details screen covers. Every other kind (music, books, photos, live TV,
 * playlists, folders) keeps its legacy screen until the new one matches it.
 */
const REBUILT_KINDS: string[] = [
    BaseItemKind.Movie,
    BaseItemKind.Series,
    BaseItemKind.Season,
    BaseItemKind.Episode,
    BaseItemKind.Video,
    BaseItemKind.MusicVideo,
    BaseItemKind.Trailer,
    BaseItemKind.BoxSet,
    BaseItemKind.Person
];

const LegacyDetails: FC = () => (
    <ViewManagerPage controller='itemDetails/index' view='itemDetails/index.html' />
);

const Details: FC = () => {
    const [ searchParams ] = useSearchParams();
    const itemId = searchParams.get('id');
    const { data: item, isPending, isError } = useDetailsItem(itemId);
    const isRebuilt = !!item && REBUILT_KINDS.includes(item.Type ?? '');

    useEffect(() => {
        if (isRebuilt) clearBackdrop();
    }, [ isRebuilt ]);

    // Unknown kinds, and anything the new screen cannot load, go to the legacy screen
    if ((item && !isRebuilt) || isError) return <LegacyDetails />;

    return (
        <Page
            id='itemDetailPage'
            className='mainAnimatedPage libraryPage itemDetailPage noSecondaryNavPage uiReactPage'
            isBackButtonEnabled
        >
            {isPending || !item ? <DetailsSkeleton /> : null}
            {item?.Type === BaseItemKind.Person && <PersonView key={item.Id} item={item} />}
            {item?.Type === BaseItemKind.Season && <SeasonView key={item.Id} item={item} />}
            {item && item.Type !== BaseItemKind.Person && item.Type !== BaseItemKind.Season && <DetailsView key={item.Id} item={item} />}
        </Page>
    );
};

export default Details;
