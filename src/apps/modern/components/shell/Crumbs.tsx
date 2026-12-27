import ChevronRight from '@mui/icons-material/ChevronRight';
import React, { type FC } from 'react';
import { Link } from 'react-router-dom';

import globalize from 'lib/globalize';

import type { Crumb } from './ShellContext';

/** The breadcrumb trail in the top bar. The last crumb is the current screen. */
const Crumbs: FC<{ crumbs: Crumb[] }> = ({ crumbs }) => {
    if (!crumbs.length) return null;

    return (
        <nav className='uiCrumbs' aria-label={globalize.translate('Breadcrumbs')}>
            <ol>
                {crumbs.map((crumb, index) => {
                    const isLast = index === crumbs.length - 1;
                    return (
                        <li key={`${crumb.to ?? 'here'}|${crumb.label}`} className={isLast ? 'uiCrumbs-current' : undefined}>
                            {crumb.to && !isLast ? (
                                <Link to={crumb.to}>{crumb.label}</Link>
                            ) : (
                                <span aria-current={isLast ? 'page' : undefined}>{crumb.label}</span>
                            )}
                            {!isLast && <ChevronRight className='uiCrumbs-sep' fontSize='small' aria-hidden='true' />}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default Crumbs;
