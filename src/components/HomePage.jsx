import React from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate } from "react-router-dom";

const DocuSignClone = () => {
  const navigate = useNavigate();
  return (
    <div>
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm px-4 py-2">
        <div className="container-fluid">
          {/* Left Side: Logo & Nav Items */}
          <div className="d-flex align-items-center gap-4">
            <a className="navbar-brand fw-bold" href="#">
              DocuSign
            </a>
            <div className="collapse navbar-collapse" id="navbarNav">
              <ul className="navbar-nav d-flex gap-3">
                <li className="nav-item">
                  <a className="nav-link" href="#">
                    Solutions
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#">
                    Products
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#">
                    Resources
                  </a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#">
                    Plans & Pricing
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Side: Buttons */}
          <div className="d-flex align-items-center ms-auto gap-3">
            <button className="btn btn-primary">Buy Now</button>
            <button
              className="btn btn-outline-primary"
              onClick={() => navigate("/login-signup")}
            >
              Login / Sign Up
            </button>
          </div>

          {/* Mobile Toggle Button */}
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className=" mt-5 text-center">
        <div className="row align-items-center ms-4">
          <div
            className="col-md-6 text-start p-4 "
            style={{
              position: "relative",
              left: "90px",
              // Fixing the invalid class
            }}
          >
            <p className="text-muted">DocuSign IAM | eSignature</p>
            <h2 className="fw-bold mb-4">
              Easily send and sign <br /> documents with <br /> DocuSign
              eSignature
            </h2>
            <div
              className="mt-5 "
              style={{
                border: "3px dashed #ccc", // Dashed border
                padding: "20px",
                width: "400px",
              }}
            >
              <h3 className="mb-3 text-center">Sign or get signatures</h3>
              <div className="text-center">
                <button className="btn btn-lg btn-primary" onClick={()=>{navigate("/form-builder")}}>Start</button>
              </div>
            </div>
          </div>
          <div className="col-md-6 text-center">
            <img
              src="https://media.istockphoto.com/id/1179640294/vector/contract-or-document-signing-icon-document-folder-with-stamp-and-text-contract-conditions.jpg?s=612x612&w=0&k=20&c=87Bu41EuMtdXDfJbm1YrquzUmHtPjFiCb9PCsrsWP1c="
              alt="Hero Image"
              className="img-fluid rounded shadow-sm "
              style={{ width: "850px", height: "auto" }}
            />
          </div>
        </div>
      </section>

      {/* Chatbox */}
      <div
        className="position-fixed bottom-0 end-0 m-3 p-3 bg-white shadow rounded chat-box"
        style={{ width: "300px", border: "1px solid #ddd" }}
      >
        <p className="mb-0">
          Hi, I can connect you with a DocuSign representative or answer
          questions.
        </p>
      </div>
    </div>
  );
};

export default DocuSignClone;
