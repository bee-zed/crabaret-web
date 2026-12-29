import { describe, expect, it, vi } from 'vitest';

import { askPastSkipped, askPastSkippedSounds } from './skippedSounds';

const FIREFOX = { firefox: true };
const PLACE = { Condition: 'Equals' as const, Property: 'IsSecondaryAudio' as const, Value: 'false' };
const CHANNELS = { Condition: 'LessThanEqual' as const, Property: 'AudioChannels' as const, Value: '6' };
const VIDEO = { Type: 'Video' as const, Codec: 'hevc', Conditions: [] };

const profile = (sounds = 'aac,mp3,opus,flac,vorbis') => ({
    DirectPlayProfiles: [{ Type: 'Video' as const, Container: 'mkv', VideoCodec: 'hevc', AudioCodec: sounds }],
    CodecProfiles: [
        { Type: 'VideoAudio' as const, Codec: 'aac', Conditions: [PLACE] },
        { Type: 'VideoAudio' as const, Conditions: [CHANNELS, PLACE] },
        VIDEO
    ]
});

/** A refused film with these sounds, after its picture. The usual one is given by its place. */
const refused = (sounds: string[], usual = sounds.length - 1) => ({
    ErrorCode: 'NoCompatibleStream' as const,
    MediaSources: [{
        Container: 'mkv',
        DefaultAudioStreamIndex: usual + 1,
        MediaStreams: [
            { Type: 'Video' as const, Codec: 'hevc', Index: 0 },
            ...sounds.map((codec, n) => ({ Type: 'Audio' as const, Codec: codec, Index: n + 1 }))
        ]
    }]
});

const ask = (sounds: string[], query = {}, browser = FIREFOX) =>
    askPastSkippedSounds(browser, { DeviceProfile: profile(), ...query }, refused(sounds));

describe('askPastSkippedSounds', () => {
    it.each(['ac3', 'eac3', 'dts'])('asks again for AAC behind %s, without the rule about its place', (first) => {
        const again = ask([first, 'aac']);

        expect(again?.AudioStreamIndex).toBe(2);
        expect(again?.DeviceProfile?.TranscodingProfiles).toEqual([]);
        expect(again?.DeviceProfile?.CodecProfiles).toEqual([
            { Type: 'VideoAudio', Codec: 'aac', Conditions: [] },
            { Type: 'VideoAudio', Conditions: [CHANNELS] },
            VIDEO
        ]);
    });

    it('leaves the profile it was given as it was', () => {
        const given = profile();
        askPastSkippedSounds(FIREFOX, { DeviceProfile: given }, refused(['ac3', 'aac']));

        expect(given).toEqual(profile());
    });

    it('takes the sound that was asked for over the usual one', () => {
        expect(ask(['ac3', 'aac', 'aac'], { AudioStreamIndex: 2 })?.AudioStreamIndex).toBe(2);
    });

    it('refuses a sound behind one that would be heard in its place', () => {
        expect(ask(['aac', 'aac'])).toBeUndefined();
        expect(ask(['ac3', 'aac', 'aac'])).toBeUndefined();
    });

    it('refuses a sound behind a kind that was not tried', () => {
        expect(ask(['mp2', 'aac'])).toBeUndefined();
        expect(ask(['truehd', 'aac'])).toBeUndefined();
    });

    it('refuses a sound behind one the browser says it plays', () => {
        const query = { DeviceProfile: profile('aac,ac3') };

        expect(ask(['ac3', 'aac'], query)).toBeUndefined();
    });

    it('does not ask for a sound the browser cannot play', () => {
        expect(ask(['ac3', 'dts'])).toBeUndefined();
    });

    it('keeps the answer for other browsers, and for a retry after failed playback', () => {
        expect(ask(['ac3', 'aac'], {}, { firefox: false })).toBeUndefined();
        expect(askPastSkippedSounds({ firefox: true, mobile: true }, { DeviceProfile: profile() }, refused(['ac3', 'aac']))).toBeUndefined();
        expect(ask(['ac3', 'aac'], { EnableDirectPlay: false })).toBeUndefined();
    });

    it('keeps an answer that was no refusal', () => {
        const fine = { ...refused(['ac3', 'aac']), ErrorCode: undefined };

        expect(askPastSkippedSounds(FIREFOX, { DeviceProfile: profile() }, fine)).toBeUndefined();
    });
});

/** The film's sound would be converted: how a server with a converter answers */
const converted = (sounds: string[]) => {
    const answer = refused(sounds);
    return {
        ...answer,
        ErrorCode: undefined,
        PlaySessionId: 'first',
        MediaSources: [{ ...answer.MediaSources[0], SoundOnly: true, SupportsDirectPlay: false }]
    };
};
const direct = { PlaySessionId: 'second', MediaSources: [{ SupportsDirectPlay: true }] };

/** What the player gets, and what is given back, when the server answers in this order */
async function play(sounds: string[], ...answers: object[]) {
    const server = vi.fn();
    answers.forEach(answer => {
        if (answer instanceof Error) server.mockRejectedValueOnce(answer);
        else server.mockResolvedValueOnce(answer);
    });
    const giveBack = vi.fn().mockResolvedValue(undefined);
    const got = await askPastSkipped(FIREFOX, { DeviceProfile: profile() }, server, giveBack);
    return { got, asked: server.mock.calls.length, givenBack: giveBack.mock.calls.flat() };
}

describe('askPastSkipped', () => {
    it('plays the film as it is rather than converted, and gives the converter back', async () => {
        const result = await play(['ac3', 'aac'], converted(['ac3', 'aac']), direct);

        expect(result).toEqual({ got: direct, asked: 2, givenBack: ['first'] });
    });

    it('keeps the converted answer when the second one is not direct play', async () => {
        const first = converted(['ac3', 'aac']);

        for (const second of [
            { MediaSources: [{ SupportsDirectPlay: false }] },
            { ...direct, ErrorCode: 'NoCompatibleStream' },
            new Error('the server is gone')
        ]) {
            expect(await play(['ac3', 'aac'], first, second)).toEqual({ got: first, asked: 2, givenBack: [] });
        }
    });

    it('does not ask again for a converted sound that nothing playable stands in for', async () => {
        const first = converted(['aac', 'ac3']);

        expect(await play(['aac', 'ac3'], first)).toEqual({ got: first, asked: 1, givenBack: [] });
    });

    it.each(['NoCompatibleStream', 'RateLimitExceeded'])('asks again after %s, with nothing to give back', async (code) => {
        const first = { ...refused(['ac3', 'aac']), ErrorCode: code, PlaySessionId: 'first' };

        expect(await play(['ac3', 'aac'], first, direct)).toEqual({ got: direct, asked: 2, givenBack: [] });
    });

    it('plays it even if the converter cannot be given back', async () => {
        const server = vi.fn().mockResolvedValueOnce(converted(['ac3', 'aac'])).mockResolvedValueOnce(direct);
        const giveBack = vi.fn().mockRejectedValue(new Error('no'));

        expect(await askPastSkipped(FIREFOX, { DeviceProfile: profile() }, server, giveBack)).toBe(direct);
    });
});
