import { formatBytes } from '../formatBytes';
import type { ConverterAction, ConverterStatus } from '../useServerSettings';

export interface ConverterButton {
    action: ConverterAction
    disabled?: boolean
    busy?: boolean
}

/** What the converter's section says and offers. Texts are keys of the translations. */
export interface ConverterView {
    text: string
    values: (string | number)[]
    buttons: ConverterButton[]
    /** How far the download is, in percent; null when that is not known. Only while downloading. */
    progress?: number | null
    /** Why a button is disabled */
    note?: string
    isFailure?: boolean
    /** The server's own words about something that went wrong while the converter keeps working */
    aside?: string
}

const view = (text: string, values: ConverterView['values'], ...buttons: ConverterButton[]): ConverterView => (
    { text, values, buttons }
);

function notInstalled({ CanInstall, DownloadBytes, InstalledBytes }: ConverterStatus): ConverterView {
    if (!CanInstall) return view('ConverterNoDownload', [], { action: 'install', disabled: true });

    const sizes = DownloadBytes != null && InstalledBytes != null ? [ formatBytes(DownloadBytes), formatBytes(InstalledBytes) ] : [];
    return view(
        sizes.length ? 'ConverterNotInstalled' : 'ConverterNotInstalledNoSize',
        sizes,
        { action: 'install' },
        { action: 'remove', disabled: true }
    );
}

/** Put into a sentence of ours, which ends itself */
const withoutStop = (why: string | null) => (why?.endsWith('.') ? why.slice(0, -1) : why) || undefined;

function ready({ Source, Version, Why }: ConverterStatus): ConverterView {
    const isSystem = Source === 'system';
    const key = isSystem ? 'ConverterReadySystem' : 'ConverterReadyAdded';

    return {
        ...view(Version ? key : `${key}NoVersion`, Version ? [ Version ] : [],
            { action: 'test' }, { action: 'remove', disabled: isSystem }),
        note: isSystem ? 'ConverterNotOurs' : undefined,
        aside: withoutStop(Why)
    };
}

function failed({ CanInstall, Source, Why }: ConverterStatus): ConverterView {
    const why = withoutStop(Why);
    const buttons: ConverterButton[] = [];
    if (CanInstall && Source !== 'added') buttons.push({ action: 'install' });
    // What was wrong may have been put right on the computer
    buttons.push({ action: 'test' });
    if (Source === 'added') buttons.push({ action: 'remove' });

    return { ...view(why ? 'ConverterFailed' : 'ConverterFailedNoReason', why ? [ why ] : [], ...buttons), isFailure: true };
}

/**
 * @param status - what the server says of its converter
 * @param isOnPhone - whether the server runs on a phone, which converts by itself
 */
export function getConverterView(status: ConverterStatus, isOnPhone: boolean): ConverterView {
    const { State, Done, DownloadBytes } = status;

    switch (State) {
        case 'unavailable':
            return isOnPhone ?
                view('ConverterPhone', [], { action: 'install', disabled: true }, { action: 'remove', disabled: true }) :
                notInstalled({ ...status, CanInstall: false });
        case 'absent':
            return notInstalled(status);
        case 'downloading': {
            const percent = Done != null && DownloadBytes ? Math.min(100, Math.floor(Done / DownloadBytes * 100)) : null;
            return {
                ...view(percent == null ? 'ConverterDownloadingUnknown' : 'ConverterDownloading', percent == null ? [] : [ percent ],
                    { action: 'install', busy: true }),
                progress: percent
            };
        }
        case 'testing':
            return view('ConverterTesting', [], { action: 'test', disabled: true }, { action: 'remove', disabled: true });
        case 'ready':
            return ready(status);
        case 'failed':
            return failed(status);
    }
}
