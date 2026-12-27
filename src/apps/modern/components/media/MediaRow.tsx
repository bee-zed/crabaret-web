import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import classNames from 'classnames';
import React, { type FC, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import ResizeObserver from 'resize-observer-polyfill';
import { Link } from 'react-router-dom';

import globalize from 'lib/globalize';

import MediaCard, { type CardShape } from './MediaCard';

interface MediaRowProps {
    title: string
    /** Where "See all" goes; the heading links there too. */
    moreTo?: string
    items?: BaseItemDto[]
    shape?: CardShape
    isLoading?: boolean
    /** Builds each card; defaults to a MediaCard of the row's shape. */
    renderItem?: (item: BaseItemDto, index: number) => ReactNode
    className?: string
}

const SKELETON_COUNT = 8;

/**
 * A titled, sideways-scrolling row of cards. It snaps to cards, scrolls a page at a time with the arrow buttons on
 * wide screens, and fades its edges where there is more. While loading it shows skeleton cards of the same shape.
 */
const MediaRow: FC<MediaRowProps> = ({ title, moreTo, items, shape = 'poster', isLoading = false, renderItem, className }) => {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [ edges, setEdges ] = useState({ start: false, end: false });

    const updateEdges = useCallback(() => {
        const el = scrollerRef.current;
        if (!el) return;
        const max = el.scrollWidth - el.clientWidth;
        setEdges({ start: el.scrollLeft > 4, end: el.scrollLeft < max - 4 });
    }, []);

    useEffect(() => {
        updateEdges();
        const el = scrollerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(updateEdges);
        observer.observe(el);
        return () => observer.disconnect();
    }, [ updateEdges, items?.length ]);

    const scrollByPage = (direction: 1 | -1) => {
        const el = scrollerRef.current;
        if (!el) return;
        el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
    };

    if (!isLoading && !items?.length) return null;

    return (
        <section className={classNames('uiRow', `uiRow-${shape}`, className)}>
            <div className='uiRow-header'>
                <h2 className='uiRow-title'>
                    {moreTo ? (
                        <Link to={moreTo} className='uiRow-titleLink'>
                            {title}
                            <ChevronRightRounded className='uiRow-titleChevron' aria-hidden='true' />
                        </Link>
                    ) : title}
                </h2>
                <div className='uiRow-arrows'>
                    <button
                        type='button'
                        className='uiRow-arrow'
                        onClick={() => scrollByPage(-1)}
                        disabled={!edges.start}
                        aria-label={globalize.translate('Previous')}
                    >
                        <ChevronLeftRounded />
                    </button>
                    <button
                        type='button'
                        className='uiRow-arrow'
                        onClick={() => scrollByPage(1)}
                        disabled={!edges.end}
                        aria-label={globalize.translate('Next')}
                    >
                        <ChevronRightRounded />
                    </button>
                </div>
            </div>
            <div
                className={classNames('uiRow-viewport', { 'uiRow-fadeStart': edges.start, 'uiRow-fadeEnd': edges.end })}
            >
                <div className='uiRow-scroller' ref={scrollerRef} onScroll={updateEdges}>
                    {isLoading && !items?.length ? (
                        Array.from({ length: SKELETON_COUNT }, (_, i) => (
                            <div key={i} className={`uiCard uiCard-${shape} uiCard-skeleton`} aria-hidden='true'>
                                <div className='uiCard-frame uiSkeleton' />
                                <div className='uiCard-text'>
                                    <div className='uiSkeleton uiSkeleton-line' />
                                    <div className='uiSkeleton uiSkeleton-line uiSkeleton-short' />
                                </div>
                            </div>
                        ))
                    ) : (
                        items?.map((item, index) => (
                            <React.Fragment key={item.Id ?? index}>
                                {renderItem ? renderItem(item, index) : <MediaCard item={item} shape={shape} />}
                            </React.Fragment>
                        ))
                    )}
                </div>
            </div>
        </section>
    );
};

export default MediaRow;
