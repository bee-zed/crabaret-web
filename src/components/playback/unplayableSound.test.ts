import { describe, expect, it } from 'vitest';

import { getUnplayableSound } from './unplayableSound';

const BEGIN = 'This device cannot play the film\'s ';
const MIDDLE = ', and the server cannot convert it: ';

describe('getUnplayableSound', () => {
    it('names the sound and leaves out a reason that blames the video', () => {
        expect(getUnplayableSound(`${BEGIN}EAC3 sound${MIDDLE}the phone that runs the server does not know this kind of video.`))
            .toEqual({ format: 'Dolby Digital Plus (EAC3)', reason: undefined });
    });

    it('keeps a reason that helps', () => {
        expect(getUnplayableSound(`${BEGIN}FLAC sound${MIDDLE}converting while watching is turned off in Settings.`))
            .toEqual({ format: 'FLAC', reason: 'converting while watching is turned off in Settings' });
    });

    it('says nothing when the sound is not alone to blame', () => {
        expect(getUnplayableSound(`${BEGIN}HEVC video or EAC3 sound${MIDDLE}it has no picture.`)).toBeUndefined();
        expect(getUnplayableSound(`This device cannot play this film (HEVC video, EAC3 sound)${MIDDLE}x.`)).toBeUndefined();
        expect(getUnplayableSound(undefined)).toBeUndefined();
    });
});
