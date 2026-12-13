import * as Yup from 'yup';
import { ALLOWED_SITES_TEXT, isAllowedLink } from './allowedHosts';

/**
 * Rules for the Upload form (#26). The form checks them as you type, and the
 * addMaterial server action checks them again, since the browser's checks can be skipped.
 */
export const UploadMaterialSchema = Yup.object({
  title: Yup.string().trim().max(100, 'Title must be 100 characters or less').required('Title is required'),
  // Course and semester narrow the choices on the form; the offering is what gets saved.
  course: Yup.string().required('Choose a course'),
  semester: Yup.string().required('Choose a semester'),
  // The Instructor menu's value is the offering's id: one course, semester and instructor (#25).
  offeringId: Yup.number()
    .typeError('Choose an instructor')
    .integer()
    .positive('Choose an instructor')
    .required('Choose an instructor'),
  type: Yup.string()
    .oneOf(['Notes', 'Study guide', 'Practice problems', 'Cheat sheet'], 'Choose a type from the list')
    .required('Choose a type'),
  link: Yup.string()
    .trim()
    .required('Link is required')
    .url('Enter a full link, for example https://drive.google.com/...')
    .matches(/^https:\/\//, 'The link must start with https://')
    .test('allowed-host', `Links must be from ${ALLOWED_SITES_TEXT}`, (value) => !value || isAllowedLink(value)),
  description: Yup.string().trim().max(500, 'Description must be 500 characters or less').default(''),
  ownWork: Yup.boolean()
    .oneOf([true], 'Please confirm this is your own work and not copied exam or textbook content')
    .required(),
});

export const UpdateProfileSchema = Yup.object({
  name: Yup.string()
    .trim()
    .max(80, 'Name must be 80 characters or less')
    .required('Name is required'),
  profileImageUrl: Yup.string()
    .trim()
    .transform((value) => (value === '' ? undefined : value))
    .max(2048, 'Profile picture URL must be 2048 characters or less')
    .test('http-url', 'Enter a valid HTTP or HTTPS profile picture URL', (value) => {
      if (!value) {
        return true;
      }

      try {
        const url = new URL(value);
        return (url.protocol === 'http:' || url.protocol === 'https:')
          && Boolean(url.hostname)
          && !url.username
          && !url.password;
      } catch {
        return false;
      }
    })
    .optional(),
  major: Yup.string()
    .trim()
    .max(100, 'Major must be 100 characters or less')
    .default(''),
});

/**
 * Rules for editing an existing uploaded material (#64). Checked in the Edit modal
 * and again on the server in editMaterial.
 */
export const EditMaterialSchema = Yup.object({
  title: Yup.string().trim().max(100, 'Title must be 100 characters or less').required('Title is required'),
  type: Yup.string()
    .oneOf(['Notes', 'Study guide', 'Practice problems', 'Cheat sheet'], 'Choose a type from the list')
    .required('Choose a type'),
  link: Yup.string()
    .trim()
    .required('Link is required')
    .url('Enter a full link, for example https://drive.google.com/...')
    .matches(/^https:\/\//, 'The link must start with https://')
    .test('allowed-host', `Links must be from ${ALLOWED_SITES_TEXT}`, (value) => !value || isAllowedLink(value)),
  description: Yup.string().trim().max(500, 'Description must be 500 characters or less').default(''),
});

export type EditMaterialInput = Yup.InferType<typeof EditMaterialSchema>;

/**
 * Rules for the Admin Add Course form (#34). Checked in AdminDashboard and again
 * on the server in addCourse.
 */
export const AddCourseSchema = Yup.object({
  code: Yup.string()
    .trim()
    .transform((value) => (typeof value === 'string'
      ? value.toUpperCase().replace(/\s+/g, ' ').replace(/^([A-Z]{2,6})\s?(\d)/, '$1 $2')
      : value))
    .max(20, 'Course code must be 20 characters or less')
    .matches(/^[A-Z]{2,6}\s\d{2,4}[A-Z]?$/, 'Enter a course code like ICS 314 or ENG 100')
    .required('Course code is required'),
  name: Yup.string()
    .trim()
    .max(120, 'Course name must be 120 characters or less')
    .required('Course name is required'),
});

export type AddCourseInput = Yup.InferType<typeof AddCourseSchema>;

/**
 * #48: the reasons a material can be reported. Shown in the Report form and checked
 * again on the server in reportMaterial. "Outdated" is left out on purpose:
 * instructors mark that (#38), and old material isn't against the rules.
 */
export const REPORT_REASONS = [
  'Copied exam',
  'Textbook pages',
  'Spam or off-topic',
  'Unsafe or suspicious link',
] as const;
