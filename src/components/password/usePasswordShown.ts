import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react';

import { setPasswordShown } from './passwordText';

/** Whether the text of a password field is shown. It is hidden at first, and again when the form is sent. */
export const usePasswordShown = (input: RefObject<HTMLInputElement | null>) => {
    const [ isShown, setIsShown ] = useState(false);
    const isRendered = useRef(false);
    const toggle = useCallback(() => setIsShown(shown => !shown), []);

    // The type is not left to React, because the cursor has to be put back
    useLayoutEffect(() => {
        if (isRendered.current && input.current) setPasswordShown(input.current, isShown);
        isRendered.current = true;
    }, [ input, isShown ]);

    useLayoutEffect(() => {
        const form = input.current?.type === 'password' ? input.current.form : undefined;
        const hide = () => setIsShown(false);
        form?.addEventListener('submit', hide, true);
        return () => form?.removeEventListener('submit', hide, true);
    }, [ input ]);

    return { isShown, toggle };
};
