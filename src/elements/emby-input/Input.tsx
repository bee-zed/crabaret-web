import classNames from 'classnames';
import React, {
    type DetailedHTMLProps,
    type InputHTMLAttributes,
    useState,
    useCallback,
    useImperativeHandle,
    useRef,
    forwardRef
} from 'react';

import { keepFocus } from 'components/password/passwordText';
import { usePasswordShown } from 'components/password/usePasswordShown';
import globalize from 'lib/globalize';

import 'components/password/password.scss';

import './emby-input.scss';

interface InputProps
    extends DetailedHTMLProps<
        InputHTMLAttributes<HTMLInputElement>,
        HTMLInputElement
    > {
    id: string;
    label?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ id, label, className, onBlur, onFocus, ...props }, ref) => {
        const [isFocused, setIsFocused] = useState(false);
        const inputRef = useRef<HTMLInputElement>(null);
        useImperativeHandle(ref, () => inputRef.current!, []);
        const { isShown, toggle } = usePasswordShown(inputRef);
        const eyeLabel = globalize.translate(isShown ? 'HidePassword' : 'ShowPassword');

        const onBlurInternal = useCallback(
            (e: React.FocusEvent<HTMLInputElement, Element>) => {
                setIsFocused(false);
                onBlur?.(e);
            },
            [onBlur]
        );

        const onFocusInternal = useCallback(
            (e: React.FocusEvent<HTMLInputElement, Element>) => {
                setIsFocused(true);
                onFocus?.(e);
            },
            [onFocus]
        );

        const input = (
            <input
                ref={inputRef}
                id={id}
                className={classNames('emby-input', className)}
                onBlur={onBlurInternal}
                onFocus={onFocusInternal}
                {...props}
            />
        );

        return (
            <>
                <label
                    htmlFor={id}
                    className={classNames('inputLabel', {
                        inputLabelUnfocused: !isFocused,
                        inputLabelFocused: isFocused
                    })}
                >
                    {label}
                </label>
                {props.type === 'password' ? (
                    <div className='passwordBox'>
                        {input}
                        <button type='button' className='passwordEye' aria-label={eyeLabel} title={eyeLabel} onMouseDown={keepFocus} onClick={toggle}>
                            <span className={`material-icons ${isShown ? 'visibility_off' : 'visibility'}`} aria-hidden='true' />
                        </button>
                    </div>
                ) : input}
            </>
        );
    }
);

Input.displayName = 'Input';

export default Input;
