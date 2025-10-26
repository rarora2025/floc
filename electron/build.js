import { build } from 'vite';
import { spawn } from 'child_process';
import esbuild from 'esbuild';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function buildElectron() {
  console.log('Building Electron main and preload scripts...');

  await esbuild.build({
    entryPoints: [
      path.join(__dirname, 'main.ts'),
      path.join(__dirname, 'preload.ts')
    ],
    bundle: true,
    platform: 'node',
    target: 'node18',
    external: ['electron'],
    outdir: path.join(__dirname, '../dist-electron'),
    format: 'esm',
    outExtension: { '.js': '.js' },
  });

  console.log('Electron build complete!');
}

buildElectron().catch(console.error);
