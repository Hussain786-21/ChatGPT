import "dotenv/config";

// Build OpenAI-compatible content array from a message object
// msg: { role, content (string), images?: [base64], documents?: [{name, text}] }
const buildContent = (msg) => {
    if (typeof msg.content === "string" && !msg.images?.length && !msg.documents?.length) {
        return msg.content;
    }

    const parts = [];

    // Prepend document text as context
    if (msg.documents?.length) {
        let docContext = "";
        msg.documents.forEach(doc => {
            docContext += `[Attached document: ${doc.name}]\n${doc.text}\n\n`;
        });
        parts.push({ type: "text", text: docContext + (msg.content || "") });
    } else if (msg.content) {
        parts.push({ type: "text", text: msg.content });
    }

    // Add images
    if (msg.images?.length) {
        msg.images.forEach(base64 => {
            parts.push({
                type: "image_url",
                image_url: { url: base64, detail: "auto" }
            });
        });
    }

    return parts;
};

const getOpenAIAPIResponse = async (messages) => {
    // Normalize messages to OpenAI format
    const normalized = messages.map(msg => ({
        role: msg.role,
        content: buildContent(msg)
    }));

    // Use gpt-4o for vision, gpt-4o-mini for text-only
    const hasImages = messages.some(m => m.images?.length > 0);
    const model = hasImages ? "gpt-4o" : "gpt-4o-mini";

    const options = {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({ model, messages: normalized })
    };

    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", options);
        const data = await response.json();
        if (!data.choices || data.choices.length === 0) {
            throw new Error(data.error?.message || "OpenAI returned no choices");
        }
        return data.choices[0].message.content;
    } catch (err) {
        console.log(err);
    }
};

export default getOpenAIAPIResponse;
