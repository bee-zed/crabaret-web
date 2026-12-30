import { MediaType } from '@jellyfin/sdk/lib/generated-client/models/media-type';

/**
 * What "Play all" of a home video library plays. Its photos as one slideshow, as in Jellyfin, which does not mix the two
 * in a queue. Jellyfin stops there; a library with no photos (every one on a Crabaret server) plays its videos instead.
 */
export const getHomeVideoQueue = async <T extends { Items?: unknown[] | null }>(
    getItems: (mediaType: MediaType) => Promise<T>
) => {
    const photos = await getItems(MediaType.Photo);
    return photos.Items?.length ? photos : getItems(MediaType.Video);
};
