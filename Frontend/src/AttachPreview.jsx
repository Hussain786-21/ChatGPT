import "./AttachPreview.css";

const FILE_ICONS = {
    pdf: "fa-file-pdf",
    doc: "fa-file-word", docx: "fa-file-word",
    xls: "fa-file-excel", xlsx: "fa-file-excel",
    csv: "fa-file-csv",
    txt: "fa-file-lines",
    pptx: "fa-file-powerpoint", ppt: "fa-file-powerpoint"
};

const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function AttachPreview({ images, documents, onRemoveImage, onRemoveDoc }) {
    if (!images.length && !documents.length) return null;

    return (
        <div className="attach-preview">
            {images.map((img, i) => (
                <div key={`img-${i}`} className="preview-image-wrap">
                    <img src={img.preview} alt={img.name} className="preview-image" />
                    <button className="preview-remove" onClick={() => onRemoveImage(i)} title="Remove">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
            ))}

            {documents.map((doc, i) => {
                const ext = doc.name.split(".").pop().toLowerCase();
                const icon = FILE_ICONS[ext] || "fa-file";
                return (
                    <div key={`doc-${i}`} className="preview-doc-card">
                        <div className="preview-doc-icon">
                            <i className={`fa-solid ${icon}`}></i>
                        </div>
                        <div className="preview-doc-info">
                            <span className="preview-doc-name">{doc.name}</span>
                            <span className="preview-doc-size">{formatSize(doc.size)}</span>
                        </div>
                        <button className="preview-remove" onClick={() => onRemoveDoc(i)} title="Remove">
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                );
            })}
        </div>
    );
}

export default AttachPreview;
