import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import React, { type FC, useSyncExternalStore } from 'react';

import globalize from 'lib/globalize';

import { getNote, hideNote, subscribeNote } from './notes';

// It waits while the pointer or the keyboard is on it
const NOTE_MS = 7000;

const NoteHost: FC = () => {
    const note = useSyncExternalStore(subscribeNote, getNote);

    return (
        <Snackbar
            key={note?.id}
            open={!!note}
            message={note?.text}
            autoHideDuration={NOTE_MS}
            onClose={(_, reason) => {
                // A click elsewhere is not a wish to lose the Undo
                if (reason !== 'clickaway') hideNote();
            }}
            action={note?.undo && (
                <Button
                    color='inherit'
                    size='small'
                    onClick={() => {
                        hideNote();
                        note.undo?.();
                    }}
                >
                    {globalize.translate('Undo')}
                </Button>
            )}
        />
    );
};

export default NoteHost;
