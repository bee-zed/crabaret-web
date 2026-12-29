import { describe, expect, it } from 'vitest';

import en from 'strings/en-us.json';

import type { ConverterStatus } from '../useServerSettings';
import { type ConverterView, getConverterView } from './converterView';

const STATUS: ConverterStatus = {
    State: 'absent',
    Source: null,
    Version: null,
    DownloadBytes: 2_100_000,
    InstalledBytes: 5_200_000,
    Done: null,
    CanInstall: true,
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
        expect(show({ State: 'ready', Source: 'added', Version: '8.1' }))
            .toEqual([ 'Installed and working. Version 8.1.', 'test remove' ]);
        expect(show({ State: 'ready', Source: 'system', Version: '8.1' })).toEqual([
            'Using the FFmpeg already on this computer (version 8.1). Nothing was downloaded.',
            'test remove-',
            'It is not ours to remove.'
        ]);
        expect(show({ State: 'ready', Source: 'added' })[0]).toBe('Installed and working.');
    });

    it('says why it did not work, and offers what may help', () => {
        expect(show({ State: 'failed', Why: 'the download broke off.' }))
            .toEqual([ 'It did not work: the download broke off.', 'install test' ]);
        expect(show({ State: 'failed', Source: 'added', Why: 'it does not start' }))
            .toEqual([ 'It did not work: it does not start.', 'test remove' ]);
        expect(show({ State: 'failed', Source: 'system' })).toEqual([ 'It did not work.', 'install test' ]);
        expect(show({ State: 'failed', Source: 'system', CanInstall: false })[1]).toBe('test');
    });

    it('passes on what the server says while the converter keeps working', () => {
        const status: ConverterStatus = { ...STATUS, State: 'ready', Source: 'system', Why: 'the download broke off.' };

        expect(getConverterView(status, false).aside).toBe('the download broke off');
        expect(getConverterView({ ...status, Why: null }, false).aside).toBeUndefined();
    });

    it('says when there is nothing to download', () => {
        const none = [ 'A download is not available for this system yet.', 'install-' ];

        expect(show({ CanInstall: false })).toEqual(none);
        expect(show({ State: 'unavailable' })).toEqual(none);
    });

    it('is not needed on a phone', () => {
        expect(show({ State: 'unavailable', CanInstall: false }, true))
            .toEqual([ 'Not needed. The phone already converts films itself.', 'install- remove-' ]);
    });
});
