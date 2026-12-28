import { act, cleanup, fireEvent, render } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Spotlight from './Spotlight';

vi.mock('hooks/useApi', () => ({ useApi: () => ({}) }));
vi.mock('lib/globalize', () => ({ default: { translate: (key: string) => key } }));
vi.mock('apps/modern/components/media/Artwork', () => ({ default: () => null }));
vi.mock('apps/modern/components/media/MetaLine', () => ({ default: () => null }));
vi.mock('apps/modern/components/media/PlayButton', () => ({ default: () => null }));
vi.mock('apps/modern/features/details/seasons', () => ({ getNextEpisode: () => undefined }));
vi.mock('apps/modern/features/details/useDetailsData', () => ({
    useDetailsItem: () => ({}),
    useSeriesEpisodes: () => ({})
}));
vi.mock('apps/modern/utils/media', () => ({ getArt: () => undefined, getDetailsUrl: () => '/details' }));

const items = [ { Id: 'a', Name: 'A' }, { Id: 'b', Name: 'B' }, { Id: 'c', Name: 'C' } ];

/** jsdom has no transitions; React listens under the name the style object offers */
function endFade(slide: Element) {
    for (const type of [ 'transitionend', 'webkitTransitionEnd' ]) {
        const event = new Event(type, { bubbles: true });
        Object.defineProperty(event, 'propertyName', { value: 'opacity' });
        act(() => {
            slide.dispatchEvent(event);
        });
    }
}

describe('the carousel\'s change of slide', () => {
    afterEach(cleanup);

    it('keeps the left slide marked until it has faded, and no longer', () => {
        const { container } = render(<MemoryRouter><Spotlight items={items} /></MemoryRouter>);
        const slides = () => Array.from(container.querySelectorAll('.uiSpotlight-slide'));
        fireEvent.click(container.querySelectorAll('.uiSpotlight-dot')[1]);
        expect(slides()[0].classList.contains('uiSpotlight-slide-leaving')).toBe(true);
        expect(slides()[1].classList.contains('uiSpotlight-slide-active')).toBe(true);
        endFade(slides()[0]);
        expect(slides()).toHaveLength(3);
        expect(slides()[0].classList.contains('uiSpotlight-slide-leaving')).toBe(false);
        expect(slides()[1].classList.contains('uiSpotlight-slide-active')).toBe(true);
    });
});
