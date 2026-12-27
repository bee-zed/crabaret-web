import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import AutoStories from '@mui/icons-material/AutoStories';
import AutoStoriesOutlined from '@mui/icons-material/AutoStoriesOutlined';
import Folder from '@mui/icons-material/Folder';
import FolderOutlined from '@mui/icons-material/FolderOutlined';
import LiveTv from '@mui/icons-material/LiveTv';
import LiveTvOutlined from '@mui/icons-material/LiveTvOutlined';
import Movie from '@mui/icons-material/Movie';
import MovieOutlined from '@mui/icons-material/MovieOutlined';
import MusicNote from '@mui/icons-material/MusicNote';
import MusicNoteOutlined from '@mui/icons-material/MusicNoteOutlined';
import MusicVideo from '@mui/icons-material/MusicVideo';
import MusicVideoOutlined from '@mui/icons-material/MusicVideoOutlined';
import Photo from '@mui/icons-material/Photo';
import PhotoOutlined from '@mui/icons-material/PhotoOutlined';
import QueueMusic from '@mui/icons-material/QueueMusic';
import QueueMusicOutlined from '@mui/icons-material/QueueMusicOutlined';
import Theaters from '@mui/icons-material/Theaters';
import TheatersOutlined from '@mui/icons-material/TheatersOutlined';
import Tv from '@mui/icons-material/Tv';
import TvOutlined from '@mui/icons-material/TvOutlined';
import VideoLibrary from '@mui/icons-material/VideoLibrary';
import VideoLibraryOutlined from '@mui/icons-material/VideoLibraryOutlined';
import type { SvgIconComponent } from '@mui/icons-material';
import React, { type FC } from 'react';

const ICONS: Record<string, [ SvgIconComponent, SvgIconComponent ]> = {
    [CollectionType.Movies]: [ MovieOutlined, Movie ],
    [CollectionType.Tvshows]: [ TvOutlined, Tv ],
    [CollectionType.Music]: [ MusicNoteOutlined, MusicNote ],
    [CollectionType.Musicvideos]: [ MusicVideoOutlined, MusicVideo ],
    [CollectionType.Homevideos]: [ PhotoOutlined, Photo ],
    [CollectionType.Photos]: [ PhotoOutlined, Photo ],
    [CollectionType.Livetv]: [ LiveTvOutlined, LiveTv ],
    [CollectionType.Trailers]: [ TheatersOutlined, Theaters ],
    [CollectionType.Books]: [ AutoStoriesOutlined, AutoStories ],
    [CollectionType.Boxsets]: [ VideoLibraryOutlined, VideoLibrary ],
    [CollectionType.Playlists]: [ QueueMusicOutlined, QueueMusic ]
};

interface LibraryNavIconProps {
    view: BaseItemDto
    selected?: boolean
}

/** The icon for a library in the navigation: outlined at rest, filled when it is the current screen. */
const LibraryNavIcon: FC<LibraryNavIconProps> = ({ view, selected = false }) => {
    const [ Outlined, Filled ] = ICONS[view.CollectionType ?? ''] ?? [ FolderOutlined, Folder ];
    const Icon = selected ? Filled : Outlined;
    return <Icon fontSize='small' />;
};

export default LibraryNavIcon;
