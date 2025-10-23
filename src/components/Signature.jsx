import React, { useState, useRef, useCallback } from 'react';
import { useDrop } from 'react-dnd';
import * as pdfjsLib from 'pdfjs-dist';
import { GlobalWorkerOptions } from 'pdfjs-dist';
import { PDFDocument, rgb } from 'pdf-lib';
import PdfViewer from './PdfViewer';
import FormComponent from './FormComponent';
import "../App.css";

// PDF.js worker setup
GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const formComponentList = [
  { id: 1, type: 'text', label: 'Text Input' },
  { id: 2, type: 'textarea', label: 'Textarea' },
  { id: 3, type: 'signature', label: 'Signature' },
  { id: 4, type: 'date', label: 'Date' },
];

function FormBuilder() {
  const [pdfData, setPdfData] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [modifiedPdfUrl, setModifiedPdfUrl] = useState(null);
  const [frames, setFrames] = useState([]);
  const [isSignaturePopupOpen, setIsSignaturePopupOpen] = useState(false);
  const [currentFrameId, setCurrentFrameId] = useState(null);
  const [signatureText, setSignatureText] = useState('');
  const [signatureImage, setSignatureImage] = useState(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  // Drag and Drop Handling
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'formComponent',
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      const containerRect = containerRef.current.getBoundingClientRect();
      const x = (offset.x - containerRect.left) / scale;
      const y = (offset.y - containerRect.top) / scale;
      addFieldToFrame(item.id, x, y);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  const addFieldToFrame = useCallback((componentId, x, y) => {
    const formComponent = formComponentList.find((component) => componentId === component.id);
    if (!formComponent) return;

    setFrames((prevFrames) => [
      ...prevFrames,
      { id: `${componentId}_${Date.now()}`, componentId, x, y, type: formComponent.type, value: null },
    ]);
  }, [scale]);

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        const arrayBuffer = reader.result;
        const url = URL.createObjectURL(file);
        setPdfUrl(url);
        setPdfData(arrayBuffer);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const previewPdf = async () => {
    if (!pdfData) {
      alert('Please upload a PDF first.');
      return;
    }

    try {
      // Load the original PDF document
      const pdfDoc = await PDFDocument.load(pdfData);
      const pages = pdfDoc.getPages();

      // Loop through all frames (fields) to draw on the PDF
      for (let frame of frames) {
        const { x, y, type, value } = frame;
        const width = 200, height = 50;

        try {
          if (type === 'signature' && value) {
            if (typeof value === 'string' && !value.startsWith('data:image')) {
              // Draw text-based signature
              const font = await pdfDoc.embedFont(PDFDocument.Font.HelveticaBold);
              pages[0].drawText(value, {
                x,
                y,
                font,
                size: 30,
                color: rgb(0, 0, 0),
              });
            } else if (value.startsWith('data:image/png;base64,')) {
              // Draw image-based signature
              const base64Data = value.split(',')[1];
              const binaryString = atob(base64Data);
              const uint8Array = new Uint8Array(binaryString.length);
              for (let i = 0; i < binaryString.length; i++) {
                uint8Array[i] = binaryString.charCodeAt(i);
              }

              const pngImage = await pdfDoc.embedPng(uint8Array);
              pages[0].drawImage(pngImage, { x, y, width, height });
            }
          } else if ((type === 'text' || type === 'textarea' || type === 'date') && value) {
            // Draw text, textarea, or date input value
            const font = await pdfDoc.embedFont(PDFDocument.Font.Helvetica);
            pages[0].drawText(value, {
              x,
              y,
              font,
              size: 12,
              color: rgb(0, 0, 0),
            });
          }
        } catch (frameError) {
          console.error(`Error processing frame: ${frame.id}`, frameError);
        }
      }

      const pdfBytes = await pdfDoc.save();
      const editedPdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const editedPdfUrl = URL.createObjectURL(editedPdfBlob);
      setModifiedPdfUrl(editedPdfUrl); // Save modified PDF URL for download
      setPdfUrl(editedPdfUrl); // Update PDF preview
    } catch (error) {
      console.error('Error modifying PDF:', error);
      alert('Failed to modify PDF. Please try again.');
    }
  };

  const downloadPdf = async () => {
    if (!modifiedPdfUrl) {
      // If no modified PDF is available, generate it first
      await previewPdf();
    }

    if (modifiedPdfUrl) {
      const link = document.createElement('a');
      link.href = modifiedPdfUrl;
      link.download = 'edited.pdf';
      link.click();
    } else {
      alert('No modified PDF available for download.');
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
    setSignatureText(''); // Clear text after submission
    setSignatureImage(null); // Clear image after submission
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSignatureImage(reader.result); // Store base64 PNG image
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

      <div className="pdf-section" style={{ padding: '20px', border: '2px dashed #ccc', position: 'relative' }}>
        <input type="file" accept="application/pdf" onChange={handlePdfUpload} />
        <div ref={(node) => drop(containerRef.current = node)} className="pdf-container">
          {pdfUrl && <PdfViewer fileUrl={pdfUrl} scale={scale} />}
          {frames.map((frame) => (
            <div key={frame.id} style={{ position: 'absolute', left: frame.x * scale, top: frame.y * scale }}>
              {frame.type === 'signature' ? (
                frame.value ? (
                  frame.value.startsWith('data:image') ? (
                    <img src={frame.value} alt="Signature" width="200" height="50" />
                  ) : (
                    <span style={{ fontSize: '20px', fontWeight: 'bold' }}>{frame.value}</span>
                  )
                ) : (
                  <button onClick={() => handleSignatureClick(frame.id)}>Sign Here</button>
                )
              ) : frame.type === 'text' || frame.type === 'textarea' || frame.type === 'date' ? (
                <input
                  type={frame.type === 'date' ? 'date' : 'text'}
                  value={frame.value || ''}
                  onChange={(e) => {
                    setFrames(prevFrames =>
                      prevFrames.map(f =>
                        f.id === frame.id ? { ...f, value: e.target.value } : f
                      )
                    );
                  }}
                  style={{ width: '200px', height: '30px' }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="preview-download-container">
        <button onClick={previewPdf} className="preview-btn">Preview Edited PDF</button>
        {pdfUrl && <button onClick={downloadPdf} className="download-btn">Download Edited PDF</button>}
      </div>

      {isSignaturePopupOpen && (
        <div className="signature-popup">
          <div>
            <label>Signature Text:</label>
            <textarea value={signatureText} onChange={(e) => setSignatureText(e.target.value)} />
          </div>
          <div>
            <label>Upload Image Signature:</label>
            <input type="file" accept="image/png" onChange={handleImageUpload} />
          </div>
          <button onClick={handleSignatureSubmit}>Submit Signature</button>
        </div>
      )}
    </div>
  );
}

export default FormBuilder;
