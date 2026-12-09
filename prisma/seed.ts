import { Role } from '@prisma/client';
import { hash } from 'bcrypt';
import { prisma } from '../src/lib/prisma';
import * as config from '../config/settings.development.json';

/**
 * Adds demo accounts, courses, instructors, offerings, materials,
 * ratings, saved courses, and bookmarks.
 *
 * Safe to run more than once:
 * - Accounts, courses, instructors, and offerings use upsert.
 * - Existing account passwords are not changed.
 * - Materials are checked before being created.
 * - Ratings and bookmarks use upsert.
 */
async function main() {
  console.log('Seeding the database');

  // Create demo accounts.
  for (const account of config.defaultAccounts) {
    const role = (account.role as Role) || Role.USER;

    console.log(`  User: ${account.email} (${role})`);

    await prisma.user.upsert({
      where: {
        email: account.email,
      },
      update: {},
      create: {
        email: account.email,
        password: await hash(account.password, 10),
        role,
      },
    });
  }

  // Create courses.
  for (const course of config.defaultCourses) {
    console.log(`  Course: ${course.courseCode}`);

    await prisma.course.upsert({
      where: {
        courseCode: course.courseCode,
      },
      update: {},
      create: {
        courseCode: course.courseCode,
        courseName: course.courseName,
        rating: course.rating,
      },
    });
  }

  // Create semester offerings.
  for (const offering of config.defaultOfferings) {
    console.log(
      `  Offering: ${offering.courseCode}, ${offering.semester}, ${offering.instructor}`,
    );

    const course = await prisma.course.findUniqueOrThrow({
      where: {
        courseCode: offering.courseCode,
      },
    });

    const instructor = await prisma.instructor.upsert({
      where: {
        name: offering.instructor,
      },
      update: {},
      create: {
        name: offering.instructor,
      },
    });

    await prisma.offering.upsert({
      where: {
        courseId_instructorId_semester: {
          courseId: course.id,
          instructorId: instructor.id,
          semester: offering.semester,
        },
      },
      update: {},
      create: {
        courseId: course.id,
        instructorId: instructor.id,
        semester: offering.semester,
      },
    });
  }

  // Link demo instructor accounts to their Instructor rows.
  const instructorAccounts = config.defaultAccounts.filter(
    (
      account,
    ): account is typeof account & { instructor: string } => (
      'instructor' in account
    ),
  );

  for (const account of instructorAccounts) {
    const user = await prisma.user.findUniqueOrThrow({
      where: {
        email: account.email,
      },
    });

    const instructor = await prisma.instructor.findUnique({
      where: {
        name: account.instructor,
      },
    });

    const alreadyLinked = await prisma.instructor.findUnique({
      where: {
        userId: user.id,
      },
    });

    if (!instructor) {
      console.warn(
        `  Warning: no instructor named ${account.instructor}, so ${account.email} was not linked`,
      );
    } else if (instructor.userId === user.id) {
      console.log(
        `  Instructor link: ${account.email} is already ${account.instructor}`,
      );
    } else if (instructor.userId !== null) {
      console.warn(
        `  Warning: ${account.instructor} already belongs to another account`,
      );
    } else if (alreadyLinked) {
      console.warn(
        `  Warning: ${account.email} is already linked to ${alreadyLinked.name}`,
      );
    } else {
      await prisma.instructor.update({
        where: {
          id: instructor.id,
        },
        data: {
          userId: user.id,
        },
      });

      console.log(
        `  Instructor link: ${account.email} -> ${account.instructor}`,
      );
    }
  }

  // Get student accounts for uploads, ratings, saves, and bookmarks.
  const students = await prisma.user.findMany({
    where: {
      role: Role.USER,
    },
    orderBy: {
      id: 'asc',
    },
  });

  // Get every offering with its course and instructor.
  const offerings = await prisma.offering.findMany({
    include: {
      course: true,
      instructor: true,
    },
    orderBy: {
      id: 'asc',
    },
  });

  const materialTemplates = [
    {
      title: 'Exam review and study guide',
      type: 'Study guide',
      description: 'Important concepts, vocabulary, and practice questions for the next exam.',
    },
    {
      title: 'Complete lecture notes',
      type: 'Notes',
      description: 'Organized lecture notes with examples and explanations from class.',
    },
    {
      title: 'Practice problems with solutions',
      type: 'Practice problems',
      description: 'Extra practice problems with explanations for checking your work.',
    },
    {
      title: 'Quick reference cheat sheet',
      type: 'Cheat sheet',
      description: 'A short reference containing important terms, formulas, and examples.',
    },
  ];

  // Add several materials to each offering.
  if (students.length === 0) {
    console.warn(
      '  Warning: no USER accounts exist, so materials were not added',
    );
  } else {
    for (const offering of offerings) {
      for (const [index, template] of materialTemplates.entries()) {
        const title = `${offering.course.courseCode}: ${template.title}`;

        const existingMaterial = await prisma.material.findFirst({
          where: {
            title,
            offeringId: offering.id,
          },
        });

        if (!existingMaterial) {
          const uploader = students[
            (offering.id + index) % students.length
          ];

          if (uploader) {
            await prisma.material.create({
              data: {
                title,
                type: template.type,
                description: template.description,
                link: `https://docs.google.com/document/d/${offering.id}-${index + 1}/edit`,
                offeringId: offering.id,
                uploaderId: uploader.id,
              },
            });

            console.log(
              `  Material: ${title} (${offering.semester}, ${offering.instructor.name})`,
            );
          }
        }
      }
    }
  }

  const courses = await prisma.course.findMany({
    orderBy: {
      courseCode: 'asc',
    },
  });

  const materials = await prisma.material.findMany({
    where: {
      hidden: false,
    },
    orderBy: {
      id: 'asc',
    },
  });

  // Give each student a rating for every course.
  // This formula always creates a rating from 2 through 5.
  for (const student of students) {
    for (const course of courses) {
      const stars = 2 + ((student.id + course.id) % 4);

      await prisma.courseRating.upsert({
        where: {
          userId_courseId: {
            userId: student.id,
            courseId: course.id,
          },
        },
        update: {
          stars,
        },
        create: {
          userId: student.id,
          courseId: course.id,
          stars,
        },
      });

      console.log(
        `  Course rating: ${student.email} rated ${course.courseCode} ${stars} stars`,
      );
    }
  }

  // Give materials different ratings and rating counts.
  // Every generated rating is between 2 and 5.
  for (const student of students) {
    for (const material of materials) {
      if ((student.id + material.id) % 3 !== 0) {
        const stars = 2 + ((student.id + material.id) % 4);

        await prisma.materialRating.upsert({
          where: {
            userId_materialId: {
              userId: student.id,
              materialId: material.id,
            },
          },
          update: {
            stars,
          },
          create: {
            userId: student.id,
            materialId: material.id,
            stars,
          },
        });

        console.log(
          `  Material rating: ${student.email} rated material ${material.id} ${stars} stars`,
        );
      }
    }
  }

  // Give each student two saved courses.
  for (const [studentIndex, student] of students.entries()) {
    if (courses.length > 0) {
      const possibleCourses = [
        courses[studentIndex % courses.length],
        courses[(studentIndex + 1) % courses.length],
      ];

      const coursesToSave = possibleCourses.filter(
        (
          course,
        ): course is (typeof courses)[number] => Boolean(course),
      );

      await prisma.user.update({
        where: {
          id: student.id,
        },
        data: {
          saved: {
            connect: coursesToSave.map((course) => ({
              id: course.id,
            })),
          },
        },
      });

      console.log(
        `  Saved courses: ${student.email} saved ${coursesToSave.length}`,
      );
    }
  }

  // Give each student two bookmarked materials.
  for (const [studentIndex, student] of students.entries()) {
    if (materials.length > 0) {
      const possibleMaterials = [
        materials[studentIndex % materials.length],
        materials[(studentIndex + 1) % materials.length],
      ];

      const materialsToBookmark = possibleMaterials.filter(
        (
          material,
        ): material is (typeof materials)[number] => Boolean(material),
      );

      for (const material of materialsToBookmark) {
        await prisma.bookmark.upsert({
          where: {
            userId_materialId: {
              userId: student.id,
              materialId: material.id,
            },
          },
          update: {},
          create: {
            userId: student.id,
            materialId: material.id,
          },
        });
      }

      console.log(
        `  Bookmarks: ${student.email} bookmarked ${materialsToBookmark.length}`,
      );
    }
  }

  console.log('Database seeding completed');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
  