import { FaEye, FaEyeSlash, FaCheckCircle } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../../api/axios.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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
    const [successMessage, setSuccessMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
        if (formError) {
            setFormError("");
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
        setSuccessMessage("");

        if (!validate()) return;

        try {
            setLoading(true);

            const { data } = await API.post("/auth/register", {
                name: formData.name.trim(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
                role: formData.role,
            });

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            // Show success feedback before navigating away
            setSuccessMessage(data.message || "Account created successfully!");

            const destination =
                data.user.role === "admin" ? "/admin/dashboard" : "/";

            // Small delay so the user actually sees the success message
            setTimeout(() => {
                navigate(destination, { replace: true });
            }, 1200);
        } catch (error) {
            let message = "Something went wrong. Please try again.";

            if (error.response?.data?.message) {
                message = error.response.data.message;
            } else if (error.request) {
                message = "Unable to reach the server. Please check your connection.";
            }

            setFormError(message);
            setLoading(false);
        }
        // Note: not resetting loading in a `finally` on success —
        // we want the button to stay disabled during the redirect delay.
    };

    const inputClass = (hasError) =>
        `w-full px-3.5 py-2.5 rounded-lg border text-sm text-neutral-900 placeholder:text-neutral-400 bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-neutral-900/10 ${
            hasError
                ? "border-red-300 focus:border-red-400"
                : "border-neutral-200 focus:border-neutral-400"
        }`;

    return (
        <div className="min-h-screen flex">
            {/* Left decorative panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-neutral-900 relative overflow-hidden">
                <div className="relative z-10 flex flex-col justify-between p-12 w-full">
                    <Link to="/" className="text-xl font-semibold text-white tracking-tight">
                        Kartify
                    </Link>

                    <div className="max-w-md">
                        <h1 className="text-3xl font-semibold text-white leading-snug">
                            Everything you need,
                            <br />
                            in one place.
                        </h1>
                        <p className="text-neutral-400 mt-4 text-sm leading-relaxed">
                            Create an account to track orders, save items to your
                            cart, and check out faster next time.
                        </p>
                    </div>

                    <p className="text-neutral-500 text-xs">
                        © {new Date().getFullYear()} Kartify. All rights reserved.
                    </p>
                </div>

                <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-neutral-800/60 blur-3xl" />
                <div className="absolute top-1/3 -left-16 w-64 h-64 rounded-full bg-neutral-800/40 blur-3xl" />
            </div>

            {/* Right form panel */}
            <div className="flex-1 flex items-center justify-center px-6 py-12 bg-neutral-50">
                <div className="w-full max-w-sm">
                    <div className="lg:hidden mb-8">
                        <Link to="/" className="text-xl font-semibold text-neutral-900 tracking-tight">
                            Kartify
                        </Link>
                    </div>

                    <h2 className="text-2xl font-semibold text-neutral-900 tracking-tight">
                        Create your account
                    </h2>
                    <p className="text-sm text-neutral-500 mt-1.5">
                        Join us today — it only takes a minute.
                    </p>

                    {formError && (
                        <div
                            role="alert"
                            className="mt-5 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3.5 py-2.5"
                        >
                            {formError}
                        </div>
                    )}

                    {successMessage && (
                        <div
                            role="status"
                            className="mt-5 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3.5 py-2.5"
                        >
                            <FaCheckCircle className="text-green-500 shrink-0" size={14} />
                            {successMessage}
                        </div>
                    )}

                    <form
                        className="mt-6 flex flex-col gap-4"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div>
                            <label
                                htmlFor="name"
                                className="block text-sm font-medium text-neutral-700 mb-1.5"
                            >
                                Full name
                            </label>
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
                                disabled={loading || !!successMessage}
                                className={inputClass(!!errors.name)}
                            />
                            {errors.name && (
                                <span id="name-error" className="block text-xs text-red-600 mt-1.5">
                                    {errors.name}
                                </span>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium text-neutral-700 mb-1.5"
                            >
                                Email address
                            </label>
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
                                disabled={loading || !!successMessage}
                                className={inputClass(!!errors.email)}
                            />
                            {errors.email && (
                                <span id="email-error" className="block text-xs text-red-600 mt-1.5">
                                    {errors.email}
                                </span>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-neutral-700 mb-1.5"
                            >
                                Password
                            </label>
                            <div className="relative">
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
                                    disabled={loading || !!successMessage}
                                    className={`${inputClass(!!errors.password)} pr-10`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors"
                                >
                                    {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                                </button>
                            </div>
                            {errors.password ? (
                                <span id="password-error" className="block text-xs text-red-600 mt-1.5">
                                    {errors.password}
                                </span>
                            ) : (
                                <span className="block text-xs text-neutral-400 mt-1.5">
                                    At least 8 characters, with a letter and a number.
                                </span>
                            )}
                        </div>

                        <button
                            className="mt-2 w-full bg-neutral-900 text-white text-sm font-medium rounded-lg py-2.5 hover:bg-neutral-700 disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors"
                            type="submit"
                            disabled={loading || !!successMessage}
                        >
                            {successMessage
                                ? "Redirecting..."
                                : loading
                                ? "Creating account..."
                                : "Create account"}
                        </button>
                    </form>

                    <p className="text-center text-sm text-neutral-500 mt-6">
                        Already have an account?{" "}
                        <Link to="/login" className="text-neutral-900 font-medium hover:underline">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Register;