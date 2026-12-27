import "./Sidebar.css";
import { useContext, useEffect, useCallback } from "react";
import { MyContext } from "./MyContext.jsx";
import {v1 as uuidv1} from "uuid";

const API_BASE = import.meta.env.VITE_API_BASE;

const ALLOWED_ORIGINS = [
    "http://localhost:8080",
    "https://chatgpt-backend-fxn3.onrender.com"
];

const safeApiUrl = (path) => {
    const base = new URL(API_BASE);
    if (!ALLOWED_ORIGINS.includes(base.origin)) throw new Error("Untrusted API origin");
    return `${API_BASE}${path}`;
};

function Sidebar({ isOpen, onClose, user, onLogout }) {
    const handleUnauthorized = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        onLogout();
    };
    const {allThreads, setAllThreads, currThreadId, setNewChat, setPrompt, setReply, setCurrThreadId, setPrevChats} = useContext(MyContext);

    const getAllThreads = useCallback(async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;
            const response = await fetch(safeApiUrl("/thread"), {
                headers: { "Authorization": `Bearer ${token}` }
            });
            const res = await response.json();
            if (response.status === 401) return handleUnauthorized();
            if (!Array.isArray(res)) return;
            const filteredData = res.map(thread => ({threadId: thread.threadId, title: thread.title}));
            setAllThreads(filteredData);
        } catch(err) {
            console.error("Failed to fetch threads:", err.message);
        }
    }, [setAllThreads]);

    useEffect(() => {
        getAllThreads();
    }, [currThreadId, getAllThreads]);


    const createNewChat = () => {
        setNewChat(true);
        setPrompt("");
        setReply(null);
        setCurrThreadId(uuidv1());
        setPrevChats([]);
    }

    const changeThread = async (newThreadId) => {
        setCurrThreadId(newThreadId);
        onClose();
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(safeApiUrl(`/thread/${newThreadId}`), {
                headers: { "Authorization": `Bearer ${token}` }
            });
            const res = await response.json();
            setPrevChats(res);
            setNewChat(false);
            setReply(null);
        } catch(err) {
            console.error("Failed to load thread:", err.message);
        }
    }   

    const deleteThread = async (threadId) => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(safeApiUrl(`/thread/${threadId}`), {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            await response.json();
            setAllThreads(prev => prev.filter(thread => thread.threadId !== threadId));
            if(threadId === currThreadId) createNewChat();
        } catch(err) {
            console.error("Failed to delete thread:", err.message);
        }
    }

    return (
        <section className={`sidebar${isOpen ? " open" : ""}`}>
            <div className="sidebar-header">
                <button onClick={createNewChat}>
                    <span className="btn-icon"><i className="fa-solid fa-comment-dots"></i></span>
                    <span className="new-chat-label">New Chat</span>
                    <span className="btn-icon"><i className="fa-solid fa-pen-to-square"></i></span>
                </button>
            </div>

            <div className="history-section">
                <p className="history-label">Recent</p>
                <ul className="history">
                    {
                        allThreads?.map((thread, idx) => (
                            <li key={idx}
                                onClick={() => changeThread(thread.threadId)}
                                className={thread.threadId === currThreadId ? "highlighted" : ""}
                            >
                                {thread.title}
                                <i className="fa-solid fa-trash"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteThread(thread.threadId);
                                    }}
                                ></i>
                            </li>
                        ))
                    }
                </ul>
            </div>

            <div className="sidebar-footer">
                <div className="sidebar-new-chat" onClick={createNewChat}>
                    <div className="footer-icon-wrap">
                        <i className="fa-solid fa-plus"></i>
                    </div>
                    <span className="footer-action-label">New Chat</span>
                </div>
                <div className="sidebar-user-profile">
                    <div className="user-avatar">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="user-info">
                        <p className="user-name">{user?.name}</p>
                        <p className="user-email">{user?.email}</p>
                    </div>
                    <div className="logout-btn" onClick={onLogout} title="Log out">
                        <i className="fa-solid fa-arrow-right-from-bracket"></i>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Sidebar;