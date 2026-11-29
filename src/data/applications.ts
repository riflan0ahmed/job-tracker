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
  | {
      ok: true;
      applications: JobApplication[];
      /**
       * Replaces the saved list. Throws without writing if the saved data no
       * longer matches this load. Also throws if storage is blocked or full.
       */
      save: (next: readonly JobApplication[]) => void;
    }
  | { ok: false; error: string };

// Keep this private, so only a successful load can provide `save`.
function createLoadSuccess(
  applications: JobApplication[],
  saved: string | null,
): LoadResult {
  return {
    ok: true,
    applications,
    save(next) {
      // This can't catch a change made between the check and the write.
      if (localStorage.getItem(STORAGE_KEY) !== saved) {
        throw new Error('Saved data changed after it was loaded.');
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    },
  };
}

/** Missing data is an empty list. Unreadable or invalid data is an error. */
export function loadApplications(): LoadResult {
  let saved: string | null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ok: false, error: 'Your browser blocked access to saved data.' };
  }

  if (saved === null) return createLoadSuccess([], saved);

  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.every(isJobApplication)) {
      return createLoadSuccess(parsed, saved);
    }
  } catch {
    // Invalid JSON gets the same error as data with the wrong shape.
  }
  return { ok: false, error: 'Your saved data is invalid.' };
}
