import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { getDetailsUrl } from 'apps/modern/utils/media';

type Step = 'previous' | 'next';

interface StepArrowProps {
    to: Step
    target?: BaseItemDto
    label: string
}

/**
 * The way to the neighbouring season or episode, at one side of the page. A step replaces the present page in the history,
 * so that Back goes to where the person came from. At either end the arrow is off, and stays in place.
 */
const StepArrow: FC<StepArrowProps> = ({ to, target, label }) => {
    const navigate = useNavigate();
    const pressed = (useLocation().state as { step?: Step } | null)?.step === to;
    const button = useRef<HTMLButtonElement>(null);
    const focused = useRef(false);

    // The page is drawn anew after a step: the keyboard stays on the arrow it pressed
    const hasTarget = !!target;
    useEffect(() => {
        if (!pressed || focused.current || !hasTarget) return;
        focused.current = true;
        button.current?.focus({ preventScroll: true });
    }, [ pressed, hasTarget ]);

    return (
        <div className={`uiStepper uiStepper-${to}`}>
            <Tooltip title={label}>
                <button
                    type='button'
                    ref={button}
                    className='uiActionButton uiActionButton-icon uiStepper-arrow'
                    aria-label={label}
                    aria-disabled={!target}
                    onClick={() => {
                        if (target) navigate(getDetailsUrl(target), { replace: true, state: { step: to } });
                    }}
                >
                    {to === 'previous' ? <ChevronLeftRounded /> : <ChevronRightRounded />}
                </button>
            </Tooltip>
        </div>
    );
};

export default StepArrow;
