# Cohortia Practicals

This repository is a small, standalone workspace for generating and previewing practical learning-board experiences. The default page is the practical UI; it does not start the Cohortia dashboard or backend.

## Run the practical page

From the repository root:

```powershell
npm install
npm run dev
```

Vite opens the practical page at `http://localhost:5173`. Use **Preview practical** to choose a bundled practical or one generated in this workspace. The practical workspace and editor state run locally in the browser. Backend-backed grading and HortBot chat are not connected in standalone preview mode.

## Generate a practical

Ten syllabus sources from different subject areas are included under `app/docs/computer-science`. Each contains hands-on chapter activities that the generator uses as its source. The course selector on the page shows the matching CLI command.

1. Copy `app/.env.example` to `app/.env` and add a Gemini API key. Keep `.env` local; it is ignored by Git.
2. From the repository root, run a command such as:

   ```powershell
   npm run practical:generate -- --course=react-frontend --chapter=1.1
   ```

Available course IDs are listed in `app/frontend/public/practical-courses.json`. Choose any listed course and a chapter present in its syllabus, such as `1.1`.

Generation writes the practical JSON into `app/frontend/public/generated-practicals` and updates its index. The generator uses `--skip-import`, so it does not connect to or publish into a production database. Refresh the preview list in the page to view the result.

For a source-only check that does not call an AI provider, append `--dry-run`:

```powershell
npm run practical:generate -- --course=react-frontend --chapter=1.1 --dry-run
```
