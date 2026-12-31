import React, { useEffect, useState } from 'react';
import { BandIdentity } from '../types';
import {
  SchoolCodeRecord,
  SizzlBrickSchoolCard,
  formatSourceGameLabel,
  normalizeSchoolCode,
  schoolLockerService,
} from '../services/sizzlbrickSchoolLocker';
import { sizzlbrickAccount } from '../services/sizzlbrickAccount';
import { Button } from './Button';

export type ImportedSchoolPayload = {
  schoolName: string;
  schoolType: 'College' | 'High School';
  mascot: string;
  location: string;
  foundingYear: number;
  primaryColor: string;
  secondaryColor: string;
  logoText: string;
  bandName: string;
  schoolStyle: string;
  bannerQuote: string;
  sourceGame: string;
};

interface SchoolImportModalProps {
  onClose: () => void;
  onImport: (school: ImportedSchoolPayload) => void;
  currentIdentity?: Partial<BandIdentity>;
  currentBandName?: string;
  initialTab?: 'MY_SCHOOLS' | 'CODE' | 'COMMUNITY' | 'EXPORT';
}

export const SchoolImportModal: React.FC<SchoolImportModalProps> = ({
  onClose,
  onImport,
  currentIdentity,
  currentBandName,
  initialTab = 'MY_SCHOOLS',
}) => {
  const [tab, setTab] = useState<'MY_SCHOOLS' | 'CODE' | 'COMMUNITY' | 'EXPORT'>(initialTab);
  const [mySchools, setMySchools] = useState<SizzlBrickSchoolCard[]>([]);
  const [publicSchools, setPublicSchools] = useState<SizzlBrickSchoolCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeResult, setCodeResult] = useState<SchoolCodeRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [exportPublic, setExportPublic] = useState(true);
  const [exportWithCode, setExportWithCode] = useState(true);
  const [exportedCard, setExportedCard] = useState<SizzlBrickSchoolCard | null>(null);

  const account = sizzlbrickAccount.getSnapshot();
  const isSignedIn = account.status === 'ACCOUNT' || account.status === 'ANON_GUEST';

  const loadLists = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [mine, pub] = await Promise.all([
        isSignedIn ? schoolLockerService.listMySchools() : Promise.resolve([]),
        schoolLockerService.listPublicSchools(),
      ]);
      setMySchools(mine);
      setPublicSchools(pub);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Unable to load SizzlBrick School Locker right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleImportCard = (card: SizzlBrickSchoolCard | SchoolCodeRecord) => {
    onImport({
      schoolName: card.schoolName,
      schoolType: card.schoolType,
      mascot: card.mascot,
      location: card.location || 'Campus',
      foundingYear: card.foundingYear || 1892,
      primaryColor: card.primaryColor,
      secondaryColor: card.secondaryColor,
      logoText: card.logoText || '',
      bandName: card.bandName || `${card.schoolName} Marching ${card.mascot}`,
      schoolStyle: card.schoolStyle || 'Show-Style',
      bannerQuote: card.bannerQuote || '',
      sourceGame: card.sourceGame || 'the-yard-26',
    });
    onClose();
  };

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCodeResult(null);
    const clean = normalizeSchoolCode(codeInput);
    if (clean.length !== 6) {
      setErrorMsg('Enter a 6-character school import code.');
      return;
    }
    setLoading(true);
    try {
      const found = await schoolLockerService.lookupSchoolByCode(clean);
      if (!found) {
        setErrorMsg(`No school found for code "${clean}".`);
      } else {
        setCodeResult(found);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCurrent = async () => {
    if (!currentIdentity?.schoolName) {
      setErrorMsg('No active school details to save yet.');
      return;
    }
    setErrorMsg(null);
    setNotice(null);
    setLoading(true);
    try {
      const saved = await schoolLockerService.saveSchoolToLocker({
        identity: currentIdentity,
        bandName: currentBandName,
        isPublic: exportPublic,
        generateCode: exportWithCode,
      });
      setExportedCard(saved);
      setNotice(
        saved.shareCode
          ? `Saved to your SizzlBrick Passport! Share code: ${saved.shareCode}`
          : 'Saved to your SizzlBrick Passport — ready to import in The Yard 26!'
      );
      await loadLists();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save school.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = async (school: SizzlBrickSchoolCard) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const code = await schoolLockerService.ensureShareCodeForSchool(school);
      setNotice(`Share code for ${school.schoolName}: ${code}`);
      await loadLists();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not generate code.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (schoolId: string) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await schoolLockerService.deleteSchool(schoolId);
      setNotice('School removed from locker.');
      await loadLists();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not delete school.');
    } finally {
      setLoading(false);
    }
  };

  const renderSchoolRow = (
    card: SizzlBrickSchoolCard | SchoolCodeRecord,
    key: string,
    actions: React.ReactNode
  ) => (
    <div
      key={key}
      className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-12 h-12 rounded-lg border-2 flex items-center justify-center font-black text-sm shrink-0 shadow"
          style={{
            backgroundColor: card.primaryColor,
            borderColor: card.secondaryColor,
            color: card.secondaryColor,
          }}
        >
          {(card.logoText || card.schoolName.slice(0, 2)).toUpperCase().slice(0, 3)}
        </div>
        <div className="min-w-0">
          <div className="font-black text-white text-sm truncate">{card.schoolName}</div>
          <div className="text-[11px] text-slate-300 truncate">
            {card.mascot} · {card.schoolType} · {card.location || 'Campus'}
          </div>
          <div className="text-[10px] font-mono text-cyan-300 truncate">
            From {formatSourceGameLabel(card.sourceGame)} · @{card.ownerUsername}
            {'shareCode' in card && card.shareCode ? ` · Code ${card.shareCode}` : ''}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-950 border-2 border-cyan-500/70 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-wide">
              SizzlBrick School Locker
            </h2>
            <p className="text-[11px] text-slate-400">
              Import your school from The Yard 26 or share schools across the SizzlBrick series.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl font-bold px-2 cursor-pointer"
            aria-label="Close school locker"
          >
            ✕
          </button>
        </div>

        <div className="flex border-b border-slate-800 bg-slate-900/60 overflow-x-auto">
          {[
            { id: 'MY_SCHOOLS', label: 'My Schools' },
            { id: 'CODE', label: 'Import Code' },
            { id: 'COMMUNITY', label: 'Series Directory' },
            ...(currentIdentity?.schoolName ? [{ id: 'EXPORT', label: 'Save My School' }] : []),
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as typeof tab);
                setErrorMsg(null);
                setNotice(null);
              }}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="bg-red-950/70 border border-red-500 text-red-200 text-xs rounded-lg p-3">
              {errorMsg}
            </div>
          )}
          {notice && (
            <div className="bg-emerald-950/70 border border-emerald-500 text-emerald-200 text-xs rounded-lg p-3">
              {notice}
            </div>
          )}

          {tab === 'MY_SCHOOLS' && (
            <div className="space-y-3">
              {!isSignedIn ? (
                <div className="bg-slate-900 border border-amber-500/40 rounded-xl p-4 text-xs text-slate-200 space-y-2">
                  <div className="font-bold text-amber-300">Playing as Local Guest</div>
                  <p>
                    Sign in with your SizzlBrick Account to see schools saved from The Yard 26 automatically, or use the{' '}
                    <strong>Import Code</strong> tab to pull in any school right now.
                  </p>
                </div>
              ) : loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading your school locker...</div>
              ) : mySchools.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-center space-y-2">
                  <div className="text-sm font-bold text-white">No saved schools yet</div>
                  <p className="text-xs text-slate-400">
                    Publish a school from The Yard 26 or save your current school in the Save My School tab.
                  </p>
                </div>
              ) : (
                mySchools.map((s) =>
                  renderSchoolRow(
                    s,
                    s.schoolId,
                    <>
                      <Button onClick={() => handleImportCard(s)} variant="primary" className="text-xs !py-1.5 !px-3 whitespace-nowrap">
                        Import
                      </Button>
                      {!s.shareCode && (
                        <Button
                          onClick={() => handleGenerateCode(s)}
                          variant="secondary"
                          className="text-xs !py-1.5 !px-2.5 whitespace-nowrap"
                          disabled={loading}
                        >
                          Get Code
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(s.schoolId)}
                        className="text-[11px] text-red-400 hover:text-red-300 px-1.5 cursor-pointer"
                        disabled={loading}
                      >
                        Delete
                      </button>
                    </>
                  )
                )
              )}
            </div>
          )}

          {tab === 'CODE' && (
            <div className="space-y-4">
              <form onSubmit={handleLookupCode} className="flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(normalizeSchoolCode(e.target.value))}
                  maxLength={6}
                  placeholder="6-CHAR CODE (e.g. YARD26)"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono tracking-widest uppercase"
                />
                <Button type="submit" variant="primary" className="text-xs whitespace-nowrap" disabled={loading}>
                  {loading ? 'Checking...' : 'Find School'}
                </Button>
              </form>
              {codeResult &&
                renderSchoolRow(
                  codeResult,
                  codeResult.code,
                  <Button onClick={() => handleImportCard(codeResult)} variant="primary" className="text-xs !py-1.5 !px-3 whitespace-nowrap">
                    Import School
                  </Button>
                )}
              <p className="text-xs text-slate-400">
                Works for both signed-in SizzlBrick players and local Guests. Paste any 6-character code generated in The Yard 26 or March Madness '26.
              </p>
            </div>
          )}

          {tab === 'COMMUNITY' && (
            <div className="space-y-3">
              {loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading public schools...</div>
              ) : publicSchools.length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">
                  No public schools shared yet. Be the first to publish yours!
                </div>
              ) : (
                publicSchools.map((s) =>
                  renderSchoolRow(
                    s,
                    s.schoolId,
                    <Button onClick={() => handleImportCard(s)} variant="primary" className="text-xs !py-1.5 !px-3 whitespace-nowrap">
                      Import
                    </Button>
                  )
                )
              )}
            </div>
          )}

          {tab === 'EXPORT' && currentIdentity?.schoolName && (
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-lg border-2 flex items-center justify-center font-black text-base shrink-0"
                  style={{
                    backgroundColor: currentIdentity.primaryColor || '#b91c1c',
                    borderColor: currentIdentity.secondaryColor || '#fbbf24',
                    color: currentIdentity.secondaryColor || '#fbbf24',
                  }}
                >
                  {(currentIdentity.schoolLogoText || currentIdentity.schoolName.slice(0, 2)).toUpperCase().slice(0, 3)}
                </div>
                <div className="min-w-0">
                  <div className="font-black text-white text-sm truncate">{currentIdentity.schoolName}</div>
                  <div className="text-xs text-slate-300 truncate">
                    {currentIdentity.mascot || 'Marchers'} · {currentIdentity.schoolType || 'College'} ·{' '}
                    {currentIdentity.schoolLocation || currentIdentity.location || 'Campus'}
                  </div>
                  <div className="text-xs text-amber-300 truncate">
                    Band: {currentBandName || currentIdentity.bandName || `${currentIdentity.schoolName} Band`}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exportPublic}
                    onChange={(e) => setExportPublic(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>List this school in the Series Directory for other players</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exportWithCode}
                    onChange={(e) => setExportWithCode(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>Generate a 6-character share code for easy import</span>
                </label>
              </div>

              {!isSignedIn && (
                <div className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded-lg p-3">
                  Sign in with your SizzlBrick Account first so your school stays synced across games.
                </div>
              )}

              <Button
                onClick={handleExportCurrent}
                variant="primary"
                className="w-full text-xs"
                disabled={loading || !isSignedIn}
              >
                {loading ? 'Saving...' : 'Save School to SizzlBrick Locker'}
              </Button>

              {exportedCard?.shareCode && (
                <div className="bg-slate-900 border border-emerald-500/50 rounded-xl p-3 text-center">
                  <div className="text-[10px] uppercase tracking-widest text-slate-400">Import Code</div>
                  <div className="text-2xl font-black font-mono text-emerald-300 tracking-[0.25em] mt-1">
                    {exportedCard.shareCode}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
