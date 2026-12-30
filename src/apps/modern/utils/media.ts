import type { Api } from '@jellyfin/sdk';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';

import loading from 'components/loading/loading';
import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';
import globalize from 'lib/globalize';
import datetime from 'scripts/datetime';

const TICKS_PER_MINUTE = 600_000_000;

export type ArtKind = 'Primary' | 'Backdrop' | 'Thumb' | 'Logo';

export interface ArtSource {
    url: string
    blurhash?: string
}

/** One place an image may be: whose image, its tag and its type. */
type ArtCandidate = [ itemId: string | null | undefined, tag: string | null | undefined, type: ImageType ];

/** Items whose primary image is a wide one: an episode's still, the picture beside a video */
const WIDE_PRIMARY: (string | undefined)[] = [ BaseItemKind.Episode, BaseItemKind.Video, BaseItemKind.MusicVideo ];

/** Where each kind of image may be found, best first: the item's own, then its series or parent's. */
const artCandidates = (item: BaseItemDto, kind: ArtKind): ArtCandidate[] => {
    switch (kind) {
        case 'Backdrop':
            return [
                [ item.Id, item.BackdropImageTags?.[0], ImageType.Backdrop ],
                [ item.ParentBackdropItemId, item.ParentBackdropImageTags?.[0], ImageType.Backdrop ]
            ];
        case 'Logo':
            return [
                [ item.Id, item.ImageTags?.Logo, ImageType.Logo ],
                [ item.ParentLogoItemId, item.ParentLogoImageTag, ImageType.Logo ]
            ];
        case 'Thumb': {
            const still: ArtCandidate = [ item.Id, WIDE_PRIMARY.includes(item.Type) ? item.ImageTags?.Primary : undefined, ImageType.Primary ];
            const parentThumb: ArtCandidate = [ item.ParentThumbItemId, item.ParentThumbImageTag, ImageType.Thumb ];
            // A series' thumb stands for its episodes; a video's own picture says more than its folder's
            return [
                [ item.Id, item.ImageTags?.Thumb, ImageType.Thumb ],
                ...(item.Type === BaseItemKind.Episode ? [ parentThumb, still ] : [ still, parentThumb ]),
                [ item.Id, item.BackdropImageTags?.[0], ImageType.Backdrop ],
                [ item.ParentBackdropItemId, item.ParentBackdropImageTags?.[0], ImageType.Backdrop ]
            ];
        }
        default:
            return [
                [ item.Id, item.ImageTags?.Primary, ImageType.Primary ],
                [ item.AlbumId, item.AlbumPrimaryImageTag, ImageType.Primary ],
                [ item.SeriesId, item.SeriesPrimaryImageTag, ImageType.Primary ]
            ];
    }
};

/** Finds the image of a kind for an item, falling back to its series or parent the way the server does. */
export const getArt = (
    api: Api | undefined,
    item: BaseItemDto | undefined,
    kind: ArtKind,
    maxWidth: number
): ArtSource | undefined => {
    if (!api || !item) return undefined;

    const found = artCandidates(item, kind).find(([ itemId, tag ]) => !!itemId && !!tag);
    if (!found) return undefined;
    const [ itemId, tag, type ] = found as [ string, string, ImageType ];

    const params = new URLSearchParams({ tag, quality: '90', maxWidth: String(Math.round(maxWidth)) });
    return {
        url: `${api.basePath}/Items/${itemId}/Images/${type}?${params.toString()}`,
        blurhash: item.ImageBlurHashes?.[type]?.[tag] ?? undefined
    };
};

/** Fields the new screens need on every item they list. */
export const CARD_FIELDS = [
    'PrimaryImageAspectRatio',
    'ParentId',
    'ProductionYear',
    'OfficialRating',
    'CommunityRating'
] as const;

export const formatMinutes = (minutes: number) => {
    const rounded = Math.max(1, Math.round(minutes));
    if (rounded < 60) return globalize.translate('ValueMinutesShort', rounded);
    const hours = Math.floor(rounded / 60);
    const mins = rounded % 60;
    return mins ? globalize.translate('ValueHoursMinutesShort', hours, mins) : globalize.translate('ValueHoursShort', hours);
};

export const formatRuntime = (ticks?: number | null) => (ticks ? formatMinutes(ticks / TICKS_PER_MINUTE) : undefined);

/** How far the person is into the item, from 0 to 100, or undefined when they have not started it. */
export const getProgress = (item: BaseItemDto) => {
    const position = item.UserData?.PlaybackPositionTicks;
    if (item.UserData?.PlayedPercentage) return item.UserData.PlayedPercentage;
    if (position && item.RunTimeTicks) return Math.min(100, (position / item.RunTimeTicks) * 100);
    return undefined;
};

export const canResume = (item?: BaseItemDto) => !!item?.UserData?.PlaybackPositionTicks && !!item.RunTimeTicks;

/** "14 min left" for an item the person has started. */
export const getTimeLeft = (item: BaseItemDto) => {
    if (!canResume(item)) return undefined;
    const left = (item.RunTimeTicks! - item.UserData!.PlaybackPositionTicks!) / TICKS_PER_MINUTE;
    return globalize.translate('ValueTimeLeft', formatMinutes(left));
};

/** "Ends at 21:40" if the person started it now (from where they left off). */
export const getEndsAt = (item: BaseItemDto) => {
    if (item.MediaType !== 'Video' || !item.RunTimeTicks) return undefined;
    const remaining = item.RunTimeTicks - (item.UserData?.PlaybackPositionTicks ?? 0);
    const end = new Date(Date.now() + remaining / 10_000);
    return globalize.translate('EndsAtValue', datetime.getDisplayTime(end));
};

/** "Artist, Guest · Album" for a music video, as far as the server knows them. */
export const getMusicLabel = (item: BaseItemDto) => {
    if (item.Type !== BaseItemKind.MusicVideo) return undefined;
    const artists = item.ArtistItems?.map(artist => artist.Name).filter(Boolean) ?? item.Artists;
    return [ artists?.join(', '), item.Album ].filter(Boolean).join(' · ') || undefined;
};

/** "S1 · E4" for an episode. */
export const getEpisodeLabel = (item: BaseItemDto) => {
    if (item.Type !== BaseItemKind.Episode) return undefined;
    const parts = [];
    if (item.ParentIndexNumber != null) parts.push(globalize.translate('ValueSeasonShort', item.ParentIndexNumber));
    if (item.IndexNumber != null) parts.push(globalize.translate('ValueEpisodeShort', item.IndexNumber));
    return parts.join(' · ') || undefined;
};

/** "S2 E5", as a button says which episode it starts. */
export const getEpisodeNumber = (item: BaseItemDto) => [
    item.ParentIndexNumber != null ? globalize.translate('ValueSeasonShort', item.ParentIndexNumber) : undefined,
    item.IndexNumber != null ? globalize.translate('ValueEpisodeShort', item.IndexNumber) : undefined
].filter(Boolean).join(' ') || undefined;

export const getDetailsUrl = (item: BaseItemDto) => {
    const url: string = appRouter.getRouteUrl(item, { context: undefined });
    return url.startsWith('#') ? url.substring(1) : url;
};

export interface PlayOptions {
    resume?: boolean
    mediaSourceId?: string | null
    audioStreamIndex?: number | null
    subtitleStreamIndex?: number | null
}

/** Plays an item through the app's playback manager (the same path the legacy screens use). */
export const playItem = (item: BaseItemDto, options: PlayOptions = {}, button?: HTMLButtonElement) => {
    // Until the player is there, the circle of the loading belongs to the button that was pressed
    const release = button && loading.showInPressed(button);
    playbackManager.play({
        items: [ item ],
        startPositionTicks: options.resume ? (item.UserData?.PlaybackPositionTicks ?? 0) : 0,
        mediaSourceId: options.mediaSourceId ?? undefined,
        audioStreamIndex: options.audioStreamIndex ?? undefined,
        subtitleStreamIndex: options.subtitleStreamIndex ?? undefined
    }).catch((err: unknown) => {
        console.error('[modern] failed to play item', err);
    }).finally(release);
};

export const canPlay = (item?: BaseItemDto) => !!item && playbackManager.canPlay(item);
