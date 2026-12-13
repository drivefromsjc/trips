// Webpack plugin: emits manifest.webmanifest so the site is installable.
// Icon and start_url paths are relative to the manifest, so the same file works under any base path.
const NAME = 'WebManifestPlugin';

export class WebManifestPlugin {
  constructor({ base, site }) { this.base = base; this.site = site; }

  apply(compiler) {
    const { webpack } = compiler;
    const { base, site } = this;
    const manifest = {
      name: site.name,
      short_name: site.shortName,
      description: site.description,
      start_url: base,
      scope: base,
      display: 'standalone',
      background_color: site.backgroundColor,
      theme_color: site.themeColor,
      lang: 'en',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    compiler.hooks.thisCompilation.tap(NAME, compilation => {
      compilation.hooks.processAssets.tap({ name: NAME, stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL }, () => {
        compilation.emitAsset('manifest.webmanifest', new webpack.sources.RawSource(JSON.stringify(manifest)));
      });
    });
  }
}
