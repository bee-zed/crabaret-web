import type { MediaStream } from '@jellyfin/sdk/lib/generated-client/models/media-stream';
import { describe, expect, it } from 'vitest';

import { chooseTrack, findAlike, getNextTrack, getTrackChoices, settleWishes, type TrackChoices, type TrackWish } from './trackChoice';

const audio = (Index: number, Language: string, more: Partial<MediaStream> = {}): MediaStream => ({ Type: 'Audio', Index, Language, Codec: 'aac', Channels: 2, ...more });
const words = (Index: number, Language: string, more: Partial<MediaStream> = {}): MediaStream => ({ Type: 'Subtitle', Index, Language, Codec: 'subrip', ...more });
const source = (MediaStreams: MediaStream[], choices?: TrackChoices, a = 1, s = -1) => ({ MediaStreams, DefaultAudioStreamIndex: a, DefaultSubtitleStreamIndex: s, TrackChoices: choices });
const wish = (stream: MediaStream | null, carried = false, tell = false): TrackWish => ({ stream, carried, tell });

describe('findAlike', () => {
    it('goes by language, not by number', () => {
        expect(findAlike([ audio(1, 'fra'), audio(2, 'eng'), audio(3, 'ger') ], audio(1, 'deu'))?.Index).toBe(3);
        expect(findAlike([ audio(1, 'fra') ], audio(1, 'deu'))).toBeUndefined();
        expect(findAlike([ audio(1, '') ], audio(1, 'und'))).toBeUndefined();
        expect(findAlike([ audio(1, ''), audio(2, '', { Title: 'Live' }) ], audio(1, '', { Title: 'Live' }))?.Index).toBe(2);
    });
    it('keeps kinds apart', () => {
        const all = [ words(3, 'swa', { IsForced: true }), words(4, 'swa', { IsHearingImpaired: true }), words(5, 'swa'), words(6, 'swa', { IsExternal: true }) ];
        expect([ {}, { IsForced: true }, { IsExternal: true }, { IsHearingImpaired: true } ].map(m => findAlike(all, words(9, 'swa', m))?.Index)).toEqual([ 5, 3, 6, 4 ]);
        expect(findAlike(all.slice(0, 1), words(9, 'swa'))).toBeUndefined();
        const sounds = [ audio(1, 'eng', { Title: 'Commentary' }), audio(2, 'eng'), audio(3, 'eng', { Channels: 6 }) ];
        expect([ {}, { Channels: 6 }, { Title: 'Audio commentary' } ].map(m => findAlike(sounds, audio(9, 'eng', m))?.Index)).toEqual([ 2, 3, 1 ]);
    });
});

describe('getNextTrack', () => {
    const streams = [ audio(1, 'fra', { IsDefault: true }), audio(2, 'swa'), words(3, 'eng') ];

    it('leaves other servers alone', () => {
        expect(getNextTrack(source(streams), 'Audio', 2, undefined, true)).toBeNull();
        expect(getNextTrack(undefined, 'Audio', 2, undefined, true)).toBeNull();
    });
    it('keeps what was asked for, but not the usual one that a page sends along', () => {
        expect(getNextTrack(source(streams, {}), 'Audio', 2, undefined, true)).toEqual({ index: 2, wish: wish(streams[1], false, true) });
        expect(getNextTrack(source(streams, {}), 'Audio', 1, undefined, true)).toEqual({ wish: undefined });
        expect(getNextTrack(source(streams, {}, 1, 3), 'Subtitle', -1, undefined, true)).toEqual({ index: -1, wish: wish(null, false, true) });
    });
    it('prefers the own choice of an episode, then the one before', () => {
        const before = wish(audio(9, 'swa'));
        expect(getNextTrack(source(streams, { Audio: { Index: 1, Carried: false } }), 'Audio', null, before, true)).toEqual({ wish: wish(streams[0]) });
        expect(getNextTrack(source(streams, { Audio: { Index: 1, Carried: true } }), 'Audio', null, before, true)).toEqual({ index: 2, wish: wish(streams[1], true, true) });
        expect(getNextTrack(source(streams, { Audio: { Index: 1, Carried: true } }), 'Audio', null, undefined, true)).toEqual({ wish: wish(streams[0], true) });
        expect(getNextTrack(source(streams, {}), 'Subtitle', null, wish(null), true)).toEqual({ index: -1, wish: wish(null, true, true) });
    });
    it('does not take subtitles that are pictures for none', () => {
        expect(getNextTrack(source(streams, { Subtitle: { Index: 9, Carried: false } }), 'Subtitle', null, undefined, true)).toEqual({ wish: undefined });
    });
    it('takes nothing along when that is switched off', () => {
        expect(getNextTrack(source(streams, {}), 'Audio', null, wish(audio(9, 'swa')), false)).toEqual({ wish: undefined });
    });
    it('goes on after an episode without the language', () => {
        const before = wish(audio(9, 'nya'), false, true);
        const two = getNextTrack(source(streams, {}), 'Audio', null, before, true);
        expect(two).toEqual({ wish: wish(audio(9, 'nya')) });
        expect(getNextTrack(source([ audio(1, 'eng'), audio(2, 'nya') ], {}), 'Audio', null, two?.wish, true)?.index).toBe(2);
    });
});

describe('reports', () => {
    const s = source([ audio(1, 'eng'), audio(2, 'swa'), words(3, 'eng') ], {});

    it('name only what was chosen', () => {
        expect(getTrackChoices(undefined)).toEqual({});
        expect(getTrackChoices({ Audio: wish(s.MediaStreams[0]), Subtitle: chooseTrack(s, 'Subtitle', -1) })).toEqual({ Subtitle: { Index: -1, Carried: false } });
        expect(getTrackChoices({ Audio: chooseTrack(s, 'Audio', 2) })).toEqual({ Audio: { Index: 2, Carried: false } });
        expect([ chooseTrack(s, 'Audio', 3), chooseTrack(s, 'Audio', -1) ]).toEqual([ undefined, undefined ]);
    });
    it('do not name what could not be played', () => {
        const wishes = { Audio: wish(s.MediaStreams[1], true, true), Subtitle: wish(null, true, true) };
        expect(getTrackChoices(settleWishes(wishes, s))).toEqual({ Subtitle: { Index: -1, Carried: true } });
        expect(getTrackChoices(settleWishes(wishes, { ...s, DefaultAudioStreamIndex: 2 }))).toHaveProperty('Audio');
    });
});
