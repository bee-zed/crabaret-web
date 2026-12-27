import React, { type FC } from 'react';
import { useSearchParams } from 'react-router-dom';

import { usePageHero } from 'apps/modern/components/shell/ShellContext';
import FavoritesView from 'apps/modern/features/home/FavoritesView';
import HomeSections from 'apps/modern/features/home/HomeSections';
import Spotlight, { SpotlightSkeleton } from 'apps/modern/features/home/Spotlight';
import { useSpotlightItems } from 'apps/modern/features/home/useSpotlightItems';
import { clearBackdrop } from 'components/backdrop/backdrop';
import Page from 'components/Page';

import 'apps/modern/styles/media.scss';
import 'apps/modern/styles/home.scss';

const HomeView: FC = () => {
    const { data: spotlight, isPending } = useSpotlightItems();
    const hasSpotlight = isPending || !!spotlight?.length;
    usePageHero(hasSpotlight);

    return (
        <div className='uiPage uiHome'>
            {isPending && <SpotlightSkeleton />}
            {!!spotlight?.length && <Spotlight items={spotlight} />}
            <div className={hasSpotlight ? 'uiHome-rows uiHome-rows-overlap' : 'uiHome-rows'}>
                <HomeSections />
            </div>
        </div>
    );
};

/** Home: featured titles first, then the person's rows. "?tab=1" shows their favourites. */
const Home: FC = () => {
    const [ searchParams ] = useSearchParams();
    const isFavorites = searchParams.get('tab') === '1';

    React.useEffect(() => {
        clearBackdrop();
    }, []);

    return (
        <Page
            id='indexPage'
            className='mainAnimatedPage libraryPage homePage noSecondaryNavPage uiReactPage'
            isBackButtonEnabled={false}
        >
            {isFavorites ? <FavoritesView /> : <HomeView />}
        </Page>
    );
};

export default Home;
