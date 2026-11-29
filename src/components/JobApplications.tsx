import { createSignal, createStore, For, reconcile, Show } from 'solid-js';
import {
  loadApplications,
  saveApplications,
  type JobApplication,
} from '../data/applications';

export default function JobApplications() {
  const initial = loadApplications();
  const [applications, setApplications] = createStore<JobApplication[]>(
    initial.ok ? initial.applications : [],
  );
  const [loadError, setLoadError] = createSignal(
    initial.ok ? '' : initial.error,
  );
  const [error, setError] = createSignal('');

  function handleSubmit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (loadError()) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const company = String(data.get('company')).trim();
    const role = String(data.get('role')).trim();

    // `required` catches empty fields, but still allows only spaces.
    if (!company || !role) {
      setError('Enter a company and a role.');
      return;
    }

    const application: JobApplication = {
      id: crypto.randomUUID(),
      company,
      role,
      appliedDate: String(data.get('appliedDate')),
      status: 'Applied',
    };

    // Saved data may have changed since the page opened, such as in another
    // tab. Load it again, and never save over data that can't be loaded.
    const current = loadApplications();
    if (!current.ok) {
      setError('');
      setLoadError(current.error);
      return;
    }
    const next = [...current.applications, application];

    // Save first, so the list never shows an entry that wasn't saved.
    try {
      saveApplications(next);
    } catch {
      setError('Could not save the application. Check your browser storage.');
      return;
    }

    setApplications((list) => {
      // Match rows by id, so unchanged ones are kept.
      reconcile(next, 'id')(list);
    });
    setError('');
    form.reset();
  }

  return (
    <>
      <Show when={loadError()}>
        <p class="load-error" role="alert">
          Could not load your applications. {loadError()} Adding is disabled,
          and your saved data has not been changed.
        </p>
      </Show>

      <form class="application-form" onSubmit={handleSubmit}>
        <label>
          Company
          <input name="company" required />
        </label>
        <label>
          Role
          <input name="role" required />
        </label>
        <label>
          Applied date
          <input name="appliedDate" type="date" required />
        </label>
        <button type="submit" disabled={loadError() !== ''}>Add application</button>
        <p class="form-error" role="alert">
          {error()}
        </p>
      </form>

      <section class="applications">
        <h2>Applications</h2>
        <Show
          when={applications.length > 0}
          fallback={
            <Show
              when={loadError()}
              fallback={<p>No applications yet.</p>}
            >
              <p>Applications unavailable.</p>
            </Show>
          }
        >
          <ul class="application-list">
            <For each={applications}>
              {(application) => (
                <li>
                  <strong>{application.company}</strong>
                  <span>{application.role}</span>
                  <span>
                    Applied date:{' '}
                    <time datetime={application.appliedDate}>
                      {application.appliedDate}
                    </time>
                  </span>
                  <span>Status: {application.status}</span>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
    </>
  );
}
