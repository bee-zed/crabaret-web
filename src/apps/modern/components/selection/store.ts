import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

/** Which items are selected, for every list that offers selecting. */
export interface Selection {
    active: boolean
    selected: ReadonlyMap<string, BaseItemDto>
}

const NONE: Selection = { active: false, selected: new Map() };

let selection = NONE;
const listeners = new Set<() => void>();
/** The lists on the screen, for "select all" */
const lists = new Set<() => BaseItemDto[]>();

const set = (items: BaseItemDto[]) => {
    selection = { active: true, selected: new Map(items.map(item => [ item.Id!, item ])) };
    for (const listener of listeners) listener();
};

export const getSelection = () => selection;

export const subscribeSelection = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/** Begins selecting, with one item or none yet, or adds one to what is selected */
export const startSelection = (item?: BaseItemDto) => (
    set([ ...selection.selected.values(), ...(item ? [ item ] : []) ])
);

export const toggleSelected = (item: BaseItemDto) => {
    const rest = [ ...selection.selected.values() ].filter(other => other.Id !== item.Id);
    set(rest.length < selection.selected.size ? rest : [ ...rest, item ]);
};

/** Selects just these: what could not be marked stays selected */
export const keepSelected = (items: BaseItemDto[]) => set(items);

export const addSelectableList = (getItems: () => BaseItemDto[]) => {
    lists.add(getItems);
    return () => {
        lists.delete(getItems);
    };
};

export const selectAll = () => set([ ...selection.selected.values(), ...[ ...lists ].flatMap(getItems => getItems()) ]);

export const endSelection = () => {
    if (!selection.active) return;
    selection = NONE;
    for (const listener of listeners) listener();
};
