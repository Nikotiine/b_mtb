import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

interface PackageJson {
  version?: string;
}

const currentDir = dirname(fileURLToPath(import.meta.url));

function resolveAppVersion(): string {
  const candidates = [
    resolve(currentDir, '../../package.json'),
    resolve(currentDir, '../../../package.json'),
    resolve(process.cwd(), 'package.json'),
  ];

  for (const pkgPath of candidates) {
    try {
      const raw = readFileSync(pkgPath, 'utf-8');
      const parsed = JSON.parse(raw) as PackageJson;
      if (parsed.version) {
        return parsed.version;
      }
    } catch {
      // On essaie le chemin suivant
    }
  }

  return '0.0.0';
}

export const APP_VERSION = resolveAppVersion();
