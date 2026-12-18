import type { CourseKey } from "./data";

const LMS = "https://lms.astanait.edu.kz";

const ACTIVITY_PATH = {
  assignment: "assign",
  attendance: "attendance",
  file: "resource",
  folder: "folder",
  forum: "forum",
  link: "url",
  quiz: "quiz",
} as const;

type ActivityType = keyof typeof ACTIVITY_PATH;
type Activity = readonly [
  type: ActivityType,
  moodleId: number,
  title: string,
  details?: { due?: string; description?: string; files?: readonly string[] },
];
type Section = readonly [moodleId: number, items: readonly Activity[], note?: string];
type CourseOutline = {
  moodleId: number;
  sections: readonly Section[];
  examAccess: string;
  onlineLectures?: string;
};

export const LMS_COURSE_SNAPSHOT_DATE = "2026-12-16";

const TERM_EXAM_ACCESS = "Final Exam and Final Test require a qualifying Register Term score. The FX activities require a score in the range set by Moodle.";

/** Course and activity IDs are from the student's Moodle course outline. */
export const LMS_COURSES: Partial<Record<CourseKey, CourseOutline>> = {
  cp: {
    moodleId: 3335,
    examAccess: TERM_EXAM_ACCESS,
    sections: [
      [36995, [
        ["attendance", 102860, "Attendance"],
        ["assignment", 102861, "Midterm"],
        ["assignment", 102862, "Endterm"],
        ["file", 108058, "Syllabus"],
        ["file", 110101, "Syllabus by AI-SANA"],
        ["file", 110147, "Literature 1"],
        ["file", 110150, "Literature 2"],
        ["file", 110162, "Literature 3"],
      ]],
      [36985, [["file", 108467, "Practical task"]]],
      [36986, [
        ["assignment", 108653, "Assignment 1 — Problem Definition and Related Work", {
          due: "2026-12-21T00:00",
          description: "Define the problem, review existing solutions, justify the technology stack and set measurable success criteria.",
          files: ["Assignment 1.docx"],
        }],
      ]],
      [36987, [
        ["assignment", 110200, "Assignment 2 — Project Plan, Requirements and Design", {
          due: "2026-12-27T00:00",
          description: "Build on Assignment 1 with an implementation-ready design. Cover requirements engineering, architecture, technical validation, risk and project planning.",
          files: ["Assignment 2.docx"],
        }],
      ]],
      [36988, []],
      [36989, [], "Midterm: show a working prototype live and complete an individual oral review. Demonstrate a fully functional core scenario, justify the implementation and testing, and show progress against the Assignment 2 plan. Each team member must explain their contribution."],
      [36990, [
        ["assignment", 110235, "Assignment 3 — Integrated Implementation", {
          due: "2027-01-17T00:00", files: ["Assignment 3.docx"],
        }],
      ]],
      [36991, []],
      [36992, [
        ["assignment", 110242, "Assignment 4 — Testing and Evaluation Report", {
          due: "2027-01-31T00:00", files: ["Assignment 4.docx"],
        }],
      ]],
      [36993, []],
      [36994, [], "Endterm: demonstrate the complete, reproducible project and complete an individual oral review. The rubric awards 15 points for readiness, 10 for documentation, deployment and reproducibility, 10 for results and limitations, and 5 for individual readiness. Bring the project, technical report, documented repository and run instructions, test evidence, slides, individual contribution statements and AI Use Statement."],
    ],
  },
  ent: {
    moodleId: 3357,
    examAccess: TERM_EXAM_ACCESS,
    sections: [
      [37237, [
        ["attendance", 103014, "Attendance"],
        ["assignment", 103015, "Midterm"],
        ["assignment", 103016, "Endterm"],
        ["file", 107667, "Enhancing Future Skills and Entrepreneurship (2020)"],
        ["file", 107669, "Digital Entrepreneurship (2021)"],
        ["file", 107670, "Fundamentals of Business (2024)"],
        ["file", 109984, "Syllabus"],
      ]],
      [37227, [
        ["file", 106631, "Practice 1 — Entrepreneurship"],
        ["file", 107659, "Lecture 1"],
        ["file", 111352, "Practice 2–3"],
      ]],
      [37228, [
        ["file", 107660, "Lecture 2"],
        ["assignment", 110471, "Assignment 1 — Preparation for Starting a Business", {
          due: "2026-12-19T20:00",
          description: "In groups of 3–5, define the business concept, legal form, charter fund, founders’ contributions, founding documents, registration process and choice of bank. Submit a report and slides with all members’ names. The report and slides count for 85%, and the defense and Q&A for 15%. The instructions also name practical sessions 2–3 of Week 2.",
          files: ["Assignment 1 Preparation for starting a business.docx"],
        }],
      ]],
      [37229, [["file", 107661, "Lecture 3"]]],
      [37230, [
        ["file", 107663, "Lecture 4"],
        ["assignment", 110474, "Assignment 2 — Development of a Sales Strategy Based on Market Analysis", {
          due: "2027-01-03T23:59",
          description: "Research the market, customers and competitors. Identify competitive advantages, set SMART sales goals and estimate sales and marketing costs and resources. Submit a report and slides with all members’ names for 85%. The oral defense and Q&A count for 15%. The instructions also name the Week 4 practical classes.",
          files: ["Assignment 2 Development of a sales strategy based on market analysis.docx"],
        }],
      ]],
      [37231, [["file", 107665, "Lecture 5"]]],
      [37232, []],
      [37233, []],
      [37234, []],
      [37235, []],
      [37236, []],
    ],
  },
  isf: {
    moodleId: 3592,
    examAccess: TERM_EXAM_ACCESS,
    sections: [
      [39092, [
        ["attendance", 104221, "Attendance"],
        ["assignment", 104222, "Midterm"],
        ["assignment", 104223, "Endterm"],
        ["file", 106888, "Syllabus"],
        ["link", 106953, "NetAcad link"],
        ["file", 107009, "Deadline dates"],
        ["file", 111070, "Introduction to Cybersecurity — introductory course"],
        ["file", 110842, "Course Assessment Rubric and Evaluation System"],
      ]],
      [39082, [
        ["file", 106908, "Lecture 1"],
        ["file", 106911, "Introduction to Cybersecurity"],
        ["folder", 107036, "Practice 1", {
          description: "Assignment 1 ISF is homework. The student task for Lecture 1 is for the practical class.",
          files: ["Assignment 1 ISF.docx", "Lecture_1_Assignment_1_Student_Task.docx"],
        }],
        ["assignment", 107039, "Assignment 1", { due: "2026-12-20T23:59" }],
      ]],
      [39083, [
        ["folder", 108284, "Practice 2", { files: ["Assignment 2 ISF.docx"] }],
        ["assignment", 108292, "Assignment 2", { due: "2026-12-27T23:59" }],
        ["file", 111421, "Lecture 2"],
      ]],
      [39084, [["file", 111423, "Lecture 3"]]],
      [39085, [["file", 111424, "Lecture 4"]]],
      [39086, [["file", 111425, "Lecture 5"]]],
      [39087, [["file", 111426, "Lecture 6"]]],
      [39088, [["file", 111427, "Lecture 7"]]],
      [39089, [["file", 111428, "Lecture 8"]]],
      [39090, []],
      [39091, []],
    ],
  },
  sa: {
    moodleId: 3322,
    examAccess: "Final Exam and Final Test have prerequisites including an Attendance score threshold. The FX activities require a score in the range set by Moodle.",
    onlineLectures: "https://learn.astanait.edu.kz/",
    sections: [
      [36852, [
        ["attendance", 102769, "Attendance"],
        ["assignment", 102770, "Midterm"],
        ["assignment", 102771, "Endterm"],
        ["file", 106429, "Syllabus"],
      ], "The course requires the online video lectures and their follow-up quizzes. Quiz results count towards the official course grade."],
      [36842, [
        ["file", 106315, "Lecture 1"],
        ["file", 108250, "Practice Task 1"],
      ]],
      [36843, [
        ["file", 113055, "Lecture 2.0"],
        ["assignment", 111783, "Assignment 1 — Quality Attributes", {
          due: "2026-12-20T23:59", files: ["Assignment_1_Quality_Attributes.docx"],
        }],
      ]],
      [36844, [
        ["file", 106321, "Lecture 3"],
        ["assignment", 111785, "Assignment 2", { due: "2026-12-27T23:59" }],
      ]],
      [36845, [
        ["file", 106327, "Lecture 4"],
        ["assignment", 111788, "Assignment 3", { due: "2027-01-03T23:59" }],
      ]],
      [36846, [
        ["file", 106333, "Lecture 5"],
        ["quiz", 106351, "Midterm"],
      ]],
      [36847, [["file", 106336, "Lecture 6"]]],
      [36848, [["file", 106339, "Lecture 7"]]],
      [36849, [["file", 106340, "Lecture 8"]]],
      [36850, [["file", 106345, "Lecture 9"]]],
      [36851, [["quiz", 106357, "Endterm"]]],
    ],
  },
  sqat: {
    moodleId: 3329,
    examAccess: TERM_EXAM_ACCESS,
    sections: [
      [36929, [
        ["file", 106014, "Syllabus"],
        ["attendance", 102818, "Attendance"],
        ["assignment", 102819, "Midterm"],
        ["assignment", 102820, "Endterm"],
      ]],
      [36919, [
        ["assignment", 106016, "Assignment 1", { due: "2026-12-14T00:00", files: ["Assignment 1 (1).docx"] }],
        ["file", 109285, "Lecture 1"],
      ]],
      [36920, [["assignment", 106017, "Assignment 2", { due: "2026-12-14T00:00", files: ["Assignment 2.docx"] }]]],
      [36921, [["assignment", 106019, "Assignment 3", { due: "2026-12-14T00:00", files: ["Assignment 3 (1).docx"] }]]],
      [36922, [["assignment", 106021, "Assignment 4", { due: "2026-12-14T00:00", files: ["Assignment 4.docx"] }]]],
      [36923, []],
      [36924, [["assignment", 106024, "Assignment 5", { due: "2026-12-14T00:00", files: ["Assignment 5.docx"] }]]],
      [36925, [["assignment", 106028, "Assignment 6", { due: "2026-12-14T00:00", files: ["Assignment 6.docx"] }]]],
      [36926, [["assignment", 106032, "Assignment 7, 8", { due: "2026-12-14T00:00", files: ["Assignment 7 and 8.docx"] }]]],
      [36927, []],
      [36928, []],
    ],
  },
};

export const lmsCourseUrl = (id: number) => `${LMS}/course/view.php?id=${id}`;
export const lmsSectionUrl = (id: number) => `${LMS}/course/section.php?id=${id}`;
export const lmsActivityUrl = (type: ActivityType, id: number) =>
  `${LMS}/mod/${ACTIVITY_PATH[type]}/view.php?id=${id}`;
