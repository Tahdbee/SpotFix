const roles = ["Reporter", "Staff", "Technician", "Unit Head"];

export function LoginCard() {
  return (
    <div className="auth-card">
      <h2 id="signin-title">
        Welcome <em>back</em>
      </h2>
      <p className="auth-intro">
        Sign in with your campus email to report, triage or track facility
        issues.
      </p>

      <div className="auth-fields">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="name@student.president.ac.id"
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Password"
        />
      </div>

      <button className="forgot-button" type="button">
        Forgot password?
      </button>
      <button className="signin-button" type="button">
        Sign in to SpotFix
      </button>

      <div className="role-preview">
        <p>Quick role preview (UAT)</p>
        <div className="role-list" aria-label="Example user roles">
          {roles.map((role, index) => (
            <span
              className={`role-chip${index === 0 ? " active" : ""}`}
              key={role}
            >
              {role}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
