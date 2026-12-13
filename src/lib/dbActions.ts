'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { hash } from 'bcrypt';
import { Role } from '@prisma/client';
import { ValidationError } from 'yup';
import { prisma } from './prisma';
import { auth } from './auth';
import {
  AddCourseSchema,
  EditMaterialSchema,
  REPORT_REASONS,
  UpdateProfileSchema,
  UploadMaterialSchema,
} from './validationSchemas';

/**
 * Creates a new user in the database.
 * Checking "I teach at UH" only creates a pending request.
 * Every new account still receives the USER role.
 */
/** What the sign-up form gets back: the account was made, or a message to show under Email. */
export type CreateUserResult = { ok: true } | { ok: false; message: string };

// Sign-up is limited to UH addresses (#57). Capital letters are fine, since phones
// often capitalize the first letter, so "Name@Hawaii.edu" is accepted too.
const UH_EMAIL = /^[^\s@]+@hawaii\.edu$/i;

export async function createUser(credentials: {
  email: string;
  password: string;
  instructorRequested?: boolean;
}): Promise<CreateUserResult> {
  // Checked again here on the server, so the browser form can't be skipped (#57).
  const email = typeof credentials.email === 'string' ? credentials.email.trim().toLowerCase() : '';
  if (!UH_EMAIL.test(email)) {
    return { ok: false, message: 'Email must be a hawaii.edu address' };
  }
  if (typeof credentials.password !== 'string'
    || credentials.password.length < 6 || credentials.password.length > 40) {
    return { ok: false, message: 'Password must be between 6 and 40 characters' };
  }

  // One account per email, whatever the capital letters (#56).
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, message: 'That email already has an account. Try signing in instead.' };
  }

  const password = await hash(credentials.password, 10);
  try {
    await prisma.user.create({
      data: {
        email,
        password,
        role: Role.USER,
        instructorRequested: credentials.instructorRequested === true,
      },
    });
  } catch {
    // Two sign-ups with the same email at the same moment: the second one lands here.
    return { ok: false, message: 'That email already has an account. Try signing in instead.' };
  }
  return { ok: true };
}

/**
 * Changes the password of an existing user in the database.
 * @param credentials, an object with the following properties: email, password.
 */
export async function changePassword(credentials: { email: string; password: string }) {
  // console.log(`changePassword data: ${JSON.stringify(credentials, null, 2)}`);
  const password = await hash(credentials.password, 10);
  await prisma.user.update({
    where: { email: credentials.email },
    data: {
      password,
    },
  });
}

export type UpdateProfileState = { message: string };

export async function updateProfile(
  _previousState: UpdateProfileState,
  formData: FormData,
): Promise<UpdateProfileState> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { message: 'Please sign in to update your profile.' };
  }

  const formValue = (key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value : '';
  };

  let profile;
  try {
    profile = await UpdateProfileSchema.validate({
      name: formValue('name'),
      profileImageUrl: formValue('profileImageUrl'),
      major: formValue('major'),
    }, { stripUnknown: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { message: error.message };
    }
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) {
    return { message: 'Your account could not be found. Please sign in again.' };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: profile.name,
      profileImageUrl: profile.profileImageUrl ?? null,
      major: profile.major || null,
    },
  });

  revalidatePath('/profile');
  revalidatePath('/edit-profile');
  redirect('/profile');
}

/** Returns the database id for a course code, accepting codes with or without a space. */
export async function findCourseIdByCode(input: string): Promise<number | null> {
  if (typeof input !== 'string') {
    return null;
  }

  const match = input.trim().match(/^([a-z]+)\s*([0-9][a-z0-9-]*)$/i);
  if (!match) {
    return null;
  }

  const courseCode = `${match[1].toUpperCase()} ${match[2].toUpperCase()}`;
  const course = await prisma.course.findUnique({
    where: { courseCode },
    select: { id: true },
  });

  return course?.id ?? null;
}

/** What addMaterial tells the form: saved, or a message to show. */
export type AddMaterialResult = { ok: true } | { ok: false; message: string };

/**
 * Saves a shared link to course material (#26).
 * Everything is checked again here, because a request can reach a server action
 * without going through the form: sign-in, every field, the link's host, and the offering.
 * The uploader comes from the session, never from the form.
 */
export async function addMaterial(form: unknown): Promise<AddMaterialResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in to upload materials.' };
  }

  let material;
  try {
    // The same rules as the form, including the allowed-host check.
    material = await UploadMaterialSchema.validate(form, { stripUnknown: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  // The session's email is unique, so it identifies the uploader.
  const uploader = await prisma.user.findUnique({ where: { email } });
  if (!uploader) {
    return { ok: false, message: 'Please sign in to upload materials.' };
  }

  // The chosen offering must exist (#25). The database would refuse it anyway, but this gives a clear message.
  const offering = await prisma.offering.findUnique({ where: { id: material.offeringId } });
  if (!offering) {
    return { ok: false, message: 'That course, semester and instructor no longer exist. Please choose again.' };
  }

  await prisma.material.create({
    data: {
      title: material.title,
      type: material.type,
      link: material.link,
      description: material.description,
      offeringId: offering.id,
      uploaderId: uploader.id,
    },
  });

  revalidatePath('/profile');
  revalidatePath('/home');
  revalidatePath(`/courses/${offering.courseId}`);

  return { ok: true };
}

/** What editMaterial tells the form: saved with updated fields, or a message to show. */
export type EditMaterialResult =
  | {
    ok: true;
    material: {
      id: number;
      title: string;
      type: string;
      link: string;
      description: string;
    };
  }
  | { ok: false; message: string };

/**
 * Updates a user's own uploaded material (#64).
 * Checks sign-in, ownership (uploaderId === currentUser.id), and EditMaterialSchema.
 */
export async function editMaterial(materialId: number, form: unknown): Promise<EditMaterialResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in to edit materials.' };
  }

  if (!Number.isInteger(materialId)) {
    return { ok: false, message: 'That material could not be found.' };
  }

  let parsed;
  try {
    parsed = await EditMaterialSchema.validate(form, { stripUnknown: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) {
    return { ok: false, message: 'Please sign in to edit materials.' };
  }

  const existing = await prisma.material.findUnique({
    where: { id: materialId },
    select: {
      id: true,
      uploaderId: true,
      hidden: true,
      offering: { select: { courseId: true } },
    },
  });
  if (!existing || existing.hidden) {
    return { ok: false, message: 'That material could not be found.' };
  }

  if (existing.uploaderId !== user.id) {
    return { ok: false, message: 'You can only edit materials that you uploaded.' };
  }

  const updated = await prisma.material.update({
    where: { id: materialId },
    data: {
      title: parsed.title,
      type: parsed.type,
      link: parsed.link,
      description: parsed.description ?? '',
    },
    select: {
      id: true,
      title: true,
      type: true,
      link: true,
      description: true,
    },
  });

  revalidatePath('/profile');
  revalidatePath('/home');
  revalidatePath(`/courses/${existing.offering.courseId}`);

  return { ok: true, material: updated };
}

/** What addOffering tells the Admin form: saved, or a message to show. */
export type AddOfferingResult = { ok: true } | { ok: false; message: string };

/**
 * Creates a new semester offering (#31), optionally creating a new Instructor first.
 * Checks the ADMIN role on the server so non-admins cannot bypass the page guard.
 */
export async function addOffering(input: {
  courseId: number;
  instructorId?: number;
  newInstructorName?: string;
  semester: string;
  year: string;
}): Promise<AddOfferingResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in as an admin.' };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.role !== 'ADMIN') {
    return { ok: false, message: 'Only admins can add semester offerings.' };
  }

  const course = await prisma.course.findUnique({ where: { id: input.courseId } });
  if (!course) {
    return { ok: false, message: 'Selected course was not found.' };
  }

  const trimmedSemester = input.semester.trim();
  const trimmedYear = input.year.trim();
  if (!trimmedSemester || !/^\d{4}$/.test(trimmedYear)) {
    return { ok: false, message: 'Please choose a semester and enter a valid 4-digit year (e.g., 2026).' };
  }
  const formattedSemester = `${trimmedSemester} ${trimmedYear}`;

  let resolvedInstructorId = input.instructorId;
  const trimmedNewInstructor = input.newInstructorName?.trim() ?? '';

  if (trimmedNewInstructor) {
    // Matches whatever the capital letters, so "econ instructor a" reuses "Econ Instructor A" (#56).
    const existingInstructor = await prisma.instructor.findFirst({
      where: { name: { equals: trimmedNewInstructor, mode: 'insensitive' } },
    });
    if (existingInstructor) {
      resolvedInstructorId = existingInstructor.id;
    } else {
      const createdInstructor = await prisma.instructor.create({
        data: { name: trimmedNewInstructor },
      });
      resolvedInstructorId = createdInstructor.id;
    }
  }

  if (!resolvedInstructorId) {
    return { ok: false, message: 'Please select an instructor or enter a new instructor name.' };
  }

  const existingOffering = await prisma.offering.findUnique({
    where: {
      courseId_instructorId_semester: {
        courseId: course.id,
        instructorId: resolvedInstructorId,
        semester: formattedSemester,
      },
    },
  });

  if (existingOffering) {
    return {
      ok: false,
      message: `${course.courseCode} with that instructor for ${formattedSemester} already exists.`,
    };
  }

  await prisma.offering.create({
    data: {
      courseId: course.id,
      instructorId: resolvedInstructorId,
      semester: formattedSemester,
    },
  });

  return { ok: true };
}

export type AddUploadInstructorResult =
  | {
    ok: true;
    offering: {
      id: number;
      course: string;
      semester: string;
      instructor: string;
    };
  }
  | { ok: false; message: string };

/**
 * Lets a signed-in user create or reuse an instructor while uploading.
 * This creates an offering for the selected course and semester.
 * It does not give the user the INSTRUCTOR role or instructor permissions.
 */
export async function addUploadInstructor(input: {
  courseCode: string;
  semester: string;
  instructorName: string;
}): Promise<AddUploadInstructorResult> {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return { ok: false, message: 'Please sign in to add an instructor.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!user) {
    return {
      ok: false,
      message: 'Your account could not be found. Please sign in again.',
    };
  }

  const courseCode = input.courseCode.trim();
  const semester = input.semester.trim();
  const instructorName = input.instructorName.trim();

  if (!courseCode || !semester) {
    return {
      ok: false,
      message: 'Choose a course and semester first.',
    };
  }

  if (instructorName.length < 2 || instructorName.length > 100) {
    return {
      ok: false,
      message: 'Instructor names must be between 2 and 100 characters.',
    };
  }

  const course = await prisma.course.findUnique({
    where: { courseCode },
    select: {
      id: true,
      courseCode: true,
    },
  });

  if (!course) {
    return { ok: false, message: 'The selected course was not found.' };
  }

  // Reuse an instructor whose name only differs in capital letters, so
  // "carleton moore" picks the existing "Carleton Moore" instead of adding a second one (#56).
  const instructor = await prisma.instructor.findFirst({
    where: { name: { equals: instructorName, mode: 'insensitive' } },
    select: {
      id: true,
      name: true,
    },
  }) ?? await prisma.instructor.create({
    data: { name: instructorName },
    select: {
      id: true,
      name: true,
    },
  });

  const offering = await prisma.offering.upsert({
    where: {
      courseId_instructorId_semester: {
        courseId: course.id,
        instructorId: instructor.id,
        semester,
      },
    },
    update: {},
    create: {
      courseId: course.id,
      instructorId: instructor.id,
      semester,
    },
    select: {
      id: true,
    },
  });

  revalidatePath('/upload');
  revalidatePath(`/courses/${course.id}`);

  return {
    ok: true,
    offering: {
      id: offering.id,
      course: course.courseCode,
      semester,
      instructor: instructor.name,
    },
  };
}

/** What addCourse tells the Admin form: saved with the new course, or a message to show. */
export type AddCourseResult =
  | { ok: true; course: { id: number; courseCode: string; courseName: string } }
  | { ok: false; message: string };

/**
 * Creates a new course (#34).
 * Checks the ADMIN role on the server and refuses duplicate course codes.
 */
export async function addCourse(form: unknown): Promise<AddCourseResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in as an admin.' };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.role !== Role.ADMIN) {
    return { ok: false, message: 'Only admins can add courses.' };
  }

  let parsed;
  try {
    parsed = await AddCourseSchema.validate(form, { stripUnknown: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  const existingCourse = await prisma.course.findUnique({
    where: { courseCode: parsed.code },
  });

  if (existingCourse) {
    return {
      ok: false,
      message: `${parsed.code} already exists.`,
    };
  }

  const created = await prisma.course.create({
    data: {
      courseCode: parsed.code,
      courseName: parsed.name,
      instructor: [],
      semester: [],
    },
    select: {
      id: true,
      courseCode: true,
      courseName: true,
    },
  });

  revalidatePath('/admin');
  revalidatePath('/search');
  revalidatePath('/upload');

  return { ok: true, course: created };
}

/** What instructor actions tell the page: successful, or a message to show. */
export type InstructorActionResult = { ok: true } | { ok: false; message: string };

/**
 * Allows an admin to connect a user account to an Instructor
 * and change the account's role to INSTRUCTOR.
 */
export async function makeInstructor(
  userId: number,
  instructorId: number,
): Promise<InstructorActionResult> {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return { ok: false, message: 'Please sign in as an admin.' };
  }

  const admin = await prisma.user.findUnique({
    where: { email },
  });

  if (!admin || admin.role !== Role.ADMIN) {
    return {
      ok: false,
      message: 'Only admins can make an account an instructor.',
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return { ok: false, message: 'The selected user was not found.' };
  }

  const instructor = await prisma.instructor.findUnique({
    where: { id: instructorId },
  });

  if (!instructor) {
    return {
      ok: false,
      message: 'The selected instructor was not found.',
    };
  }

  if (instructor.userId && instructor.userId !== user.id) {
    return {
      ok: false,
      message: 'That instructor is already connected to another account.',
    };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        role: Role.INSTRUCTOR,
        instructorRequested: false,
      },
    }),

    prisma.instructor.update({
      where: { id: instructor.id },
      data: {
        userId: user.id,
      },
    }),
  ]);

  return { ok: true };
}

/** Result returned when an instructor request is dismissed. */
export type DismissInstructorRequestResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Dismisses a pending instructor request.
 * Checks the ADMIN role on the server so non-admins cannot bypass the page.
 */
export async function dismissInstructorRequest(
  userId: number,
): Promise<DismissInstructorRequestResult> {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return {
      ok: false,
      message: 'Please sign in as an admin.',
    };
  }

  const admin = await prisma.user.findUnique({
    where: { email },
  });

  if (!admin || admin.role !== Role.ADMIN) {
    return {
      ok: false,
      message: 'Only admins can dismiss instructor requests.',
    };
  }

  const requestedUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!requestedUser) {
    return {
      ok: false,
      message: 'The requested user was not found.',
    };
  }

  await prisma.user.update({
    where: { id: requestedUser.id },
    data: {
      instructorRequested: false,
    },
  });

  revalidatePath('/admin');

  return { ok: true };
}

/**
 * Checks whether the signed-in user can manage a material.
 * Admins can manage every material.
 * Instructors can manage materials only for offerings they teach.
 */
async function getMaterialManager(materialId: number) {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return null;
  }

  const material = await prisma.material.findUnique({
    where: { id: materialId },
    include: {
      offering: {
        include: {
          instructor: true,
        },
      },
    },
  });

  if (!material) {
    return null;
  }

  const isAdmin = user.role === Role.ADMIN;

  const teachesOffering =
    user.role === Role.INSTRUCTOR
    && material.offering.instructor.userId === user.id;

  if (!isAdmin && !teachesOffering) {
    return null;
  }

  return {
    user,
    material,
  };
}

/**
 * Marks a material as outdated.
 * Only an admin or the instructor for the material's offering can do this.
 */
export async function markMaterialOutdated(
  materialId: number,
  note: string,
): Promise<InstructorActionResult> {
  const manager = await getMaterialManager(materialId);

  if (!manager) {
    return {
      ok: false,
      message: 'You are not allowed to manage this material.',
    };
  }

  const trimmedNote = note.trim();

  if (!trimmedNote) {
    return {
      ok: false,
      message: 'Please enter a short explanation.',
    };
  }

  if (trimmedNote.length > 300) {
    return {
      ok: false,
      message: 'The explanation must be 300 characters or fewer.',
    };
  }

  await prisma.material.update({
    where: { id: manager.material.id },
    data: {
      outdatedNote: trimmedNote,
      outdatedBy: manager.user.id,
    },
  });

  return { ok: true };
}

/**
 * Removes the outdated label and note from a material.
 */
export async function clearMaterialOutdated(
  materialId: number,
): Promise<InstructorActionResult> {
  const manager = await getMaterialManager(materialId);

  if (!manager) {
    return {
      ok: false,
      message: 'You are not allowed to manage this material.',
    };
  }

  await prisma.material.update({
    where: { id: manager.material.id },
    data: {
      outdatedNote: null,
      outdatedBy: null,
    },
  });

  return { ok: true };
}

export type ToggleSavedCourseResult =
  | { ok: true; saved: boolean }
  | { ok: false; message: string };

/** Toggles a course in the signed-in user's saved courses. */
export async function toggleSavedCourse(courseCode: string): Promise<ToggleSavedCourseResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in to save courses.' };
  }

  if (typeof courseCode !== 'string' || !courseCode.trim()) {
    return { ok: false, message: 'Choose a valid course to save.' };
  }
  const normalizedCourseCode = courseCode.trim();

  const [user, course] = await Promise.all([
    prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        saved: {
          where: { courseCode: normalizedCourseCode },
          select: { id: true },
        },
      },
    }),
    prisma.course.findUnique({ where: { courseCode: normalizedCourseCode }, select: { id: true } }),
  ]);
  if (!user) {
    return { ok: false, message: 'Your account could not be found. Please sign in again.' };
  }
  if (!course) {
    return { ok: false, message: 'That course could not be found.' };
  }

  const saved = user.saved.length === 0;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      saved: saved
        ? { connect: { id: course.id } }
        : { disconnect: { id: course.id } },
    },
  });
  return { ok: true, saved };
}

export type ToggleBookmarkResult =
  | { ok: true; bookmarked: boolean }
  | { ok: false; message: string };

/**
 * Adds or removes a bookmark for the signed-in user.
 */
export async function toggleBookmark(
  materialId: number,
): Promise<ToggleBookmarkResult> {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return {
      ok: false,
      message: 'Please sign in to bookmark materials.',
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return {
      ok: false,
      message: 'Your account could not be found.',
    };
  }

  const material = await prisma.material.findUnique({
    where: { id: materialId },
  });

  if (!material || material.hidden) {
    return {
      ok: false,
      message: 'That material could not be found.',
    };
  }

  const existingBookmark = await prisma.bookmark.findUnique({
    where: {
      userId_materialId: {
        userId: user.id,
        materialId: material.id,
      },
    },
  });

  if (existingBookmark) {
    await prisma.bookmark.delete({
      where: {
        id: existingBookmark.id,
      },
    });

    revalidatePath('/home');

    return {
      ok: true,
      bookmarked: false,
    };
  }

  await prisma.bookmark.create({
    data: {
      userId: user.id,
      materialId: material.id,
    },
  });

  revalidatePath('/home');

  return {
    ok: true,
    bookmarked: true,
  };
}

// #47: ratings. A student rates a course or a material 1 to 5 stars, once each,
// and can change it later. Who is rating comes from the session, never from the page.
// No instructor ratings, per the professor's M2 feedback.

export type RateResult =
  | { ok: true; average: number; count: number; stars: number }
  | { ok: false; message: string; signIn?: boolean };

/** Checks the stars are a whole number from 1 to 5 (the page sends a number, but the server checks again). */
const validStars = (stars: unknown): stars is number => (
  typeof stars === 'number' && Number.isInteger(stars) && stars >= 1 && stars <= 5
);

/** The signed-in user's id, or null when nobody is signed in or the account is gone. */
const signedInUserId = async (): Promise<number | null> => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return null;
  }
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  return user?.id ?? null;
};

/** Saves (or changes) the signed-in user's rating of one material, then returns the new average. */
export async function rateMaterial(materialId: number, stars: number): Promise<RateResult> {
  const userId = await signedInUserId();
  if (userId === null) {
    return { ok: false, message: 'Please sign in to rate materials.', signIn: true };
  }
  if (!validStars(stars)) {
    return { ok: false, message: 'Ratings are from 1 to 5 stars.' };
  }
  if (!Number.isInteger(materialId)) {
    return { ok: false, message: 'That material could not be found.' };
  }

  // Hidden materials can't be rated, the same rule bookmarks use (#36).
  const material = await prisma.material.findUnique({
    where: { id: materialId },
    select: { hidden: true, offering: { select: { courseId: true } } },
  });
  if (!material || material.hidden) {
    return { ok: false, message: 'That material could not be found.' };
  }

  // One row per user per material (@@unique in the schema), so rating again updates it.
  await prisma.materialRating.upsert({
    where: { userId_materialId: { userId, materialId } },
    create: { userId, materialId, stars },
    update: { stars },
  });

  const totals = await prisma.materialRating.aggregate({
    where: { materialId },
    _avg: { stars: true },
    _count: { _all: true },
  });
  revalidatePath(`/courses/${material.offering.courseId}`);
  return { ok: true, average: totals._avg.stars ?? stars, count: totals._count._all, stars };
}

/** Saves (or changes) the signed-in user's rating of one course, then returns the new average. */
export async function rateCourse(courseId: number, stars: number): Promise<RateResult> {
  const userId = await signedInUserId();
  if (userId === null) {
    return { ok: false, message: 'Please sign in to rate courses.', signIn: true };
  }
  if (!validStars(stars)) {
    return { ok: false, message: 'Ratings are from 1 to 5 stars.' };
  }
  if (!Number.isInteger(courseId)) {
    return { ok: false, message: 'That course could not be found.' };
  }

  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!course) {
    return { ok: false, message: 'That course could not be found.' };
  }

  await prisma.courseRating.upsert({
    where: { userId_courseId: { userId, courseId } },
    create: { userId, courseId, stars },
    update: { stars },
  });

  const totals = await prisma.courseRating.aggregate({
    where: { courseId },
    _avg: { stars: true },
    _count: { _all: true },
  });
  revalidatePath(`/courses/${courseId}`);
  revalidatePath('/search');
  return { ok: true, average: totals._avg.stars ?? stars, count: totals._count._all, stars };
}

// #48: reports and removing materials. A signed-in user reports a material once,
// with one of the reasons below. An admin then keeps it (closes the report) or
// removes it. Removing only hides the material (Material.hidden), so nothing is
// deleted and ratings and bookmarks stay in the database.

export type ReportResult =
  | { ok: true }
  | { ok: false; message: string; signIn?: boolean };

/** Saves the signed-in user's report of one material. Who is reporting comes from the session. */
export async function reportMaterial(materialId: number, reason: string): Promise<ReportResult> {
  const userId = await signedInUserId();
  if (userId === null) {
    return { ok: false, message: 'Please sign in to report materials.', signIn: true };
  }
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
    return { ok: false, message: 'Please choose a reason from the list.' };
  }
  if (!Number.isInteger(materialId)) {
    return { ok: false, message: 'That material could not be found.' };
  }

  const material = await prisma.material.findUnique({
    where: { id: materialId },
    select: { hidden: true },
  });
  if (!material || material.hidden) {
    return { ok: false, message: 'That material could not be found.' };
  }

  // One report per user per material (@@unique in the schema). Reporting again
  // keeps the first report as it was, so a double click can't create two.
  await prisma.report.upsert({
    where: { userId_materialId: { userId, materialId } },
    create: { userId, materialId, reason },
    update: {},
  });
  revalidatePath('/admin');
  return { ok: true };
}

/** The signed-in user if they are an admin, otherwise null. */
const signedInAdmin = async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return null;
  }
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  return user && user.role === Role.ADMIN ? user : null;
};

export type AdminActionResult = { ok: true } | { ok: false; message: string };

/**
 * Admin only: hides a material from every page and closes its open reports as REMOVED.
 * Used by the Remove button on the course page and by Remove on the Reports tab.
 */
export async function removeMaterial(materialId: number): Promise<AdminActionResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can remove materials.' };
  }
  if (!Number.isInteger(materialId)) {
    return { ok: false, message: 'That material could not be found.' };
  }

  const material = await prisma.material.findUnique({
    where: { id: materialId },
    select: { offering: { select: { courseId: true } } },
  });
  if (!material) {
    return { ok: false, message: 'That material could not be found.' };
  }

  await prisma.$transaction([
    prisma.material.update({ where: { id: materialId }, data: { hidden: true } }),
    prisma.report.updateMany({
      where: { materialId, status: 'OPEN' },
      data: { status: 'REMOVED', resolvedAt: new Date() },
    }),
  ]);

  revalidatePath(`/courses/${material.offering.courseId}`);
  revalidatePath('/home');
  revalidatePath('/admin');
  return { ok: true };
}

/** Admin only: closes one report and leaves the material up. */
export async function keepReportedMaterial(reportId: number): Promise<AdminActionResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can review reports.' };
  }
  if (!Number.isInteger(reportId)) {
    return { ok: false, message: 'That report could not be found.' };
  }

  const closed = await prisma.report.updateMany({
    where: { id: reportId, status: 'OPEN' },
    data: { status: 'KEPT', resolvedAt: new Date() },
  });
  if (closed.count === 0) {
    return { ok: false, message: 'That report was already reviewed.' };
  }

  revalidatePath('/admin');
  return { ok: true };
}

/**
 * #56: admin only. Deletes a course that has no materials, together with its
 * offerings (semesters). Ratings and saves of the course go with it.
 * A course with any materials, even removed (hidden) ones, is refused, so no
 * shared material is ever deleted this way.
 */
export async function deleteCourse(courseId: number): Promise<AdminActionResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can delete courses.' };
  }
  if (!Number.isInteger(courseId)) {
    return { ok: false, message: 'That course could not be found.' };
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { courseCode: true },
  });
  if (!course) {
    return { ok: false, message: 'That course could not be found.' };
  }

  const materialCount = await prisma.material.count({ where: { offering: { courseId } } });
  if (materialCount > 0) {
    return {
      ok: false,
      message: `${course.courseCode} has ${materialCount} ${materialCount === 1 ? 'material' : 'materials'}, so it can't be deleted.`,
    };
  }

  await prisma.$transaction([
    prisma.offering.deleteMany({ where: { courseId } }),
    prisma.course.delete({ where: { id: courseId } }),
  ]);

  revalidatePath('/admin');
  revalidatePath('/search');
  revalidatePath('/upload');
  revalidatePath('/home');
  return { ok: true };
}

/** What the admin rename forms get back: saved with the new values, or a message to show. */
export type RenameCourseResult =
  | { ok: true; course: { id: number; courseCode: string; courseName: string } }
  | { ok: false; message: string };

/**
 * #56: admin only. Changes a course's code and name, for fixing typos.
 * Uses the same rules as Add course (#34) and refuses a code another course already has.
 */
export async function renameCourse(courseId: number, form: unknown): Promise<RenameCourseResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can rename courses.' };
  }
  if (!Number.isInteger(courseId)) {
    return { ok: false, message: 'That course could not be found.' };
  }

  let parsed;
  try {
    parsed = await AddCourseSchema.validate(form, { stripUnknown: true });
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!course) {
    return { ok: false, message: 'That course could not be found.' };
  }
  const sameCode = await prisma.course.findUnique({ where: { courseCode: parsed.code }, select: { id: true } });
  if (sameCode && sameCode.id !== courseId) {
    return { ok: false, message: `${parsed.code} already exists.` };
  }

  const updated = await prisma.course.update({
    where: { id: courseId },
    data: { courseCode: parsed.code, courseName: parsed.name },
    select: { id: true, courseCode: true, courseName: true },
  });

  revalidatePath('/admin');
  revalidatePath('/search');
  revalidatePath('/upload');
  revalidatePath(`/courses/${courseId}`);
  return { ok: true, course: updated };
}

const MAX_INSTRUCTOR_NAME = 80;

/**
 * #56: admin only. Renames an instructor, for fixing typos. The new name shows
 * everywhere that instructor appears. Refuses a name another instructor already
 * has, ignoring capital letters, so "cam moore" can't sit next to "Cam Moore".
 */
export async function renameInstructor(instructorId: number, name: string): Promise<AdminActionResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can rename instructors.' };
  }
  const trimmed = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (!trimmed) {
    return { ok: false, message: 'Please enter a name.' };
  }
  if (trimmed.length > MAX_INSTRUCTOR_NAME) {
    return { ok: false, message: `Names can be up to ${MAX_INSTRUCTOR_NAME} characters.` };
  }
  if (!Number.isInteger(instructorId)) {
    return { ok: false, message: 'That instructor could not be found.' };
  }

  const instructor = await prisma.instructor.findUnique({ where: { id: instructorId }, select: { id: true } });
  if (!instructor) {
    return { ok: false, message: 'That instructor could not be found.' };
  }
  const sameName = await prisma.instructor.findFirst({
    where: { name: { equals: trimmed, mode: 'insensitive' }, NOT: { id: instructorId } },
    select: { name: true },
  });
  if (sameName) {
    return { ok: false, message: `${sameName.name} already exists.` };
  }

  await prisma.instructor.update({ where: { id: instructorId }, data: { name: trimmed } });

  revalidatePath('/admin');
  revalidatePath('/search');
  revalidatePath('/upload');
  return { ok: true };
}

/**
 * #56: admin only. Deletes an instructor who teaches no semesters and isn't
 * connected to an account, such as a name left behind after its course was deleted.
 */
export async function deleteInstructor(instructorId: number): Promise<AdminActionResult> {
  const admin = await signedInAdmin();
  if (!admin) {
    return { ok: false, message: 'Only admins can delete instructors.' };
  }
  if (!Number.isInteger(instructorId)) {
    return { ok: false, message: 'That instructor could not be found.' };
  }

  const instructor = await prisma.instructor.findUnique({
    where: { id: instructorId },
    select: { name: true, userId: true, _count: { select: { offerings: true } } },
  });
  if (!instructor) {
    return { ok: false, message: 'That instructor could not be found.' };
  }
  if (instructor._count.offerings > 0) {
    return { ok: false, message: `${instructor.name} still teaches a semester, so they can't be deleted.` };
  }
  if (instructor.userId !== null) {
    return { ok: false, message: `${instructor.name} is connected to an account, so they can't be deleted.` };
  }

  await prisma.instructor.delete({ where: { id: instructorId } });
  revalidatePath('/admin');
  return { ok: true };
}
