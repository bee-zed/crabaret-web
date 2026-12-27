import globalize from 'lib/globalize';

/** After this long the person is told that it takes longer than usual */
const SLOW_AFTER = 8_000;
/** Enter may still be held down from pressing Play, and must not press Cancel */
const FOCUS_AFTER = 600;
const STARTING_CLASS = 'videoPlayerContainer-starting';
const BODY_CLASS = 'isStartingVideo';

export interface StartScreen {
    /** Shows the video although it does not play yet, for a browser that wants it to be clicked first. The way back stays. */
    reveal: () => void
    remove: () => void
}

/**
 * What is seen between pressing Play and the first picture: the page, dimmed, with a small card that can be cancelled.
 * @param container The element that holds the video and covers the window
 * @param title What is starting
 * @param isVideoNeeded The video has to be visible at once, because this device only plays after a tap on it
 * @param onCancel Called when the person does not want to wait
 */
export function showStartScreen(container: HTMLElement, title: string, isVideoNeeded: boolean, onCancel: () => void): StartScreen {
    const focused = document.activeElement;
    const card = document.createElement('div');
    card.className = 'videoStart';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', globalize.translate('VideoStarting'));

    const spinner = document.createElement('div');
    spinner.className = 'videoStart-spinner';
    const text = document.createElement('div');
    text.className = 'videoStart-text';
    const name = document.createElement('div');
    name.className = 'videoStart-title';
    name.textContent = title;
    const status = document.createElement('div');
    status.className = 'videoStart-status';
    status.setAttribute('role', 'status');
    status.textContent = globalize.translate('VideoStarting');
    text.append(name, status);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'videoStart-cancel';
    button.textContent = globalize.translate('ButtonCancel');
    card.append(spinner, text, button);

    const slowTimer = setTimeout(() => {
        status.textContent = globalize.translate('VideoStartingSlowly');
    }, SLOW_AFTER);
    const focusTimer = setTimeout(() => button.focus(), FOCUS_AFTER);

    const reveal = () => {
        clearTimeout(slowTimer);
        container.classList.remove(STARTING_CLASS);
        document.body.classList.remove(BODY_CLASS);
        card.classList.add('videoStart-corner');
    };
    const remove = () => {
        clearTimeout(slowTimer);
        clearTimeout(focusTimer);
        document.removeEventListener('keydown', onKeyDown, true);
        container.classList.remove(STARTING_CLASS);
        document.body.classList.remove(BODY_CLASS);
        card.remove();
    };
    const cancel = () => {
        remove();
        onCancel();
        if (focused instanceof HTMLElement) focused.focus();
    };
    function onKeyDown(e: KeyboardEvent) {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        cancel();
    }

    button.addEventListener('click', cancel);
    document.addEventListener('keydown', onKeyDown, true);
    container.appendChild(card);
    if (isVideoNeeded) {
        reveal();
    } else {
        container.classList.add(STARTING_CLASS);
        document.body.classList.add(BODY_CLASS);
    }

    return { reveal, remove };
}
