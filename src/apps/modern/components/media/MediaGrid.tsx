import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import classNames from 'classnames';
import React, { type FC } from 'react';

import MediaCard, { type CardShape } from './MediaCard';

interface MediaGridProps {
    items?: BaseItemDto[]
    shape?: CardShape
    isLoading?: boolean
    skeletonCount?: number
    className?: string
}

/** A wrapping grid of cards that fills the width with as many columns as fit. */
const MediaGrid: FC<MediaGridProps> = ({ items, shape = 'poster', isLoading = false, skeletonCount = 12, className }) => (
    <div className={classNames('uiGrid', `uiGrid-${shape}`, className)}>
        {isLoading && !items?.length ?
            Array.from({ length: skeletonCount }, (_, i) => (
                <div key={i} className={`uiCard uiCard-${shape} uiCard-skeleton`} aria-hidden='true'>
                    <div className='uiCard-frame uiSkeleton' />
                    <div className='uiCard-text'>
                        <div className='uiSkeleton uiSkeleton-line' />
                    </div>
                </div>
            )) :
            items?.map(item => <MediaCard key={item.Id} item={item} shape={shape} />)}
    </div>
);

export default MediaGrid;
