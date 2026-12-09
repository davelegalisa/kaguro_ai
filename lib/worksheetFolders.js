// The folders of the Worksheets section: grade level → subject → term.
// Subjects follow DepEd's MATATAG Curriculum (Kindergarten to Grade 10) and the Strengthened
// Senior High School Curriculum (Grades 11–12). Edit these lists to add, rename, or remove folders.
// Renaming a folder does not move worksheets already uploaded to it.
import { GRADE_LEVELS, TERMS } from "./options";

const KEY_STAGE_2 = [
  "English", "Filipino", "Mathematics", "Science", "Araling Panlipunan",
  "GMRC", "Music and Arts", "PE and Health", "EPP",
];
const JUNIOR_HIGH = [
  "English", "Filipino", "Mathematics", "Science", "Araling Panlipunan",
  "Values Education", "Music and Arts", "PE and Health", "TLE",
];

export const SUBJECTS_BY_GRADE = {
  // MATATAG Kindergarten is integrated; these are the learning areas its curriculum guide uses.
  Kindergarten: ["Languages", "Mathematics", "Makabansa", "Physical and Natural Environment", "GMRC"],
  "Grade 1": ["Language", "Reading and Literacy", "Mathematics", "Makabansa", "GMRC"],
  "Grade 2": ["English", "Filipino", "Mathematics", "Makabansa", "GMRC"],
  "Grade 3": ["English", "Filipino", "Mathematics", "Science", "Makabansa", "GMRC"],
  "Grade 4": KEY_STAGE_2,
  "Grade 5": KEY_STAGE_2,
  "Grade 6": KEY_STAGE_2,
  "Grade 7": JUNIOR_HIGH,
  "Grade 8": JUNIOR_HIGH,
  "Grade 9": JUNIOR_HIGH,
  "Grade 10": JUNIOR_HIGH,
  // Strengthened SHS: five core subjects, all in Grade 11, plus electives.
  "Grade 11": [
    "Effective Communication / Mabisang Komunikasyon",
    "General Mathematics",
    "General Science",
    "Life and Career Skills",
    "Pag-aaral ng Kasaysayan at Lipunang Pilipino",
    "Academic Electives",
    "TechPro Electives",
  ],
  // Grade 12 in SY 2026–2027 still uses the 2016 SHS curriculum in most schools; the new one has electives only.
  "Grade 12": [
    "Academic Electives",
    "TechPro Electives",
    "Work Immersion",
    "Core Subjects (2016 SHS Curriculum)",
    "Applied and Specialized Subjects (2016 SHS Curriculum)",
  ],
};

export const WORKSHEET_GRADES = GRADE_LEVELS;
export const WORKSHEET_TERMS = TERMS;

export const subjectsFor = (grade) => SUBJECTS_BY_GRADE[grade] ?? [];

// "Grade 4" → "grade-4", used in storage paths.
export const slug = (text) =>
  String(text).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Files a worksheet can be. Matches the allowed types in supabase/worksheets.sql.
export const WORKSHEET_TYPES = {
  "application/pdf": "PDF",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-powerpoint": "PPT",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "image/png": "PNG",
  "image/jpeg": "JPG",
};
export const WORKSHEET_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg";
export const MAX_WORKSHEET_BYTES = 25 * 1024 * 1024; // 25 MB

// "Science Worksheet 1 (Heat).docx" → "Science Worksheet 1 (Heat)"
export const titleFromFileName = (name) => String(name).replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim() || "Worksheet";

// A storage-safe copy of the file name: letters, numbers, dots, dashes.
export const safeFileName = (name) =>
  String(name).normalize("NFKD").replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").slice(-120);

export function fileSizeLabel(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
