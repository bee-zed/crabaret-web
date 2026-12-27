/** The sizes the server can convert a film to while it is watched. `bits`: asks for this size. `real`: about what is sent. */
export const SMALLER_VERSIONS = [
    { name: '720p', width: 1280, height: 720, bits: 4000000, real: '2.5 Mbps' },
    { name: '480p', width: 854, height: 480, bits: 2000000, real: '1.2 Mbps' },
    { name: '360p', width: 640, height: 360, bits: 1000000, real: '0.6 Mbps' }
];

let chosen = 0;

/** What the viewer chose, in bits per second. 0: the film as it is. Kept for the next film until the page is loaded again. */
export const getSmallerVersion = () => chosen;
export const setSmallerVersion = (bits: number) => {
    chosen = bits;
};
