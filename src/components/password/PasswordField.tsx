import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import React, { type FC, useRef } from 'react';

import globalize from 'lib/globalize';

import './password.scss';
import { keepFocus } from './passwordText';
import { usePasswordShown } from './usePasswordShown';

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'inputRef' | 'slotProps'> & {
    slotProps?: Pick<NonNullable<TextFieldProps['slotProps']>, 'htmlInput' | 'inputLabel'>
    /** What the button is called, when it is not about a password */
    showText?: string
    hideText?: string
};

/** A text field for a password, with a button that shows what is typed */
const PasswordField: FC<PasswordFieldProps> = ({
    showText = globalize.translate('ShowPassword'),
    hideText = globalize.translate('HidePassword'),
    slotProps,
    ...props
}) => {
    const input = useRef<HTMLInputElement>(null);
    const { isShown, toggle } = usePasswordShown(input);
    const label = isShown ? hideText : showText;

    return (
        <TextField
            {...props}
            type='password'
            inputRef={input}
            className='passwordField'
            slotProps={{
                ...slotProps,
                input: {
                    endAdornment: (
                        <InputAdornment position='end'>
                            <IconButton edge='end' aria-label={label} title={label} onMouseDown={keepFocus} onClick={toggle} sx={{ width: 44, height: 44 }}>
                                {isShown ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                        </InputAdornment>
                    )
                }
            }}
        />
    );
};

export default PasswordField;
