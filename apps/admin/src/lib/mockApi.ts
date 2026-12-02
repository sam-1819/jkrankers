// Frontend-only mock data & in-memory state for JK Rankers Admin Panel.
// Used automatically when the backend API (port 4000) is unreachable or in frontend-only mode.

const nowIso = () => new Date().toISOString();
const STORAGE_KEY = "jkr_admin_mock_state_v1";

const initialState = {
  profile: {
    id: "usr-admin-1",
    userCode: "JKR-ADM-0001",
    name: "Sameer Khan",
    mobile: "9999999999",
    email: "admin@jkrankers.com",
    status: "ACTIVE",
    registeredAt: "2026-01-10T09:00:00.000Z",
    lastLoginAt: nowIso(),
    role: { code: "SUPER_ADMIN", name: "Super Admin" },
    permissions: [
      "users.manage",
      "roles.manage",
      "batches.manage",
      "schedules.manage",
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
      permissions: [
        { permission: { id: "p1", code: "users.manage", name: "Manage Users", module: "Users" } },
        { permission: { id: "p2", code: "roles.manage", name: "Manage Roles", module: "Users" } },
        { permission: { id: "p3", code: "batches.manage", name: "Manage Batches", module: "Management" } },
        { permission: { id: "p4", code: "schedules.manage", name: "Manage Schedules", module: "Live" } },
        { permission: { id: "p5", code: "live.control", name: "Control Live Classes", module: "Studio" } },
        { permission: { id: "p6", code: "videos.manage", name: "Manage Secure Videos", module: "Media" } },
        { permission: { id: "p7", code: "payments.view", name: "View Payments", module: "Finance" } },
        { permission: { id: "p8", code: "reports.view", name: "View Reports", module: "Analytics" } },
      ],
    },
    {
      id: "role-2",
      code: "FACULTY",
      name: "Faculty",
      description: "Live teaching, slide annotations, doubts & polls",
      isSystem: true,
      _count: { users: 18 },
      permissions: [
        { permission: { id: "p4", code: "schedules.manage", name: "Manage Schedules", module: "Live" } },
        { permission: { id: "p5", code: "live.control", name: "Control Live Classes", module: "Studio" } },
      ],
    },
    {
      id: "role-3",
      code: "STUDENT",
      name: "Student",
      description: "Enrolled learner access",
      isSystem: true,
      _count: { users: 1216 },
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
      lastLoginAt: "2026-12-01T18:30:00.000Z",
      role: { code: "SUPER_ADMIN", name: "Super Admin" },
    },
    {
      id: "usr-fac-1",
      userCode: "JKR-FAC-0102",
      name: "Dr. Aarav Sharma",
      mobile: "9811122233",
      email: "aarav@jkrankers.com",
      status: "ACTIVE",
      registeredAt: "2026-01-14T10:30:00.000Z",
      lastLoginAt: "2026-12-01T16:15:00.000Z",
      role: { code: "FACULTY", name: "Faculty" },
    },
    {
      id: "usr-fac-2",
      userCode: "JKR-FAC-0103",
      name: "Prof. Meera Nair",
      mobile: "9822233344",
      email: "meera@jkrankers.com",
      status: "ACTIVE",
      registeredAt: "2026-01-18T11:15:00.000Z",
      lastLoginAt: "2026-11-30T19:45:00.000Z",
      role: { code: "FACULTY", name: "Faculty" },
    },
    {
      id: "usr-stu-1",
      userCode: "JKR-STU-1041",
      name: "Riya Verma",
      mobile: "7777777777",
      email: "riya.verma@student.jkrankers.com",
      status: "ACTIVE",
      registeredAt: "2026-02-02T08:00:00.000Z",
      lastLoginAt: "2026-12-01T12:10:00.000Z",
      role: { code: "STUDENT", name: "Student" },
    },
    {
      id: "usr-stu-2",
      userCode: "JKR-STU-1042",
      name: "Kabir Malhotra",
      mobile: "7888888888",
      email: "kabir@student.jkrankers.com",
      status: "ACTIVE",
      registeredAt: "2026-02-05T14:20:00.000Z",
      lastLoginAt: "2026-11-28T09:20:00.000Z",
      role: { code: "STUDENT", name: "Student" },
    },
  ],
  categories: [
    {
      id: "cat-1",
      name: "Class 9th",
      slug: "class-9th",
      description: "Class 9 Science, Maths Boards & Olympiad foundation",
      group: "SCHOOL" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 1,
      isActive: true,
      _count: { courses: 1, batches: 1 },
    },
    {
      id: "cat-2",
      name: "10th",
      slug: "10th",
      description: "Class 10 Board Exam mastery + NTSE preparation",
      group: "SCHOOL" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 2,
      isActive: true,
      _count: { courses: 1, batches: 1 },
    },
    {
      id: "cat-3",
      name: "Science 11th",
      slug: "science-11th",
      description: "Class 11 PCB & PCM Boards + strong core concepts",
      group: "SCHOOL" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 3,
      isActive: true,
      _count: { courses: 1, batches: 1 },
    },
    {
      id: "cat-4",
      name: "Science 12th",
      slug: "science-12th",
      description: "Class 12 Boards full syllabus, practicals & PYQs",
      group: "SCHOOL" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 4,
      isActive: true,
      _count: { courses: 1, batches: 1 },
    },
    {
      id: "cat-5",
      name: "NEET",
      slug: "neet",
      description: "Complete NCERT line-by-line NEET UG medical preparation",
      group: "COMPETITIVE" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 5,
      isActive: true,
      _count: { courses: 1, batches: 1 },
    },
    {
      id: "cat-6",
      name: "IITJEE",
      slug: "iitjee",
      description: "JEE Main & Advanced live lectures, DPPs & AITS tests",
      group: "COMPETITIVE" as "SCHOOL" | "COMPETITIVE",
      sortOrder: 6,
      isActive: true,
      _count: { courses: 1, batches: 2 },
    },
  ],
  courses: [
    {
      id: "crs-1",
      title: "Lakshya IITJEE 2027",
      code: "JEE-27",
      price: "4999",
      category: { name: "IITJEE" },
      _count: { batches: 2, subjects: 3 },
    },
    {
      id: "crs-2",
      title: "Yakeen NEET 2027",
      code: "NEET-27",
      price: "4499",
      category: { name: "NEET" },
      _count: { batches: 1, subjects: 3 },
    },
    {
      id: "crs-3",
      title: "Arjuna Science 11th",
      code: "ARJ-11",
      price: "3499",
      category: { name: "Science 11th" },
      _count: { batches: 1, subjects: 2 },
    },
  ],
  subjects: [
    { id: "sub-1", name: "Physics", code: "PHY-101", course: { title: "Lakshya JEE 2027" } },
    { id: "sub-2", name: "Chemistry", code: "CHM-201", course: { title: "Yakeen NEET 2027" } },
    { id: "sub-3", name: "Mathematics", code: "MTH-101", course: { title: "Lakshya JEE 2027" } },
    { id: "sub-4", name: "Biology", code: "BIO-101", course: { title: "Yakeen NEET 2027" } },
    { id: "sub-5", name: "English", code: "ENG-101", course: { title: "Foundation" } },
  ],
  faculty: [
    {
      id: "fac-1",
      employeeCode: "FAC-102",
      subjects: [{ id: "sub-1", name: "Physics" }],
      user: {
        id: "usr-fac-1",
        userCode: "JKR-FAC-0102",
        name: "Dr. Aarav Sharma",
        mobile: "9811122233",
        email: "aarav@jkrankers.com",
        status: "ACTIVE",
      },
      batchSubjects: [
        { batch: { id: "bat-1", name: "Lakshya JEE Batch A1" }, subject: { id: "sub-1", name: "Physics" } },
      ],
      _count: { schedules: 14 },
    },
    {
      id: "fac-2",
      employeeCode: "FAC-103",
      subjects: [
        { id: "sub-2", name: "Chemistry" },
        { id: "sub-3", name: "Mathematics" },
      ],
      user: {
        id: "usr-fac-2",
        userCode: "JKR-FAC-0103",
        name: "Prof. Meera Nair",
        mobile: "9822233344",
        email: "meera@jkrankers.com",
        status: "ACTIVE",
      },
      batchSubjects: [
        { batch: { id: "bat-2", name: "Yakeen NEET Dropper Pro" }, subject: { id: "sub-2", name: "Chemistry" } },
      ],
      _count: { schedules: 11 },
    },
  ],
  students: [
    {
      id: "stu-1",
      rollNumber: "JKR-27-001",
      targetExam: "JEE Advanced 2027",
      user: {
        id: "usr-stu-1",
        userCode: "JKR-STU-1041",
        name: "Riya Verma",
        mobile: "7777777777",
        email: "riya.verma@student.jkrankers.com",
        status: "ACTIVE",
      },
      enrollments: [{ batch: { name: "Lakshya JEE Batch A1", code: "LKS-JEE-A1" } }],
    },
    {
      id: "stu-2",
      rollNumber: "JKR-27-002",
      targetExam: "NEET UG 2027",
      user: {
        id: "usr-stu-2",
        userCode: "JKR-STU-1042",
        name: "Kabir Malhotra",
        mobile: "7888888888",
        email: "kabir@student.jkrankers.com",
        status: "ACTIVE",
      },
      enrollments: [{ batch: { name: "Yakeen NEET Dropper Pro", code: "YKN-NEET-P1" } }],
    },
  ],
  batches: [
    {
      id: "bat-1",
      categoryId: "cat-6",
      name: "Lakshya IITJEE Batch A1",
      code: "JKR-JEE-601",
      fee: "4999",
      discount: "20",
      visibility: "PUBLIC",
      thumbnailUrl: "",
      startDate: "2026-04-15",
      endDate: "2027-03-31",
      description: "Full JEE Main & Advanced syllabus with daily DPPs, live doubt solving, and Sunday tests.",
      subjectTeachers: [
        { subjectId: "sub-1", subjectName: "Physics", facultyId: "fac-1", facultyName: "Dr. Aarav Sharma" },
        { subjectId: "sub-3", subjectName: "Mathematics", facultyId: "fac-2", facultyName: "Prof. Meera Nair" },
      ],
      category: { id: "cat-6", name: "IITJEE" },
      course: { title: "Lakshya IITJEE 2027" },
      _count: { enrollments: 412, schedules: 24 },
    },
    {
      id: "bat-2",
      categoryId: "cat-5",
      name: "Yakeen NEET Target Batch",
      code: "JKR-NEET-501",
      fee: "4499",
      discount: "15",
      visibility: "PUBLIC",
      thumbnailUrl: "",
      startDate: "2026-05-01",
      endDate: "2027-04-30",
      description: "Complete NEET UG batch covering NCERT Physics, Chemistry, and Biology line by line.",
      subjectTeachers: [
        { subjectId: "sub-2", subjectName: "Chemistry", facultyId: "fac-2", facultyName: "Prof. Meera Nair" },
      ],
      category: { id: "cat-5", name: "NEET" },
      course: { title: "Yakeen NEET 2027" },
      _count: { enrollments: 589, schedules: 30 },
    },
    {
      id: "bat-3",
      categoryId: "cat-3",
      name: "Arjuna Science 11th Batch",
      code: "JKR-11S-301",
      fee: "3499",
      discount: "10",
      visibility: "PUBLIC",
      thumbnailUrl: "",
      startDate: "2026-05-05",
      endDate: "2027-02-28",
      description: "Strong conceptual Science 11th program for school boards, JEE, and NEET.",
      subjectTeachers: [
        { subjectId: "sub-1", subjectName: "Physics", facultyId: "fac-1", facultyName: "Dr. Aarav Sharma" },
      ],
      category: { id: "cat-3", name: "Science 11th" },
      course: { title: "Arjuna Science 11th" },
      _count: { enrollments: 215, schedules: 18 },
    },
  ],
  materials: [
    {
      id: "mat-1",
      title: "Electrostatics DPP-04 (Solved)",
      fileType: "PDF",
      fileUrl: "https://example.com/dpp-04.pdf",
      batch: { name: "Lakshya JEE Batch A1" } as { name: string } | null,
      subject: { name: "Physics" },
      createdAt: nowIso(),
    },
    {
      id: "mat-2",
      title: "GOC Resonance & Isomerism Notes",
      fileType: "PDF",
      fileUrl: "https://example.com/goc-notes.pdf",
      batch: { name: "Yakeen NEET Dropper Pro" },
      subject: { name: "Organic Chemistry" },
      createdAt: nowIso(),
    },
  ],
  studios: [
    { id: "std-1", name: "Studio Alpha (4K Smartboard)" },
    { id: "std-2", name: "Studio Beta (Green Screen)" },
  ],
  schedules: [
    {
      id: "sch-1",
      batchId: "bat-1",
      scheduleCode: "4821",
      topic: "Gauss Law & Electric Flux Applications",
      date: "2026-12-01",
      startTime: "18:00",
      endTime: "19:30",
      actualStartTime: "18:05",
      actualEndTime: "",
      status: "LIVE",
      livePlatform: "AWS Video",
      liveUrl: "https://cdn.jkrankers.com/live/primary.m3u8",
      thumbnailUrl: "",
      boardType: "Note 3",
      enableChat: true,
      enableDoubt: true,
      dppTitle: "Gauss Law DPP-01",
      dppUrl: "https://example.com/dpp-01.pdf",
      notesTitle: "Gauss Law Lecture Notes",
      notesUrl: "https://example.com/notes-01.pdf",
      testTitle: "",
      testUrl: "",
      batch: { id: "bat-1", name: "Lakshya JEE Batch A1" },
      subject: { name: "Physics" },
      faculty: { user: { name: "Dr. Aarav Sharma" } },
      studio: { name: "Studio Alpha (4K Smartboard)" },
      classSession: { id: "cls-1", liveStatus: "LIVE" },
    },
    {
      id: "sch-2",
      batchId: "bat-2",
      scheduleCode: "7394",
      topic: "SN1 vs SN2 Stereochemistry Deep Dive",
      date: "2026-12-01",
      startTime: "20:00",
      endTime: "21:30",
      actualStartTime: "",
      actualEndTime: "",
      status: "SCHEDULED",
      livePlatform: "Youtube",
      liveUrl: "https://youtube.com/live/demo-stream",
      thumbnailUrl: "",
      boardType: "JK Whiteboard",
      enableChat: true,
      enableDoubt: true,
      dppTitle: "Reaction Mechanisms DPP",
      dppUrl: "https://example.com/dpp-02.pdf",
      notesTitle: "SN1 SN2 Class Notes",
      notesUrl: "https://example.com/notes-02.pdf",
      testTitle: "",
      testUrl: "",
      batch: { id: "bat-2", name: "Yakeen NEET Dropper Pro" },
      subject: { name: "Chemistry" },
      faculty: { user: { name: "Prof. Meera Nair" } },
      studio: { name: "Studio Beta (Green Screen)" },
      classSession: { id: "cls-2", liveStatus: "NOT_STARTED" },
    },
  ],
  scheduleControls: {} as Record<
    string,
    {
      blockedUsers: { name: string; mobile: string }[];
      chatMessages: { id: string; senderName: string; mobile: string; message: string; time: string }[];
      comments: { id: string; author: string; text: string; reply?: string; resolved: boolean; time: string }[];
    }
  >,
  channels: [
    {
      id: "chn-1",
      name: "Srinagar101",
      awsRegion: "ap-south-1",
      ingestUrl: "rtmps://live-srinagar.jkrankers.com/app",
      streamKey: "sk_live_srinagar101",
      playbackUrl: "https://cdn.jkrankers.com/live/srinagar101.m3u8",
      channelType: "AWS_IVS_MANUAL",
      isActive: true,
      updatedAt: "2026-12-01T18:05:00.000Z",
      studio: { id: "std-1", name: "Studio Alpha (4K Smartboard)" },
    },
    {
      id: "chn-2",
      name: "Srinagar102",
      awsRegion: "ap-south-1",
      ingestUrl: "rtmps://live-srinagar-2.jkrankers.com/app",
      streamKey: "sk_live_srinagar102",
      playbackUrl: "https://cdn.jkrankers.com/live/srinagar102.m3u8",
      channelType: "AWS_MEDIALIVE",
      isActive: false,
      updatedAt: "2026-11-30T14:20:00.000Z",
      studio: { id: "std-2", name: "Studio Beta (Green Screen)" },
    },
  ],
  videos: [
    {
      id: "vid-1",
      title: "Rotational Dynamics Lecture 09",
      description: "Moment of inertia & parallel axis theorem PYQs",
      sourceType: "LIVE_RECORDING" as "LIVE_RECORDING" | "MANUAL_UPLOAD",
      processingStatus: "READY" as "PROCESSING" | "READY",
      thumbnailUrl: "",
      duration: "1h 24m",
      resolution: "1080p",
      subjectName: "Physics",
      facultyName: "Dr. Aarav Sharma",
      playbackUrl: "https://cdn.jkrankers.com/vod/rot-09/master.mpd",
      rawUrl: "https://cdn.jkrankers.com/vod/rot-09/raw.mp4",
      isPublished: true,
      batch: { name: "Lakshya JEE Batch A1" } as { name: string } | null,
      classSession: {
        schedule: { topic: "Rotational Dynamics", scheduleCode: "3910", thumbnailUrl: "" as string | null },
      },
      createdAt: "2026-11-28T10:30:00.000Z",
    },
    {
      id: "vid-2",
      title: "Chemical Bonding Masterclass",
      description: "VSEPR & Molecular Orbital Theory",
      sourceType: "MANUAL_UPLOAD" as "LIVE_RECORDING" | "MANUAL_UPLOAD",
      processingStatus: "READY" as "PROCESSING" | "READY",
      thumbnailUrl: "",
      duration: "58m",
      resolution: "1080p",
      subjectName: "Chemistry",
      facultyName: "Prof. Meera Nair",
      playbackUrl: "https://cdn.jkrankers.com/vod/chem-bond/master.mpd",
      rawUrl: "https://cdn.jkrankers.com/vod/chem-bond/raw.mp4",
      isPublished: true,
      batch: { name: "Yakeen NEET Dropper Pro" } as { name: string } | null,
      classSession: null as {
        schedule: { topic: string; scheduleCode: string; thumbnailUrl?: string | null };
      } | null,
      createdAt: "2026-11-30T15:45:00.000Z",
    },
    {
      id: "vid-3",
      title: "Gauss Law & Electric Flux Live Recording",
      description: "Auto-recorded from live class • transcoding HLS/DASH segments",
      sourceType: "LIVE_RECORDING" as "LIVE_RECORDING" | "MANUAL_UPLOAD",
      processingStatus: "PROCESSING" as "PROCESSING" | "READY",
      thumbnailUrl: "",
      duration: "1h 15m",
      resolution: "1080p",
      subjectName: "Physics",
      facultyName: "Dr. Aarav Sharma",
      playbackUrl: "https://cdn.jkrankers.com/vod/gauss-law-01/master.mpd",
      rawUrl: "https://cdn.jkrankers.com/vod/gauss-law-01/raw.mp4",
      isPublished: false,
      batch: { name: "Lakshya JEE Batch A1" } as { name: string } | null,
      classSession: {
        schedule: {
          topic: "Gauss Law & Electric Flux Applications",
          scheduleCode: "4821",
          thumbnailUrl: "" as string | null,
        },
      },
      createdAt: "2026-12-01T18:10:00.000Z",
    },
  ],
  notifications: [
    { id: "not-1", title: "Live Class Started: Gauss Law", body: "Batch Lakshya JEE A1 is now live on Studio Alpha.", targetRole: "STUDENT", createdAt: nowIso() },
    { id: "not-2", title: "New DPP-04 Uploaded", body: "Electrostatics DPP-04 PDF has been published to students.", targetRole: "STUDENT", createdAt: nowIso() },
  ],
  payments: [
    {
      id: "pay-1",
      amount: "4999",
      currency: "INR",
      status: "PAID",
      transactionId: "TXN_JKR_984210",
      student: { user: { name: "Riya Verma", mobile: "7777777777" } },
      batch: { name: "Lakshya JEE Batch A1" } as { name: string } | null,
      createdAt: nowIso(),
    },
    {
      id: "pay-2",
      amount: "4499",
      currency: "INR",
      status: "PAID",
      transactionId: "TXN_JKR_984211",
      student: { user: { name: "Kabir Malhotra", mobile: "7888888888" } },
      batch: { name: "Yakeen NEET Dropper Pro" },
      createdAt: nowIso(),
    },
  ],
  activityLogs: [
    { id: "log-1", action: "LIVE_STARTED", entityType: "Schedule #4821", entityId: "sch-1", actor: { name: "Sameer Khan", userCode: "JKR-ADM-0001" }, createdAt: nowIso() },
    { id: "log-2", action: "BATCH_CREATED", entityType: "Lakshya JEE Batch A1", entityId: "bat-1", actor: { name: "Sameer Khan", userCode: "JKR-ADM-0001" }, createdAt: nowIso() },
  ],
  banners: [
    {
      id: "ban-1",
      title: "Lakshya JEE 2027 — Live Batch Admissions Open",
      imageUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#312e81"/></linearGradient></defs><rect width="1200" height="400" fill="url(#g1)"/><text x="72" y="165" fill="#ffffff" font-family="Poppins,sans-serif" font-size="44" font-weight="700">Lakshya JEE 2027 Batch</text><text x="72" y="220" fill="#c7d2fe" font-family="Poppins,sans-serif" font-size="24">Daily Live Classes, Note 3 Smart Notes &amp; AITS Test Series</text><rect x="72" y="260" width="210" height="48" rx="8" fill="#5b5bd6"/><text x="108" y="291" fill="#ffffff" font-family="Poppins,sans-serif" font-size="18" font-weight="600">Explore Batch →</text></svg>`
      )}`,
      targetUrl: "/batches/bat-1",
      platform: "ALL" as "ALL" | "WEB" | "APP",
      isActive: true,
      sortOrder: 1,
      createdAt: nowIso(),
    },
    {
      id: "ban-2",
      title: "All India Test Series — Register Now",
      imageUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#065f46"/></linearGradient></defs><rect width="1200" height="400" fill="url(#g2)"/><text x="72" y="165" fill="#ffffff" font-family="Poppins,sans-serif" font-size="44" font-weight="700">All India Test Series 2027</text><text x="72" y="220" fill="#a7f3d0" font-family="Poppins,sans-serif" font-size="24">Full-Length NTA Pattern Mock Tests &amp; Video Solutions</text><rect x="72" y="260" width="190" height="48" rx="8" fill="#10b981"/><text x="105" y="291" fill="#ffffff" font-family="Poppins,sans-serif" font-size="18" font-weight="600">Join AITS →</text></svg>`
      )}`,
      targetUrl: "/batches/bat-2",
      platform: "ALL" as "ALL" | "WEB" | "APP",
      isActive: true,
      sortOrder: 2,
      createdAt: nowIso(),
    },
  ],
  classDetail: {
    id: "cls-1",
    liveStatus: "LIVE",
    recordingStatus: "RECORDING",
    videoCallUrl: "https://meet.jkrankers.com/cls-1",
    schedule: {
      scheduleCode: "4821",
      topic: "Gauss Law & Electric Flux Applications",
      batch: { name: "Lakshya JEE Batch A1" } as { name: string } | null,
      subject: { name: "Physics" },
      faculty: { user: { name: "Dr. Aarav Sharma", mobile: "9811122233" } },
      studio: { name: "Studio Alpha (4K Smartboard)" },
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
        status: "PENDING",
        student: { user: { name: "Riya Verma", mobile: "7777777777" } },
        slide: { slideNumber: 1, thumbnailUrl: "" },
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
        _count: { responses: 193 },
      },
    ],
    attendances: [
      { id: "att-1", student: { user: { name: "Riya Verma", mobile: "7777777777" } }, joinedAt: nowIso() },
      { id: "att-2", student: { user: { name: "Kabir Malhotra", mobile: "7888888888" } }, joinedAt: nowIso() },
    ],
    chatMessages: [
      { id: "msg-1", senderName: "Dr. Aarav Sharma", senderRole: "FACULTY", message: "Welcome everyone! Let's solve 5 PYQs on Gauss Law." },
      { id: "msg-2", senderName: "Riya Verma", senderRole: "STUDENT", message: "Audio & board are super clear sir!" },
    ],
  },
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
};

let state: typeof initialState = initialState;
let hydrated = false;

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const merged = { ...initialState, ...parsed };
      if (Array.isArray(merged.faculty)) {
        merged.faculty = merged.faculty.map((f: any) => {
          if (Array.isArray(f.subjects) && f.subjects.length > 0) return f;
          const seedMatch = initialState.faculty.find((sf) => sf.id === f.id);
          if (seedMatch?.subjects?.length) {
            return { ...f, subjects: seedMatch.subjects };
          }
          if (Array.isArray(f.batchSubjects) && f.batchSubjects.length > 0) {
            const derived = f.batchSubjects
              .map((bs: any) => {
                const subName = bs?.subject?.name;
                const matched = (merged.subjects || initialState.subjects).find(
                  (s: any) => s.name?.toLowerCase() === String(subName || "").toLowerCase()
                );
                return matched ? { id: matched.id, name: matched.name } : subName ? { id: subName, name: subName } : null;
              })
              .filter(Boolean);
            return { ...f, subjects: derived };
          }
          return { ...f, subjects: [] };
        });
      }
      if (Array.isArray(merged.videos)) {
        merged.videos = merged.videos.map((v: any) => ({
          processingStatus: "READY",
          thumbnailUrl: "",
          duration: "1h 00m",
          resolution: "1080p",
          subjectName: "",
          facultyName: "",
          ...v,
        }));
      }
      if (Array.isArray(merged.channels)) {
        merged.channels = merged.channels.map((c: any) => ({
          updatedAt: "2026-12-01T12:00:00.000Z",
          ...c,
        }));
      }
      merged.siteSettings = {
        ...initialState.siteSettings,
        ...(parsed.siteSettings || {}),
        socialLinks: {
          ...initialState.siteSettings.socialLinks,
          ...(parsed.siteSettings?.socialLinks || {}),
        },
        legal: {
          ...initialState.siteSettings.legal,
          ...(parsed.siteSettings?.legal || {}),
        },
      };
      state = merged;
    }
  } catch {
    // ignore storage errors
  }
}

function persistState() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export async function mockApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  ensureHydrated();
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const cleanPath = path.split("?")[0];
  const result = await handleMockRoute<T>(cleanPath, path, method, body);
  if (method !== "GET") {
    persistState();
  }
  return result;
}

async function handleMockRoute<T>(cleanPath: string, path: string, method: string, body: any): Promise<T> {

  if (cleanPath === "/api/auth/login" && method === "POST") {
    return { token: "demo-admin-jwt-token", user: state.profile } as T;
  }
  if (cleanPath === "/api/auth/me") {
    if (method === "PATCH") {
      state.profile = { ...state.profile, ...body };
    }
    return state.profile as T;
  }

  if (cleanPath === "/api/admin/dashboard") {
    return {
      metrics: {
        totalUsers: state.users.length + 1240,
        totalStudents: 1216,
        totalFaculty: state.faculty.length + 16,
        activeBatches: state.batches.length,
        liveClasses: state.schedules.filter((s) => s.status === "LIVE").length,
        totalChannels: state.channels.length,
        totalVideos: state.videos.length + 84,
      },
    } as T;
  }
  if (cleanPath === "/api/admin/notifications") {
    if (method === "POST") {
      state.notifications.unshift({
        id: `not-${Date.now()}`,
        title: body.title || "Announcement",
        body: body.body || "",
        targetRole: body.targetRole || null,
        createdAt: nowIso(),
      });
    }
    return state.notifications as T;
  }
  if (cleanPath === "/api/admin/payments") return state.payments as T;
  if (cleanPath === "/api/admin/activity-logs") return state.activityLogs as T;
  if (cleanPath === "/api/admin/site-settings") {
    if (method === "PUT" || method === "PATCH") {
      state.siteSettings = {
        ...state.siteSettings,
        ...body,
        socialLinks: {
          ...state.siteSettings.socialLinks,
          ...(body.socialLinks || {}),
        },
        legal: {
          ...state.siteSettings.legal,
          ...(body.legal || {}),
        },
      };
      state.activityLogs.unshift({
        id: `log-${Date.now()}`,
        action: "UPDATED_SITE_SETTINGS",
        entityType: "SiteSettings",
        entityId: "website-footer",
        createdAt: nowIso(),
        actor: { name: state.profile.name, userCode: state.profile.userCode },
      });
    }
    return state.siteSettings as T;
  }

  if (cleanPath === "/api/users") {
    if (method === "POST") {
      const roleMap: Record<string, string> = {
        SUPER_ADMIN: "Super Admin",
        ADMIN: "Admin",
        MANAGER: "Manager",
        FACULTY: "Faculty",
        STUDIO_OPERATOR: "Studio Operator",
        STUDENT: "Student",
      };
      const code = body.roleCode || "STUDENT";
      const matchedRole = state.roles.find((r) => r.code === code);
      const created = {
        id: `usr-${Date.now()}`,
        userCode: `JKR-USR-${Math.floor(1000 + Math.random() * 9000)}`,
        name: body.name || "New User",
        mobile: body.mobile || "9000000000",
        email: body.email || null,
        status: "ACTIVE",
        registeredAt: nowIso(),
        lastLoginAt: nowIso(),
        role: { code, name: matchedRole?.name || roleMap[code] || code },
      };
      state.users.unshift(created);
      return created as T;
    }
    const qs = path.includes("?") ? new URLSearchParams(path.split("?")[1]) : new URLSearchParams();
    const q = (qs.get("search") || "").trim().toLowerCase();
    const role = qs.get("role") || "";
    const status = qs.get("status") || "";
    const sort = qs.get("sort") || "newest";
    const filtered = state.users
      .filter((u) => {
        if (role && u.role.code !== role) return false;
        if (status && u.status !== status) return false;
        if (q) {
          const hay = `${u.name} ${u.mobile} ${u.email || ""} ${u.userCode} ${u.role.name}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "oldest") {
          return new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime();
        }
        if (sort === "name_asc") return a.name.localeCompare(b.name);
        if (sort === "name_desc") return b.name.localeCompare(a.name);
        if (sort === "last_active") {
          const at = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
          const bt = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
          return bt - at;
        }
        if (sort === "role") return a.role.name.localeCompare(b.role.name) || a.name.localeCompare(b.name);
        return new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime();
      });
    return { data: filtered, meta: { totalPages: 1, total: filtered.length } } as T;
  }
  if (cleanPath.startsWith("/api/users/") && !cleanPath.startsWith("/api/users/roles")) {
    const userId = cleanPath.replace("/api/users/", "");
    if (method === "PATCH") {
      const idx = state.users.findIndex((u) => u.id === userId);
      if (idx !== -1) {
        const roleMap: Record<string, string> = {
          SUPER_ADMIN: "Super Admin",
          ADMIN: "Admin",
          MANAGER: "Manager",
          FACULTY: "Faculty",
          STUDIO_OPERATOR: "Studio Operator",
          STUDENT: "Student",
        };
        const matchedRole = body.roleCode ? state.roles.find((r) => r.code === body.roleCode) : undefined;
        const nextRole = body.roleCode
          ? { code: body.roleCode, name: matchedRole?.name || roleMap[body.roleCode] || body.roleCode }
          : state.users[idx].role;
        state.users[idx] = {
          ...state.users[idx],
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.mobile !== undefined ? { mobile: body.mobile } : {}),
          ...(body.email !== undefined ? { email: body.email || null } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          role: nextRole,
        };
        return state.users[idx] as T;
      }
    }
    if (method === "DELETE") {
      state.users = state.users.filter((u) => u.id !== userId);
      return { ok: true } as T;
    }
  }
  if (cleanPath === "/api/users/roles/all") {
    return { roles: state.roles, permissions: state.permissions } as T;
  }
  if (cleanPath === "/api/users/roles" && method === "POST") {
    const code =
      String(body.code || body.name || "CUSTOM_ROLE")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/(^_|_$)/g, "") || `ROLE_${Date.now()}`;
    const permIds: string[] = Array.isArray(body.permissionIds) ? body.permissionIds : [];
    const createdRole = {
      id: `role-${Date.now()}`,
      code,
      name: body.name || code,
      description: body.description || "Custom team role",
      isSystem: false,
      _count: { users: 0 },
      permissions: state.permissions
        .filter((p) => permIds.includes(p.id))
        .map((p) => ({ permission: p })),
    };
    state.roles.push(createdRole);
    return createdRole as T;
  }
  if (cleanPath.startsWith("/api/users/roles/")) {
    const roleId = cleanPath.split("/")[4];
    if (method === "PUT" && roleId) {
      const role = state.roles.find((r) => r.id === roleId);
      if (role && Array.isArray(body.permissionIds)) {
        role.permissions = state.permissions
          .filter((p) => body.permissionIds.includes(p.id))
          .map((p) => ({ permission: p }));
      }
    } else if (method === "DELETE" && roleId) {
      state.roles = state.roles.filter((r) => r.id !== roleId || r.isSystem);
    }
    return { ok: true } as T;
  }

  if (cleanPath === "/api/management/categories") {
    if (method === "POST") {
      state.categories.push({
        id: `cat-${Date.now()}`,
        name: body.name || "New Category",
        slug: body.slug || (body.name || "cat").toLowerCase().replace(/\s+/g, "-"),
        description: body.description || null,
        group: body.group === "COMPETITIVE" ? "COMPETITIVE" : "SCHOOL",
        sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : state.categories.length + 1,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        _count: { courses: 0, batches: 0 },
      });
    }
    return [...state.categories].sort((a, b) => a.sortOrder - b.sortOrder) as T;
  }
  if (cleanPath.startsWith("/api/management/categories/")) {
    const catId = cleanPath.replace("/api/management/categories/", "");
    if (method === "PATCH") {
      const cat = state.categories.find((c) => c.id === catId);
      if (cat) {
        if (body.name !== undefined) cat.name = body.name;
        if (body.slug !== undefined) cat.slug = body.slug;
        if (body.description !== undefined) cat.description = body.description;
        if (body.group !== undefined) (cat as { group?: string }).group = body.group;
        if (body.sortOrder !== undefined) cat.sortOrder = Number(body.sortOrder);
        if (body.isActive !== undefined) cat.isActive = Boolean(body.isActive);
      }
      return cat as T;
    }
    if (method === "DELETE") {
      state.categories = state.categories.filter((c) => c.id !== catId);
      return { ok: true } as T;
    }
  }
  if (cleanPath === "/api/management/courses") {
    if (method === "POST") {
      const cat = state.categories.find((c) => c.id === body.categoryId) || state.categories[0];
      state.courses.push({
        id: `crs-${Date.now()}`,
        title: body.title || "New Course",
        code: body.code || "NEW-01",
        price: String(body.price ?? 0),
        category: { name: cat.name },
        _count: { batches: 0, subjects: 0 },
      });
    }
    return state.courses as T;
  }
  if (cleanPath === "/api/management/subjects") {
    if (method === "POST") {
      const crs = state.courses.find((c) => c.id === body.courseId) || state.courses[0];
      const name = String(body.name || "New Subject").trim();
      const autoPrefix = name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "SUB";
      const createdSubject = {
        id: `sub-${Date.now()}`,
        name,
        code: String(body.code || "").trim() || `${autoPrefix}-${101 + state.subjects.length}`,
        course: { title: (crs || state.courses[0]).title },
      };
      state.subjects.push(createdSubject);
      return createdSubject as T;
    }
    return state.subjects as T;
  }
  if (cleanPath === "/api/management/faculty") {
    if (method === "POST") {
      const id = `fac-${Date.now()}`;
      const userId = `usr-fac-${Date.now()}`;
      const empNum = Math.floor(100 + Math.random() * 900);
      const employeeCode = String(body.employeeCode || "").trim() || `FAC-${empNum}`;
      const userCode = `JKR-FAC-0${empNum}`;
      const name = String(body.name || "New Faculty").trim();
      const mobile = String(body.mobile || "9000000000").trim();
      const email = body.email ? String(body.email).trim() : "";
      const subjectIds: string[] = Array.isArray(body.subjectIds) ? body.subjectIds : [];
      const subjects = state.subjects
        .filter((s) => subjectIds.includes(s.id))
        .map((s) => ({ id: s.id, name: s.name }));

      const createdFac = {
        id,
        employeeCode,
        subjects,
        user: {
          id: userId,
          userCode,
          name,
          mobile,
          email,
          status: body.status || "ACTIVE",
        },
        batchSubjects: [] as { batch: { id: string; name: string }; subject: { id: string; name: string } }[],
        _count: { schedules: 0 },
      };
      state.faculty.unshift(createdFac);
      state.users.unshift({
        id: userId,
        userCode,
        name,
        mobile,
        email,
        status: createdFac.user.status,
        registeredAt: nowIso(),
        lastLoginAt: nowIso(),
        role: { code: "FACULTY", name: "Faculty" },
      });
      return createdFac as T;
    }
    return state.faculty as T;
  }
  if (cleanPath.startsWith("/api/management/faculty/")) {
    const facId = cleanPath.replace("/api/management/faculty/", "");
    if (method === "PATCH") {
      const idx = state.faculty.findIndex((f) => f.id === facId);
      if (idx !== -1) {
        const cur = state.faculty[idx];
        const nextName = body.name !== undefined ? String(body.name).trim() : cur.user.name;
        const nextMobile = body.mobile !== undefined ? String(body.mobile).trim() : cur.user.mobile;
        const nextEmail = body.email !== undefined ? String(body.email).trim() : cur.user.email;
        const nextStatus = body.status !== undefined ? String(body.status) : cur.user.status;

        const nextSubjects = Array.isArray(body.subjectIds)
          ? state.subjects
              .filter((s) => (body.subjectIds as string[]).includes(s.id))
              .map((s) => ({ id: s.id, name: s.name }))
          : cur.subjects || [];

        state.faculty[idx] = {
          ...cur,
          ...(body.employeeCode !== undefined ? { employeeCode: String(body.employeeCode).trim() } : {}),
          subjects: nextSubjects,
          user: {
            ...cur.user,
            name: nextName,
            mobile: nextMobile,
            email: nextEmail,
            status: nextStatus,
          },
        };

        const uIdx = state.users.findIndex((u) => u.id === cur.user.id);
        if (uIdx !== -1) {
          state.users[uIdx] = {
            ...state.users[uIdx],
            name: nextName,
            mobile: nextMobile,
            email: nextEmail || "",
            status: nextStatus,
          };
        }
        return state.faculty[idx] as T;
      }
    }
    if (method === "DELETE") {
      const target = state.faculty.find((f) => f.id === facId);
      state.faculty = state.faculty.filter((f) => f.id !== facId);
      if (target) {
        state.users = state.users.filter((u) => u.id !== target.user.id);
      }
      for (const b of state.batches) {
        b.subjectTeachers = (b.subjectTeachers || []).filter((st) => st.facultyId !== facId);
      }
      return { ok: true } as T;
    }
  }
  if (cleanPath === "/api/management/students") return state.students as T;
  if (cleanPath === "/api/management/batches") {
    if (method === "POST") {
      const cat = state.categories.find((c) => c.id === body.categoryId) || state.categories[0];
      const crs = state.courses.find((c) => c.id === body.courseId) || state.courses[0];
      const titleSlug = String(body.name || "BAT")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 3)
        .toUpperCase() || "BAT";
      const autoCode = body.code || `JKR-${titleSlug}-${Math.floor(100 + Math.random() * 900)}`;
      const newBatch = {
        id: `bat-${Date.now()}`,
        categoryId: cat.id,
        name: body.name || "New Batch",
        code: autoCode,
        fee: String(body.fee ?? 0),
        discount: String(body.discount ?? 0),
        visibility: body.visibility || "PUBLIC",
        thumbnailUrl: body.thumbnailUrl || "",
        startDate: body.startDate || new Date().toISOString().slice(0, 10),
        endDate: body.endDate || "",
        description: body.description || "",
        subjectTeachers: Array.isArray(body.subjectTeachers) ? body.subjectTeachers : [],
        category: { id: cat.id, name: cat.name },
        course: { title: crs.title },
        _count: { enrollments: 0, schedules: 0 },
      };
      state.batches.unshift(newBatch);
      cat._count.batches += 1;
      for (const f of state.faculty) {
        f.batchSubjects = state.batches.flatMap((b) =>
          (b.subjectTeachers || [])
            .filter((st) => st.facultyId === f.id)
            .map((st) => ({ batch: { id: b.id, name: b.name }, subject: { id: st.subjectId, name: st.subjectName } }))
        );
      }
    }
    return state.batches as T;
  }
  if (cleanPath.startsWith("/api/management/batches/")) {
    const batchId = cleanPath.replace("/api/management/batches/", "");
    if (method === "PATCH") {
      const batch = state.batches.find((b) => b.id === batchId);
      if (batch) {
        if (body.name !== undefined) batch.name = body.name;
        if (body.code !== undefined) batch.code = body.code;
        if (body.fee !== undefined) batch.fee = String(body.fee);
        if (body.discount !== undefined) batch.discount = String(body.discount);
        if (body.visibility !== undefined) batch.visibility = body.visibility;
        if (body.thumbnailUrl !== undefined) batch.thumbnailUrl = body.thumbnailUrl;
        if (body.startDate !== undefined) batch.startDate = body.startDate;
        if (body.endDate !== undefined) batch.endDate = body.endDate;
        if (body.description !== undefined) batch.description = body.description;
        if (body.subjectTeachers !== undefined) {
          batch.subjectTeachers = body.subjectTeachers;
          for (const f of state.faculty) {
            f.batchSubjects = state.batches.flatMap((b) =>
              (b.subjectTeachers || [])
                .filter((st) => st.facultyId === f.id)
                .map((st) => ({ batch: { id: b.id, name: b.name }, subject: { id: st.subjectId, name: st.subjectName } }))
            );
          }
        }
      }
      return batch as T;
    }
  }
  if (cleanPath === "/api/management/enrollments" && method === "POST") {
    const batch = state.batches.find((b) => b.id === body.batchId);
    const student = state.students.find((s) => s.id === body.studentId);
    if (batch && student) {
      const alreadyEnrolled = student.enrollments.some(
        (en) => en.batch.code === batch.code || en.batch.name === batch.name
      );
      if (!alreadyEnrolled) {
        student.enrollments.push({ batch: { name: batch.name, code: batch.code } });
        batch._count.enrollments += 1;
      }
    } else if (batch) {
      batch._count.enrollments += 1;
    }
    return { ok: true } as T;
  }
  if (cleanPath === "/api/management/study-materials") {
    if (method === "POST") {
      state.materials.unshift({
        id: `mat-${Date.now()}`,
        title: body.title || "New Material",
        fileType: "PDF",
        fileUrl: body.fileUrl || "#",
        batch: { name: state.batches[0].name },
        subject: { name: state.subjects[0].name },
        createdAt: nowIso(),
      });
    }
    return state.materials as T;
  }

  if (cleanPath === "/api/schedules") {
    if (method === "POST") {
      const targetBatch = state.batches.find((b) => b.id === body.batchId) || state.batches[0];
      const targetSub = state.subjects.find((s) => s.id === body.subjectId) || state.subjects[0];
      const targetFac = state.faculty.find((f) => f.id === body.facultyId) || state.faculty[0];
      const targetStd = state.studios.find((st) => st.id === body.studioId) || state.studios[0];
      const platform = body.livePlatform || "Secure Video";
      const initialStatus = platform === "Secure Video" ? "COMPLETED" : "SCHEDULED";
      state.schedules.unshift({
        id: `sch-${Date.now()}`,
        batchId: targetBatch.id,
        scheduleCode: String(Math.floor(1000 + Math.random() * 9000)),
        topic: body.topic || "New Class Session",
        date: body.date || "2026-12-01",
        startTime: body.startTime || "18:00",
        endTime: body.endTime || "19:30",
        actualStartTime: body.actualStartTime || "",
        actualEndTime: body.actualEndTime || "",
        status: initialStatus,
        livePlatform: platform,
        liveUrl: body.liveUrl || "",
        thumbnailUrl: body.thumbnailUrl || "",
        boardType: body.boardType || "Note 3",
        enableChat: body.enableChat !== undefined ? Boolean(body.enableChat) : true,
        enableDoubt: body.enableDoubt !== undefined ? Boolean(body.enableDoubt) : true,
        dppTitle: body.dppTitle || "",
        dppUrl: body.dppUrl || "",
        notesTitle: body.notesTitle || "",
        notesUrl: body.notesUrl || "",
        testTitle: body.testTitle || "",
        testUrl: body.testUrl || "",
        batch: { id: targetBatch.id, name: targetBatch.name },
        subject: { name: targetSub.name },
        faculty: { user: { name: targetFac.user.name } },
        studio: { name: targetStd.name },
        classSession: {
          id: `cls-${Date.now()}`,
          liveStatus: initialStatus === "COMPLETED" ? "ENDED" : "NOT_STARTED",
        },
      });
      targetBatch._count.schedules += 1;
    }
      return state.schedules as T;
  }
  if (cleanPath.startsWith("/api/schedules/") && cleanPath !== "/api/schedules/studios") {
    const parts = cleanPath.replace("/api/schedules/", "").split("/");
    const schId = parts[0];
    const sub = parts[1];

    const ensureControl = () => {
      if (!state.scheduleControls) state.scheduleControls = {};
      if (!state.scheduleControls[schId]) {
        state.scheduleControls[schId] = {
          blockedUsers: [],
          chatMessages: [
            { id: "cm-1", senderName: "Riya Verma", mobile: "7777777777", message: "Audio is crystal clear sir!", time: "18:04" },
            { id: "cm-2", senderName: "Kabir Malhotra", mobile: "7888888888", message: "Please zoom the board slightly.", time: "18:06" },
          ],
          comments: [
            { id: "cmt-1", author: "Riya Verma", text: "Will this DPP cover NCERT exemplar questions too?", resolved: false, time: "18:10" },
            { id: "cmt-2", author: "Kabir Malhotra", text: "Great explanation of flux symmetry!", resolved: true, time: "18:15" },
          ],
        };
      }
      return state.scheduleControls[schId];
    };

    if (!sub && method === "PATCH") {
      const idx = state.schedules.findIndex((s) => s.id === schId);
      if (idx !== -1) {
        const targetSub = body.subjectId ? state.subjects.find((s) => s.id === body.subjectId) : undefined;
        const targetFac = body.facultyId ? state.faculty.find((f) => f.id === body.facultyId) : undefined;
        const targetStd = body.studioId ? state.studios.find((st) => st.id === body.studioId) : undefined;
        const nextPlatform =
          body.livePlatform !== undefined ? body.livePlatform : state.schedules[idx].livePlatform;
        const nextStatus =
          nextPlatform === "Secure Video"
            ? "COMPLETED"
            : body.livePlatform !== undefined && state.schedules[idx].status === "COMPLETED"
            ? "SCHEDULED"
            : state.schedules[idx].status;
        state.schedules[idx] = {
          ...state.schedules[idx],
          ...(body.topic !== undefined ? { topic: body.topic } : {}),
          ...(body.date !== undefined ? { date: body.date } : {}),
          ...(body.startTime !== undefined ? { startTime: body.startTime } : {}),
          ...(body.endTime !== undefined ? { endTime: body.endTime } : {}),
          ...(body.actualStartTime !== undefined ? { actualStartTime: body.actualStartTime } : {}),
          ...(body.actualEndTime !== undefined ? { actualEndTime: body.actualEndTime } : {}),
          status: nextStatus,
          ...(body.livePlatform !== undefined ? { livePlatform: body.livePlatform } : {}),
          ...(body.liveUrl !== undefined ? { liveUrl: body.liveUrl } : {}),
          ...(body.thumbnailUrl !== undefined ? { thumbnailUrl: body.thumbnailUrl } : {}),
          ...(body.boardType !== undefined ? { boardType: body.boardType } : {}),
          ...(body.enableChat !== undefined ? { enableChat: Boolean(body.enableChat) } : {}),
          ...(body.enableDoubt !== undefined ? { enableDoubt: Boolean(body.enableDoubt) } : {}),
          ...(body.dppTitle !== undefined ? { dppTitle: body.dppTitle } : {}),
          ...(body.dppUrl !== undefined ? { dppUrl: body.dppUrl } : {}),
          ...(body.notesTitle !== undefined ? { notesTitle: body.notesTitle } : {}),
          ...(body.notesUrl !== undefined ? { notesUrl: body.notesUrl } : {}),
          ...(body.testTitle !== undefined ? { testTitle: body.testTitle } : {}),
          ...(body.testUrl !== undefined ? { testUrl: body.testUrl } : {}),
          ...(targetSub ? { subject: { name: targetSub.name } } : {}),
          ...(targetFac ? { faculty: { user: { name: targetFac.user.name } } } : {}),
          ...(targetStd ? { studio: { name: targetStd.name } } : {}),
        };
        return state.schedules[idx] as T;
      }
    }

    if (!sub && method === "DELETE") {
      const target = state.schedules.find((s) => s.id === schId);
      state.schedules = state.schedules.filter((s) => s.id !== schId);
      if (target) {
        const b = state.batches.find((bat) => bat.id === target.batchId || bat.id === target.batch?.id);
        if (b && b._count.schedules > 0) b._count.schedules -= 1;
      }
      return { ok: true } as T;
    }

    if (sub === "controls" && method === "GET") {
      return ensureControl() as T;
    }

    if (sub === "chat") {
      const ctrl = ensureControl();
      if (parts[2] === "block" && method === "POST") {
        const exists = ctrl.blockedUsers.some((u) => u.mobile === body.mobile);
        if (exists) {
          ctrl.blockedUsers = ctrl.blockedUsers.filter((u) => u.mobile !== body.mobile);
        } else {
          ctrl.blockedUsers.push({ name: body.name || "Student", mobile: body.mobile });
        }
        return ctrl as T;
      }
      if (parts[2] && method === "DELETE") {
        ctrl.chatMessages = ctrl.chatMessages.filter((m) => m.id !== parts[2]);
        return ctrl as T;
      }
    }

    if (sub === "comments") {
      const ctrl = ensureControl();
      if (method === "POST") {
        const target = ctrl.comments.find((c) => c.id === body.commentId);
        if (target) {
          if (body.reply !== undefined) target.reply = body.reply;
          if (body.resolved !== undefined) target.resolved = Boolean(body.resolved);
        }
        return ctrl as T;
      }
      if (parts[2] && method === "DELETE") {
        ctrl.comments = ctrl.comments.filter((c) => c.id !== parts[2]);
        return ctrl as T;
      }
    }
  }
  if (cleanPath === "/api/schedules/studios") return state.studios as T;
  if (cleanPath === "/api/secure-live/channels") {
    if (method === "POST") {
      const created = {
        id: `chn-${Date.now()}`,
        name: body.name || "New AWS Channel",
        awsRegion: body.awsRegion || "ap-south-1",
        ingestUrl: body.ingestUrl || "rtmps://live-mumbai.jkrankers.com/app",
        streamKey: body.streamKey || `sk_live_${Date.now().toString().slice(-6)}`,
        playbackUrl: body.playbackUrl || "https://cdn.jkrankers.com/live/channel.m3u8",
        channelType: body.channelType || "AWS_IVS_MANUAL",
        isActive: Boolean(body.isActive),
        updatedAt: nowIso(),
        studio: state.studios[0],
      };
      state.channels.unshift(created);
      return created as T;
    }
    return state.channels as T;
  }
  if (cleanPath.startsWith("/api/secure-live/channels/")) {
    const chId = cleanPath.replace("/api/secure-live/channels/", "");
    if (method === "PATCH") {
      const idx = state.channels.findIndex((c) => c.id === chId);
      if (idx !== -1) {
        state.channels[idx] = {
          ...state.channels[idx],
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.awsRegion !== undefined ? { awsRegion: body.awsRegion } : {}),
          ...(body.channelType !== undefined ? { channelType: body.channelType } : {}),
          ...(body.ingestUrl !== undefined ? { ingestUrl: body.ingestUrl } : {}),
          ...(body.streamKey !== undefined ? { streamKey: body.streamKey } : {}),
          ...(body.playbackUrl !== undefined ? { playbackUrl: body.playbackUrl } : {}),
          ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
          updatedAt: nowIso(),
        };
        return state.channels[idx] as T;
      }
    }
    if (method === "DELETE") {
      state.channels = state.channels.filter((c) => c.id !== chId);
      return { ok: true } as T;
    }
  }
  if (cleanPath === "/api/secure-videos") {
    if (method === "POST") {
      const targetBatch = body.batchId ? state.batches.find((b) => b.id === body.batchId) : null;
      const slug =
        String(body.title || "lecture")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `vid-${Date.now()}`;
      const createdVid = {
        id: `vid-${Date.now()}`,
        title: body.title || "Uploaded Video",
        description: body.description || "",
        sourceType: (body.sourceType || "MANUAL_UPLOAD") as "LIVE_RECORDING" | "MANUAL_UPLOAD",
        processingStatus: (body.processingStatus || "PROCESSING") as "PROCESSING" | "READY",
        thumbnailUrl: body.thumbnailUrl || "",
        duration: body.duration || "45m",
        resolution: body.resolution || "1080p",
        subjectName: body.subjectName || "",
        facultyName: body.facultyName || "",
        playbackUrl: body.playbackUrl || `https://cdn.jkrankers.com/vod/${slug}/master.mpd`,
        rawUrl: body.rawUrl || `https://cdn.jkrankers.com/vod/${slug}/raw.mp4`,
        isPublished: body.processingStatus === "READY",
        batch: targetBatch ? { name: targetBatch.name } : null,
        classSession: null,
        createdAt: nowIso(),
      };
      state.videos.unshift(createdVid as any);
      return createdVid as T;
    }
    return state.videos.map((v) => {
      const linkedSchedule = state.schedules.find(
        (s) =>
          (v.classSession?.schedule?.scheduleCode && s.scheduleCode === v.classSession.schedule.scheduleCode) ||
          (s.liveUrl && v.playbackUrl && s.liveUrl.trim() === v.playbackUrl.trim())
      );
      if (!linkedSchedule) return v;
      return {
        ...v,
        classSession: {
          schedule: {
            topic: linkedSchedule.topic,
            scheduleCode: linkedSchedule.scheduleCode,
            thumbnailUrl: linkedSchedule.thumbnailUrl || v.classSession?.schedule?.thumbnailUrl || "",
          },
        },
      };
    }) as T;
  }
  if (cleanPath.startsWith("/api/secure-videos/")) {
    const vidId = cleanPath.replace("/api/secure-videos/", "");
    if (method === "PATCH") {
      const idx = state.videos.findIndex((v) => v.id === vidId);
      if (idx !== -1) {
        state.videos[idx] = {
          ...state.videos[idx],
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.thumbnailUrl !== undefined ? { thumbnailUrl: body.thumbnailUrl } : {}),
          ...(body.duration !== undefined ? { duration: body.duration } : {}),
          ...(body.playbackUrl !== undefined ? { playbackUrl: body.playbackUrl } : {}),
          ...(body.subjectName !== undefined ? { subjectName: body.subjectName } : {}),
          ...(body.facultyName !== undefined ? { facultyName: body.facultyName } : {}),
          ...(body.processingStatus !== undefined
            ? { processingStatus: body.processingStatus, isPublished: body.processingStatus === "READY" }
            : {}),
          ...(body.batchId !== undefined
            ? {
                batch: body.batchId
                  ? { name: state.batches.find((b) => b.id === body.batchId)?.name || state.batches[0]?.name || "" }
                  : null,
              }
            : {}),
        };
        return state.videos[idx] as T;
      }
    }
    if (method === "DELETE") {
      state.videos = state.videos.filter((v) => v.id !== vidId);
      return { ok: true } as T;
    }
  }

  if (cleanPath === "/api/banners") {
    if (method === "POST") {
      const nextOrder = state.banners.length + 1;
      const createdBanner = {
        id: `ban-${Date.now()}`,
        title: String(body.title || "Home Banner").trim(),
        imageUrl: String(body.imageUrl || ""),
        targetUrl: String(body.targetUrl || "").trim(),
        platform: (body.platform || "ALL") as "ALL" | "WEB" | "APP",
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        sortOrder: Number(body.sortOrder ?? nextOrder),
        createdAt: nowIso(),
      };
      state.banners.push(createdBanner);
      state.banners.sort((a, b) => a.sortOrder - b.sortOrder);
      return createdBanner as T;
    }
    return [...state.banners].sort((a, b) => a.sortOrder - b.sortOrder) as T;
  }
  if (cleanPath.startsWith("/api/banners/")) {
    const banId = cleanPath.replace("/api/banners/", "");
    if (method === "PATCH") {
      const idx = state.banners.findIndex((b) => b.id === banId);
      if (idx !== -1) {
        state.banners[idx] = {
          ...state.banners[idx],
          ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
          ...(body.imageUrl !== undefined ? { imageUrl: String(body.imageUrl) } : {}),
          ...(body.targetUrl !== undefined ? { targetUrl: String(body.targetUrl).trim() } : {}),
          ...(body.platform !== undefined ? { platform: body.platform } : {}),
          ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: Number(body.sortOrder) } : {}),
        };
        state.banners.sort((a, b) => a.sortOrder - b.sortOrder);
        return state.banners[idx] as T;
      }
    }
    if (method === "DELETE") {
      state.banners = state.banners.filter((b) => b.id !== banId);
      return { ok: true } as T;
    }
  }

  if (cleanPath.startsWith("/api/classes/")) {
    const classId = cleanPath.replace("/api/classes/", "").split("/")[0];
    if (cleanPath.endsWith("/status") && method === "PATCH") {
      const nextStatus = body.liveStatus || state.classDetail.liveStatus;
      state.classDetail.liveStatus = nextStatus;
      const linkedSch = state.schedules.find(
        (s) => s.classSession?.id === classId || s.scheduleCode === state.classDetail.schedule.scheduleCode
      );
      if (linkedSch) {
        if (linkedSch.classSession) linkedSch.classSession.liveStatus = nextStatus;
        if (nextStatus === "LIVE") linkedSch.status = "LIVE";
        if (nextStatus === "ENDED") linkedSch.status = "COMPLETED";

        if (nextStatus === "LIVE" || nextStatus === "ENDED") {
          const vodUrl = `https://cdn.jkrankers.com/vod/live-${linkedSch.scheduleCode}/master.mpd`;
          const existingIdx = state.videos.findIndex(
            (v) => v.classSession?.schedule?.scheduleCode === linkedSch.scheduleCode || v.playbackUrl === vodUrl
          );
          const nextProcStatus: "PROCESSING" | "READY" = nextStatus === "ENDED" ? "READY" : "PROCESSING";
          if (existingIdx !== -1) {
            state.videos[existingIdx] = {
              ...state.videos[existingIdx],
              processingStatus: nextProcStatus,
              isPublished: nextProcStatus === "READY",
            };
          } else {
            state.videos.unshift({
              id: `vid-${Date.now()}`,
              title: linkedSch.topic,
              description: "Auto-recorded from live class",
              sourceType: "LIVE_RECORDING",
              processingStatus: nextProcStatus,
              thumbnailUrl: "",
              duration: "1h 15m",
              resolution: "1080p",
              subjectName: linkedSch.subject?.name || "",
              facultyName: linkedSch.faculty?.user?.name || "",
              playbackUrl: vodUrl,
              rawUrl: `https://cdn.jkrankers.com/vod/live-${linkedSch.scheduleCode}/raw.mp4`,
              isPublished: nextProcStatus === "READY",
              batch: { name: linkedSch.batch?.name || "" },
              classSession: {
                schedule: {
                  topic: linkedSch.topic,
                  scheduleCode: linkedSch.scheduleCode,
                  thumbnailUrl: linkedSch.thumbnailUrl || "",
                },
              },
              createdAt: nowIso(),
            });
          }
        }
      }
    } else if (cleanPath.endsWith("/polls") && method === "POST") {
      state.classDetail.polls.unshift({
        id: `pol-${Date.now()}`,
        question: body.question || "Quick Poll",
        status: "LIVE",
        options: (body.options || ["A", "B"]).map((label: string, i: number) => ({
          id: `opt-${Date.now()}-${i}`,
          label,
          _count: { responses: 0 },
        })),
        _count: { responses: 0 },
      });
    } else if (cleanPath.endsWith("/chat") && method === "POST") {
      state.classDetail.chatMessages.push({
        id: `msg-${Date.now()}`,
        senderName: state.profile.name,
        senderRole: "ADMIN",
        message: body.message || "",
      });
    }
    return state.classDetail as T;
  }

  return {} as T;
}
