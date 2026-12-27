import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models/media-source-info';
import type { MediaStream } from '@jellyfin/sdk/lib/generated-client/models/media-stream';

/**
 * The audio and subtitles a person chose. A Crabaret server keeps them for each film and episode, and names them in
 * `TrackChoices`: of a media source, and of the reports about playback. Other servers have no such field.
 */
export type TrackKind = 'Audio' | 'Subtitle';
export type TrackChoices = Partial<Record<TrackKind, { Index: number, Carried: boolean }>>;
type Source = MediaSourceInfo & { TrackChoices?: TrackChoices };

/** `stream` null: no subtitles. `carried`: chosen for an episode before this one. `tell`: the server is to keep it for what plays now. */
export interface TrackWish {
    stream: MediaStream | null
    carried: boolean
    tell: boolean
}
export type TrackWishes = Partial<Record<TrackKind, TrackWish>>;

const SAME: Record<string, string> = { alb: 'sqi', arm: 'hye', baq: 'eus', bur: 'mya', chi: 'zho', cze: 'ces', dut: 'nld', fre: 'fra', geo: 'kat', ger: 'deu', gre: 'ell', ice: 'isl', mac: 'mkd', mao: 'mri', may: 'msa', per: 'fas', rum: 'ron', slo: 'slk', tib: 'bod', wel: 'cym', und: '', mul: '', zxx: '' };
const language = (stream: MediaStream) => {
    const code = (stream.Language ?? '').toLowerCase().split('-')[0];
    return SAME[code] ?? code;
};
/** Somebody who talks about the film is not another version of its sound */
const isAside = (stream: MediaStream) => /comment|kommentar|coment|descri/i.test(stream.Title ?? '');

/** The track of another file that is most like this one: by language and kind, never by its number. */
export const findAlike = (streams: MediaStream[], wanted: MediaStream): MediaStream | undefined => {
    const lang = language(wanted);
    const same = (a: unknown, b: unknown) => Number((a || null) === (b || null));
    const score = (s: MediaStream) => [
        same(s.IsExternal, wanted.IsExternal), same(s.IsHearingImpaired, wanted.IsHearingImpaired), same(s.Title, wanted.Title),
        same(s.Channels, wanted.Channels), same(s.Codec, wanted.Codec), Number(!!s.IsDefault)
    ].join('');

    return streams
        .filter(s => s.Type === wanted.Type && language(s) === lang && !!s.IsForced === !!wanted.IsForced && isAside(s) === isAside(wanted))
        // Without a language only one of the same name is good enough
        .filter(s => lang || (wanted.Title && s.Title === wanted.Title))
        .reduce<MediaStream | undefined>((best, s) => (!best || score(s) > score(best) ? s : best), undefined);
};

const indexOf = (wish: TrackWish) => wish.stream?.Index ?? -1;
const findStream = (source: Source, kind: TrackKind, index: number) => source.MediaStreams?.find(s => s.Type === kind && s.Index === index);

interface NextTrack {
    /** What to ask the server for. Undefined: it decides, and it knows what is remembered. */
    index?: number
    wish?: TrackWish
}

/** A choice made by hand while the film plays */
export const chooseTrack = (source: MediaSourceInfo | null | undefined, kind: TrackKind, index: number): TrackWish | undefined => {
    const stream = source && findStream(source, kind, index);
    return stream || (kind === 'Subtitle' && index === -1) ? { stream: stream ?? null, carried: false, tell: true } : undefined;
};

/** Asked for just now. The usual one is no choice: some pages always send what they show. */
const getAskedTrack = (source: Source, kind: TrackKind, asked: number | null | undefined): NextTrack | null => {
    const usual = (kind === 'Audio' ? source.DefaultAudioStreamIndex : source.DefaultSubtitleStreamIndex) ?? -1;
    if (asked == null || Number(asked) === usual) return null;
    return { index: Number(asked), wish: chooseTrack(source, kind, Number(asked)) };
};

/** Chosen for the episode before, if this one has it too */
const getCarriedTrack = (source: Source, before: TrackWish): NextTrack | null => {
    const stream = before.stream && findAlike(source.MediaStreams ?? [], before.stream);
    return stream === undefined ? null : { index: stream?.Index ?? -1, wish: { stream, carried: true, tell: true } };
};

/**
 * What to begin a film or episode with: what was asked for just now, then what was chosen for this very one, then for the
 * one before. Returns null when the server is not one that says what it remembers.
 */
export const getNextTrack = (source: Source | undefined, kind: TrackKind, asked: number | null | undefined, before: TrackWish | null | undefined, remember: boolean): NextTrack | null => {
    if (!source?.TrackChoices) return null;

    const now = getAskedTrack(source, kind, asked);
    if (now) return now;

    const choice = source.TrackChoices[kind];
    const chosen = choice && chooseTrack(source, kind, choice.Index);
    const kept = chosen && { ...chosen, carried: choice.Carried, tell: false };
    if (choice && !choice.Carried) return { wish: kept };

    const carried = before && remember && getCarriedTrack(source, before);
    if (carried) return carried;
    return { wish: kept ?? (before && remember ? { ...before, tell: false } : undefined) };
};

/** For the reports. Without `Audio` or `Subtitle` in it: that one was not chosen, so it is not kept. */
export const getTrackChoices = (wishes: TrackWishes | null | undefined): TrackChoices => {
    const choices: TrackChoices = {};
    for (const kind of [ 'Audio', 'Subtitle' ] as const) {
        const wish = wishes?.[kind];
        if (wish?.tell) choices[kind] = { Index: indexOf(wish), Carried: wish.carried };
    }
    return choices;
};

/** The server may have started with something else, when this browser cannot play what was carried over: that is not kept */
export const settleWishes = (wishes: TrackWishes, source: MediaSourceInfo): TrackWishes => {
    const settle = (wish: TrackWish | undefined, index: number | null | undefined) => wish && { ...wish, tell: wish.tell && indexOf(wish) === (index ?? -1) };
    return { Audio: settle(wishes.Audio, source.DefaultAudioStreamIndex), Subtitle: settle(wishes.Subtitle, source.DefaultSubtitleStreamIndex) };
};
