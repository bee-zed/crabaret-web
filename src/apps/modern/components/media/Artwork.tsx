import classNames from 'classnames';
import React, { type FC, type ReactNode, useEffect, useState } from 'react';
import { BlurhashCanvas } from 'react-blurhash';

import type { ArtSource } from 'apps/modern/utils/media';

interface ArtworkProps {
    art?: ArtSource
    alt?: string
    className?: string
    /** Shown when the item has no image of this kind: an icon or the title set in type. */
    fallback?: ReactNode
    /** Load at once instead of when it scrolls near (the first screen's images). */
    eager?: boolean
    fit?: 'cover' | 'contain'
}

/**
 * One image of an item. It fades in over its blurhash once loaded; with no image it shows the fallback on a tinted
 * ground, so a library with missing art still looks finished.
 */
const Artwork: FC<ArtworkProps> = ({ art, alt = '', className, fallback, eager = false, fit = 'cover' }) => {
    const [ state, setState ] = useState<'loading' | 'loaded' | 'failed'>('loading');

    useEffect(() => {
        setState('loading');
    }, [ art?.url ]);

    const showFallback = !art || state === 'failed';

    return (
        <div className={classNames('uiArtwork', className, { 'uiArtwork-loaded': state === 'loaded', 'uiArtwork-empty': showFallback })}>
            {art?.blurhash && state !== 'loaded' && !showFallback && (
                <BlurhashCanvas hash={art.blurhash} width={20} height={20} punch={1} className='uiArtwork-blur' />
            )}
            {art && state !== 'failed' && (
                <img
                    src={art.url}
                    alt={alt}
                    loading={eager ? 'eager' : 'lazy'}
                    decoding='async'
                    draggable={false}
                    style={{ objectFit: fit }}
                    onLoad={() => setState('loaded')}
                    onError={() => setState('failed')}
                />
            )}
            {showFallback && fallback && <div className='uiArtwork-fallback'>{fallback}</div>}
        </div>
    );
};

export default Artwork;
