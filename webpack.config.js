// Webpack 5 build for the trip guides (React + PWA).
//   npm run dev      → webpack serve (http://localhost:5173)
//   npm run build    → production bundle in dist/   (BASE_PATH=/repo/ for a GitHub Pages project site)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import MiniCssExtractPlugin from 'mini-css-extract-plugin';
import workbox from 'workbox-webpack-plugin';
import { SITE } from './src/config/site.js';
import { TripsCataloguePlugin } from './tools/webpack-trips-plugin.mjs';
import { WebManifestPlugin } from './tools/web-manifest-plugin.mjs';

const { GenerateSW } = workbox;
const root = path.dirname(fileURLToPath(import.meta.url));
const DAY = 24 * 60 * 60;

/** "repo" | "/repo" | "/repo/" → "/repo/";  "" | "/" → "/". */
function normalizeBase(b = '/') {
  const s = '/' + String(b).trim().replace(/^\/+|\/+$/g, '');
  return s === '/' ? '/' : s + '/';
}

export default (_env, argv) => {
  const production = argv.mode === 'production';
  const base = normalizeBase(process.env.BASE_PATH);
  const assetName = production ? 'assets/[name].[contenthash:8]' : 'assets/[name]';

  // The HTML shell is emitted twice: index.html, and 404.html for GitHub Pages (which has no SPA rewrites,
  // so unknown paths such as /trips/<id> are served the app shell and the router takes over).
  const page = filename => new HtmlWebpackPlugin({
    filename,
    template: path.join(root, 'index.html'),
    inject: 'head',
    scriptLoading: 'defer',
    templateParameters: { base, site: SITE },
  });

  return {
    mode: production ? 'production' : 'development',
    context: root,
    entry: { main: './src/main.jsx' },
    output: {
      path: path.join(root, 'dist'),
      publicPath: base,
      filename: assetName + '.js',
      chunkFilename: assetName + '.js',
      assetModuleFilename: assetName + '[ext]',
      clean: true,
    },
    devtool: production ? false : 'eval-cheap-module-source-map',
    resolve: { extensions: ['.jsx', '.js', '.mjs', '.json'] },

    module: {
      rules: [
        {
          test: /\.jsx?$/,
          include: path.join(root, 'src'),
          loader: 'babel-loader',
          options: {
            cacheDirectory: true,
            presets: [
              ['@babel/preset-env', { targets: 'defaults and supports es6-module', modules: false }],
              ['@babel/preset-react', { runtime: 'automatic' }],
            ],
          },
        },
        { test: /\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
        { test: /\.(woff2?|png|svg|jpe?g|webp)$/, type: 'asset/resource' },
        // `import url from 'x.mjs?url'` → emit the file untouched and give back its URL (used for MapLibre's worker).
        { resourceQuery: /url/, type: 'asset/resource' },
      ],
    },

    plugins: [
      new webpack.DefinePlugin({ 'process.env.BASE_URL': JSON.stringify(base) }),
      new MiniCssExtractPlugin({ filename: assetName + '.css', chunkFilename: assetName + '.css' }),
      page('index.html'),
      page('404.html'),
      // public/ → dist/  (trip YAML, icons, favicon, .nojekyll)
      new CopyWebpackPlugin({ patterns: [{ from: 'public', to: '.', globOptions: { dot: true } }] }),
      new TripsCataloguePlugin(),
      new WebManifestPlugin({ base, site: SITE }),

      production && new GenerateSW({
        swDest: 'sw.js',
        skipWaiting: false,          // the page asks the user, then sends SKIP_WAITING (see src/pwa/useServiceWorker.js)
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: base + 'index.html',
        navigateFallbackDenylist: [/\.(?:ya?ml|json)$/],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // lazy MapLibre chunk + worker are ~1 MB / 0.5 MB
        // App shell is precached. Trip data and third-party content are cached at runtime (below).
        exclude: [/\.map$/, /^manifest.*\.js$/, /\.LICENSE\.txt$/, /(^|\/)404\.html$/, /(^|\/)\.[^/]+$/, /\.ya?ml$/, /trips\/index\.json$/, /\.woff$/],
        runtimeCaching: [
          {
            // Trip YAML + catalogue: network first so edits show up, cache when offline.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/trips\/[^/]+\.(?:yaml|json)$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'trip-data', networkTimeoutSeconds: 5, expiration: { maxEntries: 200 } },
          },
          {
            urlPattern: ({ url }) => /(^|\.)open-meteo\.com$/.test(url.hostname),
            handler: 'NetworkFirst',
            options: { cacheName: 'weather', networkTimeoutSeconds: 8, expiration: { maxEntries: 400, maxAgeSeconds: 2 * DAY } },
          },
          {
            // Map tiles, glyphs and sprites rarely change.
            urlPattern: ({ url }) => url.hostname === 'tiles.openfreemap.org' && /\.(?:pbf|png|webp|jpg)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'map-tiles', expiration: { maxEntries: 3000, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // Map style / TileJSON can point at new tile versions: refresh in the background.
            urlPattern: ({ url }) => url.hostname === 'tiles.openfreemap.org',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'map-style', expiration: { maxEntries: 50, maxAgeSeconds: 30 * DAY } },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'commons.wikimedia.org' && url.pathname.endsWith('/api.php'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'photo-search', expiration: { maxEntries: 300, maxAgeSeconds: 30 * DAY } },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'images', expiration: { maxEntries: 400, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      }),
    ].filter(Boolean),

    optimization: {
      splitChunks: {
        cacheGroups: {
          // MapLibre (~1 MB) only loads on trip pages; keep it in its own, well-named async chunk.
          maplibre: { test: /[\\/]node_modules[\\/]maplibre-gl[\\/]/, name: 'maplibre', chunks: 'async', enforce: true },
        },
      },
    },
    // MapLibre contains an optional `import(<variable>)` for loading extra worker scripts; we never use that path.
    ignoreWarnings: [{ module: /maplibre-gl[\\/]dist[\\/]maplibre-gl\.mjs/, message: /Critical dependency/ }],
    performance: { maxAssetSize: 1_500_000, maxEntrypointSize: 1_500_000 },
    stats: 'errors-warnings',

    devServer: {
      port: 5173,
      hot: true,
      open: false,
      static: false,                                   // everything (incl. public/) is served from the compiler
      devMiddleware: { publicPath: base },
      historyApiFallback: { index: base + 'index.html' }, // /trips/<id> → app shell (requests with a file extension still 404)
      client: { overlay: { errors: true, warnings: false } },
    },
  };
};
