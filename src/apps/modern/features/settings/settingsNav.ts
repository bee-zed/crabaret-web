import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined';
import ArticleOutlined from '@mui/icons-material/ArticleOutlined';
import BackupOutlined from '@mui/icons-material/BackupOutlined';
import ClosedCaptionOutlined from '@mui/icons-material/ClosedCaptionOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import CloudDoneOutlined from '@mui/icons-material/CloudDoneOutlined';
import DevicesOutlined from '@mui/icons-material/DevicesOutlined';
import DisplaySettingsOutlined from '@mui/icons-material/DisplaySettingsOutlined';
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import LanOutlined from '@mui/icons-material/LanOutlined';
import LiveTvOutlined from '@mui/icons-material/LiveTvOutlined';
import PaletteOutlined from '@mui/icons-material/PaletteOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import PhonelinkLock from '@mui/icons-material/PhonelinkLock';
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import SportsEsportsOutlined from '@mui/icons-material/SportsEsportsOutlined';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import VideoLibraryOutlined from '@mui/icons-material/VideoLibraryOutlined';
import VpnKeyOutlined from '@mui/icons-material/VpnKeyOutlined';
import type SvgIcon from '@mui/material/SvgIcon';

import { PREPARED_PATH } from '../serverSettings/ownPages';

export interface SettingsTab {
    path: string
    /** Translation key */
    label: string
}

export interface SettingsItem {
    path: string
    /** Translation key */
    label: string
    /** Translation key of a shorter name for the icon rail */
    shortLabel?: string
    Icon: typeof SvgIcon
    /** Screens under this path belong to the item too. Defaults to `path`. */
    basePath?: string
    /** Sibling screens of one section, shown as a row of tabs in the top bar */
    tabs?: SettingsTab[]
}

export type SettingsGroupId = 'mine' | 'server' | 'advanced';

export interface SettingsGroup {
    id: SettingsGroupId
    /** Translation key */
    label: string
    /** Translation key: who the settings in this group affect */
    help: string
    isAdminOnly: boolean
    items: SettingsItem[]
}

export const SETTINGS_MENU_PATH = '/mypreferencesmenu';
export const CONTROLS_PATH = '/mypreferencescontrols';
export const QUICK_CONNECT_PATH = '/quickconnect';
export const PLUGINS_PATH = '/dashboard/plugins';
export const PLUGIN_PAGE_PATH = '/configurationpage';
const OVERVIEW_PATH = '/dashboard';

/** Every section of Settings: the one place that says what exists, in what order, and who it affects. */
export const SETTINGS_GROUPS: SettingsGroup[] = [
    {
        id: 'mine',
        label: 'SettingsMine',
        help: 'SettingsMineHelp',
        isAdminOnly: false,
        items: [
            { path: '/userprofile', label: 'Profile', Icon: AccountCircleOutlined },
            { path: '/mypreferencesdisplay', label: 'Display', Icon: DisplaySettingsOutlined },
            { path: '/mypreferenceshome', label: 'SettingsHomeScreen', shortLabel: 'Home', Icon: HomeOutlined },
            { path: '/mypreferencesplayback', label: 'TitlePlayback', Icon: PlayCircleOutlined },
            { path: '/mypreferencessubtitles', label: 'Subtitles', Icon: ClosedCaptionOutlined },
            { path: CONTROLS_PATH, label: 'Controls', Icon: SportsEsportsOutlined },
            { path: QUICK_CONNECT_PATH, label: 'QuickConnect', Icon: PhonelinkLock },
            { path: '/mypreferencesabout', label: 'About', Icon: InfoOutlined }
        ]
    },
    {
        id: 'server',
        label: 'TabServer',
        help: 'SettingsServerHelp',
        isAdminOnly: true,
        items: [
            { path: OVERVIEW_PATH, label: 'Overview', Icon: DashboardOutlined },
            { path: '/dashboard/settings', label: 'General', Icon: SettingsOutlined },
            { path: '/dashboard/branding', label: 'HeaderBranding', Icon: PaletteOutlined },
            { path: '/dashboard/users', label: 'HeaderUsers', Icon: PeopleOutlined },
            {
                path: '/dashboard/libraries',
                label: 'HeaderLibraries',
                Icon: VideoLibraryOutlined,
                tabs: [
                    { path: '/dashboard/libraries', label: 'HeaderLibraries' },
                    { path: '/dashboard/libraries/display', label: 'Display' },
                    { path: '/dashboard/libraries/metadata', label: 'LabelMetadata' },
                    { path: '/dashboard/libraries/nfo', label: 'TabNfoSettings' }
                ]
            },
            // Only on servers that keep their own settings
            { path: PREPARED_PATH, label: 'PreparedFilms', Icon: CloudDoneOutlined },
            {
                path: '/dashboard/playback/transcoding',
                basePath: '/dashboard/playback',
                label: 'SettingsTranscodingStreaming',
                shortLabel: 'Transcoding',
                Icon: TuneOutlined,
                tabs: [
                    { path: '/dashboard/playback/transcoding', label: 'Transcoding' },
                    { path: '/dashboard/playback/streaming', label: 'TabStreaming' },
                    { path: '/dashboard/playback/resume', label: 'ButtonResume' },
                    { path: '/dashboard/playback/trickplay', label: 'Trickplay' }
                ]
            },
            {
                path: '/dashboard/livetv',
                label: 'LiveTV',
                Icon: LiveTvOutlined,
                tabs: [
                    { path: '/dashboard/livetv', label: 'LiveTV' },
                    { path: '/dashboard/livetv/recordings', label: 'HeaderDVR' }
                ]
            },
            { path: PLUGINS_PATH, label: 'TabPlugins', Icon: ExtensionOutlined }
        ]
    },
    {
        id: 'advanced',
        label: 'TabAdvanced',
        help: 'SettingsAdvancedHelp',
        isAdminOnly: true,
        items: [
            { path: '/dashboard/networking', label: 'TabNetworking', Icon: LanOutlined },
            { path: '/dashboard/keys', label: 'HeaderApiKeys', shortLabel: 'SettingsKeysShort', Icon: VpnKeyOutlined },
            { path: '/dashboard/backups', label: 'HeaderBackups', Icon: BackupOutlined },
            { path: '/dashboard/tasks', label: 'TabScheduledTasks', shortLabel: 'SettingsTasksShort', Icon: ScheduleOutlined },
            { path: '/dashboard/logs', label: 'TabLogs', Icon: ArticleOutlined },
            { path: '/dashboard/devices', label: 'HeaderDevices', Icon: DevicesOutlined },
            { path: '/dashboard/activity', label: 'HeaderActivity', Icon: HistoryOutlined }
        ]
    }
];

const isWithin = (pathname: string, basePath: string) => (
    pathname === basePath || pathname.startsWith(`${basePath}/`)
);

/** The server's own screens, which only administrators can open. */
export const isServerSettingsPath = (pathname: string) => (
    isWithin(pathname, OVERVIEW_PATH) || pathname === PLUGIN_PAGE_PATH
);

/** Any screen that belongs to Settings, personal or server. */
export const isSettingsPath = (pathname: string) => (
    pathname === SETTINGS_MENU_PATH
    || isServerSettingsPath(pathname)
    || SETTINGS_GROUPS[0].items.some(item => item.path === pathname)
);

/** Finds the section, and its group, that a screen belongs to. */
export const findSettingsSection = (pathname: string) => {
    for (const group of SETTINGS_GROUPS) {
        const item = group.items.find(({ path, basePath }) => (
            // The overview's path is the start of every other server path, so it only matches itself
            path === OVERVIEW_PATH ? pathname === path : isWithin(pathname, basePath ?? path)
        ));
        if (item) return { group, item };
    }

    if (pathname === PLUGIN_PAGE_PATH) {
        const group = SETTINGS_GROUPS[1];
        return { group, item: group.items.find(({ path }) => path === PLUGINS_PATH)! };
    }
};
