import { FaGooglePlusG, FaFacebook } from "react-icons/fa";
import { Link } from "react-router-dom";
import "../styles/Auth.css";

function Register() {
  return (
    <div className="auth-card">

      <h2>Create Your Account</h2>
      <p>Join us today! Create your account to get started.</p>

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
        Create Account
      </button>

      <div className="auth-footer">
        <p>
          Already have an account?{" "}
          <Link to="/login">Sign In</Link>
        </p>
      </div>

    </div>
  );
}

export default Register;