import React, { useState } from 'react';
import { GameState, Message } from '../types';

interface MessageAppProps {
    gameState: GameState;
    onSendMessage: (text: string, contactId: string) => void;
    onAction: (action: string, message: Message) => void;
    onBack: () => void;
}

export const MessageApp: React.FC<MessageAppProps> = ({ gameState, onSendMessage, onAction, onBack }) => {
    const [view, setView] = useState<'MESSAGES' | 'EMAIL'>('MESSAGES');
    const [activeContactId, setActiveContactId] = useState<string | null>(null);
    const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
    const [chatInput, setChatInput] = useState('');
    const [emailReplyText, setEmailReplyText] = useState('');
    const [showEmailComposer, setShowEmailComposer] = useState(false);
    const [showContactsModal, setShowContactsModal] = useState(false);

    const isCareer = gameState.mode === 'CAREER';

    const CAREER_CONTACTS = [
        { id: 'mom', name: 'Mom ❤️', role: 'Family', bio: 'Mom checking on your hydration and band camp schedule.' },
        { id: 'dad', name: 'Dad 🧢', role: 'Family', bio: 'Dad giving life advice, budget reminders, and game encouragement.' },
        { id: 'sister_maya', name: 'Maya (Sister) 🎒', role: 'Family', bio: 'Little sister asking for campus gear, hoodies, and band stories.' },
        { id: 'friend_jay', name: 'Jay (Bass / Roommate) 🍕', role: 'Freshman Roommate', bio: 'Roommate down for dining hall pizza and late-night pad sessions.' },
        { id: 'crush_sam', name: 'Sam (Clarinet) 💖', role: 'Section Mate & Crush', bio: 'Clarinet marcher saving you seats on the away-game travel bus.' },
        { id: 'section_lead', name: 'Section Leader Mike 🎺', role: 'Brass Section Leader', bio: 'Demanding senior running 7 AM morning drill blocks and licks.' },
        { id: 'gossip_tina', name: 'Tina (Flute) 🍵', role: 'Flute Section', bio: 'Campus informant tracking InstaTweet tea and rival band drama.' },
        { id: 'dm_jordan', name: 'Jordan (Head Drum Major) 👑', role: 'Field Commander', bio: 'Head drum major demanding perfection and pride in the uniform.' },
        { id: 'director', name: 'Band Director 🎼', role: 'Program Director', bio: 'Holding all starters and reserves to the highest musical standard.' },
        { id: 'advisor_dean', name: 'Academic Advisor Dean 🎓', role: 'University Academic Advising', bio: 'Monitoring 2.0 GPA athletic and performing eligibility.' },
        { id: 'theory_prof', name: 'Prof. Davis (Music Dept) 🎹', role: 'Music Department', bio: 'Theory charts, score distribution, and practice room schedules.' }
    ];

    const DIRECTOR_CONTACTS = [
        { id: 'rival_dir', name: gameState.rivalDirector || 'Rival Director ⚔️', role: 'Rival Program', bio: `${gameState.rivalIdentity?.schoolName || 'Rival School'} Band Director. Always ready to battle.` },
        { id: 'principal', name: 'Dean / Administration 🏛️', role: 'University Administration', bio: 'Oversees program funding, facilities, and seasonal performance ratings.' },
        { id: 'athletics_dir', name: 'Athletics Director 🏈', role: 'Athletics Department', bio: 'Coordinates football halftime shows, sideline placement, and stadium sound.' },
        { id: 'staff', name: 'Assistant Director 📋', role: 'Band Staff', bio: 'Manages instrument inventory, logistics, buses, and rehearsal schedules.' },
        { id: 'alumni_rep', name: 'Alumni Association Chair 🏆', role: 'Booster & Alumni', bio: 'Boosts program donations and packs the stadium bleachers on game days.' }
    ];

    const currentContactsList = isCareer ? CAREER_CONTACTS : DIRECTOR_CONTACTS;

    // Group messages by contact
    const threads: { [key: string]: Message[] } = {};
    const emails: Message[] = [];

    gameState.messages.forEach(m => {
        if (m.type === 'EMAIL') {
            emails.push(m);
        } else {
            if (!threads[m.contactId]) threads[m.contactId] = [];
            threads[m.contactId].push(m);
        }
    });

    // Sort threads by latest message
    const sortedContactIds = Object.keys(threads).sort((a, b) => {
        const lastA = threads[a][threads[a].length - 1];
        const lastB = threads[b][threads[b].length - 1];
        return parseInt(lastB.id.split('-')[1] || '0') - parseInt(lastA.id.split('-')[1] || '0');
    });

    const getContactColor = (id: string) => {
        if (id.includes('rival')) return 'bg-red-600';
        if (id.includes('mom')) return 'bg-pink-500';
        if (id.includes('principal') || id.includes('dean')) return 'bg-indigo-700';
        if (id.includes('coach') || id.includes('athletics')) return 'bg-amber-600';
        if (id.includes('alumni')) return 'bg-purple-600';
        if (id.includes('staff')) return 'bg-emerald-600';
        return 'bg-blue-600';
    };

    const handleSendChat = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = chatInput.trim();
        if (!trimmed || !activeContactId) return;
        onSendMessage(trimmed, activeContactId);
        setChatInput('');
    };

    const handleSendEmailReply = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = emailReplyText.trim();
        if (!trimmed || !selectedEmailId) return;
        const currentEmail = emails.find(e => e.id === selectedEmailId);
        if (currentEmail) {
            onSendMessage(trimmed, currentEmail.contactId || 'rival_dir');
        }
        setEmailReplyText('');
        setShowEmailComposer(false);
    };

    const handleSelectEmail = (email: Message) => {
        setSelectedEmailId(email.id);
        if (!email.read) {
            // Mark email as read
            onAction('MARK_READ', email);
        }
    };

    const renderEmailDetail = () => {
        const email = emails.find(e => e.id === selectedEmailId);
        if (!email) {
            setSelectedEmailId(null);
            return null;
        }

        // Find all emails in this conversation thread
        const baseSubject = (email.subject || '').replace(/^Re:\s*/i, '').trim().toLowerCase();
        const threadMessages = emails.filter(e => {
            if (e.id === email.id) return true;
            if (e.contactId === email.contactId) {
                const sub = (e.subject || '').replace(/^Re:\s*/i, '').trim().toLowerCase();
                return sub === baseSubject || sub.includes(baseSubject) || baseSubject.includes(sub);
            }
            return false;
        }).sort((a, b) => {
            const timeA = parseInt(a.id.split('-')[1] || '0');
            const timeB = parseInt(b.id.split('-')[1] || '0');
            return timeA - timeB;
        });

        const displayChain = threadMessages.length > 0 ? threadMessages : [email];
        const lastMessage = displayChain[displayChain.length - 1];

        return (
            <div className="h-full flex flex-col bg-white text-gray-900 animate-fade-in font-sans">
                {/* Email Header Bar */}
                <div className="bg-gray-100 p-3 border-b border-gray-300 flex items-center justify-between">
                    <button 
                        onClick={() => setSelectedEmailId(null)} 
                        className="text-blue-600 font-bold text-sm flex items-center gap-1 hover:underline cursor-pointer"
                    >
                        <span>‹</span> <span>Inbox</span>
                    </button>
                    <span className="text-[10px] text-gray-500 font-mono">{email.timestamp}</span>
                </div>

                {/* Email Subject & Sender */}
                <div className="p-4 border-b border-gray-200 bg-gray-50/50">
                    <h2 className="text-base font-black text-gray-900 mb-2 leading-tight">{email.subject || 'No Subject'}</h2>
                    <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm ${getContactColor(email.contactId)}`}>
                            {email.sender[0]}
                        </div>
                        <div className="min-w-0 flex-grow">
                            <div className="font-bold text-sm text-gray-800">{email.sender}</div>
                            <div className="text-[11px] text-gray-500">To: Band Director &lt;director@{gameState.identity?.schoolName?.toLowerCase().replace(/\s+/g, '') || 'campus'}.edu&gt;</div>
                        </div>
                    </div>
                </div>

                {/* Email Chain Body */}
                <div className="flex-grow p-4 overflow-y-auto space-y-4 text-sm text-gray-800 leading-relaxed">
                    {displayChain.map((msg, idx) => (
                        <div key={msg.id || idx} className={`p-3.5 rounded-xl border ${msg.isReply ? 'bg-blue-50/80 border-blue-200 ml-4' : 'bg-white border-gray-200'}`}>
                            <div className="flex justify-between items-center mb-1.5 border-b border-gray-200/60 pb-1">
                                <span className={`font-bold text-xs ${msg.isReply ? 'text-blue-700' : 'text-gray-900'}`}>
                                    {msg.isReply ? 'You (Band Director)' : msg.sender}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono">{msg.timestamp}</span>
                            </div>
                            <div className="whitespace-pre-line text-xs sm:text-sm text-gray-800">
                                {msg.body || msg.text}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Quick Replies & Composer */}
                <div className="p-3 bg-gray-50 border-t border-gray-200 shrink-0">
                    {lastMessage.replies && lastMessage.replies.length > 0 && !showEmailComposer && !lastMessage.isReply && (
                        <div className="mb-2 space-y-1.5">
                            <span className="text-[10px] uppercase font-bold text-gray-500 block">Suggested Quick Replies:</span>
                            <div className="flex flex-col gap-1.5">
                                {lastMessage.replies.map((reply, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => {
                                            onAction(reply.action, lastMessage);
                                        }}
                                        className="w-full text-left py-1.5 px-3 bg-white border border-blue-400 hover:bg-blue-50 text-blue-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                                    >
                                        ↳ {reply.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {showEmailComposer ? (
                        <form onSubmit={handleSendEmailReply} className="space-y-2 animate-fade-in">
                            <div className="text-xs font-bold text-gray-700 flex justify-between">
                                <span>Replying to {email.sender}...</span>
                                <button type="button" onClick={() => setShowEmailComposer(false)} className="text-gray-400 hover:text-black">✕</button>
                            </div>
                            <textarea
                                value={emailReplyText}
                                onChange={(e) => setEmailReplyText(e.target.value)}
                                placeholder="Type your email response..."
                                rows={3}
                                className="w-full bg-white border border-gray-300 rounded p-2 text-xs text-black outline-none focus:border-blue-500 resize-none"
                                autoFocus
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowEmailComposer(false)}
                                    className="px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-xs font-bold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!emailReplyText.trim()}
                                    className={`px-4 py-1 rounded text-xs font-bold text-white ${
                                        emailReplyText.trim() ? 'bg-blue-600 hover:bg-blue-500 cursor-pointer' : 'bg-gray-400 cursor-not-allowed'
                                    }`}
                                >
                                    Send Email
                                </button>
                            </div>
                        </form>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setShowEmailComposer(true)}
                            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                            <span>✉️</span> <span>Write Custom Reply</span>
                        </button>
                    )}
                </div>
            </div>
        );
    };

    const renderEmailList = () => {
        if (selectedEmailId) return renderEmailDetail();

        return (
            <div className="h-full flex flex-col bg-white">
                <div className="bg-gray-100 p-2.5 border-b border-gray-300 font-bold text-gray-700 text-xs flex justify-between items-center">
                    <span>OFFICIAL INBOX</span>
                    <span className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {emails.filter(e => !e.read).length} Unread
                    </span>
                </div>
                <div className="flex-grow overflow-y-auto divide-y divide-gray-200">
                    {emails.map(email => (
                        <div 
                            key={email.id} 
                            onClick={() => handleSelectEmail(email)}
                            className={`p-3.5 hover:bg-blue-50/80 cursor-pointer transition-colors relative ${
                                !email.read ? 'bg-blue-50/40 font-semibold' : 'bg-white'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2">
                                    {!email.read && <div className="w-2.5 h-2.5 bg-blue-600 rounded-full shrink-0"></div>}
                                    <span className="font-bold text-xs text-gray-900 truncate">{email.sender}</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono">{email.timestamp}</span>
                            </div>
                            <div className="text-xs font-bold text-blue-900 mb-0.5 line-clamp-1">{email.subject || 'No Subject'}</div>
                            <div className="text-xs text-gray-500 line-clamp-2 leading-tight">{email.text}</div>
                        </div>
                    ))}
                    {emails.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-xs">
                            <span className="text-3xl block mb-2">📭</span>
                            No emails in your inbox.
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderThreadList = () => (
        <div className="h-full flex flex-col bg-slate-100">
            {/* Top Bar with New Message Button */}
            <div className="bg-white border-b border-gray-200 px-4 py-2.5 flex items-center justify-between shrink-0 shadow-sm">
                <span className="text-xs font-black uppercase tracking-wider text-gray-800">Direct Messages</span>
                <button
                    onClick={() => setShowContactsModal(true)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-3 py-1 rounded-full shadow-sm flex items-center gap-1 cursor-pointer transition-colors"
                >
                    <span>+</span> <span>New Chat</span>
                </button>
            </div>

            <div className="flex-grow overflow-y-auto divide-y divide-gray-200">
                {sortedContactIds.length === 0 && (
                    <div className="p-8 text-center text-gray-400 text-xs">
                        <span className="text-3xl block mb-2">💬</span>
                        No active chats yet. Tap <strong>+ New Chat</strong> to text family, friends, or section mates!
                    </div>
                )}
                {sortedContactIds.map(contactId => {
                    const msgs = threads[contactId];
                    const lastMsg = msgs[msgs.length - 1];
                    const unread = msgs.some(m => !m.read && !m.isReply);
                    
                    return (
                        <div 
                            key={contactId}
                            onClick={() => {
                                setActiveContactId(contactId);
                                // Mark all messages in thread as read
                                msgs.forEach(m => {
                                    if (!m.read) onAction('MARK_READ', m);
                                });
                            }}
                            className={`p-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors ${unread ? 'bg-blue-50/70 font-semibold' : 'bg-white'}`}
                        >
                            <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-base shadow-sm shrink-0 ${getContactColor(contactId)}`}>
                                {lastMsg.sender[0]}
                            </div>
                            <div className="flex-grow min-w-0">
                                <div className="flex justify-between items-baseline mb-0.5">
                                    <span className={`font-bold text-xs truncate ${unread ? 'text-black' : 'text-gray-800'}`}>{lastMsg.sender}</span>
                                    <span className="text-[10px] text-gray-400">{lastMsg.timestamp}</span>
                                </div>
                                <div className={`text-xs truncate ${unread ? 'font-bold text-black' : 'text-gray-500'}`}>
                                    {lastMsg.isReply ? `You: ${lastMsg.text}` : lastMsg.text}
                                </div>
                            </div>
                            {unread && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shrink-0"></div>}
                        </div>
                    );
                })}
            </div>

            {/* Contacts Picker Modal */}
            {showContactsModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl max-w-sm w-full p-5 text-gray-900 shadow-2xl flex flex-col max-h-[580px]">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                            <div>
                                <h3 className="font-black text-base text-gray-900">Select Contact</h3>
                                <div className="text-[10px] text-gray-500 font-mono">
                                    {isCareer ? 'Campus, Family & Band Line' : 'Director Work Contacts'}
                                </div>
                            </div>
                            <button
                                onClick={() => setShowContactsModal(false)}
                                className="text-gray-400 hover:text-gray-700 font-bold text-sm cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex-grow overflow-y-auto divide-y divide-gray-100 my-2 pr-1">
                            {currentContactsList.map(contact => (
                                <div
                                    key={contact.id}
                                    onClick={() => {
                                        setActiveContactId(contact.id);
                                        setShowContactsModal(false);
                                    }}
                                    className="p-3 flex items-center gap-3 hover:bg-blue-50/60 rounded-xl cursor-pointer transition-colors"
                                >
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 ${getContactColor(contact.id)}`}>
                                        {contact.name[0]}
                                    </div>
                                    <div className="min-w-0 flex-grow">
                                        <div className="font-bold text-xs text-gray-900 flex justify-between items-center">
                                            <span>{contact.name}</span>
                                            <span className="text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono uppercase">{contact.role}</span>
                                        </div>
                                        <div className="text-[11px] text-gray-500 truncate mt-0.5">{contact.bio}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowContactsModal(false)}
                            className="w-full mt-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs py-2 rounded-xl cursor-pointer transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    const renderChat = () => {
        if (!activeContactId) return null;
        const messages = threads[activeContactId] || [];
        const matchingContact = currentContactsList.find(c => c.id === activeContactId);
        const contactName = messages[0]?.sender || matchingContact?.name || (activeContactId === 'rival_dir' ? (gameState.rivalDirector || 'Rival Director') : 'Contact');

        return (
            <div className="h-full flex flex-col bg-slate-200">
                {/* Header */}
                <div className="bg-white/95 backdrop-blur-sm border-b border-gray-300 p-2.5 flex items-center gap-2.5 shadow-sm z-10 shrink-0">
                    <button onClick={() => setActiveContactId(null)} className="text-blue-500 text-2xl pr-1 font-bold leading-none cursor-pointer">‹</button>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${getContactColor(activeContactId)}`}>
                         {contactName[0]}
                    </div>
                    <div className="min-w-0 flex-grow">
                        <div className="font-bold text-black text-xs truncate flex items-center gap-1.5">
                            <span>{contactName}</span>
                            {activeContactId === 'rival_dir' && (
                                <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.2 rounded font-black tracking-wider">RIVAL</span>
                            )}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                            {matchingContact?.role || (activeContactId === 'rival_dir' ? (gameState.rivalIdentity?.schoolName || 'Rival High/Univ') : 'Active Direct Message')}
                        </div>
                    </div>
                </div>

                {/* Chat Messages */}
                <div className="flex-grow overflow-y-auto p-4 space-y-3">
                    {messages.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-xs my-auto">
                            <span className="text-3xl block mb-2">💬</span>
                            Start a new conversation with <strong>{contactName}</strong> below.
                        </div>
                    )}
                    {messages.map((m, i) => (
                        <div key={i} className={`flex flex-col ${m.isReply ? 'items-end' : 'items-start'}`}>
                            <div className={`max-w-[85%] p-3 rounded-2xl text-xs shadow-sm leading-relaxed ${
                                m.isReply 
                                ? 'bg-blue-600 text-white rounded-br-none' 
                                : 'bg-white text-gray-900 rounded-bl-none border border-gray-200'
                            }`}>
                                {m.text}
                            </div>
                            
                            {/* Suggested Reply Choices */}
                            {!m.isReply && m.replies && i === messages.length - 1 && (
                                <div className="mt-2 flex flex-col gap-1.5 w-full max-w-[85%]">
                                    {m.replies.map((reply, idx) => (
                                        <button 
                                            key={idx}
                                            onClick={() => onAction(reply.action, m)}
                                            className="bg-white border-2 border-blue-500 text-blue-600 font-bold py-1.5 px-3 rounded-xl text-xs hover:bg-blue-50 transition-colors text-left cursor-pointer shadow-sm"
                                        >
                                            ↳ {reply.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <span className="text-[9px] text-gray-400 mt-1 px-1">{m.timestamp}</span>
                        </div>
                    ))}
                </div>

                {/* Active Text Input Bar */}
                <form onSubmit={handleSendChat} className="bg-white p-2.5 border-t border-gray-300 flex items-center gap-2 shrink-0">
                    <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`Message ${contactName}...`}
                        className="flex-grow bg-gray-100 rounded-full px-4 py-2 text-xs border border-gray-300 focus:outline-none focus:border-blue-500 text-black placeholder-gray-400"
                    />
                    <button 
                        type="submit"
                        disabled={!chatInput.trim()}
                        className={`rounded-full w-8 h-8 flex items-center justify-center font-bold text-white transition-all ${
                            chatInput.trim() ? 'bg-blue-600 hover:bg-blue-500 cursor-pointer shadow-md' : 'bg-gray-300 cursor-not-allowed'
                        }`}
                        title="Send Message"
                    >
                        ↑
                    </button>
                </form>
            </div>
        );
    };

    if (activeContactId) return renderChat();

    return (
        <div className="h-full flex flex-col bg-slate-50">
            {/* Top Navigation Tabs */}
            <div className="bg-white border-b border-gray-200 px-4 py-3 flex justify-between items-center shadow-sm z-10 shrink-0">
                 <div className="flex gap-4">
                     <button 
                         onClick={() => { setView('MESSAGES'); setSelectedEmailId(null); }} 
                         className={`font-bold text-xs pb-1 flex items-center gap-1.5 transition-all cursor-pointer ${
                             view === 'MESSAGES' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400 hover:text-gray-600'
                         }`}
                     >
                         <span>💬 MESSAGES</span>
                         {gameState.messages.filter(m => m.type !== 'EMAIL' && !m.read).length > 0 && (
                             <span className="bg-red-500 text-white text-[9px] px-1.5 rounded-full font-black">
                                 {gameState.messages.filter(m => m.type !== 'EMAIL' && !m.read).length}
                             </span>
                         )}
                     </button>
                     <button 
                         onClick={() => { setView('EMAIL'); setSelectedEmailId(null); }} 
                         className={`font-bold text-xs pb-1 flex items-center gap-1.5 transition-all cursor-pointer ${
                             view === 'EMAIL' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400 hover:text-gray-600'
                         }`}
                     >
                         <span>✉️ INBOX</span>
                         {emails.filter(e => !e.read).length > 0 && (
                             <span className="bg-blue-500 text-white text-[9px] px-1.5 rounded-full font-black">
                                 {emails.filter(e => !e.read).length}
                             </span>
                         )}
                     </button>
                 </div>
                 <button onClick={onBack} className="text-blue-600 font-bold text-xs hover:underline cursor-pointer">
                     Close
                 </button>
             </div>

             <div className="flex-grow overflow-hidden">
                 {view === 'MESSAGES' ? renderThreadList() : renderEmailList()}
             </div>
        </div>
    );
};
