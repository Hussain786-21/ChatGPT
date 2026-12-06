import { useState, useEffect, useRef, useCallback } from "react";
import "./VoiceMode.css";

const API_BASE = import.meta.env.VITE_API_BASE;

const STATES = {
    IDLE: "idle",
    LISTENING: "listening",
    PROCESSING: "processing",
    SPEAKING: "speaking",
    ERROR: "error"
};

function VoiceMode({ onClose, onTranscript }) {
    const [status, setStatus] = useState(STATES.IDLE);
    const [transcript, setTranscript] = useState("");
    const [aiText, setAiText] = useState("");
    const [bars, setBars] = useState(Array(20).fill(3));
    const [muted, setMuted] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);

    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);
    const streamRef = useRef(null);
    const audioRef = useRef(null);
    const animFrameRef = useRef(null);
    const analyserRef = useRef(null);
    const autoRestartRef = useRef(true);

    // Animate waveform bars from analyser
    const animateBars = useCallback(() => {
        if (!analyserRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const step = Math.floor(data.length / 20);
        const newBars = Array.from({ length: 20 }, (_, i) => {
            const val = data[i * step] || 0;
            return Math.max(3, Math.round((val / 255) * 48));
        });
        setBars(newBars);
        animFrameRef.current = requestAnimationFrame(animateBars);
    }, []);

    const stopStream = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
            streamRef.current = null;
        }
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        setBars(Array(20).fill(3));
    }, []);

    const startListening = useCallback(async () => {
        if (muted) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            // Set up analyser for waveform
            const ctx = new AudioContext();
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;
            animateBars();

            const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
            chunksRef.current = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
            recorder.onstop = handleRecordingStop;
            mediaRecorderRef.current = recorder;
            recorder.start();
            setStatus(STATES.LISTENING);
        } catch {
            setPermissionDenied(true);
            setStatus(STATES.ERROR);
        }
    }, [muted, animateBars]);

    const stopListening = useCallback(() => {
        if (mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
        }
        stopStream();
        setStatus(STATES.PROCESSING);
    }, [stopStream]);

    const handleRecordingStop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (blob.size < 1000) { setStatus(STATES.IDLE); return; }

        const formData = new FormData();
        formData.append("audio", blob, "audio.webm");

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE}/voice/transcribe`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();
            if (!data.text) { setStatus(STATES.IDLE); return; }

            setTranscript(data.text);
            onTranscript(data.text, handleAIResponse);
        } catch {
            setStatus(STATES.ERROR);
        }
    };

    const handleAIResponse = async (replyText) => {
        if (!replyText) { setStatus(STATES.IDLE); return; }
        setAiText(replyText);
        setStatus(STATES.SPEAKING);

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE}/voice/speak`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ text: replyText })
            });

            const audioBlob = await res.blob();
            const url = URL.createObjectURL(audioBlob);
            const audio = new Audio(url);
            audioRef.current = audio;

            audio.onended = () => {
                URL.revokeObjectURL(url);
                setStatus(STATES.IDLE);
                if (autoRestartRef.current) startListening();
            };

            audio.play();
        } catch {
            setStatus(STATES.IDLE);
        }
    };

    // Interrupt AI speech when user taps mic
    const handleMicClick = () => {
        if (status === STATES.SPEAKING) {
            audioRef.current?.pause();
            setStatus(STATES.IDLE);
            startListening();
        } else if (status === STATES.LISTENING) {
            stopListening();
        } else if (status === STATES.IDLE) {
            startListening();
        }
    };

    const handleClose = () => {
        autoRestartRef.current = false;
        audioRef.current?.pause();
        if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
        stopStream();
        onClose();
    };

    const toggleMute = () => {
        setMuted(m => {
            if (!m && status === STATES.LISTENING) stopListening();
            return !m;
        });
    };

    // Auto-start on open
    useEffect(() => {
        startListening();
        return () => {
            autoRestartRef.current = false;
            stopStream();
        };
    }, []);

    const statusLabel = {
        [STATES.IDLE]: "Tap to speak",
        [STATES.LISTENING]: "Listening...",
        [STATES.PROCESSING]: "Thinking...",
        [STATES.SPEAKING]: "Speaking...",
        [STATES.ERROR]: permissionDenied ? "Microphone access denied" : "Something went wrong"
    }[status];

    return (
        <div className="voice-overlay">
            <div className="voice-modal">
                <button className="voice-close" onClick={handleClose}>
                    <i className="fa-solid fa-xmark"></i>
                </button>

                <div className="voice-title">Voice Mode</div>

                {/* Waveform */}
                <div className={`voice-waveform ${status === STATES.LISTENING ? "active" : ""}`}>
                    {bars.map((h, i) => (
                        <div key={i} className="voice-bar" style={{ height: `${h}px` }}></div>
                    ))}
                </div>

                {/* Status */}
                <div className={`voice-status voice-status--${status}`}>{statusLabel}</div>

                {/* Transcript */}
                {transcript && (
                    <div className="voice-transcript">
                        <span className="voice-transcript-label">You said</span>
                        <p>{transcript}</p>
                    </div>
                )}

                {/* AI response text */}
                {aiText && status === STATES.SPEAKING && (
                    <div className="voice-ai-text">
                        <p>{aiText.slice(0, 200)}{aiText.length > 200 ? "…" : ""}</p>
                    </div>
                )}

                {/* Controls */}
                <div className="voice-controls">
                    <button
                        className={`voice-mute-btn ${muted ? "muted" : ""}`}
                        onClick={toggleMute}
                        title={muted ? "Unmute" : "Mute"}
                    >
                        <i className={`fa-solid ${muted ? "fa-microphone-slash" : "fa-microphone-lines"}`}></i>
                    </button>

                    <button
                        className={`voice-mic-btn voice-mic-btn--${status}`}
                        onClick={handleMicClick}
                        disabled={status === STATES.PROCESSING}
                    >
                        <i className={`fa-solid ${
                            status === STATES.LISTENING ? "fa-stop" :
                            status === STATES.SPEAKING ? "fa-hand" :
                            "fa-microphone"
                        }`}></i>
                    </button>

                    <button className="voice-end-btn" onClick={handleClose} title="End conversation">
                        <i className="fa-solid fa-phone-slash"></i>
                    </button>
                </div>

                {permissionDenied && (
                    <p className="voice-permission-note">
                        Please allow microphone access in your browser settings.
                    </p>
                )}
            </div>
        </div>
    );
}

export default VoiceMode;
