/** An action sheet rejects when it is closed with nothing chosen (Back, Escape, a click beside it) */
export const CLOSED_MESSAGE = 'ActionSheet closed without resolving';

/** For a menu where closing it is nothing to report. Real errors still are. */
export const ignoreClosed = (error: unknown) => {
    if ((error as Error | undefined)?.message !== CLOSED_MESSAGE) throw error;
};
