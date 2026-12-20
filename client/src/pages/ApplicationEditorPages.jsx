import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export function NewApplicationPage() {
  const navigate = useNavigate();
  return (
    <div className="stack">
      <h1>Add application</h1>
      <ApplicationForm
        submitLabel="Add application"
        onCancel={() => navigate(-1)}
        onSubmit={async (values) => {
          const created = await applicationsApi.create(values);
          navigate(`/applications/${created.id}`);
        }}
      />
    </div>
  );
}

export function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    applicationsApi.get(id).then(setApplication).catch(setError);
  }, [id]);

  if (error) {
    return (
      <div className="stack">
        <Alert>{error.status === 404 || error.status === 400 ? 'This application was not found.' : error.message}</Alert>
        <Link to="/applications">← Back to applications</Link>
      </div>
    );
  }
  if (!application) return <Spinner label="Loading application" />;

  return (
    <div className="stack">
      <h1>
        Edit {application.company} <span className="muted">· {application.role}</span>
      </h1>
      <ApplicationForm
        initial={application}
        submitLabel="Save changes"
        onCancel={() => navigate(`/applications/${id}`)}
        onSubmit={async (values) => {
          await applicationsApi.update(id, values);
          navigate(`/applications/${id}`);
        }}
      />
    </div>
  );
}
