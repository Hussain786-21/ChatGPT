import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import AttachMenu from "./AttachMenu.jsx";
import AttachPreview from "./AttachPreview.jsx";
import VoiceMode from "./VoiceMode.jsx";
import CameraCapture from "./CameraCapture.jsx";
import { MyContext } from "./MyContext.jsx";
import { useContext, useState, useEffect, useRef, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_BASE;

function ChatWindow({ onHamburgerClick, user, onLogout }) {
    const { prompt, setPrompt, reply, setReply, currThreadId, setPrevChats, setNewChat } = useContext(MyContext);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [showAttach, setShowAttach] = useState(false);
    const [showVoice, setShowVoice] = useState(false);
    const [showCamera, setShowCamera] = useState(false);
    const [images, setImages] = useState([]);       // { name, size, preview, base64 }
    const [documents, setDocuments] = useState([]); // { name, size, text }
    const [uploadError, setUploadError] = useState("");
    const inputRef = useRef(null);
    const attachWrapRef = useRef(null);

    // ── Upload files to backend for processing ──
    const processFiles = async (files) => {
        setUploadError("");
        const formData = new FormData();
        files.forEach(f => formData.append("files", f));

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE}/upload`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();
            if (!res.ok) { setUploadError(data.error || "Upload failed"); return; }

            data.files.forEach(f => {
                if (f.type === "image") {
                    setImages(prev => [...prev, {
                        name: f.name,
                        size: f.size,
                        preview: f.base64,
                        base64: f.base64
                    }]);
                } else {
                    setDocuments(prev => [...prev, {
                        name: f.name,
                        size: f.size,
                        text: f.text
                    }]);
                }
            });
        } catch {
            setUploadError("Upload failed. Please try again.");
        }
    };

    const handleImages = useCallback((files) => processFiles(files), []);
    const handleFiles = useCallback((files) => processFiles(files), []);
    const handleCamera = useCallback((file) => processFiles([file]), []);
    const handleCameraOpen = useCallback(() => { setShowAttach(false); setShowCamera(true); }, []);
    const removeImage = useCallback((i) => setImages(prev => prev.filter((_, idx) => idx !== i)), []);
    const removeDoc = useCallback((i) => setDocuments(prev => prev.filter((_, idx) => idx !== i)), []);

    // ── Send message ──
    const getReply = async (overridePrompt) => {
        const text = overridePrompt || prompt;
        if (!text.trim() && !images.length && !documents.length) return;

        setLoading(true);
        setNewChat(false);

        // Optimistically add user message to UI
        const userContent = text;
        const userImages = images.map(i => i.base64);
        const userDocs = documents.map(d => ({ name: d.name, text: d.text }));

        setPrevChats(prev => [...prev, {
            role: "user",
            content: userContent,
            images: userImages,
            documents: userDocs
        }]);

        setPrompt("");
        setImages([]);
        setDocuments([]);

        const token = localStorage.getItem("token");
        try {
            const res = await fetch(`${API_BASE}/chat`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    message: userContent || "Please analyze the attached content.",
                    threadId: currThreadId,
                    images: userImages,
                    documents: userDocs
                })
            });
            const data = await res.json();
            setReply(data.reply);
        } catch {
            setReply("Sorry, something went wrong. Please try again.");
        }
        setLoading(false);
    };

    // ── Voice transcript callback ──
    const handleVoiceTranscript = async (text, onAIResponse) => {
        if (!text) return;
        setLoading(true);
        setNewChat(false);

        setPrevChats(prev => [...prev, { role: "user", content: text }]);

        const token = localStorage.getItem("token");
        try {
            const res = await fetch(`${API_BASE}/chat`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ message: text, threadId: currThreadId })
            });
            const data = await res.json();
            if (data.reply) {
                setPrevChats(prev => [...prev, { role: "assistant", content: data.reply }]);
                onAIResponse(data.reply);
            }
        } catch {
            onAIResponse(null);
        }
        setLoading(false);
    };

    // Append AI reply to chat (for text mode)
    useEffect(() => {
        if (reply) {
            setPrevChats(prev => {
                // Avoid duplicate if voice already added it
                const last = prev[prev.length - 1];
                if (last?.role === "assistant" && last?.content === reply) return prev;
                return [...prev, { role: "assistant", content: reply }];
            });
            setPrompt("");
        }
    }, [reply]);

    const handleToggleProfile = useCallback(() => setIsOpen(o => !o), []);
    const handleToggleAttach = useCallback(() => setShowAttach(s => !s), []);
    const handleCloseAttach = useCallback(() => setShowAttach(false), []);
    const handleOpenVoice = useCallback(() => setShowVoice(true), []);
    const handleCloseVoice = useCallback(() => setShowVoice(false), []);
    const handleCloseCamera = useCallback(() => setShowCamera(false), []);
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); getReply(); }
    }, [prompt, images, documents]);

    return (
        <div className="chatWindow">
            {/* Navbar */}
            <div className="navbar">
                <button className="hamburger" onClick={onHamburgerClick}>
                    <i className="fa-solid fa-bars"></i>
                </button>
                <span>SigmaGPT</span>
                <div className="userIconDiv" onClick={handleToggleProfile}>
                    <div className="userIcon"><i className="fa-solid fa-user"></i></div>
                </div>
            </div>

            {/* Profile dropdown */}
            {isOpen && (
                <div className="dropDown">
                    <div className="dropDownItem"><i className="fa-solid fa-user"></i>{user?.name}</div>
                    <div className="dropDownItem"><i className="fa-solid fa-gear"></i>Settings</div>
                    <div className="dropDownItem"><i className="fa-solid fa-cloud-arrow-up"></i>Upgrade plan</div>
                    <div className="dropDownItem" onClick={onLogout}><i className="fa-solid fa-arrow-right-from-bracket"></i>Log out</div>
                </div>
            )}

            {/* Chat messages */}
            <Chat />

            {/* Loading dots */}
            {loading && (
                <div className="loading-dots">
                    <span></span><span></span><span></span>
                </div>
            )}

            {/* Input area */}
            <div className="chatInput">
                {/* Attachment previews */}
                <AttachPreview
                    images={images}
                    documents={documents}
                    onRemoveImage={removeImage}
                    onRemoveDoc={removeDoc}
                />

                {uploadError && <p className="upload-error">{uploadError}</p>}

                <div className="inputRow" ref={attachWrapRef}>
                    {/* Plus button */}
                    <div className="attach-wrap">
                        <button
                            className="attach-btn"
                            onClick={handleToggleAttach}
                            title="Attach"
                        >
                            <i className="fa-solid fa-plus"></i>
                        </button>
                        {showAttach && (
                            <AttachMenu
                                onClose={handleCloseAttach}
                                onImages={handleImages}
                                onFiles={handleFiles}
                                onCamera={handleCameraOpen}
                            />
                        )}
                    </div>

                    {/* Text input */}
                    <div className="inputBox">
                        <input
                            ref={inputRef}
                            placeholder="Ask anything..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />

                        {/* Voice button */}
                        <button
                            className="voice-btn"
                            onClick={handleOpenVoice}
                            title="Voice mode"
                        >
                            <i className="fa-solid fa-microphone"></i>
                        </button>

                        {/* Send button */}
                        <button
                            id="submit"
                            onClick={() => getReply()}
                            disabled={loading}
                            title="Send"
                        >
                            <i className="fa-solid fa-paper-plane"></i>
                        </button>
                    </div>
                </div>

                <p className="info">SigmaGPT can make mistakes. Check important info.</p>
            </div>

            {/* Voice mode overlay */}
            {showVoice && (
                <VoiceMode
                    onClose={handleCloseVoice}
                    onTranscript={handleVoiceTranscript}
                />
            )}

            {showCamera && (
                <CameraCapture
                    onCapture={handleCamera}
                    onClose={handleCloseCamera}
                />
            )}
        </div>
    );
}

export default ChatWindow;
