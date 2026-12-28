import { afterEach, describe, expect, it } from 'vitest';

import loading from './loading';

const coverHost = () => document.querySelector('.loadingCover')?.parentElement;

function page(): HTMLButtonElement {
    document.body.innerHTML = '<div class="uiShell-main"><button type="button">Play</button></div>';
    return document.querySelector('button')!;
}

describe('the circle before a dialog', () => {
    afterEach(() => {
        loading.hide();
        document.body.innerHTML = '';
    });

    it('stands where the dialog will, not over the page\'s area', () => {
        page();
        loading.showWhereDialogOpens();
        expect(coverHost()).toBe(document.body);
        expect(document.querySelector('.loadingCover')?.classList.contains('loadingCover-next')).toBe(true);
        loading.show();
        expect(document.querySelector('.loadingCover')?.classList.contains('loadingCover-next')).toBe(false);
    });
});

describe('the circle for work a button started', () => {
    afterEach(() => {
        loading.hide();
        document.body.innerHTML = '';
    });

    it('stays in the button, also when the work hides and shows it again', () => {
        const button = page();
        const release = loading.showInPressed(button);
        expect(coverHost()).toBe(button);
        loading.hide();
        loading.show();
        expect(coverHost()).toBe(button);
        release();
        expect(coverHost()).toBeUndefined();
        loading.show();
        expect(coverHost()).toBe(document.querySelector('.uiShell-main'));
    });

    it('goes over the page when the button is gone', () => {
        const button = page();
        const release = loading.showInPressed(button);
        button.remove();
        loading.show();
        expect(coverHost()).toBe(document.querySelector('.uiShell-main'));
        release();
    });
});
