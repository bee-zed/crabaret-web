/*
 * A server refuses, on the rule IsSecondaryAudio, any sound but a film's first for a browser that
 * cannot switch between sounds. Firefox plays the first sound it can decode: AC3, EAC3 and DTS
 * before it are passed over, so the next one is heard without switching. No profile condition can
 * say that, and the browser cannot be asked about it, so this goes by the browser's name. It was
 * measured in desktop Firefox 162 on Linux, with MKV and MP4.
 */
import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client/models/device-profile';
import type { PlaybackInfoDto } from '@jellyfin/sdk/lib/generated-client/models/playback-info-dto';
import type { PlaybackInfoResponse } from '@jellyfin/sdk/lib/generated-client/models/playback-info-response';

/** The kinds seen to be passed over. Others stay refused: a decoded one would be heard instead. */
const PASSED_OVER = ['ac3', 'eac3', 'dts', 'dca'];

const namesOf = (list: string | null | undefined) => (list || '').toLowerCase().split(',');

function withoutPlaceRule(profile: DeviceProfile): DeviceProfile {
    return {
        ...profile,
        CodecProfiles: profile.CodecProfiles?.map(codecProfile => codecProfile.Type === 'VideoAudio' ? {
            ...codecProfile,
            Conditions: codecProfile.Conditions?.filter(c => c.Property !== 'IsSecondaryAudio')
        } : codecProfile)
    };
}

/**
 * The question to ask once more when a film was refused, or nothing if the answer stands.
 * @param browser - which browser this is
 * @param query - what was asked
 * @param result - what the server answered
 */
export function askPastSkippedSounds(
    browser: { firefox?: boolean, mobile?: boolean },
    query: PlaybackInfoDto,
    result: PlaybackInfoResponse
): PlaybackInfoDto | undefined {
    // A retry after failed playback asks for no direct play: leave that one alone
    if (!browser.firefox || browser.mobile || query.EnableDirectPlay === false || result.ErrorCode !== 'NoCompatibleStream') {
        return undefined;
    }

    const profile = query.DeviceProfile;
    const source = result.MediaSources?.[0];
    if (!profile || !source) return undefined;

    const wanted = query.AudioStreamIndex ?? source.DefaultAudioStreamIndex;
    const sounds = (source.MediaStreams || []).filter(s => s.Type === 'Audio' && !s.IsExternal);
    const place = sounds.findIndex(s => s.Index === wanted);
    if (place < 1) return undefined;

    const container = (source.Container || '').toLowerCase();
    const known = (profile.DirectPlayProfiles || [])
        .filter(p => p.Type === 'Video' && namesOf(p.Container).includes(container))
        .flatMap(p => namesOf(p.AudioCodec));
    const codecs = sounds.map(s => (s.Codec || '').toLowerCase());

    const heard = known.includes(codecs[place])
        && codecs.slice(0, place).every(c => PASSED_OVER.includes(c) && !known.includes(c));

    return heard ? { ...query, AudioStreamIndex: wanted, DeviceProfile: withoutPlaceRule(profile) } : undefined;
}
