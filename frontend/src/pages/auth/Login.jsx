import { FaGooglePlusG, FaFacebook, FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../api/axios";
import "../auth/styles/Auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const validate = () => {
        const next = {};
        const email = formData.email.trim();

        if (!email) {
            next.email = "Email is required.";
        } else if (!EMAIL_REGEX.test(email)) {
            next.email = "Enter a valid email address.";
        }

        if (!formData.password) {
            next.password = "Password is required.";
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        if (!validate()) return;

        try {
            setLoading(true);

            const response = await API.post("/auth/login", {
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
            });

            const { token } = response.data;

            if (!token) {
                setFormError("Login failed. Please try again.");
                return;
            }

            // Note: localStorage is vulnerable to XSS token theft. If possible,
            // have the backend set the token as an httpOnly, Secure, SameSite
            // cookie instead and drop this localStorage call entirely.
            localStorage.setItem("token", token);

            navigate("/home");
        } catch (error) {
            // Generic message — don't leak whether the email exists or reveal
            // backend internals to the client
            setFormError(
                error.response?.status === 401
                    ? "Invalid email or password."
                    : "Login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <h2>Sign in to My Application</h2>
            <p>Welcome back! Please sign in to continue.</p>

            <div className="auth-social">
                <button type="button" className="auth-social-btn">
                    Google <FaGooglePlusG />
                </button>
                <button type="button" className="auth-social-btn">
                    Facebook <FaFacebook />
                </button>
            </div>

            <div className="auth-divider">
                <hr />
                <span>or</span>
                <hr />
            </div>

            {formError && (
                <div className="auth-alert" role="alert">
                    {formError}
                </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <label htmlFor="email">Email Address</label>
                <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    required
                />
                {errors.email && (
                    <span id="email-error" className="field-error">
                        {errors.email}
                    </span>
                )}

                <label htmlFor="password">Password</label>
                <div className="password-field">
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="Enter password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        maxLength={128}
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password ? "password-error" : undefined
                        }
                        required
                    />
                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        tabIndex={-1}
                    >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                </div>
                {errors.password && (
                    <span id="password-error" className="field-error">
                        {errors.password}
                    </span>
                )}

                <button className="auth-btn" type="submit" disabled={loading}>
                    {loading ? "Signing In..." : "Continue"}
                </button>
            </form>

            <div className="auth-footer">
                <p>
                    Don't have an account? <Link to="/">Sign Up</Link>
                </p>
            </div>
        </div>
    );
}

export default Login;