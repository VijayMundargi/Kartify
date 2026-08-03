import { FaGooglePlusG, FaFacebook, FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../../api/axios.js";
import "../styles/Auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// At least 8 chars, one letter, one number
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        role: "customer",
    });

    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        // Clear the field-level error as the user corrects it
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const validate = () => {
        const next = {};

        const name = formData.name.trim();
        if (!name) {
            next.name = "Full name is required.";
        } else if (name.length < 2) {
            next.name = "Name must be at least 2 characters.";
        }

        const email = formData.email.trim();
        if (!email) {
            next.email = "Email is required.";
        } else if (!EMAIL_REGEX.test(email)) {
            next.email = "Enter a valid email address.";
        }

        if (!formData.password) {
            next.password = "Password is required.";
        } else if (!PASSWORD_REGEX.test(formData.password)) {
            next.password =
                "Password must be at least 8 characters and include a letter and a number.";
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

            const { data } = await API.post("/auth/register", {
                name: formData.name.trim(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
                role: formData.role,
            });

            // Prefer the backend setting an httpOnly cookie for the session.
            // Falling back to localStorage only if a token is returned in the body.
            if (data?.token) {
                localStorage.setItem("token", data.token);
            }

            navigate("/home");
        } catch (error) {
            // Show only a safe, generic message — never surface raw backend/network errors
            const message =
                error.response?.status === 409
                    ? "An account with this email already exists."
                    : error.response?.data?.message ||
                      "Something went wrong. Please try again.";
            setFormError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <h2>Create Your Account</h2>
            <p>Join us today! Create your account to get started.</p>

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
                <label htmlFor="name">Full Name</label>
                <input
                    id="name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    maxLength={80}
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "name-error" : undefined}
                    required
                />
                {errors.name && (
                    <span id="name-error" className="field-error">
                        {errors.name}
                    </span>
                )}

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
                        autoComplete="new-password"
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
                    {loading ? "Creating..." : "Create Account"}
                </button>
            </form>

            <div className="auth-footer">
                <p>
                    Already have an account? <Link to="/login">Sign In</Link>
                </p>
            </div>
        </div>
    );
}

export default Register;