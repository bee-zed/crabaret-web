import Close from '@mui/icons-material/Close';
import SearchRounded from '@mui/icons-material/SearchRounded';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDebounceCallback } from 'usehooks-ts';

import globalize from 'lib/globalize';

/**
 * The one search box of the app: it searches every library, so it lives in the top bar.
 * Results show as the person types (house rule R45); "/" focuses it from anywhere.
 */
const GlobalSearch: FC<{ compact: boolean }> = ({ compact }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const inputRef = useRef<HTMLInputElement>(null);
    const isSearchPage = location.pathname === '/search';
    const urlQuery = isSearchPage ? new URLSearchParams(location.search).get('query') ?? '' : '';
    const [ value, setValue ] = useState(urlQuery);

    // Opening the search screen with nothing typed puts the cursor in the box
    useEffect(() => {
        if (isSearchPage && !urlQuery) inputRef.current?.focus();
        // Only when the screen opens, not on every keystroke
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ isSearchPage ]);

    // Keep the box in step with the address (back and forward, links to a search)
    useEffect(() => {
        if (!isSearchPage) setValue('');
        else if (document.activeElement !== inputRef.current) setValue(urlQuery);
    }, [ isSearchPage, urlQuery ]);

    const goToResults = useDebounceCallback((query: string) => {
        const params = new URLSearchParams(isSearchPage ? location.search : '');
        if (query) params.set('query', query);
        else params.delete('query');
        navigate(`/search?${params.toString()}`, { replace: isSearchPage });
    }, 300);

    const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setValue(e.target.value);
        goToResults(e.target.value.trim());
    }, [ goToResults ]);

    const onClear = useCallback(() => {
        setValue('');
        goToResults('');
        inputRef.current?.focus();
    }, [ goToResults ]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            const isTyping = [ 'INPUT', 'TEXTAREA', 'SELECT' ].includes(target.tagName) || target.isContentEditable;
            if (e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                if (inputRef.current) inputRef.current.focus();
                else navigate('/search');
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [ navigate ]);

    if (compact && !isSearchPage) {
        return (
            <Tooltip title={globalize.translate('Search')}>
                <IconButton component={Link} to='/search' aria-label={globalize.translate('Search')} className='uiTopBar-iconButton'>
                    <SearchRounded />
                </IconButton>
            </Tooltip>
        );
    }

    return (
        <form
            role='search'
            className='uiSearchBox'
            onSubmit={e => {
                e.preventDefault();
                goToResults.flush?.();
            }}
        >
            <SearchRounded className='uiSearchBox-icon' aria-hidden='true' />
            <input
                ref={inputRef}
                type='search'
                className='uiSearchBox-input'
                placeholder={globalize.translate('SearchPlaceholder')}
                aria-label={globalize.translate('Search')}
                value={value}
                onChange={onChange}
                enterKeyHint='search'
                autoComplete='off'
                spellCheck={false}
            />
            {value ? (
                <IconButton size='small' className='uiSearchBox-clear' onClick={onClear} aria-label={globalize.translate('ButtonClear')}>
                    <Close fontSize='small' />
                </IconButton>
            ) : (
                <kbd className='uiSearchBox-hint' aria-hidden='true'>/</kbd>
            )}
        </form>
    );
};

export default GlobalSearch;
