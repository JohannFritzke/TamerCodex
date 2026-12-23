// Downloads MVGLTools (SydMontague/MVGLTools) into tools/mvgltools.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { config, paths } from './config.mjs';

const exe = join(paths.tools, 'MVGLToolsCLI.exe');
if (existsSync(exe) && !process.argv.includes('--force')) {
  console.log(`MVGLTools already installed at ${paths.tools}`);
  process.exit(0);
}

const v = config.mvglToolsVersion;
const url = `https://github.com/SydMontague/MVGLTools/releases/download/${v}/MVGLTools-${v}-win64.zip`;
console.log(`Downloading ${url}`);
const res = await fetch(url);
if (!res.ok) throw new Error(`Download failed: ${res.status}`);

rmSync(paths.tools, { recursive: true, force: true });
mkdirSync(paths.tools, { recursive: true });
const zip = join(paths.tools, 'mvgltools.zip');
writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
execFileSync('tar', ['-xf', zip, '-C', paths.tools]);
rmSync(zip);

// The zip has a top-level folder; flatten it.
const [inner] = readdirSync(paths.tools);
if (inner && !existsSync(exe)) {
  for (const f of readdirSync(join(paths.tools, inner))) renameSync(join(paths.tools, inner, f), join(paths.tools, f));
  rmSync(join(paths.tools, inner), { recursive: true });
}
console.log(`Installed MVGLTools ${v} at ${paths.tools}`);
