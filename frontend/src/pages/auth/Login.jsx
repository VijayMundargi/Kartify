import { FaGooglePlusG, FaFacebook } from "react-icons/fa";
import { Link } from "react-router-dom";
import "../auth/styles/Auth.css";

function Login() {
  return (
    <div className="auth-card">

      <h2>Sign in to My Application</h2>
      <p>Welcome back! Please sign in to continue.</p>

      <div className="auth-social">
        <button>
          Google <FaGooglePlusG />
        </button>

        <button>
          Facebook <FaFacebook />
        </button>
      </div>

      <div className="auth-divider">
        <hr />
        <span>or</span>
        <hr />
      </div>

      <div className="auth-form">
        <label>Email address</label>
        <input
          type="email"
          placeholder="Enter your email address"
        />

        <label>Password</label>
        <input
          type="password"
          placeholder="Enter password"
        />
      </div>

      <button className="auth-btn">
        Continue
      </button>

      <div className="auth-footer">
        <p>
          Don't have an account?{" "}
          <Link to="/">Sign Up</Link>
        </p>
      </div>

    </div>
  );
}

export default Login;