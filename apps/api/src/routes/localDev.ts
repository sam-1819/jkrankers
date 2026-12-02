import fs from "fs";
import path from "path";
import { Router, Request, Response } from "express";
import { signToken } from "../lib/auth";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "dev-db.json");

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

function createInitialDb() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    profile: {
      id: "usr-admin-1",
      userCode: "JKR-ADM-0001",
      name: "Sameer Khan",
      mobile: "9999999999",
      email: "admin@jkrankers.com",
      status: "ACTIVE",
      registeredAt: "2026-01-10T09:00:00.000Z",
      lastLoginAt: new Date().toISOString(),
      role: { code: "SUPER_ADMIN", name: "Super Admin" },
      permissions: [
        "users.manage",
        "roles.manage",
        "batches.manage",
        "categories:manage",
        "schedules.manage",
        "schedules:manage",
        "live.control",
        "videos.manage",
        "payments.view",
        "reports.view",
      ],
    },
    permissions: [
      { id: "p1", code: "users.manage", name: "Manage Users", module: "Users" },
      { id: "p2", code: "roles.manage", name: "Manage Roles", module: "Users" },
      { id: "p3", code: "batches.manage", name: "Manage Batches", module: "Management" },
      { id: "p4", code: "schedules.manage", name: "Manage Schedules", module: "Live" },
      { id: "p5", code: "live.control", name: "Control Live Classes", module: "Studio" },
      { id: "p6", code: "videos.manage", name: "Manage Secure Videos", module: "Media" },
      { id: "p7", code: "payments.view", name: "View Payments", module: "Finance" },
      { id: "p8", code: "reports.view", name: "View Reports", module: "Analytics" },
    ],
    roles: [
      {
        id: "role-1",
        code: "SUPER_ADMIN",
        name: "Super Admin",
        description: "Full platform access across operations, studio, and finance",
        isSystem: true,
        _count: { users: 2 },
        permissions: [],
      },
      {
        id: "role-2",
        code: "FACULTY",
        name: "Faculty",
        description: "Live teaching, slide annotations, doubts & polls",
        isSystem: true,
        _count: { users: 2 },
        permissions: [],
      },
      {
        id: "role-3",
        code: "STUDENT",
        name: "Student",
        description: "Enrolled learner access",
        isSystem: true,
        _count: { users: 1 },
        permissions: [],
      },
    ],
    users: [
      {
        id: "usr-admin-1",
        userCode: "JKR-ADM-0001",
        name: "Sameer Khan",
        mobile: "9999999999",
        email: "admin@jkrankers.com",
        status: "ACTIVE",
        registeredAt: "2026-01-10T09:00:00.000Z",
        lastLoginAt: new Date().toISOString(),
        role: { code: "SUPER_ADMIN", name: "Super Admin" },
      },
      {
        id: "usr-fac-1",
        userCode: "JKR-FAC-0102",
        name: "Dr. Aarav Sharma",
        mobile: "9811122233",
        email: "aarav@jkrankers.com",
        avatarUrl: "",
        status: "ACTIVE",
        registeredAt: "2026-01-14T10:30:00.000Z",
        lastLoginAt: new Date().toISOString(),
        role: { code: "FACULTY", name: "Faculty" },
      },
      {
        id: "usr-stu-1",
        userCode: "JKR-STU-1041",
        name: "Riya Verma",
        mobile: "7777777777",
        email: "riya@student.jkrankers.com",
        status: "ACTIVE",
        registeredAt: "2026-02-01T08:00:00.000Z",
        lastLoginAt: new Date().toISOString(),
        role: { code: "STUDENT", name: "Student" },
      },
    ],
    categories: [
      {
        id: "cat-1",
        name: "Class 9th",
        slug: "class-9th",
        description: "Class 9 Science, Maths Boards & Olympiad foundation",
        group: "SCHOOL",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "cat-2",
        name: "10th",
        slug: "10th",
        description: "Class 10 Board Exam mastery + NTSE preparation",
        group: "SCHOOL",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "cat-3",
        name: "Science 11th",
        slug: "science-11th",
        description: "Class 11 PCB & PCM Boards + strong core concepts",
        group: "SCHOOL",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "cat-4",
        name: "Science 12th",
        slug: "science-12th",
        description: "Class 12 Boards full syllabus, practicals & PYQs",
        group: "SCHOOL",
        sortOrder: 4,
        isActive: true,
      },
      {
        id: "cat-5",
        name: "NEET",
        slug: "neet",
        description: "Complete NCERT line-by-line NEET UG medical preparation",
        group: "COMPETITIVE",
        sortOrder: 5,
        isActive: true,
      },
      {
        id: "cat-6",
        name: "IITJEE",
        slug: "iitjee",
        description: "JEE Main & Advanced live lectures, DPPs & AITS tests",
        group: "COMPETITIVE",
        sortOrder: 6,
        isActive: true,
      },
    ],
    courses: [
      { id: "crs-1", categoryId: "cat-6", title: "Lakshya JEE 2027", code: "JEE-27", price: "4999" },
      { id: "crs-2", categoryId: "cat-5", title: "Yakeen NEET 2027", code: "NEET-27", price: "4499" },
      { id: "crs-3", categoryId: "cat-3", title: "Arjuna Science 11th", code: "ARJ-11", price: "3499" },
    ],
    subjects: [
      { id: "sub-1", name: "Physics", code: "PHY-101", course: { title: "Lakshya JEE 2027" } },
      { id: "sub-2", name: "Chemistry", code: "CHM-201", course: { title: "Yakeen NEET 2027" } },
      { id: "sub-3", name: "Mathematics", code: "MTH-101", course: { title: "Lakshya JEE 2027" } },
      { id: "sub-4", name: "Biology", code: "BIO-101", course: { title: "Yakeen NEET 2027" } },
      { id: "sub-5", name: "Science", code: "SCI-101", course: { title: "Foundation" } },
    ],
    faculty: [
      {
        id: "fac-1",
        employeeCode: "FAC-102",
        specialization: "Physics (JEE & NEET)",
        qualification: "Ph.D. Physics, IIT Delhi",
        subjects: [{ id: "sub-1", name: "Physics" }],
        user: { name: "Dr. Aarav Sharma", mobile: "9811122233", email: "aarav@jkrankers.com", avatarUrl: "" },
        batchSubjects: [],
        _count: { schedules: 2 },
      },
      {
        id: "fac-2",
        employeeCode: "FAC-103",
        specialization: "Chemistry & Biology",
        qualification: "M.Sc. Organic Chemistry",
        subjects: [{ id: "sub-2", name: "Chemistry" }, { id: "sub-4", name: "Biology" }],
        user: { name: "Prof. Meera Nair", mobile: "9811122244", email: "meera@jkrankers.com", avatarUrl: "" },
        batchSubjects: [],
        _count: { schedules: 1 },
      },
    ],
    students: [
      {
        id: "stu-1",
        rollNumber: "JKR-27-001",
        user: { userCode: "JKR-STU-1041", name: "Riya Verma", mobile: "7777777777" },
        enrollments: [] as { batchId: string }[],
      },
    ],
    batches: [
      {
        id: "bat-1",
        categoryId: "cat-1",
        courseId: "crs-3",
        name: "NOOR JKBOSE 2027 Class 9th",
        code: "NOOR-9TH-27",
        tagline: "JKBOSE Class 9th Complete Science & Maths",
        description: "NOOR JKBOSE 2027 Class 9th batch with daily live classes, JKBOSE board notes, and weekly tests.",
        language: "HINGLISH",
        fee: "2199",
        discount: "15",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-04-15",
        endDate: "2027-02-28",
        subjectTeachers: [{ subjectId: "sub-5", facultyId: "fac-1" }],
      },
      {
        id: "bat-2",
        categoryId: "cat-2",
        courseId: "crs-3",
        name: "SULTAAN JKBOSE 2027 Class 10th",
        code: "SULTAAN-10TH-27",
        tagline: "JKBOSE 10th Board Exams + NTSE Target Batch",
        description: "SULTAAN JKBOSE 2027 Class 10th syllabus coverage with NCERT/JKBOSE line-by-line explanation, sample papers, and live doubt support.",
        language: "HINGLISH",
        fee: "2499",
        discount: "15",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-04-20",
        endDate: "2027-03-15",
        subjectTeachers: [{ subjectId: "sub-5", facultyId: "fac-1" }],
      },
      {
        id: "bat-3",
        categoryId: "cat-3",
        courseId: "crs-3",
        name: "CHINAR JKBOSE 2027 Class 11th",
        code: "CHINAR-11TH-27",
        tagline: "JKBOSE Class 11th Physics, Chemistry, Maths & Biology",
        description: "CHINAR JKBOSE 2027 Class 11th Science program bridging JKBOSE boards with competitive rigor.",
        language: "HINGLISH",
        fee: "3499",
        discount: "10",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-05-05",
        endDate: "2027-03-20",
        subjectTeachers: [{ subjectId: "sub-1", facultyId: "fac-1" }, { subjectId: "sub-2", facultyId: "fac-2" }],
      },
      {
        id: "bat-4",
        categoryId: "cat-4",
        courseId: "crs-3",
        name: "SHAHEEN 2027 JKBOSE Class 12th",
        code: "SHAHEEN-12TH-27",
        tagline: "JKBOSE Class 12th Full Syllabus & PYQ Series",
        description: "SHAHEEN 2027 JKBOSE Class 12th Boards preparation with NCERT derivation mastery, PYQs, and live revision marathons.",
        language: "HINGLISH",
        fee: "3799",
        discount: "15",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-04-18",
        endDate: "2027-03-25",
        subjectTeachers: [{ subjectId: "sub-1", facultyId: "fac-1" }],
      },
      {
        id: "bat-5",
        categoryId: "cat-5",
        courseId: "crs-2",
        name: "Yakeen NEET Target Batch",
        code: "JKR-NEET-501",
        tagline: "Complete NCERT Line-by-Line NEET 2027",
        description: "Targeted NEET UG 2027 medical batch with deep NCERT Biology mastery, Physics numerical drills, and full NTA mock tests.",
        language: "HINGLISH",
        fee: "4499",
        discount: "15",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-05-01",
        endDate: "2027-05-05",
        subjectTeachers: [{ subjectId: "sub-4", facultyId: "fac-2" }, { subjectId: "sub-1", facultyId: "fac-1" }],
      },
      {
        id: "bat-6",
        categoryId: "cat-6",
        courseId: "crs-1",
        name: "Lakshya IITJEE Batch A1",
        code: "JKR-JEE-601",
        tagline: "JEE Main & Advanced 2027 Target",
        description: "Flagship JEE Main & Advanced 2027 program covering full syllabus with top mentors, daily solved DPPs, and AITS test analytics.",
        language: "HINGLISH",
        fee: "4999",
        discount: "20",
        visibility: "PUBLIC",
        thumbnailUrl: "",
        startDate: "2026-04-15",
        endDate: "2027-05-20",
        subjectTeachers: [{ subjectId: "sub-1", facultyId: "fac-1" }, { subjectId: "sub-3", facultyId: "fac-1" }],
      },
    ],
    studios: [{ id: "std-1", name: "Studio A (Srinagar)", code: "STD-SGR-01", location: "Srinagar" }],
    channels: [
      {
        id: "chn-1",
        name: "Main Smartboard Live Channel",
        channelType: "AWS_IVS_MANUAL",
        ingestUrl: "rtmps://live.jkrankers.com/app",
        streamKey: "jkr_live_stream_key_demo",
        playbackUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        isActive: true,
      },
    ],
    schedules: [
      {
        id: "sch-1",
        batchId: "bat-6",
        subjectId: "sub-1",
        facultyId: "fac-1",
        studioId: "std-1",
        scheduleCode: "4821",
        topic: "Gauss Law & Electric Flux Applications",
        date: today,
        startTime: "18:00",
        endTime: "19:30",
        status: "LIVE",
        livePlatform: "Secure Video",
        boardType: "JK Whiteboard",
        enableChat: true,
        enableDoubt: true,
        classSession: { id: "cls-1", liveStatus: "LIVE" },
      },
      {
        id: "sch-2",
        batchId: "bat-5",
        subjectId: "sub-4",
        facultyId: "fac-2",
        studioId: "std-1",
        scheduleCode: "5109",
        topic: "Human Physiology: Neural Control & Coordination",
        date: today,
        startTime: "19:45",
        endTime: "21:15",
        status: "SCHEDULED",
        livePlatform: "Secure Video",
        boardType: "Note 3",
        enableChat: true,
        enableDoubt: true,
        classSession: { id: "cls-2", liveStatus: "SCHEDULED" },
      },
    ],
    videos: [
      {
        id: "vid-1",
        batchId: "bat-6",
        title: "Electrostatics Lecture 01 — Coulomb's Law & Vector Form",
        playbackUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        isPublished: true,
        createdAt: new Date().toISOString(),
      },
    ],
    materials: [
      {
        id: "mat-1",
        batchId: "bat-6",
        title: "Electrostatics DPP-01 & Handwritten Class Notes",
        fileType: "PDF",
        fileUrl: "https://example.com/dpp-01.pdf",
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
    payments: [] as { id: string; studentId: string; batchId: string; amount: string; status: string; createdAt: string }[],
    notifications: [
      {
        id: "not-1",
        title: "Welcome to JK Rankers Student Portal",
        body: "Select your category and class/exam to explore batches, live classes, and study material.",
        createdAt: new Date().toISOString(),
      },
    ],
    activityLogs: [
      {
        id: "log-1",
        action: "LOCAL_DB_READY",
        entityType: "SYSTEM",
        actor: { name: "Sameer Khan", userCode: "JKR-ADM-0001" },
        createdAt: new Date().toISOString(),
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
    classDetail: {
      id: "cls-1",
      liveStatus: "LIVE",
      videoCallUrl: "https://meet.jkrankers.com/cls-1",
      slides: [
        { id: "sld-1", slideNumber: 1, thumbnailUrl: "", isCurrent: true },
        { id: "sld-2", slideNumber: 2, thumbnailUrl: "", isCurrent: false },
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
          ],
        },
      ],
      chatMessages: [
        {
          id: "msg-1",
          senderName: "Dr. Aarav Sharma",
          senderRole: "FACULTY",
          message: "Welcome everyone! Let's solve 5 PYQs on Gauss Law.",
          createdAt: new Date().toISOString(),
        },
      ],
    },
  };
}

type DevDb = ReturnType<typeof createInitialDb>;

function readDb(): DevDb {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      const initial = createInitialDb();
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as DevDb;
  } catch {
    return createInitialDb();
  }
}

function writeDb(db: DevDb) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}

function enrichSchedule(db: DevDb, s: DevDb["schedules"][number]) {
  const batch = db.batches.find((b) => b.id === s.batchId);
  const subject = db.subjects.find((sub) => sub.id === s.subjectId);
  const fac = db.faculty.find((f) => f.id === s.facultyId);
  const studio = db.studios.find((st) => st.id === s.studioId);
  return {
    ...s,
    batch: { id: batch?.id || s.batchId, name: batch?.name || "Batch" },
    subject: { name: subject?.name || "Physics" },
    faculty: {
      user: {
        name: fac?.user.name || "JK Rankers Faculty",
        avatarUrl: fac?.user.avatarUrl || "",
      },
    },
    studio: { name: studio?.name || "Studio A" },
  };
}

function enrichBatchForAdmin(db: DevDb, b: DevDb["batches"][number]) {
  const cat = db.categories.find((c) => c.id === b.categoryId);
  const crs = db.courses.find((c) => c.id === b.courseId);
  const enrolledCount = db.students.filter((st) => st.enrollments.some((e) => e.batchId === b.id)).length;
  const scheduleCount = db.schedules.filter((s) => s.batchId === b.id).length;
  return {
    ...b,
    category: { name: cat?.name || "General" },
    course: { title: crs?.title || b.tagline || "Course" },
    _count: { enrollments: enrolledCount, schedules: scheduleCount },
  };
}

function buildStudentDashboard(db: DevDb) {
  const stu = db.students[0];
  const enrollments = stu.enrollments
    .map((enr) => {
      const b = db.batches.find((item) => item.id === enr.batchId);
      if (!b) return null;
      const cat = db.categories.find((c) => c.id === b.categoryId);
      const crs = db.courses.find((c) => c.id === b.courseId);
      const batchSchedules = db.schedules
        .filter((s) => s.batchId === b.id)
        .map((s) => enrichSchedule(db, s));
      const batchVideos = db.videos.filter((v) => v.batchId === b.id && v.isPublished);
      const batchMaterials = db.materials.filter((m) => m.batchId === b.id);
      return {
        batch: {
          id: b.id,
          categoryId: b.categoryId,
          category: { id: b.categoryId, name: cat?.name || "General" },
          name: b.name,
          course: { title: crs?.title || b.tagline || "" },
          schedules: batchSchedules,
          secureVideos: batchVideos,
          studyMaterials: batchMaterials,
        },
      };
    })
    .filter(Boolean);

  return {
    student: {
      rollNumber: stu.rollNumber,
      user: stu.user,
      enrollments,
    },
    notifications: db.notifications,
  };
}

export const localDevRouter = Router();

// --- Auth ---
localDevRouter.post("/auth/login", (req: Request, res: Response) => {
  const db = readDb();
  const token = signToken({ userId: db.profile.id, roleCode: "SUPER_ADMIN", permissions: db.profile.permissions });
  res.json({ token, user: db.profile });
});

localDevRouter.post("/auth/otp/request", (_req: Request, res: Response) => {
  res.json({ ok: true, devOtp: "1234" });
});

localDevRouter.post("/auth/otp/verify", (req: Request, res: Response) => {
  const db = readDb();
  const mobile = String(req.body?.mobile || "7777777777");
  const token = signToken({ userId: "usr-stu-1", roleCode: "STUDENT", permissions: [] });
  res.json({ token, user: { ...db.students[0].user, mobile } });
});

localDevRouter.get("/auth/me", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.profile);
});

localDevRouter.patch("/auth/me", (req: Request, res: Response) => {
  const db = readDb();
  if (req.body?.name) db.profile.name = String(req.body.name);
  if (req.body?.email) db.profile.email = String(req.body.email);
  if (req.body?.mobile) db.profile.mobile = String(req.body.mobile);
  writeDb(db);
  res.json(db.profile);
});

// --- Student Public & Dashboard ---
localDevRouter.get("/student/public", (_req: Request, res: Response) => {
  const db = readDb();
  const categories = [...db.categories]
    .filter((c) => c.isActive !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const publicBatches = db.batches
    .filter((b) => b.visibility !== "HIDDEN")
    .map((b) => {
      const cat = db.categories.find((c) => c.id === b.categoryId);
      const firstTeacherId = b.subjectTeachers?.[0]?.facultyId;
      const fac = db.faculty.find((f) => f.id === firstTeacherId);
      const facultyName = fac?.user.name || "JK Rankers Faculty";
      const subjects = (b.subjectTeachers || [])
        .map((st) => db.subjects.find((sub) => sub.id === st.subjectId)?.name)
        .filter(Boolean) as string[];
      return {
        id: b.id,
        categoryId: b.categoryId,
        categoryName: cat?.name || "General",
        name: b.name,
        code: b.code,
        tagline: b.tagline || "Live Classes + Notes + Tests",
        description: b.description || "",
        subjects: subjects.length > 0 ? subjects : ["Physics", "Chemistry", "Maths"],
        language: b.language || "HINGLISH",
        thumbnailUrl: b.thumbnailUrl || "",
        fee: Number(b.fee) || 0,
        discount: Number(b.discount) || 0,
        startDate: b.startDate,
        endDate: b.endDate || undefined,
        faculty: (() => {
          const profiles = (b as unknown as { facultyProfiles?: { name?: string }[] }).facultyProfiles;
          if (Array.isArray(profiles) && profiles.length > 0) {
            return profiles.map((f) => f.name).filter(Boolean).join(", ") || facultyName;
          }
          return facultyName;
        })(),
        facultyProfiles: (b as unknown as { facultyProfiles?: unknown[] }).facultyProfiles || [],
        highlights: (() => {
          const hl = (b as unknown as { highlights?: string[] }).highlights;
          return Array.isArray(hl) && hl.length > 0
            ? hl
            : ["Daily Live Interactive Classes", "Handwritten Notes & DPPs", "Regular Mock Tests"];
        })(),
        demoVideos: DEFAULT_DEMO_VIDEOS(b.id, facultyName),
      };
    });

  res.json({
    banners: db.banners.filter((b) => b.isActive !== false),
    categories,
    batches: publicBatches,
    siteSettings: db.siteSettings,
  });
});

localDevRouter.get("/student/dashboard", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(buildStudentDashboard(db));
});

localDevRouter.patch("/student/profile", (req: Request, res: Response) => {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2) {
    res.status(400).json({ error: "Name must be at least 2 characters" });
    return;
  }
  const db = readDb();
  db.students[0].user.name = name;
  const matchingUser = db.users.find((u) => u.userCode === db.students[0].user.userCode);
  if (matchingUser) matchingUser.name = name;
  writeDb(db);
  res.json({ name });
});

localDevRouter.post("/student/enroll", (req: Request, res: Response) => {
  const db = readDb();
  const batchId = String(req.body?.batchId || "");
  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }
  const stu = db.students[0];
  if (!stu.enrollments.some((e) => e.batchId === batchId)) {
    stu.enrollments.unshift({ batchId });
    db.payments.unshift({
      id: `pay-${Date.now()}`,
      studentId: stu.id,
      batchId: batch.id,
      amount: String(batch.fee),
      status: "PAID",
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  }
  res.json(buildStudentDashboard(db));
});

// --- Classes ---
localDevRouter.get("/classes/:classId", (req: Request, res: Response) => {
  const db = readDb();
  const sch = db.schedules.find((s) => s.classSession?.id === req.params.classId) || db.schedules[0];
  const enriched = sch ? enrichSchedule(db, sch) : null;
  res.json({
    ...db.classDetail,
    id: req.params.classId,
    schedule: enriched || {
      scheduleCode: "4821",
      topic: "Live Class Session",
      batch: { name: "JK Rankers Batch" },
      subject: { name: "Physics" },
      faculty: { user: { name: "JK Rankers Faculty" } },
    },
  });
});

localDevRouter.post("/classes/:classId/chat", (req: Request, res: Response) => {
  const db = readDb();
  db.classDetail.chatMessages.push({
    id: `msg-${Date.now()}`,
    senderName: db.students[0].user.name,
    senderRole: "STUDENT",
    message: String(req.body?.message || ""),
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  res.json(db.classDetail);
});

localDevRouter.post("/classes/:classId/doubts", (req: Request, res: Response) => {
  const db = readDb();
  db.classDetail.doubts.unshift({
    id: `dbt-${Date.now()}`,
    question: String(req.body?.question || ""),
    status: "PENDING",
    slide: { slideNumber: 1 },
  });
  writeDb(db);
  res.json(db.classDetail);
});

localDevRouter.post("/classes/:classId/vote", (req: Request, res: Response) => {
  const db = readDb();
  const opt = db.classDetail.polls[0]?.options.find((o) => o.id === req.body?.optionId);
  if (opt) opt._count.responses += 1;
  writeDb(db);
  res.json(db.classDetail);
});

// --- Admin Dashboard & Settings ---
localDevRouter.get("/admin/dashboard", (_req: Request, res: Response) => {
  const db = readDb();
  res.json({
    metrics: {
      totalUsers: db.users.length,
      totalStudents: db.students.length,
      totalFaculty: db.faculty.length,
      activeBatches: db.batches.length,
      liveClasses: db.schedules.filter((s) => s.status === "LIVE").length,
      totalChannels: db.channels.length,
      totalVideos: db.videos.length,
    },
  });
});

localDevRouter.get("/admin/activity-logs", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.activityLogs);
});

localDevRouter.get("/admin/site-settings", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.siteSettings);
});

localDevRouter.put("/admin/site-settings", (req: Request, res: Response) => {
  const db = readDb();
  db.siteSettings = { ...db.siteSettings, ...req.body };
  writeDb(db);
  res.json(db.siteSettings);
});

// --- Banners ---
localDevRouter.get("/banners", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.banners);
});

localDevRouter.post("/banners", (req: Request, res: Response) => {
  const db = readDb();
  const created = { id: `ban-${Date.now()}`, isActive: true, platform: "ALL", ...req.body };
  db.banners.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/banners/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.banners.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Banner not found" });
    return;
  }
  db.banners[idx] = { ...db.banners[idx], ...req.body };
  writeDb(db);
  res.json(db.banners[idx]);
});

localDevRouter.delete("/banners/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.banners = db.banners.filter((b) => b.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// --- Management: Categories / Goals ---
localDevRouter.get("/management/categories", (_req: Request, res: Response) => {
  const db = readDb();
  const list = [...db.categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      ...c,
      _count: {
        courses: db.courses.filter((crs) => crs.categoryId === c.id).length,
        batches: db.batches.filter((b) => b.categoryId === c.id).length,
      },
    }));
  res.json(list);
});

localDevRouter.post("/management/categories", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `cat-${Date.now()}`,
    name: String(req.body?.name || "New Goal"),
    slug: String(req.body?.slug || "new-goal"),
    description: req.body?.description ? String(req.body.description) : "",
    group: req.body?.group === "COMPETITIVE" ? "COMPETITIVE" : "SCHOOL",
    sortOrder: Number(req.body?.sortOrder) || db.categories.length + 1,
    isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
  };
  db.categories.push(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/management/categories/:id", (req: Request, res: Response) => {
  const db = readDb();
  const cat = db.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  if (req.body?.name !== undefined) cat.name = String(req.body.name);
  if (req.body?.slug !== undefined) cat.slug = String(req.body.slug);
  if (req.body?.description !== undefined) cat.description = String(req.body.description);
  if (req.body?.group !== undefined) cat.group = req.body.group === "COMPETITIVE" ? "COMPETITIVE" : "SCHOOL";
  if (req.body?.sortOrder !== undefined) cat.sortOrder = Number(req.body.sortOrder);
  if (req.body?.isActive !== undefined) cat.isActive = Boolean(req.body.isActive);
  writeDb(db);
  res.json(cat);
});

localDevRouter.delete("/management/categories/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.categories = db.categories.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// --- Management: Courses, Subjects, Faculty, Batches, Students, Materials ---
localDevRouter.get("/management/courses", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(
    db.courses.map((c) => ({
      ...c,
      category: { name: db.categories.find((cat) => cat.id === c.categoryId)?.name || "General" },
      _count: { batches: db.batches.filter((b) => b.courseId === c.id).length, subjects: db.subjects.length },
    }))
  );
});

localDevRouter.get("/management/subjects", (_req: Request, res: Response) => {
  res.json(readDb().subjects);
});

localDevRouter.post("/management/subjects", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `sub-${Date.now()}`,
    name: String(req.body?.name || "Subject"),
    code: String(req.body?.code || `SUB-${Date.now()}`),
    course: { title: "General" },
  };
  db.subjects.push(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.get("/management/faculty", (_req: Request, res: Response) => {
  res.json(readDb().faculty);
});

localDevRouter.post("/management/faculty", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `fac-${Date.now()}`,
    employeeCode: `FAC-${Math.floor(100 + Math.random() * 900)}`,
    specialization: String(req.body?.specialization || ""),
    qualification: String(req.body?.qualification || ""),
    subjects: [],
    user: {
      name: String(req.body?.name || "New Faculty"),
      mobile: String(req.body?.mobile || ""),
      email: String(req.body?.email || ""),
      avatarUrl: String(req.body?.avatarUrl || ""),
    },
    batchSubjects: [],
    _count: { schedules: 0 },
  };
  db.faculty.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/management/faculty/:id", (req: Request, res: Response) => {
  const db = readDb();
  const fac = db.faculty.find((f) => f.id === req.params.id);
  if (!fac) {
    res.status(404).json({ error: "Faculty not found" });
    return;
  }
  if (req.body?.name !== undefined) fac.user.name = String(req.body.name);
  if (req.body?.mobile !== undefined) fac.user.mobile = String(req.body.mobile);
  if (req.body?.email !== undefined) fac.user.email = String(req.body.email);
  if (req.body?.avatarUrl !== undefined) fac.user.avatarUrl = String(req.body.avatarUrl);
  if (req.body?.specialization !== undefined) fac.specialization = String(req.body.specialization);
  if (req.body?.qualification !== undefined) fac.qualification = String(req.body.qualification);
  writeDb(db);
  res.json(fac);
});

localDevRouter.delete("/management/faculty/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.faculty = db.faculty.filter((f) => f.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/management/batches", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.batches.map((b) => enrichBatchForAdmin(db, b)));
});

localDevRouter.post("/management/batches", (req: Request, res: Response) => {
  const db = readDb();
  const catId = String(req.body?.categoryId || db.categories[0]?.id || "cat-1");
  const crsId = String(req.body?.courseId || db.courses[0]?.id || "crs-1");
  const created = {
    id: `bat-${Date.now()}`,
    categoryId: catId,
    courseId: crsId,
    name: String(req.body?.name || "New Batch"),
    code: String(req.body?.code || `JKR-${Date.now().toString().slice(-4)}`),
    tagline: String(req.body?.description || "Structured Live Batch"),
    description: String(req.body?.description || ""),
    language: "HINGLISH",
    fee: String(req.body?.fee ?? "4999"),
    discount: String(req.body?.discount ?? "0"),
    visibility: String(req.body?.visibility || "PUBLIC"),
    thumbnailUrl: String(req.body?.thumbnailUrl || ""),
    startDate: String(req.body?.startDate || new Date().toISOString().slice(0, 10)),
    endDate: String(req.body?.endDate || ""),
    subjectTeachers: Array.isArray(req.body?.subjectTeachers) ? req.body.subjectTeachers : [],
    facultyProfiles: Array.isArray(req.body?.facultyProfiles) ? req.body.facultyProfiles : [],
    highlights: Array.isArray(req.body?.highlights) ? req.body.highlights : [],
  };
  db.batches.unshift(created);
  writeDb(db);
  res.status(201).json(enrichBatchForAdmin(db, created));
});

localDevRouter.patch("/management/batches/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.batches.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }
  const current = db.batches[idx];
  db.batches[idx] = {
    ...current,
    ...req.body,
    fee: req.body?.fee !== undefined ? String(req.body.fee) : current.fee,
    discount: req.body?.discount !== undefined ? String(req.body.discount) : current.discount,
  };
  writeDb(db);
  res.json(enrichBatchForAdmin(db, db.batches[idx]));
});

localDevRouter.delete("/management/batches/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.batches = db.batches.filter((b) => b.id !== req.params.id);
  db.schedules = db.schedules.filter((s) => s.batchId !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/management/students", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(
    db.students.map((s) => ({
      ...s,
      enrollments: s.enrollments.map((e) => {
        const b = db.batches.find((item) => item.id === e.batchId);
        return { batch: { name: b?.name || "Batch", code: b?.code || "" } };
      }),
    }))
  );
});

localDevRouter.post("/management/enrollments", (req: Request, res: Response) => {
  const db = readDb();
  const batchId = String(req.body?.batchId || "");
  const stu = db.students.find((s) => s.id === req.body?.studentId) || db.students[0];
  if (batchId && !stu.enrollments.some((e) => e.batchId === batchId)) {
    stu.enrollments.unshift({ batchId });
    writeDb(db);
  }
  res.status(201).json({ ok: true });
});

localDevRouter.get("/management/study-materials", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(
    db.materials.map((m) => ({
      ...m,
      batch: { name: db.batches.find((b) => b.id === m.batchId)?.name || "Batch" },
    }))
  );
});

localDevRouter.post("/management/study-materials", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `mat-${Date.now()}`,
    batchId: String(req.body?.batchId || db.batches[0]?.id || ""),
    title: String(req.body?.title || "Study Notes"),
    fileType: String(req.body?.fileType || "PDF"),
    fileUrl: String(req.body?.fileUrl || "https://example.com/notes.pdf"),
  };
  db.materials.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

// --- Schedules & Studios ---
localDevRouter.get("/schedules/studios", (_req: Request, res: Response) => {
  res.json(readDb().studios);
});

localDevRouter.get("/schedules", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(db.schedules.map((s) => enrichSchedule(db, s)));
});

localDevRouter.post("/schedules", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `sch-${Date.now()}`,
    batchId: String(req.body?.batchId || db.batches[0]?.id || ""),
    subjectId: String(req.body?.subjectId || db.subjects[0]?.id || "sub-1"),
    facultyId: String(req.body?.facultyId || db.faculty[0]?.id || "fac-1"),
    studioId: String(req.body?.studioId || db.studios[0]?.id || "std-1"),
    scheduleCode: String(Math.floor(1000 + Math.random() * 9000)),
    topic: String(req.body?.topic || "Live Lecture"),
    date: String(req.body?.date || new Date().toISOString().slice(0, 10)),
    startTime: String(req.body?.startTime || "18:00"),
    endTime: String(req.body?.endTime || "19:30"),
    status: "SCHEDULED",
    livePlatform: String(req.body?.livePlatform || "Secure Video"),
    boardType: (req.body?.boardType || "Note 3") as "Note 3" | "JK Whiteboard",
    enableChat: req.body?.enableChat !== false,
    enableDoubt: req.body?.enableDoubt !== false,
    classSession: { id: `cls-${Date.now()}`, liveStatus: "SCHEDULED" },
  };
  db.schedules.unshift(created);
  writeDb(db);
  res.status(201).json(enrichSchedule(db, created));
});

localDevRouter.patch("/schedules/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.schedules.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  db.schedules[idx] = { ...db.schedules[idx], ...req.body };
  writeDb(db);
  res.json(enrichSchedule(db, db.schedules[idx]));
});

localDevRouter.delete("/schedules/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.schedules = db.schedules.filter((s) => s.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// --- Schedule Chat & Comments Controls ---
localDevRouter.get("/schedules/:id/controls", (_req: Request, res: Response) => {
  const db = readDb();
  res.json({
    blockedUsers: [],
    chatMessages: (db.classDetail.chatMessages || []).map((m) => ({
      id: m.id,
      senderName: m.senderName,
      mobile: "7777777777",
      message: m.message,
      time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    })),
    comments: (db.classDetail.doubts || []).map((d) => ({
      id: d.id,
      author: "Student",
      text: d.question,
      resolved: d.status === "RESOLVED",
      time: "Today",
    })),
  });
});

localDevRouter.post("/schedules/:id/chat/block", (_req: Request, res: Response) => {
  res.json({ blockedUsers: [], chatMessages: [], comments: [] });
});

localDevRouter.delete("/schedules/:id/chat/:msgId", (req: Request, res: Response) => {
  const db = readDb();
  db.classDetail.chatMessages = (db.classDetail.chatMessages || []).filter((m) => m.id !== req.params.msgId);
  writeDb(db);
  res.json({ blockedUsers: [], chatMessages: [], comments: [] });
});

localDevRouter.post("/schedules/:id/comments", (req: Request, res: Response) => {
  const db = readDb();
  const doubt = (db.classDetail.doubts || []).find((d) => d.id === req.body?.commentId);
  if (doubt) doubt.status = req.body?.resolved ? "RESOLVED" : "PENDING";
  writeDb(db);
  res.json({ blockedUsers: [], chatMessages: [], comments: [] });
});

localDevRouter.delete("/schedules/:id/comments/:commentId", (req: Request, res: Response) => {
  const db = readDb();
  db.classDetail.doubts = (db.classDetail.doubts || []).filter((d) => d.id !== req.params.commentId);
  writeDb(db);
  res.json({ blockedUsers: [], chatMessages: [], comments: [] });
});

// --- Videos, Channels, Users, Roles, Notifications, Payments ---
localDevRouter.get("/secure-videos", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(
    db.videos.map((v) => ({
      ...v,
      batch: { name: db.batches.find((b) => b.id === v.batchId)?.name || "Batch" },
    }))
  );
});

localDevRouter.post("/secure-videos", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `vid-${Date.now()}`,
    batchId: String(req.body?.batchId || db.batches[0]?.id || ""),
    title: String(req.body?.title || "Recorded Lecture"),
    playbackUrl: String(req.body?.playbackUrl || ""),
    isPublished: true,
    createdAt: new Date().toISOString(),
  };
  db.videos.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/secure-videos/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.videos.findIndex((v) => v.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Video not found" });
    return;
  }
  db.videos[idx] = { ...db.videos[idx], ...req.body };
  writeDb(db);
  res.json(db.videos[idx]);
});

localDevRouter.delete("/secure-videos/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.videos = db.videos.filter((v) => v.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/secure-live/channels", (_req: Request, res: Response) => {
  res.json(readDb().channels);
});

localDevRouter.post("/secure-live/channels", (req: Request, res: Response) => {
  const db = readDb();
  const created = { id: `chn-${Date.now()}`, isActive: true, ...req.body };
  db.channels.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/secure-live/channels/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.channels.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  db.channels[idx] = { ...db.channels[idx], ...req.body };
  writeDb(db);
  res.json(db.channels[idx]);
});

localDevRouter.delete("/secure-live/channels/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.channels = db.channels.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/users", (_req: Request, res: Response) => {
  const db = readDb();
  res.json({ data: db.users, meta: { totalPages: 1, total: db.users.length } });
});

localDevRouter.post("/users", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `usr-${Date.now()}`,
    userCode: `JKR-USR-${Math.floor(1000 + Math.random() * 9000)}`,
    name: String(req.body?.name || "User"),
    mobile: String(req.body?.mobile || ""),
    email: String(req.body?.email || ""),
    status: "ACTIVE",
    registeredAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    role: { code: String(req.body?.roleCode || "STUDENT"), name: String(req.body?.roleCode || "Student") },
  };
  db.users.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/users/:id", (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  db.users[idx] = { ...db.users[idx], ...req.body };
  writeDb(db);
  res.json(db.users[idx]);
});

localDevRouter.delete("/users/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.users = db.users.filter((u) => u.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/users/roles/all", (_req: Request, res: Response) => {
  const db = readDb();
  res.json({ roles: db.roles, permissions: db.permissions });
});

localDevRouter.post("/users/roles", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `role-${Date.now()}`,
    code: String(req.body?.code || "CUSTOM_ROLE").toUpperCase(),
    name: String(req.body?.name || "Custom Role"),
    description: String(req.body?.description || ""),
    isSystem: false,
    _count: { users: 0 },
    permissions: [],
  };
  db.roles.push(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.patch("/users/roles/:id/permissions", (req: Request, res: Response) => {
  const db = readDb();
  const role = db.roles.find((r) => r.id === req.params.id);
  if (!role) {
    res.status(404).json({ error: "Role not found" });
    return;
  }
  const ids: string[] = Array.isArray(req.body?.permissionIds) ? req.body.permissionIds : [];
  (role as { permissions: { permission: (typeof db.permissions)[number] }[] }).permissions = db.permissions
    .filter((p) => ids.includes(p.id))
    .map((p) => ({ permission: p }));
  writeDb(db);
  res.json(role);
});

localDevRouter.delete("/users/roles/:id", (req: Request, res: Response) => {
  const db = readDb();
  db.roles = db.roles.filter((r) => r.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

localDevRouter.get("/admin/notifications", (_req: Request, res: Response) => {
  res.json(readDb().notifications);
});

localDevRouter.post("/admin/notifications", (req: Request, res: Response) => {
  const db = readDb();
  const created = {
    id: `not-${Date.now()}`,
    title: String(req.body?.title || "Announcement"),
    body: String(req.body?.body || ""),
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(created);
  writeDb(db);
  res.status(201).json(created);
});

localDevRouter.get("/admin/payments", (_req: Request, res: Response) => {
  const db = readDb();
  res.json(
    db.payments.map((p) => ({
      ...p,
      currency: "INR",
      student: { user: db.students.find((s) => s.id === p.studentId)?.user || db.students[0].user },
      batch: { name: db.batches.find((b) => b.id === p.batchId)?.name || "Batch" },
    }))
  );
});
