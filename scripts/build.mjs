import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
const base = { bundle: true, minify: true, sourcemap: true, target: 'es2022' };
await Promise.all([
  build({ ...base, entryPoints: { neonengine: 'src/index.ts', integration: 'src/integration.ts', sensors: 'src/sensors.ts' }, outdir: 'dist', format: 'esm' }),
  build({ ...base, entryPoints: ['src/index.ts'], outfile: 'dist/neonengine.global.js', format: 'iife', globalName: 'NeonEngine' }),
]);
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc','--noEmit','false','--emitDeclarationOnly','--declaration','--declarationMap','--rootDir','src','--outDir','dist/types','--project','tsconfig.build.json'], { stdio: 'inherit' });
