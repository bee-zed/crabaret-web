/*
 * When a film's sound alone is in the way and the server cannot convert it, Crabaret's server
 * says so in the ErrorText of its playback info, followed by its converter's reason:
 * "This device cannot play the film's EAC3 sound, and the server cannot convert it: <reason>."
 * A film whose picture is in the way too is worded differently and is not matched here.
 */
const ERROR_TEXT = /^This device cannot play the film's (\S+) sound, and the server cannot convert it: (.+)\.$/;

/** Names people know from film boxes and device settings, by the codec's name. */
const FORMAT_NAMES: Record<string, string> = {
    AC3: 'Dolby Digital (AC3)',
    EAC3: 'Dolby Digital Plus (EAC3)',
    TRUEHD: 'Dolby TrueHD',
    DTS: 'DTS'
};

export interface UnplayableSound {
    format: string;
    /** Why the server did not convert it, unless its words would mislead */
    reason?: string;
}

export function getUnplayableSound(errorText: string | null | undefined): UnplayableSound | undefined {
    const match = ERROR_TEXT.exec(errorText || '');
    if (!match) return undefined;

    const [, codec, reason] = match;
    return {
        format: FORMAT_NAMES[codec] || codec,
        // The phone's converter speaks of "this kind of video" when it is the sound it does not know
        reason: reason.includes('kind of video') ? undefined : reason
    };
}
