import globalize from 'lib/globalize';

import './password.scss';
import { keepFocus, setPasswordShown } from './passwordText';

function setShown(input, button, isShown) {
    setPasswordShown(input, isShown);
    const label = globalize.translate(isShown ? 'HidePassword' : 'ShowPassword');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.firstChild.className = `material-icons ${isShown ? 'visibility_off' : 'visibility'}`;
}

/**
 * Adds a button to a password field that shows what is typed.
 * @param {HTMLInputElement} input A field that is in the page already
 */
export function addPasswordEye(input) {
    const box = document.createElement('div');
    box.className = 'passwordBox';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'passwordEye';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    button.appendChild(icon);
    button.addEventListener('mousedown', keepFocus);
    button.addEventListener('click', () => setShown(input, button, input.type === 'password'));

    input.parentNode.insertBefore(box, input);
    box.append(input, button);
    setShown(input, button, false);
}

/**
 * Hides the passwords in a form or page again.
 * @param {ParentNode} root
 */
export function hidePasswords(root) {
    for (const button of root.querySelectorAll('.passwordBox > .passwordEye')) {
        const input = button.previousElementSibling;
        if (input.type !== 'password') setShown(input, button, false);
    }
}

// Before the form is sent, so that a browser sees a password when it offers to save it
document.addEventListener('submit', e => hidePasswords(e.target), true);
