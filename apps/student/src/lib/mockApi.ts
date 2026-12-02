// Frontend-only mock data & in-memory state for JK Rankers Student Portal.
// Used automatically when the backend API (port 4000) is unreachable or in frontend-only mode.

const ENROLL_STORAGE_KEY = "jkr_student_mock_enrollments_v1";
const ADMIN_STATE_STORAGE_KEY = "jkr_admin_mock_state_v1";

interface MockSchedule {
  id: string;
  scheduleCode: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  topic: string;
  subject: { name: string };
  faculty: { user: { name: string; avatarUrl?: string } };
  classSession: { id: string; liveStatus: string } | null;
}

interface MockEnrollment {
  batch: {
    id: string;
    categoryId: string;
    category: { id: string; name: string };
    name: string;
    course: { title: string };
    schedules: MockSchedule[];
    secureVideos: { id: string; title: string; playbackUrl: string }[];
    studyMaterials: { id: string; title: string; fileUrl: string }[];
  };
}

function getSchedulesForBatch(batchId: string, batchName: string, facultyName: string): MockSchedule[] {
  if (typeof window !== "undefined") {
    try {
      const rawAdmin = window.localStorage.getItem(ADMIN_STATE_STORAGE_KEY);
      if (rawAdmin) {
        const parsed = JSON.parse(rawAdmin) as {
          schedules?: (MockSchedule & { batchId?: string; batch?: { id?: string; name?: string } })[];
        };
        const matched = (parsed.schedules || []).filter(
          (s) => s.batchId === batchId || s.batch?.id === batchId || s.batch?.name === batchName
        );
        if (matched.length > 0) return matched;
      }
    } catch {
      // ignore storage failures
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: `sch-${batchId}-1`,
      scheduleCode: "4821",
      date: today,
      startTime: "18:00",
      endTime: "19:30",
      topic: `${batchName} — Orientation & Core Lecture 01`,
      subject: { name: "Physics" },
      faculty: { user: { name: facultyName } },
      classSession: { id: "cls-1", liveStatus: "LIVE" },
    },
  ];
}

function loadStoredEnrollments() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ENROLL_STORAGE_KEY);
    const enrollments: MockEnrollment[] = raw ? JSON.parse(raw) : [];
    return enrollments.map((enrollment) => {
      const { batch } = enrollment;
      const facultyName = batch.schedules[0]?.faculty.user.name || "JK Rankers Faculty";
      return {
        ...enrollment,
        batch: {
          ...batch,
          schedules: getSchedulesForBatch(batch.id, batch.name, facultyName),
        },
      };
    });
  } catch {
    return [];
  }
}

function saveStoredEnrollments(enrollments: MockEnrollment[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ENROLL_STORAGE_KEY, JSON.stringify(enrollments));
  } catch {
    // ignore storage failures
  }
}

const DEFAULT_DEMO_VIDEOS = (prefix: string, faculty: string) => [
  {
    id: `${prefix}-demo-1`,
    title: "Orientation & How to Score 95%+ Strategy Session",
    subject: "Strategy",
    faculty,
    duration: "28 min",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  },
  {
    id: `${prefix}-demo-2`,
    title: "Lecture 01 — Core Concepts & Problem Solving Approach",
    subject: "Core Concept",
    faculty,
    duration: "44 min",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  },
  {
    id: `${prefix}-demo-3`,
    title: "DPP Solving Workshop & Previous Year Questions",
    subject: "Practice",
    faculty,
    duration: "36 min",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
  },
];

const state = {
  dashboard: {
    student: {
      rollNumber: "JKR-27-001",
      user: {
        name: "Riya Verma",
        mobile: "7777777777",
        userCode: "JKR-STU-1041",
      },
      enrollments: [] as MockEnrollment[],
    },
    notifications: [
      {
        id: "not-1",
        title: "Welcome to JK Rankers Student Portal",
        body: "Select your class or target exam to browse matching batches, schedules, and demo materials.",
      },
    ],
    banners: [
      {
        id: "ban-1",
        title: "SHAHEEN 2027 JKBOSE Class 12th — Admissions Open",
        badge: "JKBOSE 2027 Boards",
        subtitle: "Complete Class 12th syllabus, NCERT derivations, previous 10-year PYQs & live revision marathons.",
        ctaText: "Explore Shaheen 2027",
        accent: "purple",
        imageUrl: "/banners/shaheen-2027.jpg",
        targetUrl: "/batches/bat-4",
        platform: "ALL",
        isActive: true,
      },
      {
        id: "ban-2",
        title: "CHINAR JKBOSE 2027 Class 11th Science",
        badge: "Class 11th Foundation",
        subtitle: "Physics, Chemistry, Maths & Biology with daily live classes, DPPs & recorded backup.",
        ctaText: "Explore Chinar 2027",
        accent: "lime",
        imageUrl: "/banners/chinar-2027.jpg",
        targetUrl: "/batches/bat-3",
        platform: "ALL",
        isActive: true,
      },
      {
        id: "ban-3",
        title: "SULTAAN & NOOR JKBOSE 2027 (Classes 9th & 10th)",
        badge: "JKBOSE Foundation",
        subtitle: "Strong school board fundamentals, handwritten PDF notes & weekly practice tests.",
        ctaText: "Explore Batches",
        accent: "indigo",
        imageUrl: "/banners/foundation-2027.jpg",
        targetUrl: "#batches",
        platform: "ALL",
        isActive: true,
      },
    ],
  },
  publicCatalog: {
    categories: [
      {
        id: "cat-1",
        name: "Class 9th",
        slug: "class-9th",
        description: "Class 9 Science, Maths Boards & Olympiad foundation",
      },
      {
        id: "cat-2",
        name: "10th",
        slug: "10th",
        description: "Class 10 Board Exam mastery + NTSE preparation",
      },
      {
        id: "cat-3",
        name: "Science 11th",
        slug: "science-11th",
        description: "Class 11 PCB & PCM Boards + strong core concepts",
      },
      {
        id: "cat-4",
        name: "Science 12th",
        slug: "science-12th",
        description: "Class 12 Boards full syllabus, practicals & PYQs",
      },
      {
        id: "cat-5",
        name: "NEET",
        slug: "neet",
        description: "Complete NCERT line-by-line NEET UG medical preparation",
      },
      {
        id: "cat-6",
        name: "IITJEE",
        slug: "iitjee",
        description: "JEE Main & Advanced live lectures, DPPs & AITS tests",
      },
    ],
    batches: [
      {
        id: "bat-1",
        categoryId: "cat-1",
        categoryName: "Class 9th",
        name: "NOOR JKBOSE 2027 Class 9th",
        code: "NOOR-9TH-27",
        tagline: "JKBOSE Class 9th Complete Science & Maths",
        description:
          "NOOR JKBOSE 2027 Class 9th batch with daily live classes, JKBOSE board notes, and weekly tests.",
        subjects: ["Physics", "Chemistry", "Biology", "Mathematics"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 2199,
        discount: 15,
        startDate: "2026-04-15",
        endDate: "2027-02-28",
        faculty: "JK Rankers Foundation Team",
        highlights: ["Daily Live Concept Classes", "Chapter-Wise Board Notes", "Weekly Practice Tests"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-1", "JK Rankers Foundation Team"),
      },
      {
        id: "bat-2",
        categoryId: "cat-2",
        categoryName: "10th",
        name: "SULTAAN JKBOSE 2027 Class 10th",
        code: "SULTAAN-10TH-27",
        tagline: "JKBOSE 10th Board Exams + NTSE Target Batch",
        description:
          "SULTAAN JKBOSE 2027 Class 10th syllabus coverage with NCERT/JKBOSE line-by-line explanation, sample paper practice, and live doubt support.",
        subjects: ["Science", "Mathematics", "Social Science", "English"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 2499,
        discount: 15,
        startDate: "2026-04-20",
        endDate: "2027-03-15",
        faculty: "JK Rankers Board Mentors",
        highlights: ["Full 10th Board Syllabus", "Sample Paper Live Discussions", "Handwritten Revision PDFs"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-2", "JK Rankers Board Mentors"),
      },
      {
        id: "bat-3",
        categoryId: "cat-3",
        categoryName: "Science 11th",
        name: "CHINAR JKBOSE 2027 Class 11th",
        code: "CHINAR-11TH-27",
        tagline: "JKBOSE Class 11th Physics, Chemistry, Maths & Biology",
        description:
          "CHINAR JKBOSE 2027 Class 11th Science program bridging JKBOSE boards with competitive rigor across Physics, Chemistry, Mathematics, and Biology.",
        subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 3499,
        discount: 10,
        startDate: "2026-05-05",
        endDate: "2027-03-20",
        faculty: "Dr. Aarav Sharma & Prof. Meera Nair",
        highlights: ["Board + Competitive Core", "Daily Practice Sheets (DPPs)", "Recorded Revision Backup"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-3", "Dr. Aarav Sharma & Prof. Meera Nair"),
      },
      {
        id: "bat-4",
        categoryId: "cat-4",
        categoryName: "Science 12th",
        name: "SHAHEEN 2027 JKBOSE Class 12th",
        code: "SHAHEEN-12TH-27",
        tagline: "JKBOSE Class 12th Full Syllabus & PYQ Series",
        description:
          "SHAHEEN 2027 JKBOSE Class 12th Boards preparation with NCERT derivation mastery, previous 10-year board questions, and live revision marathons.",
        subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 3799,
        discount: 15,
        startDate: "2026-04-18",
        endDate: "2027-03-25",
        faculty: "Dr. Aarav Sharma & Team",
        highlights: ["Complete NCERT + PYQs", "In-Class Doubt Clearing", "Pre-Board Mock Test Series"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-4", "Dr. Aarav Sharma & Team"),
      },
      {
        id: "bat-5",
        categoryId: "cat-5",
        categoryName: "NEET",
        name: "Yakeen NEET Target Batch",
        code: "JKR-NEET-501",
        tagline: "Complete NCERT Line-by-Line NEET 2027",
        description:
          "Targeted NEET UG 2027 medical batch with deep NCERT Biology mastery, Physics numerical drills, Organic & Inorganic Chemistry tricks, and full NTA mock tests.",
        subjects: ["Botany", "Zoology", "Physics", "Chemistry"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 4499,
        discount: 15,
        startDate: "2026-05-01",
        endDate: "2027-05-05",
        faculty: "Prof. Meera Nair & Bio Mentors",
        highlights: ["NCERT Biology Mastery", "Daily NEET Practice DPPs", "Full NTA-Pattern Mock Tests"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-5", "Prof. Meera Nair & Bio Mentors"),
      },
      {
        id: "bat-6",
        categoryId: "cat-6",
        categoryName: "IITJEE",
        name: "Lakshya IITJEE Batch A1",
        code: "JKR-JEE-601",
        tagline: "JEE Main & Advanced 2027 Target",
        description:
          "Flagship JEE Main & Advanced 2027 program covering full Class 12 syllabus + Class 11 revision with top mentors, daily solved DPPs, and AITS test analytics.",
        subjects: ["Physics", "Chemistry", "Mathematics"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 4999,
        discount: 20,
        startDate: "2026-04-15",
        endDate: "2027-05-20",
        faculty: "Dr. Aarav Sharma & Prof. Vikram Sethi",
        highlights: ["Daily Live Interactive Classes", "Handwritten Class Notes & DPPs", "Sunday AITS Mock Tests"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-6", "Dr. Aarav Sharma & Prof. Vikram Sethi"),
      },
      {
        id: "bat-7",
        categoryId: "cat-6",
        categoryName: "IITJEE",
        name: "IITJEE Test Series Rank Booster",
        code: "JKR-AITS-602",
        tagline: "All India NTA Pattern Mock Test Series",
        description:
          "24 NTA-pattern full-length and part-syllabus mock tests with step-by-step video solutions, accuracy heatmaps, and All-India rank prediction.",
        subjects: ["Physics", "Chemistry", "Mathematics"],
        language: "HINGLISH",
        thumbnailUrl: "",
        fee: 1499,
        discount: 25,
        startDate: "2026-07-01",
        endDate: "2027-04-30",
        faculty: "JK Rankers Academic Board",
        highlights: ["24 Full-Length & Part Tests", "Detailed Video Solutions", "All-India Rank Analytics"],
        demoVideos: DEFAULT_DEMO_VIDEOS("bat-7", "JK Rankers Academic Board"),
      },
    ],
    siteSettings: {
      brandName: "JK Rankers",
      tagline: "Focused coaching for JEE, NEET & Board aspirants with top mentors across Jammu & Kashmir.",
      supportEmail: "support@jkrankers.com",
      supportPhone: "+91 98765 43210",
      whatsappNumber: "+91 98765 43210",
      address: "Residency Road, Srinagar & Jammu, J&K",
      supportHours: "Mon - Sat • 9:00 AM - 7:00 PM",
      playStoreUrl: "https://play.google.com/store",
      appStoreUrl: "",
      socialLinks: {
        youtube: "https://youtube.com/@jkrankers",
        instagram: "https://instagram.com/jkrankers",
        telegram: "https://t.me/jkrankers",
        facebook: "https://facebook.com/jkrankers",
        linkedin: "https://linkedin.com/company/jkrankers",
        x: "",
      },
      legal: {
        termsUrl: "#terms",
        privacyUrl: "#privacy",
        refundUrl: "#refund",
      },
    },
  },
  classDetail: {
    id: "cls-1",
    liveStatus: "LIVE",
    videoCallUrl: "https://meet.jkrankers.com/cls-1",
    schedule: {
      scheduleCode: "4821",
      topic: "Gauss Law & Electric Flux Applications",
      batch: { name: "Lakshya JEE Batch A1" },
      subject: { name: "Physics" },
      faculty: { user: { name: "Dr. Aarav Sharma" } },
    },
    slides: [
      { id: "sld-1", slideNumber: 1, thumbnailUrl: "", isCurrent: true },
      { id: "sld-2", slideNumber: 2, thumbnailUrl: "", isCurrent: false },
      { id: "sld-3", slideNumber: 3, thumbnailUrl: "", isCurrent: false },
    ],
    doubts: [
      {
        id: "dbt-1",
        question: "Sir, why is electric flux independent of the Gaussian surface radius?",
        status: "DISPLAYED",
        slide: { slideNumber: 1 },
      },
    ],
    polls: [
      {
        id: "pol-1",
        question: "Net flux through a cube enclosing charge q at center?",
        status: "LIVE",
        options: [
          { id: "opt-1", label: "q / ε₀", _count: { responses: 142 } },
          { id: "opt-2", label: "q / 6ε₀", _count: { responses: 38 } },
          { id: "opt-3", label: "0", _count: { responses: 9 } },
          { id: "opt-4", label: "6q / ε₀", _count: { responses: 4 } },
        ],
      },
    ],
    chatMessages: [
      {
        id: "msg-1",
        senderName: "Dr. Aarav Sharma",
        senderRole: "FACULTY",
        message: "Welcome everyone! Let's solve 5 PYQs on Gauss Law.",
        createdAt: new Date(Date.now() - 3 * 60_000).toISOString(),
      },
      {
        id: "msg-2",
        senderName: "Kabir Malhotra",
        senderRole: "STUDENT",
        message: "Good evening sir!",
        createdAt: new Date(Date.now() - 60_000).toISOString(),
      },
    ],
    ratings: [] as { rating: number; feedback?: string }[],
  },
};

export async function mockStudentRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const cleanPath = path.split("?")[0];

  if (cleanPath === "/api/auth/otp/request" && method === "POST") {
    return { ok: true, devOtp: "1234" } as T;
  }
  if (cleanPath === "/api/auth/otp/verify" && method === "POST") {
    return { token: "demo-student-jwt-token" } as T;
  }
  if (cleanPath === "/api/student/public") {
    return {
      banners: state.dashboard.banners,
      categories: state.publicCatalog.categories,
      batches: state.publicCatalog.batches,
      siteSettings: state.publicCatalog.siteSettings,
    } as T;
  }
  if (cleanPath === "/api/student/dashboard") {
    state.dashboard.student.enrollments = loadStoredEnrollments();
    return state.dashboard as T;
  }
  if (cleanPath === "/api/student/profile" && method === "PATCH") {
    const nextName = String(body.name || "").trim();
    if (nextName.length >= 2) {
      state.dashboard.student.user.name = nextName;
    }
    return { name: state.dashboard.student.user.name } as T;
  }
  if (cleanPath === "/api/student/enroll" && method === "POST") {
    state.dashboard.student.enrollments = loadStoredEnrollments();
    const chosen = state.publicCatalog.batches.find((b) => b.id === body.batchId);
    if (chosen && !state.dashboard.student.enrollments.some((e) => e.batch.id === chosen.id)) {
      state.dashboard.student.enrollments.unshift({
        batch: {
          id: chosen.id,
          categoryId: chosen.categoryId,
          category: { id: chosen.categoryId, name: chosen.categoryName },
          name: chosen.name,
          course: { title: chosen.tagline },
          schedules: getSchedulesForBatch(chosen.id, chosen.name, chosen.faculty),
          secureVideos: [
            {
              id: `vid-${chosen.id}-1`,
              title: `${chosen.name} — Lecture 01 Recording`,
              playbackUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            },
          ],
          studyMaterials: [
            {
              id: `mat-${chosen.id}-1`,
              title: `${chosen.name} — DPP-01 & Notes (PDF)`,
              fileUrl: "https://example.com/dpp-01.pdf",
            },
          ],
        },
      });
      saveStoredEnrollments(state.dashboard.student.enrollments);
    }
    return state.dashboard as T;
  }
  if (cleanPath.startsWith("/api/classes/")) {
    if (cleanPath.endsWith("/chat") && method === "POST") {
      state.classDetail.chatMessages.push({
        id: `msg-${Date.now()}`,
        senderName: state.dashboard.student.user.name,
        senderRole: "STUDENT",
        message: body.message || "",
        createdAt: new Date().toISOString(),
      });
    } else if (cleanPath.endsWith("/doubts") && method === "POST") {
      const selectedSlide = state.classDetail.slides.find((slide) => slide.id === body.slideId);
      if (!selectedSlide) throw new Error("Selected slide was not found");
      state.classDetail.doubts.unshift({
        id: `dbt-${Date.now()}`,
        question: body.question || "",
        status: "PENDING",
        slide: { slideNumber: selectedSlide.slideNumber },
      });
    } else if (cleanPath.endsWith("/vote") && method === "POST") {
      const opt = state.classDetail.polls[0]?.options.find((o) => o.id === body.optionId);
      if (opt) opt._count.responses += 1;
    } else if (cleanPath.endsWith("/rating") && method === "POST") {
      state.classDetail.ratings.splice(0, state.classDetail.ratings.length, {
        rating: body.rating,
        feedback: body.feedback,
      });
      return state.classDetail.ratings[0] as T;
    }
    return state.classDetail as T;
  }

  return {} as T;
}
