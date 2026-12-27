/** A short note at the foot of the screen, with Undo. It outlives the page it was made on. */
export interface Note {
    id: number
    text: string
    undo?: () => void
}

let note: Note | null = null;
let count = 0;
const listeners = new Set<() => void>();

const set = (value: Note | null) => {
    note = value;
    for (const listener of listeners) listener();
};

export const showNote = (text: string, undo?: () => void) => set({ id: ++count, text, undo });
export const hideNote = () => set(null);
export const getNote = () => note;
export const subscribeNote = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
