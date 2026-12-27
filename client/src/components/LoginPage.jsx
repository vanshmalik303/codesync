import { useState } from 'react';
import Logo from './Logo.jsx';
import { getLoginUrl, logInAsGuest } from '../api/authApi.js';
import { saveSharedLink } from '../utils/sharedLink.js';

const MAX_NAME_LENGTH = 24;

function LoginPage({ onLoggedIn }) {
  const params = new URLSearchParams(window.location.search);
  const isSharedLink = params.has('workspace');

  const [guestName, setGuestName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(
    params.get('login') === 'failed'
      ? 'GitHub login did not finish. Please try again.'
      : null
  );

  async function handleGuestSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await logInAsGuest(guestName);
      onLoggedIn();
    } catch (err) {
      setError(err.message);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <Logo size={48} />
      <h1>{isSharedLink ? 'Join the workspace' : 'Welcome to CodeSync'}</h1>
      <p>
        {isSharedLink
          ? 'Someone shared a workspace with you.'
          : 'Share a link and write code together.'}
      </p>
      {error && (
        <p className="auth-page__error" role="alert">
          {error}
        </p>
      )}

      <div className="auth-page__actions">
        <a
          className="btn btn--primary"
          href={getLoginUrl('github')}
          onClick={saveSharedLink}
        >
          Continue with GitHub
        </a>
      </div>

      <p>or join with just a name</p>

      <form className="auth-page__actions" onSubmit={handleGuestSubmit}>
        <input
          className="input"
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
          placeholder="Your name"
          aria-label="Your name"
          maxLength={MAX_NAME_LENGTH}
          required
        />
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? 'Joining…' : 'Continue as guest'}
        </button>
      </form>

      {isSubmitting && (
        <p role="status">
          Waking up the server. This can take up to a minute.
        </p>
      )}
    </main>
  );
}

export default LoginPage;
