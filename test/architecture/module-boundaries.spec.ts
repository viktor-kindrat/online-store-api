import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const MODULES_ROOT = resolve(import.meta.dirname, '../../src/modules');
const IMPORT_PATTERN = /^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/gm;
const FRAMEWORK_PACKAGES = /^(?:@nestjs\/|typeorm$|express$|ioredis$|@aws-sdk\/)/;
const INNER_LAYERS = ['application', 'domain'] as const;
const OUTER_LAYERS = ['infrastructure', 'presentation'];

interface SourceImport {
  file: string;
  module: string;
  layer: string;
  specifier: string;
  target: string | null;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [path] : [];
  });
}

function importsOf(file: string): SourceImport[] {
  const [module = '', layer = ''] = relative(MODULES_ROOT, file).split(sep);
  return [...readFileSync(file, 'utf8').matchAll(IMPORT_PATTERN)].map((match) => {
    const specifier = match[1] ?? '';
    const target = specifier.startsWith('.')
      ? resolve(dirname(file), specifier)
      : null;
    return { file: relative(MODULES_ROOT, file), module, layer, specifier, target };
  });
}

function locate(target: string): { module: string; area: string } | null {
  const path = relative(MODULES_ROOT, target);
  if (path.startsWith('..')) {
    return null;
  }
  const [module = '', area = ''] = path.split(sep);
  return { module, area };
}

const allImports = sourceFiles(MODULES_ROOT).flatMap(importsOf);

function describeViolations(violations: SourceImport[]): string[] {
  return violations.map(({ file, specifier }) => `${file} -> ${specifier}`);
}

describe('module boundaries', () => {
  it('reaches other modules only through their public API or Nest module class', () => {
    const violations = allImports.filter(({ module, target }) => {
      const location = target ? locate(target) : null;
      if (!location || location.module === module) {
        return false;
      }
      const isPublicApi = location.area === 'public';
      const isNestModule = location.area === `${location.module}.module.js`;
      return !isPublicApi && !isNestModule;
    });

    expect(describeViolations(violations)).toEqual([]);
  });

  it('wires other Nest modules only from the module class', () => {
    const violations = allImports.filter(({ file, module, target }) => {
      const location = target ? locate(target) : null;
      return (
        location !== null &&
        location.module !== module &&
        location.area === `${location.module}.module.js` &&
        !file.endsWith('.module.ts')
      );
    });

    expect(describeViolations(violations)).toEqual([]);
  });

  it('keeps the domain layer free of frameworks and outer layers', () => {
    const violations = allImports.filter(({ layer, specifier, target }) => {
      if (layer !== 'domain') {
        return false;
      }
      if (FRAMEWORK_PACKAGES.test(specifier)) {
        return true;
      }
      const location = target ? locate(target) : null;
      return location !== null && location.area !== 'domain';
    });

    expect(describeViolations(violations)).toEqual([]);
  });

  it('keeps application and domain code independent of infrastructure and presentation', () => {
    const violations = allImports.filter(({ module, layer, target }) => {
      if (!INNER_LAYERS.some((inner) => inner === layer)) {
        return false;
      }
      const location = target ? locate(target) : null;
      return (
        location !== null &&
        location.module === module &&
        OUTER_LAYERS.includes(location.area)
      );
    });

    expect(describeViolations(violations)).toEqual([]);
  });
});
