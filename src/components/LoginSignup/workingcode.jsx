import React, { useState } from "react";
import "./LoginSignup.css";

import user_icon from "../Assests/user.png";
import email_icon from "../Assests/email.png";
import password_icon from "../Assests/password.png";

function LoginSignup() {
  const [action, setAction] = useState("Sign Up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState(""); // For password recovery

  // Handle Submit for Sign Up/Login
  const handleSubmit = (event) => {
    event.preventDefault();

    // Basic validation for Sign Up or Login
    if (action === "Sign Up" && (!name || !email || !password)) {
      setError("All fields are required for Sign Up.");
      return;
    }

    if (action === "Login" && (!email || !password)) {
      setError("Email and password are required for Login.");
      return;
    }

    setError(""); // Clear error messages

    if (action === "Sign Up") {
      alert(`Sign Up Successful!\nName: ${name}\nEmail: ${email}`);
      // Call your Sign Up API here
    } else if (action === "Login") {
      alert(`Login Successful!\nEmail: ${email}`);
      // Call your Login API here
    } else if (action === "Recover Password") {
      if (!recoveryEmail) {
        setError("Please enter your email to recover the password.");
        return;
      }

      alert(`Password recovery link sent to: ${recoveryEmail}`);
      // Call your Password Recovery API here
    }

    // Reset fields after submission
    setName("");
    setEmail("");
    setPassword("");
    setRecoveryEmail(""); // Clear recovery email field
  };

  return (
    <div className="container">
      <div className="header">
        <div className="text">{action}</div>
        <div className="underline"></div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="inputs">
          {action === "Sign Up" && (
            <div className="input">
              <img src={user_icon} alt="User Icon" />
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="input">
            <img src={email_icon} alt="Email Icon" />
            <input
              type="email"
              placeholder="Email Id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {action !== "Recover Password" && (
            <div className="input">
              <img src={password_icon} alt="Password Icon" />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          {action === "Recover Password" && (
            <div className="input">
              <img src={email_icon} alt="Email Icon" />
              <input
                type="email"
                placeholder="Enter your email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
              />
            </div>
          )}
        </div>

        {error && <div className="error-message">{error}</div>}

        {action !== "Recover Password" && (
          <div className="forgot-password" onClick={() => setAction("Recover Password")}>
            Lost Password? <span>Click Here!</span>
          </div>
        )}

        <div className="submit-container">
          <button
            type="submit"
            className={action === "Login" ? "submit gray" : "submit"}
          >
            {action === "Login" ? "Login" : action === "Sign Up" ? "Sign Up" : "Recover Password"}
          </button>
        </div>
      </form>

      {action !== "Recover Password" && (
        <div className="toggle-action">
          {action === "Sign Up" ? (
            <div
              className="submit"
              onClick={() => setAction("Login")}
            >
              Already have an account? Login
            </div>
          ) : (
            <div
              className="submit"
              onClick={() => setAction("Sign Up")}
            >
              Don't have an account? Sign Up
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default LoginSignup;
