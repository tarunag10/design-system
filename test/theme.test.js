import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  nextTheme,
  resolveInitialTheme
} from '../src/theme-helpers.js';
import {
  THEME_STORAGE_KEY as RE_EXPORTED_KEY,
  nextTheme as reExportedNextTheme,
  resolveInitialTheme as reExportedResolve
} from '../src/theme.js';

test('theme storage key is stable', () => {
  assert.equal(THEME_STORAGE_KEY, 'open-access-uk:theme');
  assert.equal(RE_EXPORTED_KEY, THEME_STORAGE_KEY);
});

test('resolveInitialTheme honours every stored/prefersDark combination', () => {
  assert.equal(resolveInitialTheme({ stored: 'dark', prefersDark: false }), 'dark');
  assert.equal(resolveInitialTheme({ stored: 'dark', prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ stored: 'light', prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ stored: 'light', prefersDark: true }), 'light');
});

test('resolveInitialTheme falls back to prefersDark without a valid stored theme', () => {
  assert.equal(resolveInitialTheme({ stored: null, prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ stored: null, prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ stored: undefined, prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ stored: '', prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ stored: 'sepia', prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ stored: 'sepia', prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ stored: 'DARK', prefersDark: false }), 'light');
});

test('resolveInitialTheme defaults to light when called without arguments', () => {
  assert.equal(resolveInitialTheme(), 'light');
  assert.equal(resolveInitialTheme({}), 'light');
});

test('nextTheme cycles light -> dark -> light', () => {
  assert.equal(nextTheme('light'), 'dark');
  assert.equal(nextTheme('dark'), 'light');
  assert.equal(nextTheme(nextTheme('light')), 'light');
  assert.equal(nextTheme(nextTheme('dark')), 'dark');
  assert.equal(nextTheme(undefined), 'dark');
});

test('theme.js re-exports the helpers so callers can import from one module', () => {
  assert.equal(reExportedResolve, resolveInitialTheme);
  assert.equal(reExportedNextTheme, nextTheme);
});
