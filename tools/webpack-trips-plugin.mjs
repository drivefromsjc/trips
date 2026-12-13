// Webpack plugin: validates public/trips/*.yaml and emits trips/index.json (the landing-page catalogue).
//  - production: an invalid trip file is a build ERROR, so a broken YAML never reaches GitHub Pages.
//  - development: reported as a warning in the overlay, and the file is skipped.
// The directory is registered as a watch dependency, so adding/editing a YAML rebuilds and reloads the page.
import path from 'node:path';
import { buildTripIndex, TRIPS_DIR } from './trips-catalogue.mjs';

const NAME = 'TripsCataloguePlugin';

export class TripsCataloguePlugin {
  apply(compiler) {
    const { webpack } = compiler;
    const strict = compiler.options.mode === 'production';

    compiler.hooks.thisCompilation.tap(NAME, compilation => {
      compilation.contextDependencies.add(path.join(compiler.context, TRIPS_DIR));
      compilation.hooks.processAssets.tapPromise({ name: NAME, stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL }, async () => {
        const { index, problems } = await buildTripIndex(compiler.context);
        if (problems.length) {
          const err = new webpack.WebpackError('Invalid trip files:\n  ' + problems.join('\n  '));
          err.name = 'InvalidTripFiles';
          (strict ? compilation.errors : compilation.warnings).push(err);
        }
        compilation.emitAsset('trips/index.json', new webpack.sources.RawSource(JSON.stringify(index, null, 2)));
      });
    });
  }
}
