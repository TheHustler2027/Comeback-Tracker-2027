
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "./firebase";

export default function Auth() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSignup) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      const messages = {
        "auth/email-already-in-use": "This email is already registered.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Password must contain at least 6 characters.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/network-request-failed": "Network error. Please try again.",
      };

      setError(messages[err.code] || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
        background: "#0d0b16",
        color: "#fff",
        fontFamily: "inherit",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "36px",
          background: "#171522",
          border: "1px solid #342b49",
          borderRadius: "18px",
          boxSizing: "border-box",
        }}
      >
        <h1 style={{ marginBottom: "8px", fontSize: "28px" }}>
          COMEBACK<span style={{ color: "#a855f7" }}>.27</span>
        </h1>

        <p style={{ color: "#aaa3bb", marginBottom: "30px" }}>
          {isSignup
            ? "Create your account and start your comeback."
            : "Sign in to continue your journey."}
        </p>

        <label style={{ display: "block", marginBottom: "8px" }}>
          Email address
        </label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
          style={inputStyle}
        />

        <label style={{ display: "block", margin: "18px 0 8px" }}>
          Password
        </label>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          minLength={6}
          required
          style={inputStyle}
        />

        {error && (
          <p style={{ color: "#ff7777", fontSize: "13px", marginTop: "15px" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            marginTop: "24px",
            padding: "14px",
            border: "none",
            borderRadius: "9px",
            background: "#a855f7",
            color: "white",
            fontWeight: "700",
            cursor: loading ? "wait" : "pointer",
          }}
        >
          {loading
            ? "Please wait..."
            : isSignup
              ? "CREATE ACCOUNT"
              : "LOGIN"}
        </button>

        <p style={{ textAlign: "center", marginTop: "22px", color: "#aaa3bb" }}>
          {isSignup ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#c084fc",
              cursor: "pointer",
              fontWeight: "700",
            }}
          >
            {isSignup ? "Login" : "Create account"}
          </button>
        </p>
      </form>
    </main>
  );
}

const inputStyle = {
  width: "100%",
  padding: "13px",
  boxSizing: "border-box",
  borderRadius: "8px",
  border: "1px solid #403750",
  background: "#100e19",
  color: "white",
  outline: "none",
};
