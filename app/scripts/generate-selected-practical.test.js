import assert from 'node:assert/strict';
import test from 'node:test';
import { parseArguments } from './generate-selected-practical.js';

test('requires a selected course source', () => {
  assert.throws(() => parseArguments([]), /Choose a course with --course/);
});

test('defaults the chapter and validates the module.chapter format', () => {
  assert.deepEqual(parseArguments(['--course', 'react-frontend']), {
    passthrough: [],
    course: 'react-frontend',
    chapter: '1.1',
  });
  assert.throws(
    () => parseArguments(['--course', 'react-frontend', '--chapter', 'one']),
    /Invalid chapter "one"/,
  );
});

test('forwards dry-run, mock response, and model options to the generator', () => {
  assert.deepEqual(
    parseArguments([
      '--course', 'react-frontend',
      '--chapter', '2.3',
      '--dry-run',
      '--mock-response', 'fixtures/mock.json',
      '--model', 'test-model',
    ]),
    {
      course: 'react-frontend',
      chapter: '2.3',
      dryRun: true,
      'mock-response': 'fixtures/mock.json',
      model: 'test-model',
      passthrough: ['--dry-run', '--mock-response', 'fixtures/mock.json', '--model', 'test-model'],
    },
  );
});

test('accepts npm-friendly inline option values', () => {
  assert.deepEqual(
    parseArguments(['--course=react-frontend', '--chapter=2.3', '--dry-run']),
    {
      course: 'react-frontend',
      chapter: '2.3',
      dryRun: true,
      passthrough: ['--dry-run'],
    },
  );
});

test('reads options npm exposes as config environment variables', () => {
  assert.deepEqual(
    parseArguments([], {
      npm_config_course: 'react-frontend',
      npm_config_chapter: '2.3',
      npm_config_dry_run: 'true',
    }),
    {
      course: 'react-frontend',
      chapter: '2.3',
      dryRun: true,
      passthrough: ['--dry-run'],
    },
  );
});

test('rejects unknown options and options without values', () => {
  assert.throws(
    () => parseArguments(['--course', 'react-frontend', '--unexpected']),
    /Unknown option "--unexpected"/,
  );
  assert.throws(
    () => parseArguments(['--course']),
    /Expected a value after --course/,
  );
});
