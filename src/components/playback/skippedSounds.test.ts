import { describe, expect, it } from 'vitest';

import { askPastSkippedSounds } from './skippedSounds';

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
