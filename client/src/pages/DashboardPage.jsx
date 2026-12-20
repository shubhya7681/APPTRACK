import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { STATUSES } from '../utils/constants.js';
import { formatDate, relativeDeadline } from '../utils/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    applicationsApi.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  if (error) return <Alert onRetry={load}>{error}</Alert>;
  if (!stats) return <Spinner label="Loading dashboard" />;

  const firstName = user?.name?.split(' ')[0];

  if (stats.total === 0) {
    return (
      <section className="empty-state card">
        <h1>Hi {firstName}, let's track your first application</h1>
        <p>Add the internships and jobs you have applied to, or want to apply to, and AppTrack keeps the deadlines and stages in order.</p>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </section>
    );
  }

  const maxCount = Math.max(...Object.values(stats.byStatus), 1);

  return (
    <div className="stack">
      <h1>Hi {firstName}</h1>

      <section className="stat-grid" aria-label="Summary">
        <div className="card stat">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total applications</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{stats.active}</span>
          <span className="stat-label">Still in progress</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{stats.byStatus.interview + stats.byStatus.oa}</span>
          <span className="stat-label">OAs & interviews</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{stats.responseRate}%</span>
          <span className="stat-label">Response rate</span>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Pipeline</h2>
          <ul className="pipeline">
            {STATUSES.map(({ value, label }) => (
              <li key={value}>
                <Link to={`/applications?status=${value}`} className="pipeline-row">
                  <span className="pipeline-label">{label}</span>
                  <span className="pipeline-bar">
                    <span
                      className={`pipeline-fill fill-${value}`}
                      style={{ width: `${(stats.byStatus[value] / maxCount) * 100}%` }}
                    />
                  </span>
                  <span className="pipeline-count">{stats.byStatus[value]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>Deadlines in the next 7 days</h2>
          {stats.upcomingDeadlines.length === 0 ? (
            <p className="muted">Nothing due this week.</p>
          ) : (
            <ul className="list">
              {stats.upcomingDeadlines.map((a) => (
                <li key={a.id}>
                  <Link to={`/applications/${a.id}`} className="list-row">
                    <span>
                      <strong>{a.company}</strong>
                      <span className="muted"> · {a.role}</span>
                    </span>
                    <span className="deadline-soon" title={formatDate(a.deadline)}>
                      {relativeDeadline(a.deadline)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="section-head">
          <h2>Recently updated</h2>
          <Link to="/applications">View all →</Link>
        </div>
        <ul className="list">
          {stats.recent.map((a) => (
            <li key={a.id}>
              <Link to={`/applications/${a.id}`} className="list-row">
                <span>
                  <strong>{a.company}</strong>
                  <span className="muted"> · {a.role}</span>
                </span>
                <StatusBadge status={a.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
