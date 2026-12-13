// Build-time constants injected by webpack's DefinePlugin (see webpack.config.js).
// This is the only place that touches `process.env`, so the bundler stays swappable.

/** Deploy base path: "/" or "/<repo>/" (always with leading and trailing slash). */
export const BASE_URL = process.env.BASE_URL;

/** True in the production build; the service worker is only registered there. */
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
