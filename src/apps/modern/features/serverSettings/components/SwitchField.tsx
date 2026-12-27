import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Switch from '@mui/material/Switch';
import React, { type ChangeEvent, type FC, useCallback, useId } from 'react';

interface SwitchFieldProps {
    label: string
    help?: string
    isChecked: boolean
    isDisabled?: boolean
    onChange: (isChecked: boolean) => void
}

const SwitchField: FC<SwitchFieldProps> = ({ label, help, isChecked, isDisabled, onChange }) => {
    const helpId = useId();
    const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => onChange(e.target.checked), [ onChange ]);

    return (
        <FormControl>
            <FormControlLabel
                label={label}
                control={(
                    <Switch
                        checked={isChecked}
                        disabled={isDisabled}
                        onChange={handleChange}
                        slotProps={{ input: { 'aria-describedby': help ? helpId : undefined } }}
                    />
                )}
            />
            {help && <FormHelperText id={helpId}>{help}</FormHelperText>}
        </FormControl>
    );
};

export default SwitchField;
