import { describe, expect, it } from 'vitest';
import { activityErrors, email, hasErrors, password, reminderErrors, required, taskErrors } from '../lib/validation';

describe('form validation', () => {
  it('treats empty error messages as valid', () => {
    expect(hasErrors({ name: '' })).toBe(false);
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ name: 'Name is required.' })).toBe(true);
  });

  it('validates required fields and credentials', () => {
    expect(required('', 'Title')).toBe('Title is required.');
    expect(email('not-an-email')).toContain('valid email');
    expect(email('ada@example.com')).toBe('');
    expect(password('short')).toContain('8 characters');
    expect(password('longpassword')).toBe('');
  });

  it('rejects invalid activity times', () => {
    expect(activityErrors({ title: '', date: '2026-13-01', start_time: '10:00', end_time: '09:00' })).toMatchObject({
      title: 'Title is required.',
      date: 'Choose a valid date.',
      end_time: 'End time must be after start time.',
    });
    expect(activityErrors({ title: 'Standup', date: '2026-11-28', start_time: '09:00', end_time: '09:30' })).toEqual({});
  });

  it('validates tasks and reminders', () => {
    expect(taskErrors({ title: 'Task', due_date: 'bad-date', due_time: '25:00' })).toMatchObject({ due_date: 'Choose a valid date.', due_time: 'Choose a valid time.' });
    expect(reminderErrors({ title: '', remind_at: '' }).title).toBe('Title is required.');
    expect(reminderErrors({ title: 'Hi', remind_at: new Date().toISOString() })).toEqual({});
  });
});
