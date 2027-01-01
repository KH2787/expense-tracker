import { useState } from "react";

function AuthForm({ onLogin }) {
  const [isRegistering, setIsRegistering] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    setAuthError("");
    setAuthMessage("");
    setLoading(true);

    try {
      const endpoint = isRegistering
        ? "register"
        : "login";

      const body = isRegistering
        ? { username, email, password }
        : { username, password };

      const response = await fetch(
        `http://localhost:3000/api/auth/${endpoint}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      if (isRegistering) {
        setIsRegistering(false);
        setPassword("");
        setEmail("");
        setAuthMessage("Account created. You may now log in.");
      } else {
        onLogin(data.user);
      }

    } catch (error) {
      setAuthError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Expense Tracker</h1>

        <p className="auth-subtitle">
          {isRegistering
            ? "Create your account"
            : "Welcome back. Log in to continue."}
        </p>

        {authError && (
          <p className="auth-error">{authError}</p>
        )}

        {authMessage && (
          <p className="auth-message">{authMessage}</p>
        )}

        <form
          className="auth-form"
          onSubmit={handleAuthSubmit}
        >
          <label htmlFor="username">Username</label>

          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            maxLength={100}
            required
          />

          {isRegistering && (
            <>
              <label htmlFor="email">Email</label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                maxLength={255}
                required
              />
            </>
          )}

          <label htmlFor="password">Password</label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              isRegistering
                ? "new-password"
                : "current-password"
            }
            minLength={isRegistering ? 15 : undefined}
            maxLength={128}
            required
          />

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegistering
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setIsRegistering((current) => !current);
              setAuthError("");
              setAuthMessage("");
              setPassword("");
            }}
          >
            {isRegistering ? "Login" : "Register"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default AuthForm;