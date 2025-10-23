import React, { useState, useRef, useCallback } from "react";
import { useDrop } from "react-dnd";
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
];

function FormBuilder() {
  const [pdfData, setPdfData] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [modifiedPdfUrl, setModifiedPdfUrl] = useState(null);
  const [frames, setFrames] = useState([]); // Store unscaled coordinates
  const [isSignaturePopupOpen, setIsSignaturePopupOpen] = useState(false);
  const [currentFrameId, setCurrentFrameId] = useState(null);
  const [signatureText, setSignatureText] = useState("");
  const [signatureImage, setSignatureImage] = useState(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [hoveredFrameId, setHoveredFrameId] = useState(null);

  // Drag and Drop Handling
  const [{ isOver }, drop] = useDrop(() => ({
    accept: "formComponent",
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      const containerRect = containerRef.current.getBoundingClientRect();
      const x = (offset.x - containerRect.left);  // Store unscaled coordinates
      const y = (offset.y - containerRect.top);   // Store unscaled coordinates
      addFieldToFrame(item.id, x, y);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  const addFieldToFrame = useCallback(
    (componentId, x, y) => {
      const formComponent = formComponentList.find(
        (component) => componentId === component.id
      );
      if (!formComponent) return;

      setFrames((prevFrames) => [
        ...prevFrames,
        {
          id: `${componentId}_${Date.now()}`,
          componentId,
          x,  // Store unscaled x
          y,  // Store unscaled y
          type: formComponent.type,
          value: null,
        },
      ]);
    },
    []
  );

  const removeFieldFromFrame = useCallback((frameId) => {
    setFrames((prevFrames) =>
      prevFrames.filter((frame) => frame.id !== frameId)
    );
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

  const previewPdf = async () => {
    if (!pdfData) {
      alert("Please upload a PDF first.");
      return;
    }

    try {
      const pdfDoc = await PDFDocument.load(pdfData);
      const pages = pdfDoc.getPages();

      for (let frame of frames) {
        const { x, y, type, value } = frame;
        const width = 200,
          height = 50;

        if (type === "signature" && value) {
          if (typeof value === "string" && !value.startsWith("data:image")) {
            const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
            pages[0].drawText(value, {
              x: x, // Use unscaled x
              y: pages[0].getHeight() - y - 30, // Use unscaled y
              font,
              size: 30,
              color: rgb(0, 0, 0),
            });
          } else if (value.startsWith("data:image/png;base64,")) {
            const base64Data = value.split(",")[1];
            const binaryString = atob(base64Data);
            const uint8Array = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              uint8Array[i] = binaryString.charCodeAt(i);
            }

            const pngImage = await pdfDoc.embedPng(uint8Array);
            pages[0].drawImage(pngImage, {
              x: x, // Use unscaled x
              y: pages[0].getHeight() - y - height, // Use unscaled y
              width,
              height,
            });
          }
        } else if (
          (type === "text" || type === "textarea" || type === "date") &&
          value
        ) {
          const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
          pages[0].drawText(value, {
            x: x, // Use unscaled x
            y: pages[0].getHeight() - y - 12, // Use unscaled y
            font,
            size: 12,
            color: rgb(0, 0, 0),
          });
        }
      }

      const pdfBytes = await pdfDoc.save();
      const editedPdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      const editedPdfUrl = URL.createObjectURL(editedPdfBlob);
      setModifiedPdfUrl(editedPdfUrl);
      setPdfUrl(editedPdfUrl);
    } catch (error) {
      console.error("Error modifying PDF:", error);
      alert("Failed to modify PDF. Please try again.");
    }
  };

  const downloadPdf = async () => {
    if (!modifiedPdfUrl) {
      await previewPdf();
    }

    if (modifiedPdfUrl) {
      const link = document.createElement("a");
      link.href = modifiedPdfUrl;
      link.download = "edited.pdf";
      link.click();
    } else {
      alert("No modified PDF available for download.");
    }
  };

  const handleSignatureClick = (frameId) => {
    setCurrentFrameId(frameId);
    setIsSignaturePopupOpen(true);
  };

  const handleSignatureSubmit = () => {
    setFrames((prevFrames) =>
      prevFrames.map((frame) =>
        frame.id === currentFrameId
          ? { ...frame, value: signatureImage || signatureText }
          : frame
      )
    );

    setIsSignaturePopupOpen(false);
    setSignatureText("");
    setSignatureImage(null);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSignatureImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="form-builder-container">
      <div className="component-section">
        <h3>Available Components</h3>
        {formComponentList.map((component) => (
          <FormComponent key={component.id} component={component} />
        ))}
      </div>

      <div
        className="pdf-section"
        style={{
          padding: "20px",
          border: "2px dashed #ccc",
          position: "relative",
        }}
      >
        <input
          type="file"
          accept="application/pdf"
          onChange={handlePdfUpload}
        />
        <div
          ref={(node) => drop((containerRef.current = node))}
          className="pdf-container"
          style={{ position: "relative" }}
        >
          {pdfUrl && <PdfViewer fileUrl={pdfUrl} scale={scale} />}
          {frames.map((frame) => (
            <div
              key={frame.id}
              style={{
                position: "absolute",
                left: frame.x, // Use unscaled x
                top: frame.y,  // Use unscaled y
                cursor: "pointer",
              }}
              onMouseEnter={() => setHoveredFrameId(frame.id)}
              onMouseLeave={() => setHoveredFrameId(null)}
            >
              {frame.type === "signature" ? (
                frame.value ? (
                  frame.value.startsWith("data:image") ? (
                    <img
                      src={frame.value}
                      alt="Signature"
                      width="200"
                      height="50"
                    />
                  ) : (
                    <span style={{ fontSize: "20px", fontWeight: "bold" }}>
                      {frame.value}
                    </span>
                  )
                ) : (
                  <button onClick={() => handleSignatureClick(frame.id)}>
                    Sign Here
                  </button>
                )
              ) : frame.type === "text" ||
                frame.type === "textarea" ||
                frame.type === "date" ? (
                <input
                  type={frame.type === "date" ? "date" : "text"}
                  value={frame.value || ""}
                  onChange={(e) => {
                    setFrames((prevFrames) =>
                      prevFrames.map((f) =>
                        f.id === frame.id ? { ...f, value: e.target.value } : f
                      )
                    );
                  }}
                  style={{ width: "200px", height: "30px" }}
                />
              ) : null}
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
            </div>
          ))}
        </div>
      </div>

      <div className="preview-download-container">
        <button onClick={previewPdf} className="preview-btn">
          Preview Edited PDF
        </button>
        {pdfUrl && (
          <button onClick={downloadPdf} className="download-btn">
            Download Edited PDF
          </button>
        )}
      </div>

      {isSignaturePopupOpen && (
        <div className="signature-popup">
          <div>
            <label>Signature Text:</label>
            <textarea
              value={signatureText}
              onChange={(e) => setSignatureText(e.target.value)}
            />
          </div>
          <div>
            <label>Upload Image Signature:</label>
            <input
              type="file"
              accept="image/png"
              onChange={handleImageUpload}
            />
          </div>
          <button onClick={handleSignatureSubmit}>Submit Signature</button>
        </div>
      )}
    </div>
  );
}

export default FormBuilder;
