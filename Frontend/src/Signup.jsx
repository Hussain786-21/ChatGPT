import { useState } from "react";
import "./Auth.css";

const API_BASE = import.meta.env.VITE_API_BASE;

function Signup({ onLogin, switchToLogin }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();
            if (!res.ok) return setError(data.error);
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));
            onLogin(data.user);
        } catch {
            setError("Something went wrong. Try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-box">
                <div className="auth-brand">
                    <div className="auth-logo"><i className="fa-solid fa-robot"></i></div>
                    <span className="auth-brand-name">SigmaGPT</span>
                </div>
                <h2>Create account</h2>
                <p className="auth-sub">Sign up to get started for free</p>
                <form onSubmit={handleSubmit}>
                    <div className="auth-field">
                        <i className="fa-solid fa-user auth-field-icon"></i>
                        <input
                            type="text"
                            name="name"
                            placeholder="Full Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="auth-field">
                        <i className="fa-solid fa-envelope auth-field-icon"></i>
                        <input
                            type="email"
                            name="email"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="auth-field">
                        <i className="fa-solid fa-lock auth-field-icon"></i>
                        <input
                            type="password"
                            name="password"
                            placeholder="Password (min 6 characters)"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    {error && <p className="auth-error"><i className="fa-solid fa-circle-exclamation"></i> {error}</p>}
                    <button type="submit" className="auth-btn" disabled={loading}>
                        {loading ? <><i className="fa-solid fa-spinner fa-spin"></i> Creating account...</> : "Sign Up"}
                    </button>
                </form>
                <p className="auth-switch">
                    Already have an account?{" "}
                    <span onClick={switchToLogin}>Log in</span>
                </p>
            </div>
        </div>
    );
}

export default Signup;
