import { useEffect, useState } from 'react';
import App from '../App.jsx';
import LoginPage from './LoginPage.jsx';
import Logo from './Logo.jsx';
import * as authApi from '../api/authApi.js';
import { restoreSharedLink } from '../utils/sharedLink.js';
import { clearDisplayUser } from '../utils/userIdentity.js';

/** Shows the editor to logged-in users and the login page to everyone else. */
function AuthGate() {
  const [status, setStatus] = useState('loading');
  const [account, setAccount] = useState(null);

  async function loadAccount() {
    setStatus('loading');
    try {
      const loadedAccount = await authApi.getAccount();
      if (loadedAccount) restoreSharedLink();
      setAccount(loadedAccount);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }

  async function handleLogOut() {
    try {
      await authApi.logOut();
      clearDisplayUser();
      window.history.replaceState(null, '', '/');
      setAccount(null);
    } catch {
      setStatus('error');
    }
  }

  useEffect(() => {
    loadAccount();
  }, []);

  if (status === 'loading') {
    return (
      <main className="auth-page">
        <Logo size={48} isAnimated />
        <h1>Opening CodeSync</h1>
        <p>The first visit can take up to a minute while the server starts.</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="auth-page">
        <Logo size={48} />
        <h1>CodeSync did not respond</h1>
        <p>The server may still be starting. Wait a moment, then try again.</p>
        <button type="button" className="btn btn--primary" onClick={loadAccount}>
          Try again
        </button>
      </main>
    );
  }

  return account ? (
    <App account={account} onLogOut={handleLogOut} />
  ) : (
    <LoginPage onLoggedIn={loadAccount} />
  );
}

export default AuthGate;
