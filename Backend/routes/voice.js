import express from "express";
import multer from "multer";
import { URL } from "url";
import "dotenv/config";

const OPENAI_BASE = "https://api.openai.com";

const openaiUrl = (path) => {
    const url = new URL(path, OPENAI_BASE);
    if (url.origin !== OPENAI_BASE) throw new Error("Invalid API URL");
    return url.toString();
};

const router = express.Router();

const audioUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 }
});

// Speech-to-text via OpenAI Whisper
router.post("/transcribe", audioUpload.single("audio"), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No audio file" });

    try {
        const blob = new Blob([req.file.buffer], { type: "audio/webm" });
        const formData = new FormData();
        formData.append("file", blob, "audio.webm");
        formData.append("model", "whisper-1");
        formData.append("language", "en");

        const response = await fetch(openaiUrl("/v1/audio/transcriptions"), {
            method: "POST",
            headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}` },
            body: formData
        });

        const data = await response.json();
        if (data.error) return res.status(500).json({ error: data.error.message });
        res.json({ text: data.text });
    } catch (err) {
        console.error("Transcription error:", err.message);
        res.status(500).json({ error: "Transcription failed" });
    }
});

// Text-to-speech via OpenAI TTS
router.post("/speak", express.json(), async (req, res) => {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "No text provided" });

    try {
        const response = await fetch(openaiUrl("/v1/audio/speech"), {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "tts-1",
                input: text.slice(0, 4096),
                voice: "nova",
                response_format: "mp3"
            })
        });

        if (!response.ok) {
            const err = await response.json();
            return res.status(500).json({ error: err.error?.message || "TTS failed" });
        }

        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Transfer-Encoding", "chunked");
        response.body.pipe(res);
    } catch (err) {
        console.error("TTS error:", err.message);
        res.status(500).json({ error: "TTS failed" });
    }
});

export default router;
