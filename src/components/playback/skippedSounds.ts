/*
 * A server refuses, on the rule IsSecondaryAudio, any sound but a film's first for a browser that
 * cannot switch between sounds. Firefox plays the first sound it can decode: AC3, EAC3 and DTS
 * before it are passed over, so the next one is heard without switching. No profile condition can
 * say that, and the browser cannot be asked about it, so this goes by the browser's name. It was
 * measured in desktop Firefox 162 on Linux, with MKV and MP4.
 *
 * A server with a converter does not refuse such a film: it offers to convert the sound, and marks
 * that answer SoundOnly. Playing the film as it is stays better, so the server is asked then too.
 */
import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client/models/device-profile';
import type { PlaybackInfoDto } from '@jellyfin/sdk/lib/generated-client/models/playback-info-dto';
import type { PlaybackInfoResponse } from '@jellyfin/sdk/lib/generated-client/models/playback-info-response';

/** The server's answer, with the field of Crabaret's own on the source */
type Answer = PlaybackInfoResponse & { MediaSources?: { SoundOnly?: boolean }[] | null };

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
 * The question to ask once more when a film was refused or would have its sound converted, or
 * nothing if the answer stands. It takes away what the server would convert into: only an answer
 * that plays the film as it is will do, and the server has one viewer's place for converting,
 * which this question must not take.
 * @param browser - which browser this is
 * @param query - what was asked
 * @param result - what the server answered
 */
export function askPastSkippedSounds(
    browser: { firefox?: boolean, mobile?: boolean },
    query: PlaybackInfoDto,
    result: Answer
): PlaybackInfoDto | undefined {
    // A retry after failed playback asks for no direct play: leave that one alone
    if (!browser.firefox || browser.mobile || query.EnableDirectPlay === false) return undefined;

    const profile = query.DeviceProfile;
    const source = result.MediaSources?.[0];
    if (!profile || !source) return undefined;

    // Refused, also because somebody else has the converter's place, or about to be converted
    const notAsItIs = result.ErrorCode === 'NoCompatibleStream'
        || result.ErrorCode === 'RateLimitExceeded'
        || source.SoundOnly;
    if (!notAsItIs) return undefined;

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

    return heard ? {
        ...query,
        AudioStreamIndex: wanted,
        DeviceProfile: { ...withoutPlaceRule(profile), TranscodingProfiles: [] }
    } : undefined;
}

/**
 * Asks the server how to play a film, and once more where that may get the film played as it is.
 * @param browser - which browser this is
 * @param query - what to ask
 * @param ask - asks the server
 * @param giveBack - tells the server that a conversion it has offered will not be used
 */
export async function askPastSkipped<T extends Answer>(
    browser: { firefox?: boolean, mobile?: boolean },
    query: PlaybackInfoDto,
    ask: (dto: PlaybackInfoDto) => Promise<T>,
    giveBack: (playSessionId: string) => Promise<unknown>
): Promise<T> {
    const first = await ask(query);
    const again = askPastSkippedSounds(browser, query, first);
    if (!again) return first;

    // The first answer is as good as it was if the second question fails
    const second = await ask(again).catch(() => undefined);
    if (!second || second.ErrorCode || !second.MediaSources?.[0]?.SupportsDirectPlay) return first;

    // The place for converting was taken for the first answer, and would be held while the film plays
    if (first.MediaSources?.[0]?.SoundOnly && first.PlaySessionId) {
        await giveBack(first.PlaySessionId).catch(() => undefined);
    }
    return second;
}
