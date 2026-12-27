import { appRouter } from 'components/router/appRouter';

/**
 * Where hls.js finds its worker.
 *
 * Without this it makes a worker from its own source text. Webpack renames variables in that text, so such a worker stops with
 * "e is not defined" as soon as it starts. hls.js then changes to working without a worker while the first pieces are loading,
 * and depending on their order the film never begins.
 */
export const getHlsWorkerPath = () => `${appRouter.baseUrl()}/libraries/hls.worker.js`;
