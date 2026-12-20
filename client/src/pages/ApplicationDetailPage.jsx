import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { STATUSES, STATUS_LABELS, JOB_TYPES, WORK_MODES } from '../utils/constants.js';
import { formatDate, relativeDeadline } from '../utils/format.js';

const labelOf = (list, value) => list.find((x) => x.value === value)?.label ?? value;

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    applicationsApi.get(id).then(setApplication).catch(setError);
  }, [id]);

  useEffect(load, [load]);

  const changeStatus = async (status) => {
    try {
      setApplication(await applicationsApi.updateStatus(id, status));
    } catch (err) {
      setError(err);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete your application to ${application.company}? This can't be undone.`)) return;
    try {
      await applicationsApi.remove(id);
      navigate('/applications', { replace: true });
    } catch (err) {
      setError(err);
    }
  };

  if (error?.status === 404 || error?.status === 400) {
    return (
      <div className="card empty-state">
        <p>This application doesn't exist or was deleted.</p>
        <Link to="/applications" className="btn btn-ghost">
          ← Back to applications
        </Link>
      </div>
    );
  }
  if (error && !application) return <Alert onRetry={load}>{error.message}</Alert>;
  if (!application) return <Spinner label="Loading application" />;

  const a = application;
  return (
    <div className="stack">
      <Link to="/applications" className="back-link">
        ← All applications
      </Link>
      {error && <Alert>{error.message}</Alert>}

      <div className="card">
        <div className="section-head">
          <div>
            <h1>{a.company}</h1>
            <p className="muted">{a.role}</p>
          </div>
          <StatusBadge status={a.status} />
        </div>

        <dl className="details">
          <div>
            <dt>Job type</dt>
            <dd>{labelOf(JOB_TYPES, a.jobType)}</dd>
          </div>
          <div>
            <dt>Work mode</dt>
            <dd>{labelOf(WORK_MODES, a.workMode)}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{a.location || '—'}</dd>
          </div>
          <div>
            <dt>Stipend / salary</dt>
            <dd>{a.stipend || '—'}</dd>
          </div>
          <div>
            <dt>Applied on</dt>
            <dd>{formatDate(a.appliedDate)}</dd>
          </div>
          <div>
            <dt>Next deadline</dt>
            <dd>
              {formatDate(a.deadline)}
              {a.deadline && <span className="muted"> ({relativeDeadline(a.deadline)})</span>}
            </dd>
          </div>
          <div>
            <dt>Job link</dt>
            <dd>
              {a.jobUrl ? (
                <a href={a.jobUrl} target="_blank" rel="noopener noreferrer">
                  Open posting ↗
                </a>
              ) : (
                '—'
              )}
            </dd>
          </div>
        </dl>

        {a.notes && (
          <>
            <h2>Notes</h2>
            <p className="notes">{a.notes}</p>
          </>
        )}

        <div className="form-actions">
          <label className="inline-label">
            Move to
            <select value={a.status} onChange={(e) => changeStatus(e.target.value)} aria-label="Change status">
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <Link to={`/applications/${a.id}/edit`} className="btn btn-ghost">
            Edit
          </Link>
          <button type="button" className="btn btn-danger" onClick={remove}>
            Delete
          </button>
        </div>
      </div>

      <section className="card">
        <h2>Status history</h2>
        <ol className="timeline">
          {[...a.statusHistory].reverse().map((h, i) => (
            <li key={`${h.status}-${h.changedAt}-${i}`}>
              <StatusBadge status={h.status} />
              <span className="muted">{formatDate(h.changedAt)}</span>
              <span className="visually-hidden">{STATUS_LABELS[h.status]}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
