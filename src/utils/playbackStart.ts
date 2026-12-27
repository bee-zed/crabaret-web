import { history } from 'RootAppRouter';
import { MediaError } from 'types/mediaError';

/** The screen of the player itself */
const PLAYER_PATH = '/video';
/** Without any sign of progress for this long, the start has failed */
export const START_PATIENCE = 30_000;
const PROGRESS_EVENTS = [ 'progress', 'durationchange', 'loadedmetadata', 'loadeddata' ];

/**
 * The person left before the video began. This is no error: nothing is shown, and nothing is tried again.
 * Not a class of its own: `instanceof` does not work for errors in the code that is made for old browsers.
 */
export const PLAYBACK_ABANDONED = 'PLAYBACK_ABANDONED';

/**
 * Watches over a start, during which the player covers the whole window.
 * It ends with `PLAYBACK_ABANDONED` when the person goes to another page, and with `START_TIMEOUT` when nothing arrives.
 * @param elem The video element
 * @param start The start that is watched
 * @param onLeave Called when the person goes to another page after `start` has succeeded, and before `end` is called
 */
export function watchStart(elem: HTMLMediaElement, start: Promise<unknown>, onLeave: () => void) {
    const from = history.location;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let begun = false;
    let unlisten = () => { /* not listening yet */ };
    let onProgress = () => { /* not waiting yet */ };
    let leave = () => { /* not started yet */ };

    const stopWaiting = () => {
        clearTimeout(timer);
        PROGRESS_EVENTS.forEach(name => {
            elem.removeEventListener(name, onProgress);
        });
    };
    const end = () => {
        stopWaiting();
        unlisten();
    };

    const started = new Promise<void>((resolve, reject) => {
        onProgress = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                end();
                reject(MediaError.START_TIMEOUT);
            }, START_PATIENCE);
        };
        PROGRESS_EVENTS.forEach(name => {
            elem.addEventListener(name, onProgress);
        });
        onProgress();

        leave = () => {
            end();
            if (begun) onLeave();
            else reject(PLAYBACK_ABANDONED);
        };

        // From one video to the next the player's own screen is open, and that one handles leaving
        if (from.pathname !== PLAYER_PATH) {
            unlisten = history.listen(({ location }) => {
                // Dialogs add steps to the history without changing the page
                if (location.pathname === PLAYER_PATH || (location.pathname === from.pathname && location.search === from.search)) return;
                leave();
            });
        }

        start.then(() => {
            begun = true;
            stopWaiting();
            resolve();
        }, (err) => {
            end();
            reject(err);
        });
    });

    return { started, end, leave };
}
