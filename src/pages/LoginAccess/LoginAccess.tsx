import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import "./LoginAccess.css";

const demoUsername = "demo.staff@anglicare.local";
const demoPassword = "DemoPassword123";
const demoNotice = "Demo Mode — Microsoft 365 authentication will be configured by Anglicare IT during production implementation.";

const aboutClouds = [
  { label: "WELCOME", title: "A warm welcome", text: "A calm, friendly start to every workday.", symbol: "☀" },
  { label: "OUR COMMUNITY", title: "People come first", text: "A space that reflects care, connection and belonging.", symbol: "♡" },
  { label: "MADE TO FIT", title: "Your organisation, your style", text: "Open-source design can bring your colours, images and values to life.", symbol: "✦" }
] as const;

type Props = {
  onSessionStart: (name: string, authMethod: "Direct Login" | "Microsoft 365 Demo") => void;
};

function IconMicrosoft() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 3h8.4v8.4H3V3zm9.6 0H21v8.4h-8.4V3zM3 12.6h8.4V21H3v-8.4zm9.6 0H21V21h-8.4v-8.4z" fill="currentColor" />
    </svg>
  );
}

export function CreateDemoAccount() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!username.trim() || !password || !passwordConfirmation) {
      setIsSuccess(false);
      setMessage("Please complete all fields before creating the demo account.");
      return;
    }

    if (password.length < 8) {
      setIsSuccess(false);
      setMessage("Use at least 8 characters for the demo password.");
      return;
    }

    if (password !== passwordConfirmation) {
      setIsSuccess(false);
      setMessage("The password and confirmation do not match.");
      return;
    }

    setIsSuccess(true);
    setMessage("Demo account created. This does not provision an Anglicare staff account and no real credentials are stored.");
    setUsername("");
    setPassword("");
    setPasswordConfirmation("");
  }

  return (
    <section className="login-access-page">
      <PageHeader
        title="Create Demo Account"
        description="This demonstration form is for prototype review only and does not create a live Anglicare account."
      />

      <div className="login-access-layout">
        <article className="panel login-access-form-card">
          <div className="login-access-intro">
            <p className="eyebrow">DEMO ACCOUNT</p>
            <h3>Create a demonstration profile</h3>
            <p>Use a fictional staff email or work email format for prototype testing only.</p>
          </div>

          <form className="login-access-form" onSubmit={handleSubmit}>
            <label className="login-access-field">
              <span>Username / Work Email</span>
              <input
                type="email"
                value={username}
                autoComplete="username"
                placeholder="name@anglicare.org.au"
                onChange={(event) => setUsername(event.target.value)}
              />
            </label>

            <label className="login-access-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                minLength={8}
                autoComplete="new-password"
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <label className="login-access-field">
              <span>Confirm Password</span>
              <input
                type="password"
                value={passwordConfirmation}
                minLength={8}
                autoComplete="new-password"
                onChange={(event) => setPasswordConfirmation(event.target.value)}
              />
            </label>

            <button type="submit" className="primary-button">Create demo account</button>
          </form>

          {message && (
            <p className={`login-access-alert ${isSuccess ? "success" : "error"}`} role="status">
              {message}
            </p>
          )}

          <div className="login-access-helper-row">
            <Link to="/login-access" className="login-access-secondary-link">Back to Staff Login</Link>
          </div>
        </article>

        <aside className="panel login-access-about">
          <p className="eyebrow">IMPORTANT</p>
          <h3>Production status</h3>
          <ul>
            <li>This form does not create or provision an Anglicare staff account.</li>
            <li>No real password is stored, transmitted or validated against an organisational directory.</li>
            <li>Production account provisioning should be handled through approved Microsoft Entra ID processes.</li>
            <li>Anglicare IT should approve whether direct login remains available or whether all staff use Microsoft 365-based sign-in.</li>
          </ul>
        </aside>
      </div>
    </section>
  );
}

export default function LoginAccess({ onSessionStart }: Props) {
  const navigate = useNavigate();
  const [username, setUsername] = useState(demoUsername);
  const [password, setPassword] = useState(demoPassword);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState("");
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [aboutCloudStep, setAboutCloudStep] = useState<number | null>(null);
  useEffect(() => {
    const openAbout = () => setAboutCloudStep(0);
    window.addEventListener("open-login-about", openAbout);
    return () => window.removeEventListener("open-login-about", openAbout);
  }, []);


  function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedUsername = username.trim();

    if (!trimmedUsername || !password) {
      setAlert("Please enter your username and password.");
      return;
    }

    if (trimmedUsername !== demoUsername || password !== demoPassword) {
      setAlert("The demo username or password is incorrect. Please use the sample credentials shown in the prototype.");
      return;
    }

    setAlert("");
    onSessionStart("Ron Sharma", "Direct Login");
    navigate("/");
  }

  function handleMicrosoftLogin() {
    onSessionStart("Ron Sharma", "Microsoft 365 Demo");
    navigate("/");
  }

  return (
    <section className="login-access-page">
      <svg className="login-blue-floral-accent" viewBox="0 0 310 280" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="loginPetalBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b5e7f5" stopOpacity=".78"/>
            <stop offset="65%" stopColor="#62aee0" stopOpacity=".66"/>
            <stop offset="100%" stopColor="#467fc5" stopOpacity=".45"/>
          </linearGradient>
          <linearGradient id="loginStemBlue" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#72b9d7" stopOpacity=".2"/>
            <stop offset="100%" stopColor="#60a2c8" stopOpacity=".62"/>
          </linearGradient>
        </defs>
        <path d="M-12 168 C65 128 87 76 170 61 C220 49 249 18 307 9" fill="none" stroke="url(#loginStemBlue)" strokeWidth="3.5" strokeLinecap="round"/>
        <path d="M69 121 C47 89 38 81 22 69 M125 77 C118 43 108 28 91 13 M199 47 C222 67 246 70 278 66" fill="none" stroke="#80b9d8" strokeWidth="2" strokeOpacity=".52" strokeLinecap="round"/>
        <g fill="url(#loginPetalBlue)">
          <path d="M91 13 C52 -1 48 19 91 40 C119 29 120 7 91 13Z"/>
          <path d="M22 69 C-3 45 -13 64 22 87 C49 88 49 70 22 69Z"/>
          <path d="M278 66 C294 35 276 28 260 61 C260 81 273 85 278 66Z"/>
          <path d="M169 63 C147 21 165 8 181 53 C190 77 179 94 169 63Z"/>
          <path d="M169 63 C199 22 224 38 185 71 C166 85 154 80 169 63Z"/>
          <path d="M169 63 C219 73 212 100 172 84 C148 72 151 58 169 63Z"/>
          <path d="M169 63 C161 112 136 113 150 74 C154 61 167 50 169 63Z"/>
          <path d="M169 63 C126 92 112 65 154 57 C167 53 178 55 169 63Z"/>
        </g>
        <circle cx="169" cy="65" r="6.5" fill="#eafaff" fillOpacity=".88"/>
        <circle cx="169" cy="65" r="2.2" fill="#7caecc"/>
        <g fill="#87c6dc" opacity=".62"><circle cx="235" cy="33" r="3"/><circle cx="244" cy="26" r="2"/><circle cx="71" cy="150" r="2.5"/></g>
      </svg>
      <PageHeader
        title="Staff Login"
        description="Sign in using your Anglicare Microsoft 365 account."
      />

      <div className="login-access-layout login-access-layout--compact">
        <article className="panel login-access-form-card">
          <div className="login-access-intro">
            <div className="login-access-brand" aria-hidden="true">
              <div className="login-access-badge">A</div>
            </div>
            <p className="eyebrow">ANGLICARE STAFF PORTAL</p>
            <h3>Welcome back</h3>
          </div>

          <form className="login-access-form" onSubmit={submitLogin}>
            <label className="login-access-field">
              <span>Username / Work Email</span>
              <input
                type="text"
                value={username}
                autoComplete="username"
                onChange={(event) => setUsername(event.target.value)}
                placeholder="demo.staff@anglicare.local"
              />
            </label>

            <label className="login-access-field">
              <span>Password</span>
              <div className="login-access-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter demo password"
                />
                <button
                  type="button"
                  className="login-access-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            <div className="login-access-meta">
              <label className="login-access-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember Me</span>
              </label>

              <button type="button" className="login-access-link-button" onClick={() => setForgotPasswordOpen(true)}>
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="primary-button login-access-main-button">Sign In</button>
          </form>

          {alert && <p className="login-access-alert error" role="alert">{alert}</p>}

          <div className="login-access-divider" aria-hidden="true"><span>or</span></div>

          <button type="button" className="login-access-microsoft-button" onClick={handleMicrosoftLogin}>
            <span className="login-access-microsoft-icon"><IconMicrosoft /></span>
            Sign in with Microsoft
          </button>

          <div className="login-access-helper-row">
            <Link to="/create-demo-account" className="login-access-secondary-link">Create Demo Account</Link>
          </div>

          <p className="login-access-demo-mode" role="status">{demoNotice}</p>
        </article>

      </div>

      {aboutCloudStep !== null && (
        <div className="login-cloud-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAboutCloudStep(null); }}>
          <section className="login-cloud-dialog" role="dialog" aria-modal="true" aria-labelledby="login-cloud-title" aria-describedby="login-cloud-description" onKeyDown={(event) => { if (event.key === "Escape") setAboutCloudStep(null); }}>
            <button type="button" className="login-cloud-close" aria-label="Close About Ozzy Mate" onClick={() => setAboutCloudStep(null)}>×</button>
            <div className="login-cloud-illustration" aria-hidden="true">
              <span className="login-cloud-sun">✧</span>
              <span className="login-cloud-symbol">{aboutClouds[aboutCloudStep].symbol}</span>
              <span className="login-cloud-sparkle">✦</span>
            </div>
            <p className="login-cloud-eyebrow">{aboutClouds[aboutCloudStep].label}</p>
            <h3 id="login-cloud-title">{aboutClouds[aboutCloudStep].title}</h3>
            <p id="login-cloud-description" className="login-cloud-copy">{aboutClouds[aboutCloudStep].text}</p>
            <div className="login-cloud-dots" aria-label={`Slide ${aboutCloudStep + 1} of ${aboutClouds.length}`}>
              {aboutClouds.map((cloud, index) => <span key={cloud.label} className={index === aboutCloudStep ? "is-current" : ""} aria-hidden="true" />)}
            </div>
            <div className="login-cloud-controls">
              {aboutCloudStep > 0 ? <button type="button" className="login-cloud-back" onClick={() => setAboutCloudStep(step => Math.max(0, (step ?? 0) - 1))}>← Back</button> : <span />}
              <button type="button" className="login-cloud-next" onClick={() => aboutCloudStep === aboutClouds.length - 1 ? setAboutCloudStep(null) : setAboutCloudStep(step => (step ?? 0) + 1)}>
                {aboutCloudStep === aboutClouds.length - 1 ? "Close" : "Continue →"}
              </button>
            </div>
            <p className="login-cloud-demo-footnote">A welcome shaped by your organisation.</p>
          </section>
        </div>
      )}

      {forgotPasswordOpen && (
        <div className="login-access-dialog-backdrop" role="presentation" onClick={() => setForgotPasswordOpen(false)}>
          <div className="login-access-dialog" role="dialog" aria-modal="true" aria-labelledby="forgot-password-title" onClick={(event) => event.stopPropagation()}>
            <div className="login-access-dialog-header">
              <h4 id="forgot-password-title">Password recovery</h4>
              <button type="button" className="login-access-icon-button" aria-label="Close password recovery dialog" onClick={() => setForgotPasswordOpen(false)}>×</button>
            </div>
            <p>Password recovery will be managed through the approved authentication system when the application is implemented.</p>
            <button type="button" className="primary-button" onClick={() => setForgotPasswordOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}
