import { cleanup, fireEvent, render, within } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import JobApplications from './JobApplications';

const STORAGE_KEY = 'job-applications';
const BROKEN = '[{"id":';

// Tests share one localStorage (`isolate: false`), so start and end clean.
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function addApplication(view: HTMLElement, company: string, role: string) {
  const scope = within(view);
  fireEvent.input(scope.getByLabelText('Company'), { target: { value: company } });
  fireEvent.input(scope.getByLabelText('Role'), { target: { value: role } });
  fireEvent.input(scope.getByLabelText('Applied date'), {
    target: { value: '2026-01-15' },
  });
  fireEvent.submit(scope.getByRole('button', { name: 'Add application' }));
  flush();
}

function savedCompanies(): string[] {
  const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as {
    company: string;
  }[];
  return parsed.map((application) => application.company);
}

describe('<JobApplications />', () => {
  test('bad data on load shows an error and disables Add', () => {
    localStorage.setItem(STORAGE_KEY, BROKEN);

    const { container } = render(() => <JobApplications />);
    const scope = within(container);

    expect(scope.getByText(/Could not load your applications/)).toBeInTheDocument();
    expect(scope.getByRole('button', { name: 'Add application' })).toBeDisabled();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(BROKEN);
  });

  test('data that becomes invalid later is not overwritten', () => {
    const { container } = render(() => <JobApplications />);
    const scope = within(container);
    expect(scope.getByRole('button', { name: 'Add application' })).toBeEnabled();

    // Another tab saves something this page can't read.
    localStorage.setItem(STORAGE_KEY, BROKEN);
    addApplication(container, 'Acme', 'Engineer');

    expect(scope.getByText(/Could not load your applications/)).toBeInTheDocument();
    expect(scope.getByRole('button', { name: 'Add application' })).toBeDisabled();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(BROKEN);
  });

  test("with two open instances, adding in the second keeps the first's job", () => {
    const first = render(() => <JobApplications />).container;
    const second = render(() => <JobApplications />).container;

    addApplication(first, 'Acme', 'Engineer');
    addApplication(second, 'Globex', 'Designer');

    expect(savedCompanies()).toEqual(['Acme', 'Globex']);
    expect(within(second).getByText('Acme')).toBeInTheDocument();
    expect(within(second).getByText('Globex')).toBeInTheDocument();
  });
});
