import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../hooks/useAuth';
import { DataProvider } from '../hooks/useData';
import { ToastProvider } from '../hooks/useToast';
import { Tasks } from '../pages/Tasks';
import { store } from '../lib/store';

function renderTasks() {
  return render(
    <AuthProvider>
      <ToastProvider>
        <DataProvider>
          <Tasks />
        </DataProvider>
      </ToastProvider>
    </AuthProvider>,
  );
}

describe('Tasks screen', () => {
  it('creates, edits and deletes a task through the UI and persists it', async () => {
    await store.signUp('ui@example.com', 'password123', 'UI Tester');
    renderTasks();

    fireEvent.click((await screen.findAllByRole('button', { name: /new task/i }))[0]);
    const titleInput = await screen.findByPlaceholderText('What needs to be done?');
    fireEvent.change(titleInput, { target: { value: 'Write UI test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create task' }));

    expect(await screen.findByText('Write UI test')).toBeInTheDocument();
    const persisted = await store.loadAll({ id: (await store.getCurrentUser())!.id, email: 'ui@example.com' });
    expect(persisted.tasks.map((t) => t.title)).toContain('Write UI test');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Write UI test' }));
    const editInput = await screen.findByDisplayValue('Write UI test');
    fireEvent.change(editInput, { target: { value: 'Write UI test updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Write UI test updated')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Write UI test updated' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Write UI test updated')).not.toBeInTheDocument());
  });
});
