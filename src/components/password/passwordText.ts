/** Shows or hides the text of a password field. Changing the type moves the cursor, so it is put back. */
export const setPasswordShown = (input: HTMLInputElement, isShown: boolean) => {
    const { selectionStart, selectionEnd, selectionDirection } = input;
    input.type = isShown ? 'text' : 'password';
    if (document.activeElement === input) input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
};

/** For the press on the button: the field keeps its focus, and a phone its keyboard */
export const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();
