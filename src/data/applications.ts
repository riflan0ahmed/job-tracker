export interface JobApplication {
  id: string;
  company: string;
  role: string;
  /** Calendar date as YYYY-MM-DD. Kept as text to avoid time zone shifts. */
  appliedDate: string;
  status: 'Applied';
}

const STORAGE_KEY = 'job-applications';

function isJobApplication(value: unknown): value is JobApplication {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.company === 'string' &&
    typeof item.role === 'string' &&
    typeof item.appliedDate === 'string' &&
    item.status === 'Applied'
  );
}

export type LoadResult =
  | { ok: true; applications: JobApplication[] }
  | { ok: false; error: string };

/** Missing data is an empty list. Unreadable or invalid data is an error. */
export function loadApplications(): LoadResult {
  let saved: string | null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Your browser blocked access to saved data.' };
  }

  if (saved === null) return { ok: true, applications: [] };

  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.every(isJobApplication)) {
      return { ok: true, applications: parsed };
    }
  } catch {
    // Invalid JSON gets the same error as data with the wrong shape.
  }
  return { ok: false, error: 'Your saved data is invalid.' };
}

/**
 * Only pass a list based on a successful load, or saved data could be lost.
 * Throws if the browser blocks storage or its quota is full.
 */
export function saveApplications(applications: JobApplication[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
}
