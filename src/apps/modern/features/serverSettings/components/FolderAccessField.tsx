import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import React, { type ChangeEvent, type FC, useCallback } from 'react';

import globalize from 'lib/globalize';

import type { FolderAccess } from '../useSaveUser';
import type { ServerFolder } from '../useServerSettings';

interface FolderAccessFieldProps {
    label: string
    folders: ServerFolder[]
    value: FolderAccess
    isDisabled?: boolean
    /** What it means that no folder is chosen */
    noneText: string
    onChange: (value: FolderAccess) => void
}

/** All folders, or a list of chosen ones */
const FolderAccessField: FC<FolderAccessFieldProps> = ({ label, folders, value, isDisabled, noneText, onChange }) => {
    const { EnableAllFolders: isAll, EnabledFolders: chosen } = value;
    const onAllChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        onChange({ EnableAllFolders: e.target.checked, EnabledFolders: chosen });
    }, [ chosen, onChange ]);
    const onFolderChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        const others = chosen.filter(id => id !== e.target.value);
        onChange({ EnableAllFolders: false, EnabledFolders: e.target.checked ? [ ...others, e.target.value ] : others });
    }, [ chosen, onChange ]);

    return (
        <FormControl component='fieldset' disabled={isDisabled}>
            <FormLabel component='legend'>{label}</FormLabel>
            <FormGroup>
                <FormControlLabel
                    label={globalize.translate('FolderAccessAll')}
                    control={<Checkbox checked={isAll} onChange={onAllChange} />}
                />
                {!isAll && folders.map(({ id, name }) => (
                    <FormControlLabel
                        key={id}
                        label={name}
                        sx={{ pl: 3 }}
                        control={<Checkbox value={id} checked={!!id && chosen.includes(id)} onChange={onFolderChange} />}
                    />
                ))}
            </FormGroup>
            {isAll && <FormHelperText>{globalize.translate('FolderAccessAllHelp')}</FormHelperText>}
            {!isAll && !chosen.length && <FormHelperText>{noneText}</FormHelperText>}
        </FormControl>
    );
};

export default FolderAccessField;
