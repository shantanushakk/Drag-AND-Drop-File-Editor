import React, { useState, useRef, useCallback } from "react";
import { useDrop, useDrag } from "react-dnd";
import * as pdfjsLib from "pdfjs-dist";
import { GlobalWorkerOptions } from "pdfjs-dist";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import PdfViewer from "./PdfViewer";
import FormComponent from "./FormComponent";
import "../App.css";

// PDF.js worker setup
GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const formComponentList = [
  { id: 1, type: "text", label: "Text Input" },
  { id: 2, type: "textarea", label: "Textarea" },
  { id: 3, type: "signature", label: "Signature" },
  { id: 4, type: "date", label: "Date" },
  { id: 5, type: "email", label: "Email" },
];

function FormBuilder() {
  const [pdfData, setPdfData] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [modifiedPdfUrl, setModifiedPdfUrl] = useState(null);
  const [frames, setFrames] = useState([]);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [hoveredFrameId, setHoveredFrameId] = useState(null);
  const [signatureImage, setSignatureImage] = useState(null);
  const [currentFrameId, setCurrentFrameId] = useState(null);
  const [signatureText, setSignatureText] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  // Drag and Drop Handling
  const [{ isOver }, drop] = useDrop(() => ({
    accept: "formComponent",
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      const containerRect = containerRef.current.getBoundingClientRect();
      const x = offset.x - containerRect.left;
      const y = offset.y - containerRect.top;
      addFieldToFrame(item.id, x, y);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  const addFieldToFrame = useCallback((componentId, x, y) => {
    const formComponent = formComponentList.find(
      (component) => componentId === component.id
    );
    if (!formComponent) return;

    setFrames((prevFrames) => [
      ...prevFrames,
      {
        id: `${componentId}_${Date.now()}`,
        componentId,
        x,
        y,
        type: formComponent.type,
        value: "",
        width: 200,
        height: formComponent.type === "textarea" ? 100 : 50, // Adjust height for textarea
      },
    ]);
  }, []);

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (file && file.type === "application/pdf") {
      const reader = new FileReader();
      reader.onload = async () => {
        const arrayBuffer = reader.result;
        const url = URL.createObjectURL(file);
        setPdfUrl(url);
        setPdfData(arrayBuffer);
      };
      reader.readAsArrayBuffer(file);
    } else {
      alert("Please upload a valid PDF file.");
    }
  };

  const generateFillablePdf = async () => {
    if (!pdfData) {
      alert("Please upload a PDF first.");
      return;
    }

    try {
      const pdfDoc = await PDFDocument.load(pdfData);
      const form = pdfDoc.getForm();

      for (let frame of frames) {
        const { x, y, type, width, height, value } = frame;

        if (type === "signature") {
          // Handle signature separately
          continue;
        }

        const field = form.createTextField(frame.id);
        field.setText(value); // Set the text value
        field.addToPage(pdfDoc.getPages()[0], {
          x: x,
          y: pdfDoc.getPages()[0].getHeight() - y - height,
          width: width,
          height: height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const editedPdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      const editedPdfUrl = URL.createObjectURL(editedPdfBlob);
      setModifiedPdfUrl(editedPdfUrl);
    } catch (error) {
      console.error("Error generating fillable PDF:", error);
      alert("Failed to generate fillable PDF. Please try again.");
    }
  };

  const downloadPdf = async () => {
    if (!modifiedPdfUrl) {
      await generateFillablePdf();
    }

    if (modifiedPdfUrl) {
      const link = document.createElement("a");
      link.href = modifiedPdfUrl;
      link.download = "fillable_form.pdf";
      link.click();
    } else {
      alert("No modified PDF available for download.");
    }
  };

  const shareViaEmail = async () => {
    if (modifiedPdfUrl && recipientEmail) {
      try {
        // Create a new FormData object
        const formData = new FormData();

        // Add the PDF file as a Blob to FormData
        const response = await fetch(modifiedPdfUrl);
        const blob = await response.blob();
        formData.append("pdf", blob, "fillable_form.pdf");
        formData.append("recipientEmail", recipientEmail);

        // Send the FormData to the backend
        const emailResponse = await fetch("http://localhost:5000/send-email", {
          method: "POST",
          body: formData,
        });

        const data = await emailResponse.json();
        if (emailResponse.ok) {
          alert("Email sent successfully!");
        } else {
          alert("Failed to send email.");
        }
      } catch (error) {
        console.error("Error sending email:", error);
        alert("Failed to send email.");
      }
    } else {
      alert(
        "Please generate the PDF and enter a recipient email before sharing."
      );
    }
  };

  const handleSignatureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSignatureImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureSubmit = async () => {
    if (!signatureImage && !signatureText) {
      alert("Please upload a signature image or type your signature.");
      return;
    }

    try {
      const pdfDoc = await PDFDocument.load(modifiedPdfUrl);
      const pages = pdfDoc.getPages();
      let pngImage;

      if (signatureImage) {
        const signatureImageBytes = await fetch(signatureImage).then((res) =>
          res.arrayBuffer()
        );
        pngImage = await pdfDoc.embedPng(signatureImageBytes);
      }

      const frame = frames.find((f) => f.id === currentFrameId);
      const { x, y, width, height } = frame;

      if (pngImage) {
        pages[0].drawImage(pngImage, {
          x: x,
          y: pages[0].getHeight() - y - height,
          width: width,
          height: height,
        });
      }

      if (signatureText) {
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        pages[0].drawText(signatureText, {
          x: x,
          y: pages[0].getHeight() - y - 30,
          font,
          size: 30,
          color: rgb(0, 0, 0),
        });
      }

      const pdfBytes = await pdfDoc.save();
      const editedPdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      const editedPdfUrl = URL.createObjectURL(editedPdfBlob);
      setModifiedPdfUrl(editedPdfUrl);
      setSignatureImage(null);
      setSignatureText("");
    } catch (error) {
      console.error("Error adding signature to PDF:", error);
      alert("Failed to add signature. Please try again.");
    }
  };

  const removeFieldFromFrame = (frameId) => {
    setFrames((prevFrames) =>
      prevFrames.filter((frame) => frame.id !== frameId)
    );
  };

  const DraggableFrame = ({ frame }) => {
    const [{ isDragging }, drag] = useDrag(() => ({
      type: "frame",
      item: { id: frame.id },
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }));

    const handleMouseDown = (e) => {
      if (e.target.tagName.toLowerCase() !== "input") {
        const handleMouseMove = (e) => {
          e.preventDefault();
          const newX =
            e.clientX - containerRef.current.getBoundingClientRect().left;
          const newY =
            e.clientY - containerRef.current.getBoundingClientRect().top;

          setFrames((prevFrames) =>
            prevFrames.map((f) =>
              f.id === frame.id ? { ...f, x: newX, y: newY } : f
            )
          );
        };

        const handleMouseUp = () => {
          window.removeEventListener("mousemove", handleMouseMove);
          window.removeEventListener("mouseup", handleMouseUp);
        };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
      }
    };

    return (
      <div
        ref={drag}
        style={{
          position: "absolute",
          left: frame.x,
          top: frame.y,
          width: frame.width,
          height: frame.height,
          border: "1px solid black",
          cursor: "move",
          opacity: isDragging ? 0.5 : 1,
          backgroundColor: "white",
        }}
        onMouseDown={handleMouseDown}
        onMouseEnter={() => setHoveredFrameId(frame.id)}
        onMouseLeave={() => setHoveredFrameId(null)}
      >
        {frame.type === "signature" ? (
          <div>
            <input
              type="file"
              accept="image/png"
              onChange={handleSignatureUpload}
            />
            <input
              type="text"
              placeholder="Type your signature"
              value={signatureText}
              onChange={(e) => setSignatureText(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
            <button onClick={() => setCurrentFrameId(frame.id)}>
              Add Signature
            </button>
          </div>
        ) : frame.type === "textarea" ? (
          <textarea
            value={frame.value || ""}
            onChange={(e) => {
              setFrames((prevFrames) =>
                prevFrames.map((f) =>
                  f.id === frame.id ? { ...f, value: e.target.value } : f
                )
              );
            }}
            style={{ width: "100%", height: "100%", backgroundColor: "white" }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <input
            type={frame.type}
            value={frame.value || ""}
            onChange={(e) => {
              setFrames((prevFrames) =>
                prevFrames.map((f) =>
                  f.id === frame.id ? { ...f, value: e.target.value } : f
                )
              );
            }}
            style={{ width: "100%", height: "100%", backgroundColor: "white" }}
            onClick={(e) => e.stopPropagation()}
          />
        )}
        {hoveredFrameId === frame.id && (
          <div
            style={{
              position: "absolute",
              top: "-10px",
              right: "-10px",
              backgroundColor: "red",
              borderRadius: "50%",
              width: "20px",
              height: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              cursor: "pointer",
            }}
            onClick={() => removeFieldFromFrame(frame.id)}
          >
            -
          </div>
        )}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            right: 0,
            width: "10px",
            height: "10px",
            backgroundColor: "blue",
            cursor: "se-resize",
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
            const handleMouseMove = (e) => {
              e.preventDefault();
              const newWidth = Math.max(50, frame.width + e.movementX);
              const newHeight = Math.max(20, frame.height + e.movementY);

              setFrames((prevFrames) =>
                prevFrames.map((f) =>
                  f.id === frame.id
                    ? { ...f, width: newWidth, height: newHeight }
                    : f
                )
              );
            };
            const handleMouseUp = () => {
              window.removeEventListener("mousemove", handleMouseMove);
              window.removeEventListener("mouseup", handleMouseUp);
            };
            window.addEventListener("mousemove", handleMouseMove);
            window.addEventListener("mouseup", handleMouseUp);
          }}
        />
      </div>
    );
  };

  return (
    <div className="form-builder-container">
      <div className="component-section">
        <h3>Available Components</h3>
        {formComponentList.map((component) => (
          <FormComponent key={component.id} component={component} />
        ))}
      </div>

      <div className="pdf-section">
        <input
          type="file"
          accept="application/pdf"
          onChange={handlePdfUpload}
        />
        <div
          ref={(node) => drop((containerRef.current = node))}
          className="pdf-container"
        >
          {pdfUrl && <PdfViewer fileUrl={pdfUrl} scale={scale} />}
          {frames.map((frame) => (
            <DraggableFrame key={frame.id} frame={frame} />
          ))}
        </div>
      </div>

      <div className="preview-download-container">
        <button onClick={generateFillablePdf} className="preview-btn">
          Generate Fillable PDF
        </button>
        {modifiedPdfUrl && (
          <>
            <button onClick={downloadPdf} className="download-btn">
              Download Fillable PDF
            </button>
            <input
              type="email"
              placeholder="Enter recipient's email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
            />
            <button onClick={shareViaEmail} className="share-btn">
              Share via Email
            </button>
          </>
        )}
      </div>

      {signatureImage && (
        <div>
          <h4>Signature Preview:</h4>
          <img src={signatureImage} alt="Signature" width="200" />
          <button onClick={handleSignatureSubmit}>Submit Signature</button>
        </div>
      )}
    </div>
  );
}

export default FormBuilder;
