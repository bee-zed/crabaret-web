/// <reference types="chrome" />

const SENDER_URL = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js';
/** The longest to wait for a quiet moment once the page has loaded. */
const IDLE_TIMEOUT_MS = 5000;

/** Resolves once the page has loaded and the browser has a moment to spare. */
function whenPageIsIdle(): Promise<void> {
    return new Promise(resolve => {
        const waitForIdle = () => {
            if (window.requestIdleCallback) {
                window.requestIdleCallback(() => resolve(), { timeout: IDLE_TIMEOUT_MS });
            } else {
                setTimeout(resolve, 0);
            }
        };

        if (document.readyState === 'complete') {
            waitForIdle();
        } else {
            window.addEventListener('load', waitForIdle, { once: true });
        }
    });
}

class CastSenderApi {
    /**
     * Makes Google's Cast sender script available. It comes from the internet, which may be slow
     * or missing, so it is only asked for once the page has loaded: it must never delay the page.
     * The promise stays unsettled if the script cannot be had.
     */
    load(): Promise<void> {
        if (window.appMode === 'cordova' || window.appMode === 'android') {
            window.chrome = window.chrome || ({} as typeof chrome);
            return Promise.resolve();
        }

        return whenPageIsIdle().then(() => new Promise<void>(resolve => {
            const fileref = document.createElement('script');
            fileref.setAttribute('type', 'text/javascript');

            fileref.onload = () => resolve();
            fileref.onerror = () => console.warn('[chromecastPlayer] the Cast sender script could not be loaded');

            fileref.setAttribute('src', SENDER_URL);
            document.head.appendChild(fileref);
        }));
    }
}

export default CastSenderApi;
