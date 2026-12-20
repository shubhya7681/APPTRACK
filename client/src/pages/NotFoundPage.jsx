import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="card empty-state">
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn btn-primary">
        Go to dashboard
      </Link>
    </div>
  );
}
