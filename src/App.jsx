import React from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import DocuSignClone from "./components/HomePage";
import LoginSignup from "./components/LoginSignup/LoginSignup";
import FormBuilder from "./components/FormBuilder";
import "./App.css";

function App() {
  return (
    <DndProvider backend={HTML5Backend}>
      <Router>
        <Routes>
          <Route path="/" element={<DocuSignClone />} />
          <Route path="/login-signup" element={<LoginSignup />} />
          <Route path="/form-builder" element={<FormBuilder />} />
        </Routes>
      </Router>
    </DndProvider>
  );
}

export default App;
