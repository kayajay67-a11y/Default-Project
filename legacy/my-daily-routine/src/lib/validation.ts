import { isValidDate, isValidTime, minutes } from './date';

export type Errors = Record<string, string>;

export const required = (value: string, label = 'This field') => (value.trim() ? '' : `${label} is required.`);

export const maxLength = (value: string, max: number, label = 'This field') =>
  value.length <= max ? '' : `${label} must be ${max} characters or fewer.`;

export const email = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Enter a valid email address.';

export const password = (value: string) =>
  value.length >= 8 ? '' : 'Password must be at least 8 characters.';

export function activityErrors(input: {
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  description?: string;
}): Errors {
  const errors: Errors = {};
  const title = required(input.title, 'Title') || maxLength(input.title, 120, 'Title');
  if (title) errors.title = title;
  if (!isValidDate(input.date)) errors.date = 'Choose a valid date.';
  if (!isValidTime(input.start_time)) errors.start_time = 'Choose a valid start time.';
  if (!isValidTime(input.end_time)) errors.end_time = 'Choose a valid end time.';
  if (!errors.start_time && !errors.end_time && minutes(input.end_time) <= minutes(input.start_time)) {
    errors.end_time = 'End time must be after start time.';
  }
  const desc = maxLength(input.description ?? '', 1000, 'Description');
  if (desc) errors.description = desc;
  return errors;
}

export function taskErrors(input: {
  title: string;
  description?: string;
  due_date?: string | null;
  due_time?: string | null;
}): Errors {
  const errors: Errors = {};
  const title = required(input.title, 'Title') || maxLength(input.title, 120, 'Title');
  if (title) errors.title = title;
  const desc = maxLength(input.description ?? '', 2000, 'Description');
  if (desc) errors.description = desc;
  if (input.due_date && !isValidDate(input.due_date)) errors.due_date = 'Choose a valid date.';
  if (input.due_time && !isValidTime(input.due_time)) errors.due_time = 'Choose a valid time.';
  return errors;
}

export function reminderErrors(input: {
  title: string;
  remind_at: string;
  message?: string;
}): Errors {
  const errors: Errors = {};
  const title = required(input.title, 'Title') || maxLength(input.title, 120, 'Title');
  if (title) errors.title = title;
  const when = new Date(input.remind_at);
  if (!input.remind_at || Number.isNaN(when.getTime())) errors.remind_at = 'Choose a valid date and time.';
  const msg = maxLength(input.message ?? '', 500, 'Message');
  if (msg) errors.message = msg;
  return errors;
}

export const hasErrors = (errors: Errors) => Object.values(errors).some((message) => Boolean(message));
