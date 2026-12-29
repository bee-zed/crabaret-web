import { describe, expect, it, vi } from 'vitest';
import { getReadableSize, shrinkPicture } from './file';

describe('getReadableSize()', () => {
    it('should return the correct units', () => {
        expect(getReadableSize(5)).toBe('5.0 Bytes');
        expect(getReadableSize(1024)).toBe('1.0 KiB');
        expect(getReadableSize(1024 * 1024)).toBe('1.0 MiB');
        expect(getReadableSize(1024 * 1024 * 1024)).toBe('1.0 GiB');
        expect(getReadableSize(1024 * 1024 * 1024 * 1024)).toBe('1.0 TiB');
        expect(getReadableSize(1024 * 1024 * 1024 * 1024 * 1024)).toBe('1.0 PiB');
        expect(getReadableSize(1024 * 1024 * 1024 * 1024 * 1024 * 1024)).toBe('1.0 EiB');
        expect(getReadableSize(1024 * 1024 * 1024 * 1024 * 1024 * 1024 * 1024)).toBe('1.0 ZiB');
        expect(getReadableSize(1024 * 1024 * 1024 * 1024 * 1024 * 1024 * 1024 * 1024)).toBe('1.0 YiB');
    });

    it('should return the correct precision', () => {
        expect(getReadableSize(12345, 0)).toBe('12 KiB');
        expect(getReadableSize(12345, 2)).toBe('12.06 KiB');
        expect(getReadableSize(12345, 3)).toBe('12.056 KiB');
    });
});

describe('shrinkPicture()', () => {
    it('should leave a GIF as it is, because it may move', async () => {
        const gif = new File([ 'GIF89a' ], 'a.gif', { type: 'image/gif' });
        expect(await shrinkPicture(gif)).toBe(gif);
    });

    it('should send the file as it is when the browser cannot read it as a picture', async () => {
        vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('not a picture')));
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const file = new File([ 'hello' ], 'a.png', { type: 'image/png' });
        expect(await shrinkPicture(file)).toBe(file);
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should send the file as it is in a browser without createImageBitmap', async () => {
        vi.stubGlobal('createImageBitmap', undefined);
        const file = new File([ 'hello' ], 'a.jpg', { type: 'image/jpeg' });
        expect(await shrinkPicture(file)).toBe(file);
        vi.unstubAllGlobals();
    });
});
