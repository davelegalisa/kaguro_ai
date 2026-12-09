# KaGuro AI — AI Learning Assistant for Filipino Teachers

Generate MATATAG-aligned lesson plans (ILAW format), quizzes and assessments (with a separate answer key and TOS), PowerPoint slides, and unpacked learning competencies — with localized examples in English or Filipino.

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
7. Open http://localhost:3000 and create an account. New accounts get the free plan (100 generations a month; set in `lib/plans.js`) automatically.

## Choosing the AI (Gemini, Groq, OpenRouter, or Z.ai)

Teachers pick the AI on the Generate form. The form only offers the AIs whose API key is set:

- `GEMINI_API_KEY` turns on Google Gemini.
- `GROQ_API_KEY` turns on Groq (GPT-OSS 120B by default; change with `GROQ_MODEL`). Free key at console.groq.com.
- `OPENROUTER_API_KEY` turns on OpenRouter, one key for hundreds of models. The default model is Google's Gemma 4 26B, free (`google/gemma-4-26b-a4b-it:free`; change with `OPENROUTER_MODEL`, and pick a model that supports structured outputs). Free key at openrouter.ai → Keys.
- `ZAI_API_KEY` turns on Z.ai, maker of the GLM models. The default model, GLM-4.7-Flash, is free (change with `ZAI_MODEL`; GLM-4.5-Flash is free too). Key at z.ai → API Keys. The free models answer one request at a time, so when two teachers generate at the same moment one of them is asked to try again.

When two or more are set, teachers see an "AI to use" choice. `AI_PROVIDER` (`gemini`, `groq`, `openrouter`, or `zai`) sets which one is selected first. Lesson plans record which AI wrote them in the Declaration of AI Use.

Groq's free plan allows only about 8,000 tokens per minute, so KaGuro caps Groq answers at 5,000 tokens (`GROQ_MAX_TOKENS`). Long tests may not fit; teachers are told to choose another AI for those. OpenRouter and Z.ai answers are capped at 16,000 tokens (`OPENROUTER_MAX_TOKENS`, `ZAI_MAX_TOKENS`), enough for a 50-item test. Neither free model can be forced into KaGuro's exact format, so KaGuro writes the format into the instructions and repairs each answer to fit (`lib/plainJson.js`).

OpenRouter's free models allow 20 requests a minute and 50 a day for the whole app. Buying $10 of OpenRouter credit once raises that to 1,000 a day; free models still cost nothing. The daily count resets at 8:00 AM Philippine time.

### When an AI's limit runs out

When Gemini, Groq, OpenRouter, or Z.ai says its free limit is used up, KaGuro greys that AI out on the Generate form for every teacher, shows when it will be back (Philippine time), and switches them to another AI. It comes back by itself when the limit resets. Short per-minute limits (under a minute) are not recorded.

To turn this on, paste `supabase/ai-limits.sql` into the Supabase SQL Editor and run it. It shows a value named `AI_LIMITS_SECRET`; add that to `.env.local` and to Vercel (tick Sensitive). Without it, the app still works and teachers still get the "limit used up" message; the button just doesn't grey out.

## Worksheets

The **Worksheets** page has a folder for every grade (Kindergarten to Grade 12). Each grade has its DepEd subjects, and each subject has First, Second, and Third Term folders. Every logged-in teacher can open and download worksheets; only admins can upload, rename, or delete them.

To turn it on, open `supabase/worksheets.sql`, replace `PUT-YOUR-LOGIN-EMAIL-HERE` with the email you log in to KaGuro with, then paste it into the Supabase SQL Editor and run it. The result lists the admin emails. To add another admin later, run the last `insert into public.admins …` line again with their email. Files can be PDF, Word, PowerPoint, Excel, PNG, or JPG, up to 25 MB each. The subject list is in `lib/worksheetFolders.js`.

## Item Analysis & MPS

On the **Item Analysis & MPS** page a teacher types the exam name, the number of boys and girls who took the test, the number of items, and how many learners got each item right (or pastes the column from Excel). KaGuro works out each item's difficulty index, the mean score, the Mean Percentage Score (MPS), and the mastery level using DepEd's 7-level scale (Mastered 96–100%, Closely Approximating Mastery 86–95%, Moving Towards Mastery 66–85%, Average Mastery 35–65%, Low Mastery 15–34%, Very Low Mastery 5–14%, Absolutely No Mastery 0–4%). Items answered correctly by fewer than 75% of the class are marked Least Learned.

**Download Excel** gives an A4 report with the school header, the item table, a summary, the least learned items, and signature lines. The cells use formulas, so changing a number in Excel updates the results. The math is in `lib/itemAnalysis.js` and the Excel layout in `lib/exportItemAnalysis.js`.

To let teachers **save** reports to My Library, paste `supabase/item-analysis.sql` into the Supabase SQL Editor and run it once. Without it, downloading still works.

## My Classes (class records, SF2, SF9)

A teacher makes a class (grade, section, school year) and types or pastes the learners once (name, sex, LRN, age). The same list feeds:

- **Class Records**: one per subject and term, like DepEd's e-class record: Written/Oral Works, Performance Tasks, and Examinations (Summative Test 1 30%, Summative Test 2 30%, Term Exam 40%). Weights come from DepEd Order No. 015, s. 2026 (Grades 4–10: 20/50/30 for most learning areas, 20/60/20 for EPP/TLE and MAPEH) and can be changed per subject. SY 2026–2027 uses the adjusted transmutation table (initial grade 70.00 = 75); from SY 2027–2028, zero-based grading.
- **Attendance (SF2)**: one sheet per month; blank = present, x = absent, T = tardy; holidays marked as no-class days.
- **Term Grades (SF9)**: term grades, final grades, general average, and core values ratings; SF9 report cards for Grades 2–10 (one sheet per learner, two landscape pages on long bond paper).

Everything downloads as Excel with working formulas. Kindergarten and Grade 1 (descriptive grading) get the class list and SF2 only. The math is in `lib/classRecord.js`; the forms are in `lib/exportClassForms.js`.

To turn it on, paste `supabase/classes.sql` into the Supabase SQL Editor and run it once. Each teacher sees only their own classes.

## Search

The search box at the top of the sidebar (or the magnifying glass on phones, or the / key) searches saved work in My Library (title, subject, grade, and the competency typed), worksheets, classes, and learners (name or LRN), and offers shortcuts such as "SF2" or "lesson plan". Every word typed must match. The code is in `app/dashboard/search/page.js` and `lib/search.js`.

## Public worksheet pages

Anyone can browse the worksheet library at `/worksheets` (grade → subject → term → one page per worksheet), and search engines can list it. Downloading still needs a free account: visitors are sent to sign up or log in, then straight back to the worksheet. The pages refresh from Supabase every 5 minutes, and `/sitemap.xml` lists every public page.

To turn it on, paste `supabase/public-worksheets.sql` into the Supabase SQL Editor and run it once (after `worksheets.sql`). It lets visitors read worksheet names only; files stay private. If you use your own domain, set `NEXT_PUBLIC_SITE_URL` (for example `https://kaguro.ph`) in Vercel so the sitemap uses it.

## Restoring on a new computer

Your code also lives on GitHub (the `kaguro-ai` repository) and your live site on Vercel, so losing a laptop does not lose the app.

1. Install Node.js, Visual Studio Code, and Git.
2. Get the code: either unzip this backup, or in VS Code choose **Clone Git Repository** and pick `kaguro-ai` from your GitHub account.
3. Create `.env.local` again. It is never backed up (it holds secret keys). Copy the values from **Vercel → your project → Settings → Environments → Production → Environment Variables**, or from Google AI Studio (Gemini key) and Supabase (**Project Settings → API**).
4. Run `npm install`, then `npm run dev`.

You do not need to run the database script again: your Supabase project still has all your tables, accounts, and saved work.

## Project map

| Folder / file | What it does |
|---|---|
| `app/page.js` | Landing page |
| `app/login/page.js` | Log in and create account |
| `app/dashboard/` | Teacher dashboard, generator, library, classes, worksheets, and item analysis |
| `app/api/generate/route.js` | Server route that checks limits and calls Gemini |
| `components/` | Generator form, editors, logo |
| `lib/prompts.js` | Everything the app tells Gemini |
| `lib/schemas.js` | The JSON structure Gemini must follow |
| `lib/plans.js` | Monthly generation limits per plan |
| `lib/exportWord.js` | Test paper, answer key + TOS, and lesson plan (.docx) |
| `lib/exportPptx.js` | PowerPoint export |
| `supabase/schema.sql` | Database tables and security rules |
| `supabase/worksheets.sql` | Worksheets folders, file storage, and admins |
| `supabase/item-analysis.sql` | Lets item analysis reports be saved in My Library |
| `supabase/classes.sql` | My Classes table (class lists, records, attendance) |
| `supabase/public-worksheets.sql` | Lets visitors browse worksheet names (files still need an account) |
| `app/worksheets/` | Public worksheet pages; `app/sitemap.js` and `app/robots.js` for search engines |

## Safety notes

- Keep `GEMINI_API_KEY` secret. It is used only on the server (`lib/gemini.js`).
- On the Gemini free tier, prompts may be used by Google to improve its products. Never type learners' names or personal information.
- Teachers must review every generated item before classroom use (DepEd Order No. 003, s. 2026).
