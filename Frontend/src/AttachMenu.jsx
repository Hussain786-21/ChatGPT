import { useRef, useEffect } from "react";
import "./AttachMenu.css";

function AttachMenu({ onClose, onImages, onFiles, onCamera }) {
    const menuRef = useRef(null);
    const photoRef = useRef(null);
    const fileRef = useRef(null);

    useEffect(() => {
        const handler = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) onClose();
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [onClose]);

    const handlePhotoChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length) { onImages(files); onClose(); }
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length) { onFiles(files); onClose(); }
    };

    const items = [
        {
            icon: "fa-image",
            label: "Upload Photos",
            sub: "JPG, PNG, WEBP",
            onClick: () => photoRef.current.click()
        },
        {
            icon: "fa-camera",
            label: "Take a Photo",
            sub: "Camera or webcam",
            onClick: () => { onCamera(); onClose(); }
        },
        {
            icon: "fa-file-lines",
            label: "Upload File",
            sub: "PDF, DOCX, TXT, CSV, XLSX",
            onClick: () => fileRef.current.click()
        }
    ];

    return (
        <div className="attach-menu" ref={menuRef}>
            {items.map((item, i) => (
                <button key={i} className="attach-item" onClick={item.onClick}>
                    <div className="attach-item-icon">
                        <i className={`fa-solid ${item.icon}`}></i>
                    </div>
                    <div className="attach-item-text">
                        <span className="attach-item-label">{item.label}</span>
                        <span className="attach-item-sub">{item.sub}</span>
                    </div>
                </button>
            ))}

            {/* Hidden inputs */}
            <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={handlePhotoChange} />
            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.txt,.csv" multiple hidden onChange={handleFileChange} />
        </div>
    );
}

export default AttachMenu;
