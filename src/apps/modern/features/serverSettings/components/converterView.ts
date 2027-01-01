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
    /** Where FFmpeg's source code and licence are */
    about?: string
    /** The sentences that ask before Remove goes ahead */
    removal: string[]
}

type StateView = Omit<ConverterView, 'about' | 'removal'>;

const view = (text: string, values: ConverterView['values'], ...buttons: ConverterButton[]): StateView => (
    { text, values, buttons }
);

/* A film may still be converted with it although new ones are not. It can be had again only with a build, and
 * there is no Install button while the config file names another. */
const removal = ({ CanInstall, Configured }: ConverterStatus) => [
    'ConverterRemoveHelp',
    ...(CanInstall && !Configured ? [ 'ConverterRemoveAgain' ] : [])
];

const remove = ({ Added }: ConverterStatus): ConverterButton => ({ action: 'remove', disabled: !Added });

function notInstalled(status: ConverterStatus): StateView {
    const { CanInstall, DownloadBytes, InstalledBytes } = status;
    if (!CanInstall) return view('ConverterNoDownload', [], { action: 'install', disabled: true }, remove(status));

    const sizes = DownloadBytes != null && InstalledBytes != null ? [ formatBytes(DownloadBytes), formatBytes(InstalledBytes) ] : [];
    return view(
        sizes.length ? 'ConverterNotInstalled' : 'ConverterNotInstalledNoSize',
        sizes,
        { action: 'install' },
        remove(status)
    );
}

/** Put into a sentence of ours, which ends itself */
const withoutStop = (why: string | null) => (why?.endsWith('.') ? why.slice(0, -1) : why) || undefined;

/** Which of the texts for a working converter is true. A downloaded one that is not in use is said to be there. */
function readyText({ Source, Added, Configured }: ConverterStatus) {
    /* It goes before a downloaded one, so one that is left over is never used */
    if (Source === 'included') return Added ? 'ConverterReadyIncludedKept' : 'ConverterReadyIncluded';
    if (Source !== 'system') return 'ConverterReadyAdded';
    if (!Added) return 'ConverterReadySystem';
    return Configured ? 'ConverterReadyConfigured' : 'ConverterReadyKept';
}

function ready(status: ConverterStatus): StateView {
    const { Source, Version, Added, Configured, CanInstall, Why } = status;
    const isSystem = Source === 'system';
    const key = readyText(status);
    /* One downloaded here goes before the computer's own, but not before the one the config file names */
    const install: ConverterButton[] = isSystem && !Configured && CanInstall ? [ { action: 'install' } ] : [];

    /* With the included one there is something to remove only if an earlier version downloaded its own */
    const removing = Source === 'included' && !Added ? [] : [ remove(status) ];

    return {
        ...view(Version ? key : `${key}NoVersion`, Version ? [ Version ] : [],
            ...install, { action: 'test' }, ...removing),
        note: isSystem && !Added ? 'ConverterNotOurs' : undefined,
        aside: withoutStop(Why)
    };
}

function failed(status: ConverterStatus): StateView {
    const { CanInstall, Why } = status;
    const why = withoutStop(Why);

    return {
        ...view(why ? 'ConverterFailed' : 'ConverterFailedNoReason', why ? [ why ] : [],
            { action: 'install', disabled: !CanInstall }, { action: 'test' }, remove(status)),
        isFailure: true
    };
}

/** What converting does on this server. Texts are keys of the translations. */
export interface ConvertingHelp {
    /** Above the converter's state */
    section: string
    /** Under the switch for converting while watching */
    switchHelp: string
    /** Why the FFmpeg in use does not convert pictures */
    why?: { key: string, values: string[] }
}

/** The server's reasons that can be said in everyday words */
const NO_PICTURES: Record<string, string> = {
    'it has no x264 encoder (libx264)': 'ConverterNoPicturesX264',
    'it has no scaler (the scale filter)': 'ConverterNoPicturesScale'
};

function noPictures(why: string) {
    const key = NO_PICTURES[why];
    return key ? { key, values: [] } : { key: 'ConverterNoPictures', values: [ withoutStop(why)! ] };
}

/**
 * @param status - what the server says of its converter; nothing on a server without one
 * @param isOnPhone - whether the server runs on a phone, which converts by itself
 */
export function getConvertingHelp(status: ConverterStatus | null | undefined, isOnPhone: boolean): ConvertingHelp {
    if (isOnPhone) return { section: 'ConverterHelpPhone', switchHelp: 'ConvertLiveSwitchHelp' };
    if (status?.Pictures) return { section: 'ConverterHelpPictures', switchHelp: 'ConvertLivePictureHelp' };
    // No FFmpeg at all: what it will be able to do is not known yet
    if (status && !status.Source) return { section: 'ConverterHelpNone', switchHelp: 'ConvertLiveNoConverterHelp' };

    return {
        section: 'ConverterHelp',
        switchHelp: 'ConvertLiveSoundHelp',
        why: status?.PicturesWhy ? noPictures(status.PicturesWhy) : undefined
    };
}

/* As the server has them: below this speed a size is too slow, for this long */
const TOO_SLOW_BELOW = 1.1;
export const TRIED_AGAIN_AFTER = 7 * 24 * 60 * 60 * 1000;
/** The smallest size is given also when it is too slow */
const SMALLEST = 360;

export interface SpeedLine {
    height: number
    /** As text, to be put into a sentence */
    speed: string
    /** What follows from a size that is too slow */
    note?: string
    /** When a smaller size stops being given instead, in milliseconds */
    retry?: number
}

/** What was measured; null where the server converts no pictures. An empty list: nothing measured yet. */
export function getSpeedLines({ Pictures, Speeds }: ConverterStatus): SpeedLine[] | null {
    if (!Pictures) return null;

    return (Speeds ?? []).map(({ Height, Speed, Measured, TooSlow }) => {
        // Rounded to one place, a speed just below the limit would read as enough
        const speed = String(Number(Speed.toFixed(Speed < TOO_SLOW_BELOW ? 2 : 1)));
        const line = { height: Height, speed };

        if (!TooSlow) return line;
        if (Height <= SMALLEST) return { ...line, note: 'ConverterTooSlowSmallest' };
        return { ...line, note: 'ConverterTooSlow', retry: Measured * 1000 + TRIED_AGAIN_AFTER };
    });
}

/**
 * @param status - what the server says of its converter
 * @param isOnPhone - whether the server runs on a phone, which converts by itself
 */
export function getConverterView(status: ConverterStatus, isOnPhone: boolean): ConverterView {
    return { ...getStateView(status, isOnPhone), about: status.About ?? undefined, removal: removal(status) };
}

function getStateView(status: ConverterStatus, isOnPhone: boolean): StateView {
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
