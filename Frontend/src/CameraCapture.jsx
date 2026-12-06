import { useEffect, useRef, useState } from "react";
import "./CameraCapture.css";

function CameraCapture({ onCapture, onClose }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const [captured, setCaptured] = useState(null); // base64 preview
    const [error, setError] = useState("");
    const [facingMode, setFacingMode] = useState("environment");

    const startCamera = async (mode) => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } }
            });
            streamRef.current = stream;
            if (videoRef.current) videoRef.current.srcObject = stream;
            setError("");
        } catch {
            setError("Camera access denied. Please allow camera permissions.");
        }
    };

    useEffect(() => {
        startCamera(facingMode);
        return () => streamRef.current?.getTracks().forEach(t => t.stop());
    }, [facingMode]);

    const snap = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        setCaptured(canvas.toDataURL("image/jpeg", 0.92));
    };

    const retake = () => {
        setCaptured(null);
        startCamera(facingMode);
    };

    const confirm = () => {
        // Convert base64 to File object
        const arr = captured.split(",");
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        const u8arr = new Uint8Array(bstr.length);
        for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i);
        const file = new File([u8arr], `photo-${Date.now()}.jpg`, { type: mime });
        onCapture(file);
        onClose();
    };

    const flipCamera = () => setFacingMode(m => m === "environment" ? "user" : "environment");

    return (
        <div className="camera-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="camera-modal">
                <button className="camera-close" onClick={onClose}>
                    <i className="fa-solid fa-xmark"></i>
                </button>

                {error ? (
                    <div className="camera-error">
                        <i className="fa-solid fa-camera-slash"></i>
                        <p>{error}</p>
                    </div>
                ) : (
                    <>
                        <div className="camera-viewfinder">
                            {!captured ? (
                                <video ref={videoRef} autoPlay playsInline muted />
                            ) : (
                                <img src={captured} alt="Captured" />
                            )}
                            <canvas ref={canvasRef} hidden />
                        </div>

                        <div className="camera-controls">
                            {!captured ? (
                                <>
                                    <button className="camera-flip" onClick={flipCamera} title="Flip camera">
                                        <i className="fa-solid fa-rotate"></i>
                                    </button>
                                    <button className="camera-snap" onClick={snap}>
                                        <span className="snap-ring"></span>
                                    </button>
                                    <div style={{ width: 44 }} />
                                </>
                            ) : (
                                <>
                                    <button className="camera-action retake" onClick={retake}>
                                        <i className="fa-solid fa-rotate-left"></i> Retake
                                    </button>
                                    <button className="camera-action use" onClick={confirm}>
                                        <i className="fa-solid fa-check"></i> Use Photo
                                    </button>
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default CameraCapture;
