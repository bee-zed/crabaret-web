/** The kinds of library a Crabaret server knows, with the words that name them */
const KINDS = {
    movies: { name: 'Movies', help: 'KindMoviesHelp' },
    tvshows: { name: 'Shows', help: 'KindShowsHelp' },
    homevideos: { name: 'KindHomeVideos', help: 'KindHomeVideosHelp' },
    musicvideos: { name: 'KindMusicVideos', help: 'KindMusicVideosHelp' },
    mixed: { name: 'KindMixed', help: 'KindMixedHelp' }
};

export type LibraryKind = keyof typeof KINDS;

export const LIBRARY_KINDS = Object.keys(KINDS) as LibraryKind[];

const isKnownKind = (kind: string): kind is LibraryKind => Object.prototype.hasOwnProperty.call(KINDS, kind);

/** What a kind is called. A kind this app does not know, from a newer server, is shown as the server writes it. */
export const getKindName = (kind: string, translate: (key: string) => string) => (
    isKnownKind(kind) ? translate(KINDS[kind].name) : kind
);

/** The line under the choice of kind, saying what the kind does */
export const getKindHelpKey = (kind: LibraryKind) => KINDS[kind].help;

/** What is sent to the server for a new library */
export const newLibrary = (name: string, kind: LibraryKind, path: string) => ({ name: name.trim(), kind, path });
