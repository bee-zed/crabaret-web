import { describe, expect, it } from 'vitest';

import en from 'strings/en-us.json';

import type { ConverterStatus } from '../useServerSettings';
import { type ConverterView, getConverterView, getConvertingHelp, getSpeedLines } from './converterView';

const STATUS: ConverterStatus = {
    State: 'absent',
    Source: null,
    Version: null,
    DownloadBytes: 2_100_000,
    InstalledBytes: 5_200_000,
    Done: null,
    CanInstall: true,
    About: null,
    Added: false,
    Configured: false,
    Why: null
};

/** The section as it reads: its words, then each button, "-" after one that is disabled and "…" after a busy one */
function show(status: Partial<ConverterStatus>, isOnPhone = false) {
    const { text, values, buttons, note } = getConverterView({ ...STATUS, ...status }, isOnPhone);
    const words = (key: string) => (en as Record<string, string>)[key].replace(/\{(\d)\}/g, (_, n) => String(values[n]));

    return [
        words(text),
        buttons.map(b => `${b.action}${b.disabled ? '-' : ''}${b.busy ? '…' : ''}`).join(' '),
        ...(note ? [ words(note) ] : [])
    ];
}

const progress = (status: Partial<ConverterStatus>): ConverterView['progress'] => (
    getConverterView({ ...STATUS, State: 'downloading', ...status }, false).progress
);

describe('getConverterView', () => {
    it('offers to install, with the sizes the server gives', () => {
        expect(show({})).toEqual([ 'Not installed. Download about 2 MB, uses 5 MB.', 'install remove-' ]);
        expect(show({ DownloadBytes: null })).toEqual([ 'Not installed.', 'install remove-' ]);
    });

    it('follows the download', () => {
        expect(show({ State: 'downloading', Done: 840_000 })).toEqual([ 'Downloading: 40%', 'install…' ]);
        expect(progress({ Done: 840_000 })).toBe(40);
        expect(progress({ Done: 9_000_000 })).toBe(100);
        expect(show({ State: 'downloading' })).toEqual([ 'Downloading.', 'install…' ]);
        expect(progress({})).toBeNull();
        expect(progress({ State: 'ready' })).toBeUndefined();
    });

    it('waits for the test', () => {
        expect(show({ State: 'testing' })).toEqual([ 'Checking that it works.', 'test- remove-' ]);
    });

    it('can remove only what it added', () => {
        expect(show({ State: 'ready', Source: 'added', Version: '8.1', Added: true }))
            .toEqual([ 'Installed and working. Version 8.1.', 'test remove' ]);
        expect(show({ State: 'ready', Source: 'system', Version: '8.1' })).toEqual([
            'Using the FFmpeg already on this computer (version 8.1). Nothing was downloaded.',
            'install test remove-',
            'It is not ours to remove.'
        ]);
        expect(show({ State: 'ready', Source: 'added' })[0]).toBe('Installed and working.');
    });

    it('says that the included one is used, with nothing to install', () => {
        const included: Partial<ConverterStatus> = { State: 'ready', Source: 'included', Version: '8.1.4', CanInstall: false };

        expect(show(included)).toEqual([ 'Included with Crabaret. Working, version 8.1.4.', 'test' ]);
        expect(show({ ...included, Version: null })).toEqual([ 'Included with Crabaret and working.', 'test' ]);
        expect(show({ ...included, Added: true })).toEqual([
            'Included with Crabaret. Working, version 8.1.4. The downloaded one is kept but not used.',
            'test remove'
        ]);
        expect(show({ ...included, Added: true, Version: null })[0])
            .toBe('Included with Crabaret and working. The downloaded one is kept but not used.');
    });

    it('says why it did not work, and offers what may help', () => {
        expect(show({ State: 'failed', Why: 'the download broke off' }))
            .toEqual([ 'It did not work: the download broke off.', 'install test remove-' ]);
        expect(show({ State: 'failed', CanInstall: false })).toEqual([ 'It did not work.', 'install- test remove-' ]);
    });

    it('says that a downloaded one is kept when another is in use', () => {
        const kept: Partial<ConverterStatus> = { State: 'ready', Source: 'system', Version: '8.1', Added: true };

        expect(show({ ...kept, Configured: true })).toEqual([
            'Using the FFmpeg named in the server\'s config file (version 8.1). The downloaded one is kept and not used.',
            'test remove'
        ]);
        expect(show(kept)).toEqual([
            'Using the FFmpeg already on this computer (version 8.1). The downloaded one is kept but not used.',
            'install test remove'
        ]);
        expect(show({ ...kept, CanInstall: false })[1]).toBe('test remove');
    });

    it('offers to remove a downloaded one that does not work', () => {
        expect(show({ State: 'failed', Added: true })[1]).toBe('install test remove');
    });

    it('points to the source and licence only when the server does', () => {
        const About = 'https://example.invalid/releases/tag/ffmpeg-1';

        expect(getConverterView({ ...STATUS, About }, false).about).toBe(About);
        expect(getConverterView(STATUS, false).about).toBeUndefined();
    });

    it('asks before removing, and says only what is true', () => {
        const removal = (status: Partial<ConverterStatus>) => getConverterView({ ...STATUS, ...status }, false).removal
            .map(key => (en as Record<string, string>)[key]).join(' ');

        const help = 'The downloaded FFmpeg is removed from this server. Anyone still watching a film converted with it is stopped.';

        expect(removal({ State: 'ready', Source: 'added', Added: true })).toBe(`${help} You can install it again.`);
        expect(removal({ State: 'ready', Source: 'system', Added: true, CanInstall: false })).toBe(help);
        expect(removal({ State: 'ready', Source: 'system', Added: true, Configured: true })).toBe(help);
    });

    it('passes on what the server says while the converter keeps working', () => {
        const status: ConverterStatus = { ...STATUS, State: 'ready', Source: 'system', Why: 'the download broke off' };

        expect(getConverterView(status, false).aside).toBe('the download broke off');
        expect(getConverterView({ ...status, Why: null }, false).aside).toBeUndefined();
    });

    it('says when there is nothing to download', () => {
        const none = [ 'A download is not available for this system yet.', 'install- remove-' ];

        expect(show({ CanInstall: false })).toEqual(none);
        expect(show({ State: 'unavailable' })).toEqual(none);
    });

    it('is not needed on a phone', () => {
        expect(show({ State: 'unavailable', CanInstall: false }, true))
            .toEqual([ 'Not needed. The phone already converts films itself.', 'install- remove-' ]);
    });
});

describe('getConvertingHelp', () => {
    const words = (key: string) => (en as Record<string, string>)[key];

    /** What the section and the switch say, then why pictures are not converted */
    function help(status: Partial<ConverterStatus> | null, isOnPhone = false) {
        const { section, switchHelp, why } = getConvertingHelp(status && { ...STATUS, ...status }, isOnPhone);
        for (const key of [ section, switchHelp, ...(why ? [ why.key ] : []) ]) expect(words(key)).toBeDefined();

        return [ section, switchHelp, ...(why ? [ words(why.key).replace('{0}', why.values[0]) ] : []) ];
    }

    const ready: Partial<ConverterStatus> = { State: 'ready', Source: 'system' };
    const sound = [ 'ConverterHelp', 'ConvertLiveSoundHelp' ];

    it('speaks of the phone on a server that the app runs', () => {
        expect(help({ State: 'unavailable', Pictures: false }, true)).toEqual([ 'ConverterHelpPhone', 'ConvertLiveSwitchHelp' ]);
    });

    it('says that pictures are converted where FFmpeg can', () => {
        expect(help({ ...ready, Pictures: true, PicturesWhy: null })).toEqual([ 'ConverterHelpPictures', 'ConvertLivePictureHelp' ]);
    });

    it('says why only the sound is converted', () => {
        expect(help({ ...ready, Pictures: false, PicturesWhy: 'it has no x264 encoder (libx264)' }))
            .toEqual([ ...sound, 'This FFmpeg cannot convert pictures: it has no x264, the part that writes H.264 video.' ]);
        expect(help({ ...ready, Pictures: false, PicturesWhy: 'it has no scaler (the scale filter)' })[2])
            .toBe('This FFmpeg cannot convert pictures: it cannot change the size of a picture.');
        expect(help({ ...ready, Pictures: false, PicturesWhy: 'its test conversion of a picture did not work: no memory.' })[2])
            .toBe('This FFmpeg cannot convert pictures. The server says: its test conversion of a picture did not work: no memory.');
    });

    it('promises nothing where there is no FFmpeg', () => {
        expect(help({ Pictures: false, PicturesWhy: null })).toEqual([ 'ConverterHelpNone', 'ConvertLiveNoConverterHelp' ]);
    });

    it('speaks of sound on a server from before pictures', () => {
        expect(help(ready)).toEqual(sound);
        expect(help(null)).toEqual(sound);
    });
});

describe('getSpeedLines', () => {
    const measured = (Height: number, Speed: number, TriedAgain: number | null = null) => (
        { Height, Speed, Measured: 1_800_000_000, TooSlow: TriedAgain !== null, TriedAgain }
    );
    const lines = (...Speeds: ReturnType<typeof measured>[]) => getSpeedLines({ ...STATUS, Pictures: true, Speeds });

    it('is nothing where no pictures are converted', () => {
        expect(getSpeedLines(STATUS)).toBeNull();
        expect(getSpeedLines({ ...STATUS, Pictures: false, Speeds: [] })).toBeNull();
    });

    it('is empty before anything was measured', () => {
        expect(lines()).toEqual([]);
    });

    it('rounds to one place, and to two where that would read as fast enough', () => {
        expect(lines(measured(480, 1.64), measured(720, 3), measured(360, 1.08)))
            .toEqual([ { height: 480, speed: '1.6' }, { height: 720, speed: '3' }, { height: 360, speed: '1.08' } ]);
    });

    it('says when a size that was too slow is tried again', () => {
        expect(lines(measured(720, 0.87, 1_800_003_600))).toEqual([
            { height: 720, speed: '0.87', note: 'ConverterTooSlow', retry: 1_800_003_600_000 }
        ]);
    });

    it('promises nothing smaller than the smallest size', () => {
        expect(lines(measured(360, 0.5, 1_800_003_600))).toEqual([ { height: 360, speed: '0.5', note: 'ConverterTooSlowSmallest' } ]);
    });
});
