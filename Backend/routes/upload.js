import express from "express";
import multer from "multer";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import mammoth from "mammoth";

const router = express.Router();

const fileFilter = (req, file, cb) => {
    const allowed = [
        "image/jpeg", "image/png", "image/webp", "image/gif",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain", "text/csv"
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Unsupported file type"), false);
};

const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: 20 * 1024 * 1024 }
});

router.post("/upload", upload.array("files", 5), async (req, res) => {
    try {
        const results = [];

        for (const file of req.files) {
            const mime = file.mimetype;
            const buffer = file.buffer;

            if (mime.startsWith("image/")) {
                results.push({
                    type: "image",
                    name: file.originalname,
                    size: file.size,
                    mimeType: mime,
                    base64: `data:${mime};base64,${buffer.toString("base64")}`
                });
            } else if (mime === "application/pdf") {
                const uint8 = new Uint8Array(buffer);
                const pdf = await pdfjsLib.getDocument({
                    data: uint8,
                    useSystemFonts: true,
                    verbosity: 0
                }).promise;
                let text = "";
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const content = await page.getTextContent();
                    text += content.items.map(item => item.str).join(" ") + "\n";
                }
                results.push({
                    type: "document",
                    name: file.originalname,
                    size: file.size,
                    text: text.slice(0, 12000)
                });
            } else if (
                mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
                mime === "application/msword"
            ) {
                const { value } = await mammoth.extractRawText({ buffer });
                results.push({
                    type: "document",
                    name: file.originalname,
                    size: file.size,
                    text: value.slice(0, 12000)
                });
            } else if (mime === "text/plain" || mime === "text/csv") {
                results.push({
                    type: "document",
                    name: file.originalname,
                    size: file.size,
                    text: buffer.toString("utf-8").slice(0, 12000)
                });
            }
        }

        res.json({ files: results });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || "Upload failed" });
    }
});

export default router;
