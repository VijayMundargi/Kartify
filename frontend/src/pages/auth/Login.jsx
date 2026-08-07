import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../api/axios";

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

        const { data } = await API.post("/auth/login", {
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
        });

        if (!data.token) {
            setFormError("Login failed.");
            return;
        }

        // Save token
        localStorage.setItem("token", data.token);

        // Save user
        localStorage.setItem("user", JSON.stringify(data.user));

        // Redirect based on role
        if (data.user.role === "admin") {
            navigate("/admin/dashboard", { replace: true });
        } else {
            navigate("/", { replace: true });
        }

    } catch (error) {
        setFormError(
            error.response?.data?.message ||
            "Login failed."
        );
    } finally {
        setLoading(false);
    }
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
                            Good to see you
                            <br />
                            again.
                        </h1>
                        <p className="text-neutral-400 mt-4 text-sm leading-relaxed">
                            Sign in to pick up where you left off — your cart,
                            orders, and saved items are all waiting.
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
                        Sign in to your account
                    </h2>
                    <p className="text-sm text-neutral-500 mt-1.5">
                        Welcome back — please enter your details.
                    </p>

                    {formError && (
                        <div
                            role="alert"
                            className="mt-5 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3.5 py-2.5"
                        >
                            {formError}
                        </div>
                    )}

                    <form
                        className="mt-6 flex flex-col gap-4"
                        onSubmit={handleSubmit}
                        noValidate
                    >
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
                                className={inputClass(!!errors.email)}
                            />
                            {errors.email && (
                                <span id="email-error" className="block text-xs text-red-600 mt-1.5">
                                    {errors.email}
                                </span>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-medium text-neutral-700"
                                >
                                    Password
                                </label>
                                <Link
                                    to="/forgot-password"
                                    className="text-xs font-medium text-neutral-500 hover:text-neutral-900 transition-colors"
                                >
                                    Forgot password?
                                </Link>
                            </div>
                            <div className="relative">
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
                            {errors.password && (
                                <span id="password-error" className="block text-xs text-red-600 mt-1.5">
                                    {errors.password}
                                </span>
                            )}
                        </div>

                        <button
                            className="mt-2 w-full bg-neutral-900 text-white text-sm font-medium rounded-lg py-2.5 hover:bg-neutral-700 disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Continue"}
                        </button>
                    </form>

                    <p className="text-center text-sm text-neutral-500 mt-6">
                        Don't have an account?{" "}
                        <Link to="/register" className="text-neutral-900 font-medium hover:underline">
                            Sign up
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Login;