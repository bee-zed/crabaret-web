import './loading.scss';

/**
 * The circle for the screens made of HTML strings (React screens render LoadingComponent in the part that loads).
 * It never covers the window: it lies over the open dialog, or else over the page's own area beside the sidebar and
 * under the top bar. It is placed inside that element, so it goes when the element goes.
 */

/** A dialog the circle can lie in. A menu is not one: it is on its way out when its entry starts to load. */
const OPEN_DIALOG = '.dialogContainer > .dialog.opened:not(.hide, .actionSheet)';

let cover: HTMLDivElement | undefined;
let pressed: HTMLButtonElement | undefined;

function createCover(): HTMLDivElement {
    const elem = document.createElement('div');
    elem.setAttribute('dir', 'ltr');
    elem.classList.add('docspinner', 'mdl-spinner', 'mdlSpinnerActive');

    elem.innerHTML = '<div class="mdl-spinner__layer mdl-spinner__layer-1"><div class="mdl-spinner__circle-clipper mdl-spinner__left"><div class="mdl-spinner__circle mdl-spinner__circleLeft"></div></div><div class="mdl-spinner__circle-clipper mdl-spinner__right"><div class="mdl-spinner__circle mdl-spinner__circleRight"></div></div></div><div class="mdl-spinner__layer mdl-spinner__layer-2"><div class="mdl-spinner__circle-clipper mdl-spinner__left"><div class="mdl-spinner__circle mdl-spinner__circleLeft"></div></div><div class="mdl-spinner__circle-clipper mdl-spinner__right"><div class="mdl-spinner__circle mdl-spinner__circleRight"></div></div></div><div class="mdl-spinner__layer mdl-spinner__layer-3"><div class="mdl-spinner__circle-clipper mdl-spinner__left"><div class="mdl-spinner__circle mdl-spinner__circleLeft"></div></div><div class="mdl-spinner__circle-clipper mdl-spinner__right"><div class="mdl-spinner__circle mdl-spinner__circleRight"></div></div></div><div class="mdl-spinner__layer mdl-spinner__layer-4"><div class="mdl-spinner__circle-clipper mdl-spinner__left"><div class="mdl-spinner__circle mdl-spinner__circleLeft"></div></div><div class="mdl-spinner__circle-clipper mdl-spinner__right"><div class="mdl-spinner__circle mdl-spinner__circleRight"></div></div></div>';

    const wrapper = document.createElement('div');
    wrapper.classList.add('loadingCover');
    wrapper.appendChild(elem);
    return wrapper;
}

/** The legacy layout has no element for the page's area alone; there it is the body */
function findHost(): Element {
    return Array.from(document.querySelectorAll(OPEN_DIALOG)).pop()
        ?? (pressed?.isConnected && !pressed.closest('.hide') ? pressed : undefined)
        ?? document.querySelector('.uiShell-main')
        ?? document.body;
}

/**
 * For what has to be read before a dialog can open: the circle stands where the dialog will, in the middle of the
 * window, and lies over nothing else. The legacy layout keeps its circle as it was.
 */
export function showWhereDialogOpens() {
    const hasShell = !!document.querySelector('.uiShell-main');
    if (!hasShell || document.querySelector(OPEN_DIALOG)) {
        show();
        return;
    }
    show(document.body);
    cover!.classList.replace('loadingCover-window', 'loadingCover-next');
}

/** Shows the circle over one element, or in a button; by default over the open dialog or the page's area */
export function show(host?: Element) {
    // Some callers pass this function on, and it is then called with an answer instead of an element
    const target = host instanceof Element ? host : findHost();
    cover ??= createCover();
    cover.classList.remove('loadingCover-next');
    cover.classList.toggle('loadingCover-window', target === document.body);
    cover.classList.toggle('loadingCover-dialog', !!target.closest('.dialog'));
    // On a button the circle takes the label's place, and a second click does nothing
    cover.classList.toggle('loadingCover-button', target instanceof HTMLButtonElement);
    // Any other element is a part of a page, which the circle makes room in
    cover.classList.toggle('loadingCover-part', !target.matches('button, body, .uiShell-main') && !target.closest('.dialog'));
    if (cover.parentNode !== target) cover.parentElement?.classList.remove('loadingButton');
    if (target instanceof HTMLButtonElement) target.classList.add('loadingButton');
    if (cover.parentNode !== target) target.appendChild(cover);
}

export function hide() {
    cover?.parentElement?.classList.remove('loadingButton');
    cover?.remove();
    for (const elem of document.querySelectorAll('.loadingForm')) elem.classList.remove('loadingForm');
}

/**
 * For work that a button started and that asks for the circle somewhere inside itself: while the button is there, the
 * circle that would lie over the page is in the button. Call the returned function when the work has ended.
 */
export function showInPressed(button: HTMLButtonElement): () => void {
    pressed = button;
    show();
    return () => {
        if (pressed === button) pressed = undefined;
        if (cover?.parentElement === button) hide();
    };
}

/**
 * For the first load of a form that is drawn before its values are there: the form stays unseen, with the circle in
 * its place, until hide() is called.
 */
export function showInPlaceOfForm(page: Element) {
    page.classList.add('loadingForm');
    show();
}

const loading = {
    show,
    showInPressed,
    showWhereDialogOpens,
    showInPlaceOfForm,
    hide
};

window.Loading = loading;

export default loading;
