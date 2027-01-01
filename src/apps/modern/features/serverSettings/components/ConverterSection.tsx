import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormHelperText from '@mui/material/FormHelperText';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type FC, useCallback, useState } from 'react';

import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

import { type ConverterAction, getErrorText, useConverter, useConverterAction } from '../useServerSettings';
import { type ConverterButton, getConverterView, getConvertingHelp, getSpeedLines, type SpeedLine } from './converterView';

const LABELS = {
    install: 'ConverterInstall',
    test: 'ConverterTest',
    remove: 'Remove',
    forget: 'ConverterForget'
};

interface ActionButtonProps extends ConverterButton {
    onPress: (action: ConverterAction) => void
}

const ActionButton: FC<ActionButtonProps> = ({ action, disabled, busy, onPress }) => {
    const onClick = useCallback(() => onPress(action), [ action, onPress ]);

    return (
        <Button
            variant='outlined'
            size='large'
            color={action === 'remove' ? 'error' : 'primary'}
            disabled={disabled}
            loading={busy}
            // Beside the word, which stays readable
            loadingPosition={busy ? 'start' : 'center'}
            onClick={onClick}
        >
            {globalize.translate(LABELS[action])}
        </Button>
    );
};

const speedNote = ({ note, retry }: SpeedLine) => {
    if (!note) return undefined;
    return retry === undefined ?
        globalize.translate(note) :
        globalize.translate(note, new Date(retry).toLocaleString(
            globalize.getCurrentDateTimeLocale(), { dateStyle: 'medium', timeStyle: 'short' }
        ));
};

interface SpeedsProps {
    lines: SpeedLine[]
    isBusy: boolean
    failure: React.ReactNode
    onForget: (action: ConverterAction) => void
}

/** How fast this server converts pictures, as far as it has measured */
const Speeds: FC<SpeedsProps> = ({ lines, isBusy, failure, onForget }) => {
    const onClick = useCallback(() => onForget('forget'), [ onForget ]);

    return (
        <>
            <Typography variant='h3'>{globalize.translate('ConverterSpeeds')}</Typography>
            {lines.length ? (
                <>
                    <List disablePadding>
                        {lines.map(line => (
                            <ListItem key={line.height}>
                                <ListItemText
                                    // A height written as a number would get a thousands separator
                                    primary={globalize.translate('ConverterSpeed', String(line.height), line.speed)}
                                    secondary={speedNote(line)}
                                />
                            </ListItem>
                        ))}
                    </List>
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('ConverterForgetHelp')}</Typography>
                    {failure}
                    <Button variant='outlined' size='large' loading={isBusy} onClick={onClick} sx={{ alignSelf: 'flex-start' }}>
                        {globalize.translate(LABELS.forget)}
                    </Button>
                </>
            ) : <Typography>{globalize.translate('ConverterSpeedsNone')}</Typography>}
        </>
    );
};

/** The converter add-on: what the server can convert with it, and getting or removing what it needs. */
const ConverterSection: FC<{ isOnPhone: boolean }> = ({ isOnPhone }) => {
    const { data: status, error: loadError } = useConverter();
    const { mutate, error: actionError, isPending, variables } = useConverterAction();
    const [ isAsking, setIsAsking ] = useState(false);

    // Removing stops films, so it is asked about first
    const onPress = useCallback((action: ConverterAction) => {
        if (action === 'remove') setIsAsking(true);
        else mutate(action);
    }, [ mutate ]);
    const onKeep = useCallback(() => setIsAsking(false), []);
    const onRemove = useCallback(() => {
        setIsAsking(false);
        mutate('remove');
    }, [ mutate ]);

    // Also on servers from before the converter
    if (!status) return loadError ? <Alert severity='error'>{getErrorText(loadError)}</Alert> : null;

    const { text, values, buttons, progress, note, isFailure, aside, about, removal } = getConverterView(status, isOnPhone);
    const message = globalize.translate(text, ...values);
    const title = globalize.translate('ConverterTitle');
    const { section: help, why } = getConvertingHelp(status, isOnPhone);
    const speeds = getSpeedLines(status);
    // A failure is shown near what was pressed
    const isForgetting = variables === 'forget';
    const failure = !!actionError && <Alert severity='error'>{getErrorText(actionError)}</Alert>;

    return (
        <Stack component='section' spacing={2} sx={{ alignItems: 'stretch' }}>
            <Typography variant='h2'>{title}</Typography>
            <Typography>{globalize.translate(help)}</Typography>
            {isFailure ?
                // The server's reason may name a long file
                <Alert severity='warning' sx={{ overflowWrap: 'anywhere' }}>{message}</Alert> :
                <Typography role='status'>{message}</Typography>}
            {why && <Typography sx={{ overflowWrap: 'anywhere' }}>{globalize.translate(why.key, ...why.values)}</Typography>}
            {aside && (
                <Typography variant='body2' color='text.secondary' sx={{ overflowWrap: 'anywhere' }}>{globalize.translate('ConverterAside', aside)}</Typography>
            )}
            {progress !== undefined && (
                <LinearProgress
                    variant={progress === null ? 'indeterminate' : 'determinate'}
                    value={progress ?? undefined}
                    aria-label={title}
                />
            )}
            {!isForgetting && failure}
            <Stack direction='row' spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {buttons.map(button => (
                    <ActionButton
                        key={button.action}
                        action={button.action}
                        disabled={button.disabled || isPending}
                        busy={button.busy || (isPending && variables === button.action)}
                        onPress={onPress}
                    />
                ))}
            </Stack>
            {note && <FormHelperText>{globalize.translate(note)}</FormHelperText>}
            {about && (
                <Typography variant='body2'>
                    <Link href={about} target='_blank' rel='noopener noreferrer' color='text.secondary'>
                        {globalize.translate('ConverterSource')}
                    </Link>
                </Typography>
            )}
            {speeds && (
                <Speeds
                    lines={speeds}
                    isBusy={isPending && isForgetting}
                    failure={isForgetting && failure}
                    onForget={onPress}
                />
            )}
            <ConfirmDialog
                open={isAsking}
                title={globalize.translate('ConverterRemove')}
                text={removal.map(key => globalize.translate(key)).join(' ')}
                confirmButtonText={globalize.translate('Remove')}
                confirmButtonColor='error'
                onCancel={onKeep}
                onConfirm={onRemove}
            />
            <Divider />
        </Stack>
    );
};

export default ConverterSection;
