import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import Pagination from '../components/Pagination.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { STATUSES, JOB_TYPES, SORT_OPTIONS, STATUS_LABELS } from '../utils/constants.js';
import { formatDate, daysUntil } from '../utils/format.js';

const PAGE_SIZE = 10;

export default function ApplicationsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  const jobType = params.get('jobType') ?? 'all';
  const sort = params.get('sort') ?? SORT_OPTIONS[0].value;
  const page = Number(params.get('page') ?? 1);

  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const search = useDebounce(searchInput.trim(), 350);

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const latestRequest = useRef(0);

  const updateParams = useCallback(
    (changes, { resetPage = true } = {}) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value === 'all' || value == null) next.delete(key);
          else next.set(key, String(value));
        }
        if (resetPage) next.delete('page');
        return next;
      });
    },
    [setParams]
  );

  // Push the search box into the URL only when the debounced text actually changes,
  // so other filter changes (or "Clear filters") don't get overwritten by a stale value.
  const lastSearch = useRef(search);
  useEffect(() => {
    if (lastSearch.current === search) return;
    lastSearch.current = search;
    updateParams({ search });
  }, [search, updateParams]);

  const load = useCallback(() => {
    const [sortBy, order] = sort.split(':');
    const requestId = ++latestRequest.current;
    setError('');
    applicationsApi
      .list({ status, jobType, search: params.get('search') ?? '', sortBy, order, page, limit: PAGE_SIZE })
      .then((result) => {
        // Ignore responses that arrive after a newer request was sent.
        if (requestId === latestRequest.current) setData(result);
      })
      .catch((err) => {
        if (requestId === latestRequest.current) setError(err.message);
      });
  }, [status, jobType, sort, page, params]);

  useEffect(load, [load]);

  const changeStatus = async (application, newStatus) => {
    setNotice('');
    try {
      const updated = await applicationsApi.updateStatus(application.id, newStatus);
      setData((d) => ({ ...d, items: d.items.map((a) => (a.id === updated.id ? updated : a)) }));
      setNotice(`${updated.company} moved to ${STATUS_LABELS[newStatus]}.`);
      // If a status filter is active, the row may no longer belong in this view.
      if (status !== 'all' && status !== newStatus) load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (application) => {
    if (!window.confirm(`Delete your application to ${application.company}? This can't be undone.`)) return;
    try {
      await applicationsApi.remove(application.id);
      setNotice(`Deleted ${application.company}.`);
      // Step back a page if we just removed the last item on it.
      if (data.items.length === 1 && page > 1) updateParams({ page: page - 1 }, { resetPage: false });
      else load();
    } catch (err) {
      setError(err.message);
    }
  };

  const hasFilters = status !== 'all' || jobType !== 'all' || params.get('search');

  return (
    <div className="stack">
      <div className="section-head">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      <div className="card filters" role="search">
        <input
          type="search"
          placeholder="Search company or role…"
          aria-label="Search company or role"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select aria-label="Filter by status" value={status} onChange={(e) => updateParams({ status: e.target.value })}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select aria-label="Filter by job type" value={jobType} onChange={(e) => updateParams({ jobType: e.target.value })}>
          <option value="all">All job types</option>
          {JOB_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => updateParams({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <Alert onRetry={load}>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      {!data && !error && <Spinner label="Loading applications" />}

      {data && data.items.length === 0 && (
        <div className="card empty-state">
          {hasFilters ? (
            <>
              <p>No applications match these filters.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSearchInput('');
                  setParams({});
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>You haven't added any applications yet.</p>
              <Link to="/applications/new" className="btn btn-primary">
                + Add your first one
              </Link>
            </>
          )}
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Company & role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applied</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => {
                  const days = a.deadline ? daysUntil(a.deadline) : null;
                  return (
                    <tr key={a.id}>
                      <td>
                        <Link to={`/applications/${a.id}`} className="row-title">
                          {a.company}
                        </Link>
                        <div className="muted small">
                          {a.role}
                          {a.location ? ` · ${a.location}` : ''}
                        </div>
                      </td>
                      <td>
                        <select
                          className={`status-select status-${a.status}`}
                          aria-label={`Status for ${a.company}`}
                          value={a.status}
                          onChange={(e) => changeStatus(a, e.target.value)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{formatDate(a.appliedDate)}</td>
                      <td className={days !== null && days >= 0 && days <= 3 ? 'deadline-soon' : ''}>
                        {formatDate(a.deadline)}
                      </td>
                      <td className="row-actions">
                        <Link to={`/applications/${a.id}/edit`} className="btn btn-ghost btn-small">
                          Edit
                        </Link>
                        <button type="button" className="btn btn-danger-ghost btn-small" onClick={() => remove(a)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            Showing {data.items.length} of {data.pagination.total}
          </p>
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onChange={(p) => updateParams({ page: p }, { resetPage: false })}
          />
        </>
      )}
    </div>
  );
}
