import { describe, expect, it } from 'vitest';
import { store } from '../lib/store';

const user = { id: 'test-user', email: 'test@example.com' };

describe('local persistent store', () => {
  it('creates, updates and deletes records with persistence', async () => {
    const created = await store.create(user, 'tasks', {
      title: 'Persisted task',
      description: '',
      due_date: '2026-11-28',
      due_time: '10:00',
      priority: 'high',
      category: 'Work',
      tags: [],
      completed: false,
      completed_at: null,
    });
    expect(created.id).toBeTruthy();
    expect(created.user_id).toBe(user.id);

    let all = await store.loadAll(user);
    expect(all.tasks).toHaveLength(1);

    await store.update(user, 'tasks', created.id, { completed: true });
    all = await store.loadAll(user);
    expect(all.tasks[0].completed).toBe(true);

    await store.remove(user, 'tasks', created.id);
    all = await store.loadAll(user);
    expect(all.tasks).toHaveLength(0);
  });

  it('prevents duplicate notifications with the same dedupe key', async () => {
    const input = {
      user_id: user.id,
      title: 'Reminder',
      body: 'Do the thing',
      type: 'reminder' as const,
      reference_id: null,
      dedupe_key: 'reminder:abc',
    };
    const first = await store.insertNotification(user, input);
    const second = await store.insertNotification(user, input);
    expect(first).not.toBeNull();
    expect(second).toBeNull();
    const data = await store.loadAll(user);
    expect(data.notifications).toHaveLength(1);
  });

  it('registers and authenticates a local account', async () => {
    const signedUp = await store.signUp('person@example.com', 'longpassword123', 'Test Person');
    expect(signedUp.email).toBe('person@example.com');
    await store.signOut();
    expect(await store.getCurrentUser()).toBeNull();
    const signedIn = await store.signIn('person@example.com', 'longpassword123');
    expect(signedIn.id).toBe(signedUp.id);
    expect(await store.getProfile(signedIn)).toMatchObject({ full_name: 'Test Person' });
  });
});
