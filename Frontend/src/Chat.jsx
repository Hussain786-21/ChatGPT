import "./Chat.css";
import React, { useContext, useState, useEffect, useRef } from "react";
import { MyContext } from "./MyContext";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

const FILE_ICONS = {
    pdf: "fa-file-pdf", doc: "fa-file-word", docx: "fa-file-word",
    xls: "fa-file-excel", xlsx: "fa-file-excel", csv: "fa-file-csv",
    txt: "fa-file-lines", pptx: "fa-file-powerpoint"
};

function MessageAttachments({ images, documents }) {
    if (!images?.length && !documents?.length) return null;
    return (
        <div className="msg-attachments">
            {images?.map((src, i) => (
                <img key={i} src={src} alt="attachment" className="msg-image" />
            ))}
            {documents?.map((doc, i) => {
                const ext = doc.name?.split(".").pop().toLowerCase();
                const icon = FILE_ICONS[ext] || "fa-file";
                return (
                    <div key={i} className="msg-doc-card">
                        <div className="msg-doc-icon">
                            <i className={`fa-solid ${icon}`}></i>
                        </div>
                        <span className="msg-doc-name">{doc.name}</span>
                    </div>
                );
            })}
        </div>
    );
}

function Chat() {
    const { newChat, prevChats, reply } = useContext(MyContext);
    const [latestReply, setLatestReply] = useState(null);
    const bottomRef = useRef(null);

    useEffect(() => {
        if (reply === null) { setLatestReply(null); return; }
        if (!prevChats?.length) return;

        const content = String(reply).split(" ");
        let idx = 0;
        const interval = setInterval(() => {
            setLatestReply(content.slice(0, idx + 1).join(" "));
            idx++;
            if (idx >= content.length) clearInterval(interval);
        }, 40);
        return () => clearInterval(interval);
    }, [reply, prevChats]);

    // Auto scroll to bottom
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [prevChats, latestReply]);

    return (
        <div className="chat-wrapper">
            {newChat && (
                <div className="empty-state">
                    <div className="empty-icon">
                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                    </div>
                    <h1>How can I help?</h1>
                    <p>Ask me anything — I'm here to assist with writing, research, code, images and more.</p>
                </div>
            )}

            <div className="chats">
                {prevChats?.slice(0, -1).map((chat, idx) => (
                    <div className={chat.role === "user" ? "userDiv" : "gptDiv"} key={idx}>
                        {chat.role === "user" ? (
                            <div className="userBubble">
                                <MessageAttachments images={chat.images} documents={chat.documents} />
                                {chat.content && <p className="userMessage">{chat.content}</p>}
                            </div>
                        ) : (
                            <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{chat.content}</ReactMarkdown>
                        )}
                    </div>
                ))}

                {prevChats.length > 0 && (
                    <>
                        {latestReply === null ? (
                            <div className="gptDiv" key="non-typing">
                                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                                    {prevChats[prevChats.length - 1].content}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <div className="gptDiv" key="typing">
                                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{latestReply}</ReactMarkdown>
                            </div>
                        )}
                    </>
                )}

                <div ref={bottomRef} />
            </div>
        </div>
    );
}

export default Chat;
