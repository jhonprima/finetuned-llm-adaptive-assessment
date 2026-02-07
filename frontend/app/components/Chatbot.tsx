"use client";

import React, { useState, useRef, useEffect, FormEvent, KeyboardEvent } from 'react';
import styles from './Chat.module.css';
import { MessageCircle, X, Send, Bot, Plus, History, Trash2 } from 'lucide-react'; 
import { useAuth } from '../../hooks/useAuth';
import { ChatMessage, AIGenerateResponse } from '../../types/ai';
import { askRagApi } from '../../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
}

export default function Chatbot() {
  const { isAuthenticated } = useAuth();
  
  // --- STATE ---
  const [isOpen, setIsOpen] = useState(false);
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState("");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const chatBodyRef = useRef<HTMLDivElement>(null);
  
  // REF BARU: Untuk Textarea agar bisa auto-resize
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // --- 1. Load History ---
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedSessions = localStorage.getItem('marbisuk_chat_history');
      if (savedSessions) {
        try {
          const parsed = JSON.parse(savedSessions);
          setSessions(parsed);
          if (parsed.length > 0) {
            setCurrentSessionId(parsed[0].id);
          }
        } catch (e) {
          console.error("Gagal load history", e);
        }
      }
    }
  }, []);

  // --- 2. Save History ---
  useEffect(() => {
    if (typeof window !== 'undefined' && sessions.length > 0) {
      localStorage.setItem('marbisuk_chat_history', JSON.stringify(sessions));
    }
  }, [sessions]);

  // --- 3. Auto Scroll ---
  useEffect(() => {
    if (chatBodyRef.current && !isHistoryView) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [sessions, currentSessionId, isOpen, isHistoryView]);

  // --- 4. Auto Resize Textarea ---
  useEffect(() => {
    if (textareaRef.current) {
      // Reset tinggi ke auto agar bisa mengecil jika teks dihapus
      textareaRef.current.style.height = 'auto';
      // Set tinggi sesuai konten (scrollHeight)
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  // --- LOGIC HELPER ---
  const currentMessages = sessions.find(s => s.id === currentSessionId)?.messages || [];

  // FUNGSI PENTING: Membuat Sesi Baru (Ini yang sebelumnya missing)
  const createNewSession = () => {
    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: "Percakapan Baru",
      messages: [],
      createdAt: Date.now()
    };
    
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newId);
    setIsHistoryView(false);
    return newId;
  };

  // FUNGSI PENTING: Menghapus Sesi
  const deleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    const newSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(newSessions);
    
    if (typeof window !== 'undefined') {
        localStorage.setItem('marbisuk_chat_history', JSON.stringify(newSessions));
    }
    
    if (currentSessionId === sessionId) {
      setCurrentSessionId(newSessions.length > 0 ? newSessions[0].id : null);
    }
  };

  // LOGIC KIRIM PESAN (Dipisah agar bisa dipanggil via Enter)
  const sendMessage = async () => {
    const prompt = input.trim();
    if (!prompt || isLoading) return;

    setIsLoading(true);

    // 1. Cek Sesi Aktif
    let activeId = currentSessionId;
    if (!activeId) {
      activeId = createNewSession();
    }

    // 2. Pesan User
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
    };

    // 3. Update State (User Message)
    setSessions(prevSessions => {
      return prevSessions.map(session => {
        if (session.id === activeId) {
          const isDefaultTitle = session.title === "Percakapan Baru";
          const newTitle = (session.messages.length === 0 || isDefaultTitle) 
            ? (prompt.substring(0, 30) + (prompt.length > 30 ? "..." : "")) 
            : session.title;

          return {
            ...session,
            title: newTitle,
            messages: [...session.messages, userMessage]
          };
        }
        return session;
      });
    });

    setInput(""); // Kosongkan input
    // Reset tinggi textarea manual setelah kirim
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    try {
      const response: AIGenerateResponse = await askRagApi(prompt);
      
      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        content: response.answer,
        contexts: response.retrieved_contexts
      };

      // 4. Update State (Bot Message)
      setSessions(prevSessions => {
        return prevSessions.map(session => {
          if (session.id === activeId) {
            return { ...session, messages: [...session.messages, botMessage] };
          }
          return session;
        });
      });

    } catch (error: any) {
      console.error("Error RAG:", error);
      const errorMessage = error.response?.data?.detail || "Maaf, terjadi kesalahan koneksi.";
      
      const botErrorMessage: ChatMessage = {
        id: `bot-error-${Date.now()}`,
        role: 'bot',
        content: errorMessage,
      };

      setSessions(prevSessions => {
        return prevSessions.map(session => {
          if (session.id === activeId) {
            return { ...session, messages: [...session.messages, botErrorMessage] };
          }
          return session;
        });
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Mencegah baris baru default
      sendMessage();
    }
  };

  if (!isAuthenticated) return null;

  if (!isOpen) {
    return (
      <button 
        className={styles.chatBubble} 
        onClick={() => setIsOpen(true)} 
        title="Buka Asisten AI"
      >
        <MessageCircle size={32} />
      </button>
    );
  }

  return (
    <div className={styles.modalContainer}>
      
      {/* HEADER BARU */}
      <div className={styles.modalHeader}>
        <div className={styles.headerTitleContainer}>
            <Bot size={22} strokeWidth={2.5} />
            <h5 className={styles.modalTitle}>Marbisuk AI</h5>
        </div>
        
        <div className={styles.headerActions}>
            <button 
                className={styles.iconButton} 
                onClick={createNewSession}
                title="Buat Topik Baru"
            >
                <Plus size={20} />
            </button>
            
            <button 
                className={`${styles.iconButton} ${isHistoryView ? styles.active : ''}`} 
                onClick={() => setIsHistoryView(!isHistoryView)}
                title={isHistoryView ? "Kembali ke Chat" : "Lihat Riwayat"}
            >
                <History size={19} />
            </button>

            <button 
                className={styles.closeButton} 
                onClick={() => setIsOpen(false)}
                title="Tutup Chat"
            >
                <X size={20} />
            </button>
        </div>
      </div>

      {/* BODY */}
      <div className={styles.chatBody} ref={chatBodyRef}>
        
        {isHistoryView ? (
            // --- TAMPILAN HISTORY ---
            <div className={styles.historyList}>
                <div className={styles.historyHeader}>Riwayat Percakapan</div>
                
                {sessions.length === 0 ? (
                    <div style={{textAlign:'center', padding:'40px 20px', color:'#9ca3af'}}>
                        <History size={32} style={{margin:'0 auto 10px auto', opacity:0.3}} />
                        <p style={{fontSize:'0.85rem'}}>Belum ada riwayat percakapan.</p>
                    </div>
                ) : (
                    sessions.map(session => (
                        <div 
                            key={session.id} 
                            className={`${styles.historyItem} ${session.id === currentSessionId ? styles.historyItemActive : ''}`}
                            onClick={() => {
                                setCurrentSessionId(session.id);
                                setIsHistoryView(false);
                            }}
                        >
                            <div style={{marginRight:'10px', display:'flex', color: session.id === currentSessionId ? '#6366f1' : '#9ca3af'}}>
                                <MessageCircle size={16} />
                            </div>

                            <div className={styles.historyTitle}>
                                {session.title}
                            </div>

                            <button 
                                className={styles.deleteButton}
                                onClick={(e) => deleteSession(e, session.id)}
                                title="Hapus Percakapan"
                            >
                                <Trash2 size={15} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        ) : (
            // --- TAMPILAN CHAT ROOM ---
            <>
                {currentMessages.length === 0 ? (
                    <div className={`${styles.messageBubble} ${styles.botMessage}`}>
                       👋 Halo! Saya asisten Anda. Silakan mulai topik baru atau tanyakan sesuatu.
                    </div>
                ) : (
                    currentMessages.map((msg) => (
                    <div 
                        key={msg.id} 
                        className={`${styles.messageBubble} ${msg.role === 'user' ? styles.userMessage : styles.botMessage}`}
                    >
                        {msg.role === 'user' ? (
                            <span>{msg.content}</span>
                        ) : (
                            <div className={styles.markdownContent}>
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {msg.content}
                                </ReactMarkdown>
                            </div>
                        )}
                        
                        {msg.role === 'bot' && msg.contexts && msg.contexts.length > 0 && (
                        <div style={{marginTop: '8px', borderTop: '1px solid #eee', paddingTop: '4px', fontSize: '0.7rem', color: '#6b7280'}}>
                            📚 <strong>Sumber:</strong> {msg.contexts.map(ctx => ctx.source_id.split('-')[0]).join(', ')}
                        </div>
                        )}
                    </div>
                    ))
                )}

                {isLoading && (
                    <div className={`${styles.messageBubble} ${styles.botMessage}`}>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" style={{width:'0.8rem', height:'0.8rem', marginRight:'5px'}}></span>
                        <span style={{fontStyle:'italic', fontSize:'0.8rem'}}>Sedang mengetik...</span>
                    </div>
                )}
            </>
        )}
      </div>

      {/* FOOTER */}
      {!isHistoryView && (
          <div className={styles.chatFooter}>
            <form className={styles.chatForm} onSubmit={handleSubmit}>
              
              {/* TEXTAREA YANG BISA MEMBENGKAK */}
              <textarea
                ref={textareaRef}
                className={styles.chatInput}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Tulis pertanyaan..."
                disabled={isLoading}
                rows={1}
                autoFocus 
              />
              
              <button type="submit" className={styles.sendButton} disabled={isLoading || !input.trim()}>
                <Send size={16} />
              </button>
            </form>
          </div>
      )}
      
    </div>
  );
}