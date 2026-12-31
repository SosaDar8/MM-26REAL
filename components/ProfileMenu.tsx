import React, { useEffect, useState } from 'react';
import { Button } from './Button';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { InboxMessage } from '../types';
import {
  AUTO_SAVE_KEY,
  MAX_MANUAL_SLOTS,
  SAVE_SLOT_PREFIX,
  compactGameStateForSave,
  deleteSaveKey,
  readRawLocalStorageCompacted,
  writeAutoSaveSync,
  writeSaveKey,
} from '../services/saveStorage';
import {
  CREATOR_AVATAR_ID,
  SIZZLEBRICK_GAME_ID,
  SIZZLEBRICK_STUDIO_NAME,
  SizzlBrickAccountState,
  applyCloudSaveBundleToLocal,
  isCreatorAccount,
  sizzlbrickAccount,
} from '../services/sizzlbrickAccount';
import { SIZZLEBRICK_AVATARS, SizzlBrickAvatar } from './SizzlBrickAvatar';

const CREATOR_MESSAGES: InboxMessage[] = [
  {
    id: 'welcome_gift_1',
    sender: 'SosaDaGr8 & SizzlBrick Studios',
    subject: 'Welcome to Marching Factory!',
    body: 'Thanks for playing! Here is a little something to get your band started.',
    timestamp: Date.now() - 86400000,
    read: false,
    gift: { type: 'FUNDS', amount: 5000 },
  },
  {
    id: 'rep_boost_1',
    sender: 'SosaDaGr8',
    subject: 'Keep up the good work!',
    body: 'Your band is looking great. Here is some reputation to help you out.',
    timestamp: Date.now() - 3600000,
    read: false,
    gift: { type: 'REPUTATION', amount: 10 },
  },
  {
    id: 'fan_boost_1',
    sender: 'SosaDaGr8',
    subject: 'Fans are loving it!',
    body: 'Your recent performances have caught the eye of some new fans. Keep it up!',
    timestamp: Date.now() - 1800000,
    read: false,
    gift: { type: 'FANS', amount: 500 },
  },
];

interface ProfileMenuProps {
  onClose: () => void;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({ onClose }) => {
  const [account, setAccount] = useState<SizzlBrickAccountState>(() => sizzlbrickAccount.getSnapshot());
  const [activeTab, setActiveTab] = useState<'ACCOUNT' | 'SAVES' | 'INBOX'>('ACCOUNT');
  const [authMode, setAuthMode] = useState<'UPGRADE' | 'SIGNIN'>('UPGRADE');

  // Transient credential form inputs (never persisted in storage)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupDisplayName, setSignupDisplayName] = useState('');

  // Profile editor fields
  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState(account.username);
  const [editDisplayName, setEditDisplayName] = useState(account.displayName);
  const [editPhotoURL, setEditPhotoURL] = useState(account.photoURL);
  const [editBio, setEditBio] = useState(account.bio);

  // Cloud saves & share codes
  const [syncingBand, setSyncingBand] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [exportCode, setExportCode] = useState<string | null>(null);
  const [importCode, setImportCode] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([]);
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'alert' | 'confirm';
    onConfirm?: () => void;
  }>({ isOpen: false, title: '', message: '', type: 'alert' });

  useEffect(() => {
    const unsub = sizzlbrickAccount.subscribe((snap) => {
      setAccount(snap);
      if (!isEditing) {
        setEditUsername(snap.username);
        setEditDisplayName(snap.displayName);
        setEditPhotoURL(snap.photoURL);
        setEditBio(snap.bio);
      }
    });
    return () => {
      unsub();
      sizzlbrickAccount.clearMessages();
    };
  }, [isEditing]);

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(AUTO_SAVE_KEY);
      if (savedData) {
        const parsed = JSON.parse(savedData);
        const currentInbox: InboxMessage[] = parsed.inbox || [];
        let updated = false;
        CREATOR_MESSAGES.forEach((msg) => {
          if (!currentInbox.find((m) => m.id === msg.id)) {
            currentInbox.push(msg);
            updated = true;
          }
        });
        if (updated) {
          parsed.inbox = currentInbox;
          writeAutoSaveSync(parsed);
        }
        setInboxMessages([...currentInbox].sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setInboxMessages([...CREATOR_MESSAGES]);
      }
    } catch (e) {
      console.error('Error loading inbox:', e);
    }
  }, []);

  const isSignedInAccount = account.status === 'ACCOUNT';
  const isAnonCloudGuest = account.status === 'ANON_GUEST';
  const isGuest = !isSignedInAccount;
  const isCreator = isCreatorAccount(account.email);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (authMode === 'UPGRADE') {
      await sizzlbrickAccount.signUpOrUpgradeWithEmail({
        email,
        password,
        username: signupUsername || account.username,
        displayName: signupDisplayName || account.displayName,
      });
    } else {
      await sizzlbrickAccount.signInWithEmail(email, password);
    }
    setPassword('');
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (isGuest) {
      sizzlbrickAccount.updateGuestIdentity({
        username: editUsername,
        displayName: editDisplayName,
        photoURL: editPhotoURL,
        bio: editBio,
      });
      if (!sizzlbrickAccount.getSnapshot().error) {
        setIsEditing(false);
      }
      return;
    }

    const ok = await sizzlbrickAccount.updateAccountProfile({
      username: editUsername,
      displayName: editDisplayName,
      photoURL: editPhotoURL,
      bio: editBio,
    });
    if (ok) setIsEditing(false);
  };

  const handleCloudSave = async () => {
    setCloudSaving(true);
    setLocalError(null);
    try {
      const ok = await sizzlbrickAccount.uploadGameSaveToCloud();
      if (ok) {
        setModalConfig({
          isOpen: true,
          title: 'Cloud Save Synced',
          message:
            'Your Auto Save and all 5 Save Slots have been securely backed up to your SizzlBrick Account.',
          type: 'alert',
        });
      }
    } catch (err: any) {
      setLocalError(err?.message || 'Failed to save game to cloud.');
    }
    setCloudSaving(false);
  };

  const handleCloudLoadClick = () => {
    setModalConfig({
      isOpen: true,
      title: 'Load Cloud Save',
      message:
        'Load your SizzlBrick Account cloud save? This replaces your local Auto Save and 5 Save Slots with your cloud backup.',
      type: 'confirm',
      onConfirm: async () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        setCloudLoading(true);
        setLocalError(null);
        try {
          const ok = await sizzlbrickAccount.downloadGameSaveFromCloud();
          if (ok) {
            setModalConfig({
              isOpen: true,
              title: 'Cloud Load Complete',
              message: 'Your SizzlBrick cloud progress is restored. Reloading game now.',
              type: 'alert',
              onConfirm: () => window.location.reload(),
            });
          }
        } catch (err: any) {
          setLocalError(err?.message || 'Failed to load cloud save.');
        }
        setCloudLoading(false);
      },
    });
  };

  const handleSyncBand = async () => {
    if (!account.uid || !db) return;
    setSyncingBand(true);
    setLocalError(null);
    setSyncSuccess(false);
    try {
      const savedData = localStorage.getItem(AUTO_SAVE_KEY);
      if (!savedData) throw new Error('Start a band first before uploading to Community Hub.');
      const parsedData = JSON.parse(savedData);
      if (!parsedData.bandName) throw new Error('Band name is missing.');

      const bandDataToSave = {
        members: parsedData.members || [],
        uniforms: parsedData.uniforms || [],
        identity: parsedData.identity || {},
      };

      await setDoc(doc(db, 'community_bands', account.uid), {
        uid: account.uid,
        username: account.username,
        photoURL: account.photoURL,
        bandName: parsedData.bandName,
        directorName: parsedData.director?.name || account.displayName || 'Director',
        style: parsedData.style || 'Show-Style',
        reputation: parsedData.reputation || 0,
        fans: parsedData.fans || 0,
        bandData: JSON.stringify(bandDataToSave),
        updatedAt: Date.now(),
      });
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3500);
    } catch (err: any) {
      setLocalError(err?.message || 'Failed to upload band.');
    }
    setSyncingBand(false);
  };

  const generateShareCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleExportSave = async () => {
    if (!account.uid || !db) return;
    setIsExporting(true);
    setLocalError(null);
    setExportCode(null);
    try {
      const allSaves: Record<string, string | null> = {
        [AUTO_SAVE_KEY]: readRawLocalStorageCompacted(AUTO_SAVE_KEY),
      };
      for (let i = 1; i <= MAX_MANUAL_SLOTS; i++) {
        allSaves[`${SAVE_SLOT_PREFIX}${i}`] = readRawLocalStorageCompacted(`${SAVE_SLOT_PREFIX}${i}`);
      }
      if (!Object.values(allSaves).some((v) => v !== null)) {
        throw new Error('No local save data found to export.');
      }
      const serialized = JSON.stringify(allSaves);
      if (serialized.length > 900000) {
        throw new Error('Save bundle exceeds 900 KB limit.');
      }
      const code = generateShareCode();
      await setDoc(doc(db, 'shared_saves', code), {
        code,
        saveData: serialized,
        createdAt: Date.now(),
      });
      setExportCode(code);
    } catch (err: any) {
      setLocalError(err?.message || 'Failed to generate share code.');
    }
    setIsExporting(false);
  };

  const handleImportSaveClick = () => {
    if (!importCode.trim() || importCode.trim().length < 6) {
      setLocalError('Enter a valid 6-character share code.');
      return;
    }
    setModalConfig({
      isOpen: true,
      title: 'Import Share Save',
      message: 'This will overwrite your current local Auto Save and 5 Save Slots. Continue?',
      type: 'confirm',
      onConfirm: async () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        setIsImporting(true);
        setLocalError(null);
        try {
          const code = importCode.trim().toUpperCase();
          const snap = await getDoc(doc(db, 'shared_saves', code));
          if (!snap.exists() || !snap.data()?.saveData) {
            throw new Error('Invalid or expired share code.');
          }
          await applyCloudSaveBundleToLocal(snap.data().saveData);
          setImportCode('');
          setModalConfig({
            isOpen: true,
            title: 'Import Complete',
            message: 'Shared save imported successfully. Reloading game now.',
            type: 'alert',
            onConfirm: () => window.location.reload(),
          });
        } catch (err: any) {
          setLocalError(err?.message || 'Failed to import save.');
        }
        setIsImporting(false);
      },
    });
  };

  const handleClaimGift = (messageId: string) => {
    try {
      const savedData = localStorage.getItem(AUTO_SAVE_KEY);
      if (!savedData) {
        setModalConfig({
          isOpen: true,
          title: 'Start a Band First',
          message: 'Start Director or Career Mode first so studio funds/reputation gifts can be added to your save.',
          type: 'alert',
        });
        return;
      }
      const parsed = JSON.parse(savedData);
      const currentInbox: InboxMessage[] = parsed.inbox || [];
      const msgIndex = currentInbox.findIndex((m) => m.id === messageId);
      if (msgIndex !== -1 && currentInbox[msgIndex].gift && !currentInbox[msgIndex].claimed) {
        const gift = currentInbox[msgIndex].gift!;
        if (gift.type === 'FUNDS') parsed.funds = (parsed.funds || 0) + gift.amount;
        if (gift.type === 'REPUTATION') parsed.reputation = Math.min(100, (parsed.reputation || 0) + gift.amount);
        if (gift.type === 'FANS') parsed.fans = (parsed.fans || 0) + gift.amount;
        currentInbox[msgIndex].claimed = true;
        currentInbox[msgIndex].read = true;
        parsed.inbox = currentInbox;
        writeAutoSaveSync(parsed);
        setInboxMessages([...currentInbox].sort((a, b) => b.timestamp - a.timestamp));
        setModalConfig({
          isOpen: true,
          title: 'Gift Claimed',
          message: `Received ${gift.amount.toLocaleString()} ${gift.type}!`,
          type: 'alert',
        });
      }
    } catch (e) {
      console.error('Error claiming gift:', e);
    }
  };

  const handleMarkRead = (messageId: string) => {
    try {
      const savedData = localStorage.getItem(AUTO_SAVE_KEY);
      if (!savedData) return;
      const parsed = JSON.parse(savedData);
      const currentInbox: InboxMessage[] = parsed.inbox || [];
      const idx = currentInbox.findIndex((m) => m.id === messageId);
      if (idx !== -1 && !currentInbox[idx].read) {
        currentInbox[idx].read = true;
        parsed.inbox = currentInbox;
        writeAutoSaveSync(parsed);
        setInboxMessages([...currentInbox].sort((a, b) => b.timestamp - a.timestamp));
      }
    } catch {
      // ignore
    }
  };

  const handleConflictChoice = async (choice: 'KEEP_GUEST_AND_UPLOAD' | 'LOAD_CLOUD' | 'KEEP_SEPARATE') => {
    const res = await sizzlbrickAccount.resolveConflict(choice);
    if (res === 'RELOAD') {
      window.location.reload();
    }
  };

  const combinedError = localError || account.error;

  return (
    <div className="fixed inset-0 bg-black/85 z-[90] flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
      <div className="bg-slate-950 border-2 border-slate-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative text-white">
        {/* Studio Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90 sticky top-0 z-10">
          <div>
            <div className="text-xs font-mono text-amber-400 font-bold tracking-wider">
              {SIZZLEBRICK_STUDIO_NAME}
            </div>
            <h2 className="text-xl font-black tracking-tight text-white">
              SizzlBrick Account &amp; Cloud Passport
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-bold text-lg cursor-pointer"
            aria-label="Close account modal"
          >
            &times;
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 px-6 pt-3 border-b border-slate-800 bg-slate-900/40">
          {[
            { id: 'ACCOUNT' as const, label: 'Account & Identity' },
            { id: 'SAVES' as const, label: 'Cloud & Share Saves' },
            {
              id: 'INBOX' as const,
              label: `Studio Inbox${inboxMessages.some((m) => !m.read) ? ` (${inboxMessages.filter((m) => !m.read).length})` : ''}`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setIsEditing(false);
              }}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5">
          {/* Conflict Resolution Banner when upgrading guest into existing account */}
          {account.pendingConflict && (
            <div className="bg-amber-950/50 border-2 border-amber-400 rounded-xl p-4 space-y-3">
              <div className="font-bold text-amber-300 text-sm">
                We found BOTH local Guest progress and an existing Cloud Save on this account
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                Cloud Backup: <strong>{account.pendingConflict.cloudSummary}</strong> (
                {account.pendingConflict.cloudUpdatedAt
                  ? new Date(account.pendingConflict.cloudUpdatedAt).toLocaleString()
                  : 'Saved earlier'}
                ). Choose which save to keep without losing anything by accident:
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => handleConflictChoice('KEEP_GUEST_AND_UPLOAD')}
                  variant="primary"
                  className="text-xs flex-1"
                  disabled={account.loading}
                >
                  Keep Guest Progress &amp; Sync Up
                </Button>
                <Button
                  onClick={() => handleConflictChoice('LOAD_CLOUD')}
                  variant="secondary"
                  className="text-xs flex-1"
                  disabled={account.loading}
                >
                  Load Existing Cloud Save
                </Button>
                <Button
                  onClick={() => handleConflictChoice('KEEP_SEPARATE')}
                  variant="secondary"
                  className="text-xs"
                  disabled={account.loading}
                >
                  Decide Later
                </Button>
              </div>
            </div>
          )}

          {combinedError && (
            <div className="bg-red-950/60 border border-red-500 text-red-200 text-xs rounded-lg p-3">
              {combinedError}
            </div>
          )}
          {account.infoMessage && (
            <div className="bg-emerald-950/60 border border-emerald-500 text-emerald-200 text-xs rounded-lg p-3">
              {account.infoMessage}
            </div>
          )}

          {/* TAB 1: ACCOUNT & IDENTITY */}
          {activeTab === 'ACCOUNT' && (
            <div className="space-y-6">
              {/* Current Active Passport Card (works for both Guest & Full Account) */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                {!isEditing ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <SizzlBrickAvatar
                        photoURL={account.photoURL}
                        displayName={account.displayName}
                        sizeClass="w-16 h-16"
                        borderClass={isCreator ? 'border-2 border-amber-400' : 'border-2 border-cyan-400'}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-black text-white truncate">{account.displayName}</h3>
                          {isCreator && <span title="Studio Creator">👑</span>}
                        </div>
                        <div className="text-xs font-mono text-slate-300 mt-0.5">
                          @{account.username} ·{' '}
                          <span className={isGuest ? 'text-amber-300 font-bold' : 'text-emerald-400 font-bold'}>
                            {isSignedInAccount
                              ? 'Verified SizzlBrick Account'
                              : isAnonCloudGuest
                              ? 'Cloud Guest Session'
                              : 'Guest Mode (Local)'}
                          </span>
                        </div>
                        {account.email && (
                          <div className="text-xs text-slate-400 mt-0.5 truncate">{account.email}</div>
                        )}
                        {account.bio && (
                          <p className="text-xs text-slate-300 italic mt-2">"{account.bio}"</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        onClick={() => {
                          setEditUsername(account.username);
                          setEditDisplayName(account.displayName);
                          setEditPhotoURL(account.photoURL);
                          setEditBio(account.bio);
                          setIsEditing(true);
                        }}
                        variant="secondary"
                        className="text-xs"
                      >
                        Edit Identity
                      </Button>
                      {!isGuest || isAnonCloudGuest ? (
                        <Button
                          onClick={() => sizzlbrickAccount.signOutAccount()}
                          variant="danger"
                          className="text-xs"
                          disabled={account.loading}
                        >
                          Sign Out
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveIdentity} className="space-y-4">
                    <div className="flex items-center gap-4">
                      <SizzlBrickAvatar
                        photoURL={editPhotoURL}
                        displayName={editDisplayName}
                        sizeClass="w-16 h-16"
                      />
                      <div className="text-xs text-slate-300">
                        <div className="font-bold text-white text-sm">Customize Your Studio Identity</div>
                        <div>Your display name, @username, and avatar follow you across all SizzlBrick games.</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Display Name</label>
                        <input
                          type="text"
                          value={editDisplayName}
                          onChange={(e) => setEditDisplayName(e.target.value)}
                          maxLength={40}
                          required
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                          placeholder="Coach Vance"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Unique @username</label>
                        <input
                          type="text"
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          maxLength={24}
                          required
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                          placeholder="coach_vance"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Choose SizzlBrick Avatar</label>
                      <div className="flex flex-wrap gap-2">
                        {SIZZLEBRICK_AVATARS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setEditPhotoURL(preset.id)}
                            className={`p-1 rounded-xl border transition-transform cursor-pointer ${
                              editPhotoURL === preset.id
                                ? 'border-amber-400 bg-slate-800 scale-105'
                                : 'border-slate-700 hover:border-slate-500'
                            }`}
                            title={preset.label}
                          >
                            <SizzlBrickAvatar photoURL={preset.id} displayName={preset.label} sizeClass="w-10 h-10" borderClass="" />
                          </button>
                        ))}
                        {isCreator && (
                          <button
                            type="button"
                            onClick={() => setEditPhotoURL(CREATOR_AVATAR_ID)}
                            className={`p-1 rounded-xl border cursor-pointer ${
                              editPhotoURL === CREATOR_AVATAR_ID ? 'border-yellow-400 bg-amber-950/60' : 'border-yellow-700'
                            }`}
                            title="Creator Crown"
                          >
                            <SizzlBrickAvatar photoURL={CREATOR_AVATAR_ID} displayName="Creator" sizeClass="w-10 h-10" borderClass="" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Or Custom Image URL (optional)</label>
                      <input
                        type="text"
                        value={editPhotoURL.startsWith('sb:') ? '' : editPhotoURL}
                        onChange={(e) => setEditPhotoURL(e.target.value || SIZZLEBRICK_AVATARS[0].id)}
                        maxLength={1000}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                        placeholder="https://example.com/avatar.png"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Bio</label>
                      <textarea
                        value={editBio}
                        onChange={(e) => setEditBio(e.target.value)}
                        maxLength={280}
                        rows={2}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white resize-none"
                        placeholder="Band style, favorite cadence, or studio motto..."
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button type="button" onClick={() => setIsEditing(false)} variant="secondary" className="text-xs">
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" className="text-xs" disabled={account.loading}>
                        {account.loading ? 'Saving...' : 'Save Identity'}
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              {/* Cross-Game Studio Trophies & League Honors */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300">SizzlBrick Studio Trophy Case</span>
                  <div className="text-xs font-mono text-slate-300 tabular-nums">
                    <span>{account.trophyCount || 0} Trophies</span>
                    <span className="text-slate-600 mx-1.5">&middot;</span>
                    <span>{account.championships || 0} Championships</span>
                  </div>
                </div>
                {account.leagueHonors && account.leagueHonors.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {account.leagueHonors.map((honor) => (
                      <div
                        key={honor}
                        className="bg-amber-950/50 border border-amber-500/40 text-amber-200 rounded-lg px-2.5 py-1 text-xs font-semibold"
                      >
                        🏆 {honor}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Win Online League seasons or Championship Bowls to add permanent studio trophies to your SizzlBrick passport.
                  </p>
                )}
              </div>

              {/* Cross-Game SizzlBrick Passport Summary */}
              {isSignedInAccount && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-300">Linked SizzlBrick Studios Games</span>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {account.gamesPlayed.length} {account.gamesPlayed.length === 1 ? 'title' : 'titles'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-300">
                    {account.gamesPlayed.map((gid) => (
                      <div key={gid} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5">
                        <span className="font-bold text-white">
                          {gid === SIZZLEBRICK_GAME_ID ? "March Madness '26" : gid}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">
                    Any future SizzlBrick Studios game using this account shares your @{account.username} handle,
                    display name, avatar, studio trophies, and isolated per-game cloud saves automatically.
                  </p>
                </div>
              )}

              {/* Guest Upgrade / Login Section */}
              {isGuest && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="font-bold text-white text-sm">
                        {authMode === 'UPGRADE'
                          ? 'Upgrade Guest to SizzlBrick Account'
                          : 'Sign In to Existing SizzlBrick Account'}
                      </h4>
                      <p className="text-xs text-slate-400">
                        Your current guest band, roster, unlocks, and save slots transfer automatically with zero loss.
                      </p>
                    </div>
                    <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('UPGRADE');
                          sizzlbrickAccount.clearMessages();
                        }}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                          authMode === 'UPGRADE' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Create / Upgrade
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('SIGNIN');
                          sizzlbrickAccount.clearMessages();
                        }}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                          authMode === 'SIGNIN' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Sign In
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => sizzlbrickAccount.signInOrUpgradeWithGoogle()}
                    disabled={account.loading}
                    className="w-full bg-white text-slate-950 font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-200 transition-colors cursor-pointer text-sm"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {authMode === 'UPGRADE' ? 'Upgrade Guest with Google' : 'Sign In with Google'}
                  </button>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <div className="h-px bg-slate-800 flex-1" />
                    <span>OR USE EMAIL</span>
                    <div className="h-px bg-slate-800 flex-1" />
                  </div>

                  <form onSubmit={handleAuthSubmit} className="space-y-3">
                    {authMode === 'UPGRADE' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={signupUsername}
                          onChange={(e) => setSignupUsername(e.target.value)}
                          placeholder={`@username (e.g. ${account.username})`}
                          maxLength={24}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                        />
                        <input
                          type="text"
                          value={signupDisplayName}
                          onChange={(e) => setSignupDisplayName(e.target.value)}
                          placeholder={`Display Name (${account.displayName})`}
                          maxLength={40}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                        />
                      </div>
                    )}
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 characters)"
                      required
                      minLength={6}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <Button type="submit" variant="primary" disabled={account.loading} className="text-xs flex-1">
                        {account.loading
                          ? 'Working...'
                          : authMode === 'UPGRADE'
                          ? 'Create & Upgrade Account'
                          : 'Sign In'}
                      </Button>
                      {authMode === 'SIGNIN' && (
                        <button
                          type="button"
                          onClick={() => sizzlbrickAccount.requestPasswordReset(email)}
                          className="text-xs text-cyan-400 hover:text-cyan-300 underline cursor-pointer px-2"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                  </form>

                  {account.status === 'GUEST' && (
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                      <span>Want cloud saves without email yet?</span>
                      <button
                        type="button"
                        onClick={() => sizzlbrickAccount.startAnonymousCloudGuest()}
                        className="text-amber-300 hover:text-amber-200 font-bold cursor-pointer"
                      >
                        Start Cloud Guest Session
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CLOUD & SHARE SAVES */}
          {activeTab === 'SAVES' && (
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">SizzlBrick Cloud Sync</h4>
                  <span className="text-xs font-mono text-slate-400">
                    {account.lastSyncedAt
                      ? `Last synced ${new Date(account.lastSyncedAt).toLocaleString()}`
                      : account.cloudSaveExists
                      ? 'Cloud backup available'
                      : 'Not synced yet'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Back up your Auto Save and all 5 save slots under your SizzlBrick Account so you can pick up
                  on any device.
                </p>
                {!account.uid && (
                  <p className="text-xs text-amber-300 font-bold">
                    Upgrade or sign in on the Account tab to enable cloud sync (local guest saves remain active automatically).
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Button
                    onClick={handleCloudSave}
                    variant="primary"
                    disabled={!account.uid || cloudSaving}
                    className="text-xs"
                  >
                    {cloudSaving ? 'Uploading...' : 'Save All Slots to Cloud'}
                  </Button>
                  <Button
                    onClick={handleCloudLoadClick}
                    variant="secondary"
                    disabled={!account.uid || cloudLoading}
                    className="text-xs"
                  >
                    {cloudLoading ? 'Loading...' : 'Load Cloud Save'}
                  </Button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h4 className="font-bold text-sm text-white">Community Hub Band Upload</h4>
                <p className="text-xs text-slate-400">
                  Publish your active band with your @{account.username} handle so other directors can battle your band.
                </p>
                <Button
                  onClick={handleSyncBand}
                  variant="primary"
                  disabled={!account.uid || syncingBand}
                  className="text-xs w-full"
                >
                  {syncingBand ? 'Uploading Band...' : 'Upload Active Band to Community Hub'}
                </Button>
                {syncSuccess && (
                  <div className="text-xs text-emerald-400 font-bold">Band uploaded to Community Hub!</div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h4 className="font-bold text-sm text-white">Share Save Code</h4>
                <p className="text-xs text-slate-400">
                  Generate a 6-character transfer code or import another player&apos;s shared save.
                </p>
                <Button
                  onClick={handleExportSave}
                  variant="secondary"
                  disabled={!account.uid || isExporting}
                  className="text-xs w-full"
                >
                  {isExporting ? 'Generating Code...' : 'Generate 6-Char Share Code'}
                </Button>
                {exportCode && (
                  <div className="bg-slate-950 border border-cyan-500 rounded-lg p-3 text-center">
                    <div className="text-xs text-slate-400">Share Code</div>
                    <div className="text-2xl font-mono font-black text-cyan-300 tracking-widest mt-1">
                      {exportCode}
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter 6-char code"
                    value={importCode}
                    onChange={(e) => setImportCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono uppercase text-center text-white"
                  />
                  <Button
                    onClick={handleImportSaveClick}
                    variant="primary"
                    disabled={isImporting || importCode.length < 6}
                    className="text-xs"
                  >
                    {isImporting ? 'Importing...' : 'Import'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STUDIO INBOX */}
          {activeTab === 'INBOX' && (
            <div className="space-y-3">
              {inboxMessages.length === 0 ? (
                <div className="text-center text-slate-500 py-8 text-sm">No messages yet.</div>
              ) : (
                inboxMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`bg-slate-900 p-4 rounded-xl border ${
                      msg.read ? 'border-slate-800' : 'border-cyan-500/70'
                    } space-y-2`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className={`font-bold text-sm ${msg.read ? 'text-slate-300' : 'text-white'}`}>
                          {msg.subject}
                        </h4>
                        <div className="text-xs text-slate-400">
                          From: {msg.sender} · {new Date(msg.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-slate-300">{msg.body}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      {msg.gift ? (
                        <Button
                          onClick={() => handleClaimGift(msg.id)}
                          variant={msg.claimed ? 'secondary' : 'primary'}
                          disabled={msg.claimed}
                          className="text-xs"
                        >
                          {msg.claimed ? 'Claimed' : `Claim ${msg.gift.amount.toLocaleString()} ${msg.gift.type}`}
                        </Button>
                      ) : (
                        <div />
                      )}
                      {!msg.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(msg.id)}
                          className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {modalConfig.isOpen && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-slate-600 rounded-xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-lg font-bold text-white">{modalConfig.title}</h3>
            <p className="text-slate-300 text-sm">{modalConfig.message}</p>
            <div className="flex justify-end gap-2">
              {modalConfig.type === 'confirm' && (
                <Button
                  onClick={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
                  variant="secondary"
                  className="text-xs"
                >
                  Cancel
                </Button>
              )}
              <Button
                onClick={() => {
                  if (modalConfig.onConfirm) {
                    modalConfig.onConfirm();
                  } else {
                    setModalConfig((prev) => ({ ...prev, isOpen: false }));
                  }
                }}
                variant="primary"
                className="text-xs"
              >
                OK
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
