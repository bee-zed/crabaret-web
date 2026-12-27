import globalize from 'lib/globalize';

/**
 * The circle over the video while it waits for data. It is a part of the player: when the player goes, it goes too.
 * It becomes visible after a moment (see style.scss), so that short waits show nothing.
 */
export function addWaitCircle(container: HTMLElement, video: HTMLVideoElement) {
    const circle = document.createElement('div');
    circle.className = 'videoWait';
    circle.setAttribute('role', 'status');
    circle.setAttribute('aria-label', globalize.translate('FetchingData'));

    const remove = () => circle.remove();
    video.addEventListener('waiting', () => container.appendChild(circle));
    video.addEventListener('canplay', remove);
    video.addEventListener('playing', remove);
    video.addEventListener('error', remove);
}
