/** The kinds of library a Crabaret server knows, with the words that name them */
const KINDS = {
    movies: { name: 'Movies' },
    tvshows: { name: 'Shows' },
    homevideos: { name: 'KindHomeVideos' },
    musicvideos: { name: 'KindMusicVideos' },
    mixed: { name: 'KindMixed' }
};

export type LibraryKind = keyof typeof KINDS;

export const LIBRARY_KINDS = Object.keys(KINDS) as LibraryKind[];

const isKnownKind = (kind: string): kind is LibraryKind => Object.prototype.hasOwnProperty.call(KINDS, kind);

/** What a kind is called. A kind this app does not know, from a newer server, is shown as the server writes it. */
export const getKindName = (kind: string, translate: (key: string) => string) => (
    isKnownKind(kind) ? translate(KINDS[kind].name) : kind
);
