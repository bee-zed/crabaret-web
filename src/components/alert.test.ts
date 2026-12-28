import { afterEach, describe, expect, it, vi } from 'vitest';

import dialog from './dialog/dialog';
import alert from './alert';

vi.mock('./dialog/dialog', () => ({ default: { show: vi.fn() } }));
vi.mock('./router/appRouter', () => ({ appRouter: { ready: () => Promise.resolve() } }));
vi.mock('../lib/globalize', () => ({ default: { translate: (key: string) => key } }));

/** What node reports as thrown in the background while `run` and what follows it take place */
const unhandled = async (run: () => void) => {
    const found: unknown[] = [];
    const listener = (reason: unknown) => found.push(reason);
    process.on('unhandledRejection', listener);
    run();
    await new Promise(resolve => setTimeout(resolve, 20));
    process.off('unhandledRejection', listener);
    return found;
};

describe('alert', () => {
    afterEach(() => vi.mocked(dialog.show).mockReset());

    it('throws nothing in the background when closed by Back and nobody listens', async () => {
        vi.mocked(dialog.show).mockImplementation(() => Promise.reject());
        expect(await unhandled(() => {
            alert('Text');
        })).toEqual([]);
    });

    it('still tells a caller that listens that it was closed by Back', async () => {
        vi.mocked(dialog.show).mockImplementation(() => Promise.reject());
        const ok = vi.fn();
        const closed = vi.fn();
        await alert('Text').then(ok, closed);
        expect(ok).not.toHaveBeenCalled();
        expect(closed).toHaveBeenCalledWith(undefined);
    });

    it('does not hide a real error', async () => {
        const error = new Error('broken');
        vi.mocked(dialog.show).mockImplementation(() => Promise.reject(error));
        expect(await unhandled(() => {
            alert('Text');
        })).toEqual([ error ]);
    });
});
