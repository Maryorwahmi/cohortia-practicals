import { useEffect, useMemo, useState } from 'react';
import type { LearningBoardPractical } from '../services/learningBoardsApi';
import PracticalTestExperience from '../components/dashboard/practical-test-experience/App';
import { PRACTICAL_MANIFESTS } from '../components/dashboard/practical-test-experience/data/practicalsData';

type ExperienceType =
  | 'terminal_coding_lab'
  | 'scenario_simulator'
  | 'research_evidence_lab'
  | 'cloud_console_lab';

interface PracticalCourseSource {
  id: string;
  title: string;
  subjectArea: string;
  experienceType: ExperienceType;
  syllabusPath: string;
  defaultChapter: string;
}

interface GeneratedPracticalEntry {
  courseId: string;
  courseTitle: string;
  module: number;
  chapter: number;
  title: string;
  path: string;
}

interface GeneratedPracticalIndex {
  practicals: GeneratedPracticalEntry[];
}

const EXPERIENCE_TYPES = new Set<string>([
  'terminal_coding_lab',
  'scenario_simulator',
  'research_evidence_lab',
  'cloud_console_lab',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isExperienceType(value: unknown): value is ExperienceType {
  return typeof value === 'string' && EXPERIENCE_TYPES.has(value);
}

function parseCourseSources(value: unknown): PracticalCourseSource[] {
  if (!Array.isArray(value)) {
    throw new Error('The practical course catalog must be a JSON array.');
  }
  return value.map((item, index) => {
    if (
      !isRecord(item)
      || typeof item.id !== 'string'
      || typeof item.title !== 'string'
      || typeof item.subjectArea !== 'string'
      || !isExperienceType(item.experienceType)
      || typeof item.syllabusPath !== 'string'
      || typeof item.defaultChapter !== 'string'
    ) {
      throw new Error(`Practical course catalog entry ${index + 1} is invalid.`);
    }
    return {
      id: item.id,
      title: item.title,
      subjectArea: item.subjectArea,
      experienceType: item.experienceType,
      syllabusPath: item.syllabusPath,
      defaultChapter: item.defaultChapter,
    };
  });
}

function parseGeneratedIndex(value: unknown): GeneratedPracticalIndex {
  if (!isRecord(value) || !Array.isArray(value.practicals)) {
    throw new Error('The generated practical index has an invalid shape.');
  }
  const practicals = value.practicals.map((item, index) => {
    if (
      !isRecord(item)
      || typeof item.courseId !== 'string'
      || typeof item.courseTitle !== 'string'
      || typeof item.module !== 'number'
      || typeof item.chapter !== 'number'
      || typeof item.title !== 'string'
      || typeof item.path !== 'string'
    ) {
      throw new Error(`Generated practical index entry ${index + 1} is invalid.`);
    }
    return {
      courseId: item.courseId,
      courseTitle: item.courseTitle,
      module: item.module,
      chapter: item.chapter,
      title: item.title,
      path: item.path,
    };
  });
  return { practicals };
}

function isLearningBoardPractical(value: unknown): value is LearningBoardPractical {
  return isRecord(value)
    && typeof value.title === 'string'
    && typeof value.mode === 'string'
    && typeof value.completionRule === 'string'
    && Array.isArray(value.files)
    && Array.isArray(value.tasks);
}

function experienceLabel(experienceType: ExperienceType): string {
  const labels: Record<ExperienceType, string> = {
    terminal_coding_lab: 'Terminal coding',
    scenario_simulator: 'Scenario and design',
    research_evidence_lab: 'Research and analysis',
    cloud_console_lab: 'Cloud console',
  };
  return labels[experienceType];
}

function generatedSelectionId(entry: GeneratedPracticalEntry): string {
  return `generated:${entry.courseId}:${entry.module}.${entry.chapter}`;
}

export default function StandalonePracticalApp() {
  const bundledPracticals = useMemo(() => PRACTICAL_MANIFESTS, []);
  const [courseSources, setCourseSources] = useState<PracticalCourseSource[]>([]);
  const [generatedPracticals, setGeneratedPracticals] = useState<GeneratedPracticalEntry[]>([]);
  const [selectedPractical, setSelectedPractical] = useState(
    `bundled:${bundledPracticals[0]?.id || ''}`,
  );
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [chapter, setChapter] = useState('1.1');
  const [loadedPractical, setLoadedPractical] = useState<LearningBoardPractical | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [practicalError, setPracticalError] = useState<string | null>(null);
  const [loadingPractical, setLoadingPractical] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [refreshIndex, setRefreshIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadCatalogs() {
      try {
        const [coursesResponse, generatedResponse] = await Promise.all([
          fetch('/practical-courses.json', { cache: 'no-store' }),
          fetch('/generated-practicals/index.json', { cache: 'no-store' }),
        ]);
        if (!coursesResponse.ok) {
          throw new Error(`Could not load the course catalog (${coursesResponse.status}).`);
        }
        if (!generatedResponse.ok) {
          throw new Error(`Could not load the generated practical index (${generatedResponse.status}).`);
        }
        const [coursesJson, generatedJson] = await Promise.all([
          coursesResponse.json() as Promise<unknown>,
          generatedResponse.json() as Promise<unknown>,
        ]);
        const courses = parseCourseSources(coursesJson);
        const generated = parseGeneratedIndex(generatedJson);
        if (!cancelled) {
          setCourseSources(courses);
          setGeneratedPracticals(generated.practicals);
          setSelectedCourseId((current) => current || courses[0]?.id || '');
          setChapter((current) => current || courses[0]?.defaultChapter || '1.1');
          setCatalogError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setCatalogError(error instanceof Error ? error.message : 'Could not load the practical catalogs.');
        }
      }
    }
    void loadCatalogs();
    return () => {
      cancelled = true;
    };
  }, [refreshIndex]);

  const selectedCourse = courseSources.find((course) => course.id === selectedCourseId);
  useEffect(() => {
    if (selectedCourse) setChapter(selectedCourse.defaultChapter);
  }, [selectedCourse]);

  const selectedGenerated = generatedPracticals.find(
    (entry) => generatedSelectionId(entry) === selectedPractical,
  );
  const generatedPracticalPath = selectedGenerated?.path;
  const generatedToLoad = selectedGenerated;
  const selectedBundled = selectedPractical.startsWith('bundled:')
    ? bundledPracticals.find((manifest) => `bundled:${manifest.id}` === selectedPractical)
    : undefined;

  useEffect(() => {
    if (!generatedPracticalPath) {
      setLoadedPractical(null);
      setPracticalError(null);
      setLoadingPractical(false);
      return;
    }
    let cancelled = false;
    async function loadPractical() {
      setLoadingPractical(true);
      setPracticalError(null);
      try {
        const response = await fetch(generatedPracticalPath, { cache: 'no-store' });
        if (!response.ok) {
          throw new Error(`Could not load the practical JSON (${response.status}).`);
        }
        const document = await response.json() as unknown;
        const manifest = isRecord(document) && 'practical' in document ? document.practical : document;
        if (!isLearningBoardPractical(manifest)) {
          throw new Error('The generated file does not contain a valid practical manifest.');
        }
        if (!cancelled) setLoadedPractical(manifest);
      } catch (error) {
        if (!cancelled) {
          setPracticalError(error instanceof Error ? error.message : 'Could not load the generated practical.');
          setLoadedPractical(null);
        }
      } finally {
        if (!cancelled) setLoadingPractical(false);
      }
    }
    void loadPractical();
    return () => {
      cancelled = true;
    };
  }, [generatedPracticalPath]);

  const chapterIsValid = /^\d+\.\d+$/.test(chapter);
  const generationCommand = selectedCourse && chapterIsValid
    ? `npm run practical:generate -- --course ${selectedCourse.id} --chapter ${chapter}`
    : '';

  async function copyGenerationCommand() {
    if (!generationCommand) return;
    try {
      await navigator.clipboard.writeText(generationCommand);
      setCopyStatus('Command copied.');
    } catch {
      setCopyStatus('Clipboard unavailable; select and copy the command above.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-4 py-4 sm:px-6">
        <div className="mx-auto grid max-w-[1800px] gap-4 xl:grid-cols-[minmax(260px,1fr)_minmax(360px,1.3fr)]">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">Standalone preview</p>
            <h1 className="text-2xl font-bold tracking-tight">Practical Learning Board</h1>
            <label className="grid gap-1 text-sm font-medium text-slate-300">
              Preview practical
              <select
                aria-label="Preview practical"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                value={selectedPractical}
                onChange={(event) => setSelectedPractical(event.target.value)}
              >
                <optgroup label="Bundled preview examples">
                  {bundledPracticals.map((manifest) => (
                    <option key={manifest.id} value={`bundled:${manifest.id}`}>
                      {manifest.courseName} — {manifest.title}
                    </option>
                  ))}
                </optgroup>
                {generatedPracticals.length > 0 && (
                  <optgroup label="Generated practicals">
                    {generatedPracticals.map((entry) => (
                      <option key={generatedSelectionId(entry)} value={generatedSelectionId(entry)}>
                        {entry.courseTitle} — {entry.title} ({entry.module}.{entry.chapter})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            <button
              type="button"
              className="text-xs font-semibold text-indigo-300 underline decoration-indigo-500 underline-offset-4 hover:text-indigo-200"
              onClick={() => setRefreshIndex((value) => value + 1)}
            >
              Refresh generated practicals
            </button>
          </div>

          <section aria-label="Generate a practical" className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-white">Generate from a course source</h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Choose a syllabus and chapter. The command keeps API credentials local and skips database import.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_100px]">
              <label className="grid gap-1 text-xs font-medium text-slate-300">
                Course source
                <select
                  aria-label="Course source"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  value={selectedCourseId}
                  onChange={(event) => setSelectedCourseId(event.target.value)}
                  disabled={!courseSources.length}
                >
                  {courseSources.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title} · {course.subjectArea}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-300">
                Chapter
                <input
                  aria-label="Chapter"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  value={chapter}
                  onChange={(event) => setChapter(event.target.value)}
                  pattern="\d+\.\d+"
                  placeholder="1.1"
                />
              </label>
            </div>
            {selectedCourse && (
              <p className="mt-2 text-xs text-slate-400">
                Suggested experience: {experienceLabel(selectedCourse.experienceType)}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded bg-slate-950 px-3 py-2 text-xs text-emerald-200">
                {generationCommand || 'Enter a chapter like 1.1'}
              </code>
              <button
                type="button"
                className="rounded-lg bg-indigo-500 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!generationCommand}
                onClick={() => void copyGenerationCommand()}
              >
                Copy command
              </button>
            </div>
            {copyStatus && <p className="mt-2 text-xs text-slate-400" role="status">{copyStatus}</p>}
          </section>
        </div>
        {catalogError && (
          <p className="mx-auto mt-3 max-w-[1800px] text-sm text-rose-300" role="alert">
            {catalogError}
          </p>
        )}
      </header>

      <main className="mx-auto max-w-[1800px]">
        {loadingPractical && <p className="px-6 py-5 text-sm text-slate-300">Loading generated practical…</p>}
        {practicalError && <p className="px-6 py-5 text-sm text-rose-300" role="alert">{practicalError}</p>}
        {!loadingPractical && !practicalError && selectedGenerated && !loadedPractical && (
          <p className="px-6 py-5 text-sm text-slate-300">The generated practical is not available yet. Generate it, then refresh this list.</p>
        )}
        {!loadingPractical && !practicalError && selectedGenerated && loadedPractical && (
          <PracticalTestExperience
            key={selectedPractical}
            practical={loadedPractical}
            courseId={selectedGenerated.courseId}
            courseTitle={selectedGenerated.courseTitle}
            previewOnly
          />
        )}
        {!selectedGenerated && selectedBundled && (
          <PracticalTestExperience
            key={selectedPractical}
            selectedManifestId={selectedBundled.id}
          />
        )}
      </main>
    </div>
  );
}
