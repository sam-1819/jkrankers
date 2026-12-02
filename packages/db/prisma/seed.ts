import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const permissionsData = [
    { code: "users:read", name: "View Users", module: "Users" },
    { code: "users:write", name: "Create/Edit Users", module: "Users" },
    { code: "roles:manage", name: "Manage Roles & Permissions", module: "Users" },
    { code: "categories:manage", name: "Manage Batch Categories", module: "Management" },
    { code: "courses:manage", name: "Manage Courses & Subjects", module: "Management" },
    { code: "batches:manage", name: "Manage Batches & Enrollments", module: "Management" },
    { code: "faculty:manage", name: "Manage Faculty", module: "Management" },
    { code: "students:manage", name: "Manage Students", module: "Management" },
    { code: "schedules:manage", name: "Manage Schedules", module: "Schedules" },
    { code: "classes:manage", name: "Manage Classes", module: "Classes" },
    { code: "secure_live:manage", name: "Manage AWS Live Channels", module: "Secure Live" },
    { code: "secure_videos:manage", name: "Manage Secure Videos", module: "Secure Videos" },
    { code: "slide_map:manage", name: "Manage Online Slide Map", module: "Classes" },
    { code: "doubts:moderate", name: "Moderate Class Doubts", module: "Classes" },
    { code: "polls:manage", name: "Manage Class Polls", module: "Classes" },
    { code: "payments:manage", name: "Manage Payments", module: "Payments" },
    { code: "notifications:send", name: "Send Notifications", module: "Notifications" },
    { code: "reports:view", name: "View Reports & Analytics", module: "Reports" },
    { code: "settings:manage", name: "Manage System Settings", module: "Settings" },
  ];

  for (const p of permissionsData) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
  }

  const allPerms = await prisma.permission.findMany();

  const rolesData = [
    { code: "SUPER_ADMIN", name: "Super Admin", description: "Full system access", isSystem: true },
    { code: "ADMIN", name: "Admin", description: "Institution administrator", isSystem: true },
    { code: "MANAGER", name: "Manager", description: "Academic & batch operations manager", isSystem: true },
    { code: "FACULTY", name: "Faculty", description: "Educator & Studio presenter", isSystem: true },
    { code: "STUDIO_OPERATOR", name: "Studio Operator", description: "Live studio & OBS operator", isSystem: true },
    { code: "STUDENT", name: "Student", description: "Enrolled learner", isSystem: true },
  ];

  for (const r of rolesData) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: r,
      create: r,
    });
  }

  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
  const facultyRole = await prisma.role.findUniqueOrThrow({ where: { code: "FACULTY" } });
  const studioOperatorRole = await prisma.role.findUniqueOrThrow({ where: { code: "STUDIO_OPERATOR" } });
  const studentRole = await prisma.role.findUniqueOrThrow({ where: { code: "STUDENT" } });

  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: superAdminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: superAdminRole.id, permissionId: perm.id },
    });
  }

  const facultyPermissionCodes = [
    "classes:manage",
    "doubts:moderate",
    "polls:manage",
    "slide_map:manage",
  ];
  const studioPermissionCodes = ["classes:manage", "slide_map:manage"];
  for (const rolePermission of [
    ...allPerms
      .filter((permission) => facultyPermissionCodes.includes(permission.code))
      .map((permission) => ({ role: facultyRole, permission })),
    ...allPerms
      .filter((permission) => studioPermissionCodes.includes(permission.code))
      .map((permission) => ({ role: studioOperatorRole, permission })),
  ]) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: rolePermission.role.id,
          permissionId: rolePermission.permission.id,
        },
      },
      update: {},
      create: {
        roleId: rolePermission.role.id,
        permissionId: rolePermission.permission.id,
      },
    });
  }

  const adminUser = await prisma.user.upsert({
    where: { mobile: "9999999999" },
    update: {},
    create: {
      userCode: "JKR-USR-0001",
      name: "JK Rankers Super Admin",
      mobile: "9999999999",
      email: "admin@jkrankers.com",
      passwordHash: hashPassword("Admin@123"),
      roleId: superAdminRole.id,
      status: "ACTIVE",
    },
  });

  const facultyUser = await prisma.user.upsert({
    where: { mobile: "8888888888" },
    update: {},
    create: {
      userCode: "JKR-USR-0002",
      name: "Dr. Aarav Sharma",
      mobile: "8888888888",
      email: "aarav@jkrankers.com",
      passwordHash: hashPassword("Faculty@123"),
      roleId: facultyRole.id,
      status: "ACTIVE",
    },
  });

  const faculty = await prisma.faculty.upsert({
    where: { userId: facultyUser.id },
    update: {},
    create: {
      userId: facultyUser.id,
      employeeCode: "FAC-001",
      specialization: "Physics",
      qualification: "Ph.D. Physics",
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { mobile: "7777777777" },
    update: {},
    create: {
      userCode: "JKR-USR-0003",
      name: "Rohan Verma",
      mobile: "7777777777",
      email: "rohan@student.jkrankers.com",
      roleId: studentRole.id,
      status: "ACTIVE",
    },
  });

  const student = await prisma.student.upsert({
    where: { userId: studentUser.id },
    update: {},
    create: {
      userId: studentUser.id,
      rollNumber: "JKR-2026-001",
      targetExam: "JEE Advanced",
    },
  });

  const goalCategories = [
    { name: "Class 9th", slug: "class-9th", description: "Class 9 Science, Maths Boards & Olympiad foundation", sortOrder: 1 },
    { name: "10th", slug: "10th", description: "Class 10 Board Exam mastery + NTSE preparation", sortOrder: 2 },
    { name: "Science 11th", slug: "science-11th", description: "Class 11 PCB & PCM Boards + strong core concepts", sortOrder: 3 },
    { name: "Science 12th", slug: "science-12th", description: "Class 12 Boards full syllabus, practicals & PYQs", sortOrder: 4 },
    { name: "NEET", slug: "neet", description: "Complete NCERT line-by-line NEET UG medical preparation", sortOrder: 5 },
    { name: "IITJEE", slug: "iitjee", description: "JEE Main & Advanced live lectures, DPPs & AITS tests", sortOrder: 6 },
  ];

  for (const cat of goalCategories) {
    await prisma.batchCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  const category = await prisma.batchCategory.findUniqueOrThrow({ where: { slug: "iitjee" } });

  const course = await prisma.course.upsert({
    where: { code: "JEE-2026" },
    update: {},
    create: {
      categoryId: category.id,
      title: "IITJEE Main & Advanced 2027",
      code: "JEE-2026",
      description: "Complete 1-year target course for IITJEE",
      price: 4999,
    },
  });

  const subject = await prisma.subject.upsert({
    where: { code: "PHY-101" },
    update: {},
    create: {
      courseId: course.id,
      name: "Physics",
      code: "PHY-101",
    },
  });

  const batch = await prisma.batch.upsert({
    where: { code: "LAKSHYA-JEE-2026" },
    update: {},
    create: {
      categoryId: category.id,
      courseId: course.id,
      name: "Lakshya IITJEE Batch A1",
      code: "LAKSHYA-JEE-2026",
      startDate: new Date("2026-04-01T00:00:00.000Z"),
      fee: 4999,
    },
  });

  await prisma.batchSubject.upsert({
    where: { batchId_subjectId: { batchId: batch.id, subjectId: subject.id } },
    update: { facultyId: faculty.id },
    create: { batchId: batch.id, subjectId: subject.id, facultyId: faculty.id },
  });

  const studio = await prisma.studio.upsert({
    where: { code: "STUDIO-MUM-01" },
    update: {},
    create: {
      name: "Studio 1 (MAXHUB Note3)",
      code: "STUDIO-MUM-01",
      location: "Mumbai HQ - Floor 2",
      obsHost: "ws://127.0.0.1:4455",
    },
  });

  const channel = await prisma.awsLiveChannel.create({
    data: {
      name: "AWS IVS Mumbai Channel 01",
      awsRegion: "ap-south-1",
      ingestUrl: "rtmps://a1b2c3d4e5f6.global-contribute.live-video.net:443/app/",
      streamKey: "sk_ap-south-1_demo_channel_01",
      playbackUrl: "https://a1b2c3d4e5f6.ap-south-1.playback.live-video.net/api/video/v1/ap-south-1.demo.m3u8",
      channelType: "AWS_IVS_MANUAL",
      studioId: studio.id,
      notes: "Manual AWS IVS channel for Studio 1",
    },
  });

  const schedule = await prisma.schedule.upsert({
    where: { scheduleCode: "4829" },
    update: {},
    create: {
      scheduleCode: "4829",
      courseId: course.id,
      batchId: batch.id,
      facultyId: faculty.id,
      subjectId: subject.id,
      studioId: studio.id,
      channelId: channel.id,
      topic: "Electrostatics - Gauss Law & Applications",
      date: new Date(),
      startTime: new Date(),
      endTime: new Date(Date.now() + 90 * 60 * 1000),
      status: "SCHEDULED",
    },
  });

  const classSession = await prisma.classSession.upsert({
    where: { scheduleId: schedule.id },
    update: {},
    create: {
      scheduleId: schedule.id,
      liveStatus: "NOT_STARTED",
      recordingStatus: "NONE",
    },
  });

  console.log("Seeded JK Rankers database:", {
    adminUser: adminUser.email,
    scheduleCode: schedule.scheduleCode,
    classId: classSession.id,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
