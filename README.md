# KaGuro AI — AI Learning Assistant for Filipino Teachers

Generate MATATAG-aligned lesson plans (ILAW format), quizzes and assessments (with a separate answer key and TOS), and PowerPoint slides from a single learning competency — with localized examples in English, Filipino, or Waray.

Built with Next.js, the Google Gemini API, and Supabase.

## Quick start

1. Install Node.js 22 LTS or newer, and Visual Studio Code.
2. Open this folder in VS Code, then open the terminal (**Terminal → New Terminal**).
3. Install the packages:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env.local` and fill in your Gemini API key and Supabase keys.
5. In Supabase, open **SQL Editor**, paste everything in `supabase/schema.sql`, and click **Run**.
6. Start the app:
   ```bash
   npm run dev
   ```
7. Open http://localhost:3000, create an account, then approve it in Supabase:
   **Table Editor → profiles → plan → change `pending` to `beta`**.

## Project map

| Folder / file | What it does |
|---|---|
| `app/page.js` | Landing page |
| `app/login/page.js` | Log in and create account |
| `app/dashboard/` | Teacher dashboard, generator, and library |
| `app/api/generate/route.js` | Server route that checks limits and calls Gemini |
| `components/` | Generator form, editors, logo |
| `lib/prompts.js` | Everything the app tells Gemini |
| `lib/schemas.js` | The JSON structure Gemini must follow |
| `lib/plans.js` | Monthly generation limits per plan |
| `lib/exportWord.js` | Test paper, answer key + TOS, and lesson plan (.docx) |
| `lib/exportPptx.js` | PowerPoint export |
| `supabase/schema.sql` | Database tables and security rules |

## Safety notes

- Keep `GEMINI_API_KEY` secret. It is used only on the server (`lib/gemini.js`).
- On the Gemini free tier, prompts may be used by Google to improve its products. Never type learners' names or personal information.
- Teachers must review every generated item before classroom use (DepEd Order No. 003, s. 2026).
