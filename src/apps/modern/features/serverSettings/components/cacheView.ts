import type { CachedGroup, CacheReport } from '../useServerSettings';

/** A sentence: a key of the translations and what goes into it */
export interface CacheText {
    key: string
    values: (string | number)[]
}

export interface CachedFilm {
    id: string
    /** Null when the film is no longer in the library */
    name: string | null
    quality: CacheText | null
    size: string
    /** When it was last watched, in milliseconds; null while somebody watches it */
    watched: number | null
    isKept: boolean
}

/** What the cache's section says and lists */
export interface CacheView {
    /** What puts films into the cache on this server */
    filler: string
    usage: CacheText
    /** How full it is, in percent; null when it is turned off */
    percent: number | null
    free: CacheText
    /** The most recently watched first */
    films: CachedFilm[]
    canEmpty: boolean
}

/** How many films are listed before "Show all" */
export const LISTED_AT_FIRST = 50;

const GB = 1024 ** 3;

/* The server's GB, which the limits are set in, are of 1024 MB. So the sizes here are too, or a limit of
 * 5 GB would read as 5.4 GB. */
export const formatSize = (bytes: number) => {
    if (bytes >= GB) return `${Number((bytes / GB).toFixed(1))} GB`;
    return `${bytes > 0 ? Math.max(1, Math.round(bytes / 1024 ** 2)) : 0} MB`;
};

const text = (key: string, ...values: CacheText['values']): CacheText => ({ key, values });

function quality({ Width, Height, BitRate, HasSound }: CachedGroup) {
    if (Width == null || Height == null || BitRate == null) return null;

    const rate = Number((BitRate / 1e6).toFixed(1));
    // As text, or 1280 would be written with a thousands separator
    return text(HasSound ? 'CacheQuality' : 'CacheQualitySilent', String(Width), String(Height), rate);
}

const film = (group: CachedGroup): CachedFilm => ({
    id: group.Id,
    name: group.Name,
    quality: quality(group),
    size: formatSize(group.Bytes),
    watched: group.Open ? null : group.LastUsed * 1000,
    isKept: group.Pinned
});

function filler({ FilledBy }: CacheReport, isConverting: boolean) {
    switch (FilledBy) {
        case 'phone': return isConverting ? 'CacheFilledPhone' : 'CacheFilledPhoneOff';
        case 'ffmpeg': return isConverting ? 'CacheFilledFfmpeg' : 'CacheFilledFfmpegOff';
        default: return 'CacheFilledNothing';
    }
}

/**
 * @param report - what the server says of its cache
 * @param isConverting - whether converting while watching is switched on
 */
export function getCacheView(report: CacheReport, isConverting: boolean): CacheView {
    // A film that somebody watches is listed by the server also while nothing of it is stored
    const groups = report.Groups.filter(group => group.Pieces > 0);
    // One film in two qualities is one film
    const count = new Set(groups.map(group => group.Owner)).size;
    // Converted films may have a lower limit of their own
    const limit = report.Kinds.find(kind => kind.Kind === 'transcode')?.LimitBytes ?? report.Limits.TotalBytes;
    const used = formatSize(report.Bytes);

    let usage: CacheText;
    if (!limit) usage = report.Bytes ? text('CacheOffUsed', used) : text('CacheOff');
    else if (count === 1) usage = text('CacheUsedOne', used, formatSize(limit));
    else usage = text('CacheUsed', used, formatSize(limit), count);

    return {
        filler: filler(report, isConverting),
        usage,
        percent: limit ? Math.min(100, report.Bytes / limit * 100) : null,
        free: text('CacheFree', formatSize(report.FreeBytes)),
        films: groups.map(film),
        canEmpty: groups.length > 0 || report.Bytes > 0
    };
}
