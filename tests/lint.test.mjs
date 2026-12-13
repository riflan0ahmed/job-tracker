// @vitest-environment node
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const oxlint = join(root, 'node_modules', '.bin', 'oxlint');
// Use the arguments of `npm run lint`, so the tests notice if they change.
const [command, ...lintArgs] = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8'),
).scripts.lint.split(/\s+/);
if (command !== 'oxlint') throw new Error(`Unexpected lint script: ${command}`);
// The config imports packages, so the folder must be inside the project for
// them to resolve. oxlint skips node_modules and git-ignored paths, so the
// folder can't go in either; `finally` removes it.
const scratchBase = root;

/** Lints one file with the project's config, as `npm run lint` does. */
function lint(file, code) {
  const dir = mkdtempSync(join(scratchBase, '.lint-test-'));
  try {
    copyFileSync(join(root, 'oxlint.config.ts'), join(dir, 'oxlint.config.ts'));
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), code);
    const result = spawnSync(oxlint, lintArgs, {
      cwd: dir,
      encoding: 'utf8',
    });
    if (result.error) throw result.error;
    return { status: result.status, output: result.stdout + result.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('lint rules', () => {
  test.each([
    [
      'destructured props in the parameter list',
      'src/C.tsx',
      'export function C({ name }: { name: string }) { return <p>{name}</p>; }\n',
      'solid(no-destructure)',
    ],
    [
      'destructured props in the body',
      'src/C.tsx',
      'export function C(props: { name: string }) { const { name } = props; return <p>{name}</p>; }\n',
      'solid(reactivity)',
    ],
    [
      'an early prop read',
      'src/C.tsx',
      'export function C(props: { name: string }) { const name = props.name; return <p>{name}</p>; }\n',
      'solid(reactivity)',
    ],
    [
      'localStorage outside the storage module',
      'src/components/C.ts',
      "export const saved = localStorage.getItem('k');\n",
      'no-restricted-globals',
    ],
    [
      'window.localStorage outside the storage module',
      'src/components/C.ts',
      "export const saved = window.localStorage.getItem('k');\n",
      'no-restricted-properties',
    ],
  ])('rejects %s', (_, file, code, rule) => {
    const { status, output } = lint(file, code);
    expect(status, output).not.toBe(0);
    expect(output).toContain(rule);
  });

  test.each([
    [
      'a component that reads props in JSX',
      'src/C.tsx',
      'export function C(props: { name: string }) { return <p>{props.name}</p>; }\n',
    ],
    [
      'localStorage in the storage module',
      'src/data/applications.ts',
      "export const saved = localStorage.getItem('k');\n",
    ],
  ])('allows %s', (_, file, code) => {
    const { status, output } = lint(file, code);
    expect(status, output).toBe(0);
  });
});
