#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COURSE_CATALOG_PATH = path.join(APP_ROOT, 'frontend', 'public', 'practical-courses.json');
const GENERATED_ROOT = path.join(APP_ROOT, 'frontend', 'public', 'generated-practicals');
const GENERATED_INDEX_PATH = path.join(GENERATED_ROOT, 'index.json');
const GENERATOR_PATH = path.join(APP_ROOT, 'scripts', 'generate-learning-board-practical-chapter.js');

function parseArguments(argv, env = process.env) {
  const resolvedArgv = [...argv];
  const hasOption = (name) => resolvedArgv.some((argument) => (
    argument === name || argument.startsWith(`${name}=`)
  ));
  for (const [option, key] of [
    ['--course', 'npm_config_course'],
    ['--chapter', 'npm_config_chapter'],
    ['--mock-response', 'npm_config_mock_response'],
    ['--model', 'npm_config_model'],
  ]) {
    if (!hasOption(option) && env[key]) resolvedArgv.push(`${option}=${env[key]}`);
  }
  if (!hasOption('--dry-run') && env.npm_config_dry_run === 'true') {
    resolvedArgv.push('--dry-run');
  }

  const options = { passthrough: [] };
  for (let index = 0; index < resolvedArgv.length; index += 1) {
    const argument = resolvedArgv[index];
    const equalsIndex = argument.indexOf('=');
    const option = equalsIndex > 0 ? argument.slice(0, equalsIndex) : argument;
    const inlineValue = equalsIndex > 0 ? argument.slice(equalsIndex + 1) : undefined;
    if (option === '--dry-run' && inlineValue === undefined) {
      options.dryRun = true;
      options.passthrough.push(option);
    } else if (['--course', '--chapter', '--mock-response', '--model'].includes(option)) {
      const value = inlineValue === undefined ? resolvedArgv[index + 1] : inlineValue;
      if (!value || value.startsWith('--')) {
        throw new Error(`Expected a value after ${option}.`);
      }
      options[option.slice(2)] = value;
      if (option === '--mock-response' || option === '--model') {
        options.passthrough.push(option, value);
      }
      if (inlineValue === undefined) index += 1;
    } else {
      throw new Error(`Unknown option "${argument}".`);
    }
  }
  if (!options.course) {
    throw new Error('Choose a course with --course <course-id>.');
  }
  options.chapter ||= '1.1';
  if (!/^\d+\.\d+$/.test(options.chapter)) {
    throw new Error(`Invalid chapter "${options.chapter}". Use the module.chapter format, such as 1.1.`);
  }
  return options;
}

async function loadCourse(courseId) {
  const catalog = JSON.parse(await fs.readFile(COURSE_CATALOG_PATH, 'utf8'));
  if (!Array.isArray(catalog)) {
    throw new Error(`Course catalog must be a JSON array: ${COURSE_CATALOG_PATH}`);
  }
  const course = catalog.find((item) => item && item.id === courseId);
  if (!course || typeof course.syllabusPath !== 'string' || typeof course.title !== 'string') {
    const available = catalog
      .filter((item) => item && typeof item.id === 'string')
      .map((item) => item.id)
      .join(', ');
    throw new Error(`Unknown course "${courseId}". Available course IDs: ${available}`);
  }
  return course;
}

async function updateGeneratedIndex(course, chapter) {
  const [moduleNumber, chapterNumber] = chapter.split('.').map(Number);
  const outputFile = path.join(
    GENERATED_ROOT,
    course.id,
    `m${moduleNumber}-c${chapterNumber}`,
    'practical.json',
  );
  const document = JSON.parse(await fs.readFile(outputFile, 'utf8'));
  const practical = document?.practical;
  if (!practical || typeof practical.title !== 'string') {
    throw new Error(`Generated practical has an unexpected format: ${outputFile}`);
  }

  let index = { practicals: [] };
  try {
    index = JSON.parse(await fs.readFile(GENERATED_INDEX_PATH, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!Array.isArray(index.practicals)) {
    throw new Error(`Generated practical index has an invalid format: ${GENERATED_INDEX_PATH}`);
  }

  const entry = {
    courseId: course.id,
    courseTitle: course.title,
    module: moduleNumber,
    chapter: chapterNumber,
    title: practical.title,
    path: `/generated-practicals/${course.id}/m${moduleNumber}-c${chapterNumber}/practical.json`,
  };
  const practicals = index.practicals.filter((item) => !(
    item.courseId === entry.courseId
    && item.module === entry.module
    && item.chapter === entry.chapter
  ));
  practicals.push(entry);
  practicals.sort((left, right) => (
    left.courseTitle.localeCompare(right.courseTitle)
    || left.module - right.module
    || left.chapter - right.chapter
  ));
  await fs.mkdir(GENERATED_ROOT, { recursive: true });
  await fs.writeFile(GENERATED_INDEX_PATH, `${JSON.stringify({ practicals }, null, 2)}\n`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const course = await loadCourse(options.course);
  const [moduleNumber, chapterNumber] = options.chapter.split('.').map(Number);
  const generatorArguments = [
    GENERATOR_PATH,
    '--course-id',
    course.id,
    '--syllabus',
    course.syllabusPath,
    '--chapter',
    options.chapter,
    '--output',
    path.relative(APP_ROOT, GENERATED_ROOT),
    '--skip-import',
    ...options.passthrough,
  ];
  const result = spawnSync(process.execPath, generatorArguments, {
    cwd: APP_ROOT,
    env: process.env,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    return;
  }
  if (options.dryRun) return;

  await updateGeneratedIndex(course, options.chapter);
  console.log(`Preview index updated for ${course.title}, chapter ${moduleNumber}.${chapterNumber}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Practical generation failed: ${error.message}`);
    process.exitCode = 1;
  });
}

export { parseArguments };
