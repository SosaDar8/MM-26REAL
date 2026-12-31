import React, { useMemo, useState } from 'react';
import { GameState, InstrumentType, Uniform } from '../types';
import { DEFAULT_APPEARANCE } from '../constants';
import {
  OnlineLeague,
  OnlineLeagueMatchup,
  OnlineLeagueTeam,
} from '../services/onlineLeagueEngine';
import {
  CROWD_REACTIONS,
  CrowdReactionEmote,
  LeagueChatMessage,
  LeagueReaction,
  LeagueRecruit,
  LeagueRecruitBid,
  LeagueVote,
  PRESET_CHAT_LINES,
  RECRUIT_PITCH_PRESETS,
  ReportReason,
  SEASON_REWARDS_CATALOG,
  SizzlBrickBlockEdge,
  canUserVoteForChoice,
  computeVoteTally,
  filterBlockedItems,
  getEligibleSeasonRewards,
  onlineLeagueSocialService,
  rankRecruitBids,
} from '../services/onlineLeagueSocial';
import { BandMemberVisual } from './BandMemberVisual';
import { Button } from './Button';
import { SizzlBrickAvatar } from './SizzlBrickAvatar';

interface BandProfileModalProps {
  team: OnlineLeagueTeam;
  matchups: OnlineLeagueMatchup[];
  allTeams: OnlineLeagueTeam[];
  isMe: boolean;
  onClose: () => void;
  onDeclareRival?: (teamId: string) => void;
  onBlock?: (uid: string, username: string) => void;
  onReport?: (uid: string, username: string) => void;
}

export const BandProfileModal: React.FC<BandProfileModalProps> = ({
  team,
  matchups,
  allTeams,
  isMe,
  onClose,
  onDeclareRival,
  onBlock,
  onReport,
}) => {
  const history = useMemo(() => {
    return matchups
      .filter((m) => m.status === 'FINAL' && (m.homeTeamId === team.teamId || m.awayTeamId === team.teamId))
      .sort((a, b) => b.week - a.week);
  }, [matchups, team.teamId]);

  const wins = history.filter((m) => m.winnerTeamId === team.teamId).length;
  const losses = history.length - wins;
  const rivalTeam = team.rivalTeamId ? allTeams.find((t) => t.teamId === team.rivalTeamId) : null;

  const previewUniform: Uniform = {
    id: `prev_${team.teamId}`,
    name: team.bandName,
    jacketColor: team.primaryColor,
    pantsColor: team.secondaryColor,
    hatColor: team.primaryColor,
    plumeColor: team.secondaryColor,
    accentColor: team.secondaryColor,
    shoeColor: '#09090b',
    gloveColor: '#ffffff',
    hatStyle: 'shako',
    jacketStyle: 'hbcu_heritage',
    pantsStyle: 'double_stripe',
    hasEpaulettes: true,
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-950 border-2 rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col" style={{ borderColor: team.primaryColor }}>
        <div
          className="p-5 relative flex items-center gap-4 border-b border-slate-800"
          style={{ background: `linear-gradient(135deg, ${team.primaryColor}55, #020617)` }}
        >
          <div className="w-16 h-24 rounded-xl bg-slate-950/70 border border-white/15 flex items-end justify-center overflow-hidden shrink-0">
            <BandMemberVisual
              appearance={DEFAULT_APPEARANCE}
              instrument={InstrumentType.TRUMPET}
              uniform={previewUniform}
              scale={0.42}
              noBounce={true}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-white truncate">{team.bandName}</h2>
              {team.isCpu && (
                <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">CPU</span>
              )}
            </div>
            <div className="text-xs text-slate-200 truncate">
              {team.schoolName} · {team.mascot} · {team.style}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs font-mono text-amber-300">
              <SizzlBrickAvatar photoURL={team.photoURL} displayName={team.displayName} sizeClass="w-5 h-5" />
              <span>@{team.username}</span>
              <span className="text-slate-500">·</span>
              <span className="tabular-nums">{team.ovrSkill} OVR</span>
              <span className="text-slate-500">·</span>
              <span className="tabular-nums">{wins}-{losses}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white font-bold text-xl px-2 cursor-pointer self-start"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <div className="text-[10px] uppercase text-slate-400">Practice Prep</div>
              <div className="text-lg font-black text-emerald-300 tabular-nums">{team.prepPracticeScore}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <div className="text-[10px] uppercase text-slate-400">Recruiting</div>
              <div className="text-lg font-black text-cyan-300 tabular-nums">{team.prepRecruitScore}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <div className="text-[10px] uppercase text-slate-400">Show Design</div>
              <div className="text-lg font-black text-amber-300 tabular-nums">{team.prepShowScore}</div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-xs space-y-1">
            <div className="font-bold text-white">Current Show Package</div>
            <div className="text-slate-300">
              Theme: <span className="text-amber-300 font-semibold">{team.showTheme || 'Golden Dynasty'}</span> · Song:{' '}
              <span className="text-cyan-300 font-semibold">{team.showSongTitle || 'Stand Groove'}</span>
            </div>
            <div className="text-slate-400">
              Roster Size: <span className="tabular-nums text-white">{team.rosterSize}</span>
              {rivalTeam ? ` · Rival: ${rivalTeam.bandName}` : ''}
            </div>
          </div>

          {!isMe && (
            <div className="flex flex-wrap gap-2">
              {onDeclareRival && (
                <Button onClick={() => onDeclareRival(team.teamId)} variant="secondary" className="text-xs !py-1.5">
                  Mark as Rival
                </Button>
              )}
              {!team.isCpu && onBlock && (
                <Button onClick={() => onBlock(team.ownerUid, team.username)} variant="secondary" className="text-xs !py-1.5">
                  Block Player
                </Button>
              )}
              {!team.isCpu && onReport && (
                <Button onClick={() => onReport(team.ownerUid, team.username)} variant="danger" className="text-xs !py-1.5">
                  Report
                </Button>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Season Matchup History</h3>
            {history.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-lg p-3">
                No finalized matchups yet this season.
              </div>
            ) : (
              history.map((m) => {
                const isHome = m.homeTeamId === team.teamId;
                const won = m.winnerTeamId === team.teamId;
                const myScore = isHome ? m.homeScore : m.awayScore;
                const oppScore = isHome ? m.awayScore : m.homeScore;
                const oppName = isHome ? m.awayBandName : m.homeBandName;
                return (
                  <div
                    key={m.matchupId}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-mono text-slate-400 mr-2">
                        {m.isChampionship ? 'BOWL' : `WK ${m.week}`}
                      </span>
                      <span className={won ? 'font-black text-emerald-400 mr-2' : 'font-black text-rose-400 mr-2'}>
                        {won ? 'W' : 'L'}
                      </span>
                      <span className="text-white truncate">vs {oppName}</span>
                    </div>
                    <span className="font-mono text-amber-300 tabular-nums shrink-0 ml-2">
                      {myScore.toFixed(1)} - {oppScore.toFixed(1)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface SpectateVotePanelProps {
  league: OnlineLeague;
  matchups: OnlineLeagueMatchup[];
  reactions: LeagueReaction[];
  votes: LeagueVote[];
  blockedUids: Set<string>;
  currentUid: string | null;
  isCommissioner: boolean;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

export const SpectateVotePanel: React.FC<SpectateVotePanelProps> = ({
  league,
  matchups,
  reactions,
  votes,
  blockedUids,
  currentUid,
  isCommissioner,
  onNotice,
  onError,
}) => {
  const [selectedMatchupId, setSelectedMatchupId] = useState<string>(matchups[0]?.matchupId || '');
  const activeMatchup =
    matchups.find((m) => m.matchupId === selectedMatchupId) ||
    matchups.find((m) => m.week === league.currentWeek) ||
    matchups[0];

  const [busy, setBusy] = useState(false);

  const visibleReactions = useMemo(() => {
    const filtered: LeagueReaction[] = filterBlockedItems<LeagueReaction>(
      reactions,
      blockedUids,
      (r: LeagueReaction) => r.authorUid
    );
    if (!activeMatchup) return filtered.slice(0, 12);
    return filtered.filter((r: LeagueReaction) => r.matchupId === activeMatchup.matchupId).slice(0, 15);
  }, [reactions, blockedUids, activeMatchup]);

  const tally = activeMatchup ? computeVoteTally(votes, activeMatchup.matchupId) : null;
  const myVote = activeMatchup && currentUid
    ? votes.find((v) => v.matchupId === activeMatchup.matchupId && v.voterUid === currentUid)
    : undefined;

  const handleReact = async (emote: CrowdReactionEmote) => {
    if (!activeMatchup) return;
    setBusy(true);
    try {
      await onlineLeagueSocialService.sendReaction({
        leagueId: league.leagueId,
        matchupId: activeMatchup.matchupId,
        emote,
      });
    } catch (e: any) {
      onError(e?.message || 'Sign in to react live.');
    } finally {
      setBusy(false);
    }
  };

  const handleVote = async (choice: 'HOME' | 'AWAY') => {
    if (!activeMatchup) return;
    setBusy(true);
    try {
      await onlineLeagueSocialService.castVote({
        leagueId: league.leagueId,
        matchup: activeMatchup,
        choice,
        isCommissioner,
      });
      onNotice(
        isCommissioner
          ? 'Judge vote (2x weight) recorded!'
          : 'Fan vote recorded!'
      );
    } catch (e: any) {
      onError(e?.message || 'Could not record vote.');
    } finally {
      setBusy(false);
    }
  };

  if (!activeMatchup) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
        Kick off the season first to open live spectating, crowd reactions, and fan/judge voting.
      </div>
    );
  }

  const canVoteHome = currentUid ? canUserVoteForChoice(activeMatchup, currentUid, 'HOME') : false;
  const canVoteAway = currentUid ? canUserVoteForChoice(activeMatchup, currentUid, 'AWAY') : false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-400 uppercase">Watch Battle:</span>
        <select
          value={activeMatchup.matchupId}
          onChange={(e) => setSelectedMatchupId(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
        >
          {matchups.map((m) => (
            <option key={m.matchupId} value={m.matchupId}>
              {m.isChampionship ? 'CHAMP BOWL' : `WK ${m.week}`} · {m.homeBandName} vs {m.awayBandName} ({m.status})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-2 border-amber-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-amber-300">
          <span>{activeMatchup.isChampionship ? 'Championship Bowl Live Stage' : `Week ${activeMatchup.week} Live Stage`}</span>
          <span>{activeMatchup.status === 'FINAL' ? 'FINAL SCORE' : 'OPEN FOR SPECTATING & VOTING'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-center">
          <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4 space-y-2">
            <div className="text-sm font-black text-white">{activeMatchup.homeBandName}</div>
            <div className="text-3xl font-black font-mono text-amber-300 tabular-nums">
              {activeMatchup.homeSubmitted ? activeMatchup.homeScore.toFixed(1) : '--'}
            </div>
            <Button
              onClick={() => handleVote('HOME')}
              variant={myVote?.choice === 'HOME' ? 'primary' : 'secondary'}
              className="w-full text-xs !py-1.5"
              disabled={busy || !canVoteHome}
            >
              {!canVoteHome
                ? 'Cannot Vote Own Band'
                : myVote?.choice === 'HOME'
                ? '✓ Voted Home'
                : isCommissioner
                ? 'Judge Vote (2x)'
                : 'Fan Vote Home'}
            </Button>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-black text-slate-400">VS</div>
            {tally && (
              <>
                <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden flex">
                  <div className="bg-amber-400 h-full transition-all" style={{ width: `${tally.homePct}%` }} />
                  <div className="bg-cyan-400 h-full transition-all" style={{ width: `${tally.awayPct}%` }} />
                </div>
                <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                  {tally.homePct}% · {tally.totalVotes} {tally.totalVotes === 1 ? 'vote' : 'votes'} · {tally.awayPct}%
                </div>
                <div className="text-[10px] text-slate-400">
                  Judge Votes: {tally.judgeHome} - {tally.judgeAway}
                </div>
              </>
            )}
          </div>

          <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-4 space-y-2">
            <div className="text-sm font-black text-white">{activeMatchup.awayBandName}</div>
            <div className="text-3xl font-black font-mono text-cyan-300 tabular-nums">
              {activeMatchup.awaySubmitted ? activeMatchup.awayScore.toFixed(1) : '--'}
            </div>
            <Button
              onClick={() => handleVote('AWAY')}
              variant={myVote?.choice === 'AWAY' ? 'primary' : 'secondary'}
              className="w-full text-xs !py-1.5"
              disabled={busy || !canVoteAway}
            >
              {!canVoteAway
                ? 'Cannot Vote Own Band'
                : myVote?.choice === 'AWAY'
                ? '✓ Voted Away'
                : isCommissioner
                ? 'Judge Vote (2x)'
                : 'Fan Vote Away'}
            </Button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="text-[11px] font-bold text-slate-300">Live Crowd Reactions</div>
          <div className="flex flex-wrap gap-2">
            {CROWD_REACTIONS.map((rx) => (
              <button
                key={rx.emote}
                type="button"
                onClick={() => handleReact(rx.emote)}
                disabled={busy}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 rounded-lg px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>{rx.icon}</span>
                <span>{rx.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-black/40 border border-slate-800 rounded-xl p-3 max-h-40 overflow-y-auto space-y-1.5">
            {visibleReactions.length === 0 ? (
              <div className="text-xs text-slate-500">No crowd reactions on this matchup yet — drop the first cheer!</div>
            ) : (
              visibleReactions.map((r) => {
                const icon = CROWD_REACTIONS.find((d) => d.emote === r.emote)?.icon || '🔥';
                return (
                  <div key={r.reactionId} className="text-xs flex items-center gap-2 text-slate-200">
                    <span>{icon}</span>
                    <span className="font-bold text-amber-300">@{r.authorUsername}</span>
                    <span>{r.label}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface RecruitingBattlesPanelProps {
  league: OnlineLeague;
  recruits: LeagueRecruit[];
  bids: LeagueRecruitBid[];
  myTeam: OnlineLeagueTeam | null;
  allTeams: OnlineLeagueTeam[];
  isCommissioner: boolean;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

export const RecruitingBattlesPanel: React.FC<RecruitingBattlesPanelProps> = ({
  league,
  recruits,
  bids,
  myTeam,
  allTeams,
  isCommissioner,
  onNotice,
  onError,
}) => {
  const [busy, setBusy] = useState(false);

  const handleSeed = async () => {
    setBusy(true);
    try {
      await onlineLeagueSocialService.seedWeeklyRecruits(league.leagueId, league.currentWeek);
      onNotice(`Released Week ${league.currentWeek} star recruits for bidding!`);
    } catch (e: any) {
      onError(e?.message || 'Could not release recruits.');
    } finally {
      setBusy(false);
    }
  };

  const handleBid = async (recruit: LeagueRecruit, label: string, points: number) => {
    if (!myTeam) {
      onError('Join this league first to pitch star recruits.');
      return;
    }
    setBusy(true);
    try {
      await onlineLeagueSocialService.placeRecruitBid({
        leagueId: league.leagueId,
        recruitId: recruit.recruitId,
        bandName: myTeam.bandName,
        points,
        pitchLabel: label,
      });
      onNotice(`Submitted ${points}-pt pitch for ${recruit.name}!`);
    } catch (e: any) {
      onError(e?.message || 'Could not submit pitch.');
    } finally {
      setBusy(false);
    }
  };

  const handleAward = async (recruit: LeagueRecruit, topBid: LeagueRecruitBid) => {
    const winnerTeam = allTeams.find((t) => t.teamId === topBid.bidderUid);
    setBusy(true);
    try {
      await onlineLeagueSocialService.awardRecruitToWinner({
        leagueId: league.leagueId,
        recruit,
        winnerBid: topBid,
        currentWinnerOvr: winnerTeam?.ovrSkill || 75,
      });
      onNotice(`${recruit.name} signed with ${topBid.bandName} (+${recruit.ovrBonus} OVR)!`);
    } catch (e: any) {
      onError(e?.message || 'Could not award recruit.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">Live Star Recruiting Battles</h3>
          <p className="text-xs text-slate-400">
            Out-pitch rival bands on 4-star and 5-star prospects to boost your band OVR.
          </p>
        </div>
        {isCommissioner && (
          <Button onClick={handleSeed} variant="primary" className="text-xs !py-1.5 whitespace-nowrap" disabled={busy}>
            Release Week {league.currentWeek} Stars
          </Button>
        )}
      </div>

      {recruits.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
          {isCommissioner
            ? 'Click "Release Stars" above to start a contested recruiting battle for your league.'
            : 'Waiting for the commissioner to release this week’s star recruits.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recruits.map((r) => {
            const ranked = rankRecruitBids(bids, r.recruitId);
            const topBid = ranked[0];
            return (
              <div key={r.recruitId} className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-white">{r.name}</div>
                    <div className="text-xs text-cyan-300">
                      {r.instrument} · {r.hometown} · +{r.ovrBonus} OVR
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-amber-400 text-xs">{'★'.repeat(r.stars)}</div>
                    <div className="text-[10px] font-mono text-slate-400">WK {r.week} · {r.status}</div>
                  </div>
                </div>

                {r.status === 'SIGNED' ? (
                  <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-lg p-2.5 text-xs text-emerald-200 font-bold">
                    Committed to {r.winnerBandName}!
                  </div>
                ) : (
                  <>
                    <div className="bg-black/40 border border-slate-800 rounded-lg p-2.5 space-y-1 text-xs">
                      <div className="text-[10px] uppercase text-slate-400 font-bold">Top Pitches</div>
                      {ranked.length === 0 ? (
                        <div className="text-slate-500">No offers submitted yet.</div>
                      ) : (
                        ranked.slice(0, 3).map((b, idx) => (
                          <div key={b.bidId} className="flex items-center justify-between gap-2">
                            <span className={idx === 0 ? 'font-bold text-amber-300 truncate' : 'text-slate-300 truncate'}>
                              #{idx + 1} {b.bandName}
                            </span>
                            <span className="font-mono text-cyan-300 tabular-nums shrink-0">{b.points} pts</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {RECRUIT_PITCH_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => handleBid(r, p.label, p.points)}
                          disabled={busy || !myTeam}
                          className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-[11px] font-bold text-white cursor-pointer text-left truncate"
                        >
                          {p.points}pt · {p.label}
                        </button>
                      ))}
                    </div>

                    {isCommissioner && topBid && (
                      <Button
                        onClick={() => handleAward(r, topBid)}
                        variant="primary"
                        className="w-full text-xs !py-1.5"
                        disabled={busy}
                      >
                        Close Battle → Sign to {topBid.bandName}
                      </Button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface LockerChatPanelProps {
  league: OnlineLeague;
  messages: LeagueChatMessage[];
  blockedEdges: SizzlBrickBlockEdge[];
  currentUid: string | null;
  onRefreshBlocks: () => void;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

export const LockerChatPanel: React.FC<LockerChatPanelProps> = ({
  league,
  messages,
  blockedEdges,
  currentUid,
  onRefreshBlocks,
  onNotice,
  onError,
}) => {
  const [busy, setBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ uid: string; username: string } | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('SPORTSMANSHIP');
  const blockedUids = useMemo(() => new Set(blockedEdges.map((b) => b.targetUid)), [blockedEdges]);
  const visibleMessages = useMemo(
    () => filterBlockedItems<LeagueChatMessage>(messages, blockedUids, (m: LeagueChatMessage) => m.senderUid),
    [messages, blockedUids]
  );

  const handleSend = async (code: string) => {
    setBusy(true);
    try {
      await onlineLeagueSocialService.sendPresetChat({ leagueId: league.leagueId, presetCode: code });
    } catch (e: any) {
      onError(e?.message || 'Sign in to post in league chat.');
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async (uid: string, username: string) => {
    setBusy(true);
    try {
      await onlineLeagueSocialService.blockUser(uid, username);
      await onRefreshBlocks();
      onNotice(`Blocked @${username}. Their chat & reactions are now hidden.`);
    } catch (e: any) {
      onError(e?.message || 'Could not block user.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async (uid: string) => {
    setBusy(true);
    try {
      await onlineLeagueSocialService.unblockUser(uid);
      await onRefreshBlocks();
      onNotice('Player unblocked.');
    } catch (e: any) {
      onError(e?.message || 'Could not unblock user.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    setBusy(true);
    try {
      await onlineLeagueSocialService.reportPlayer({
        targetUid: reportTarget.uid,
        targetUsername: reportTarget.username,
        leagueId: league.leagueId,
        reason: reportReason,
        context: `Reported from league ${league.name}`,
      });
      onNotice(`Report submitted for @${reportTarget.username}.`);
      setReportTarget(null);
    } catch (e: any) {
      onError(e?.message || 'Could not submit report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="text-xs font-black text-white">Preset Chat &amp; Emotes (Safe Locker Room)</div>
        <div className="flex flex-wrap gap-2">
          {PRESET_CHAT_LINES.map((preset) => (
            <button
              key={preset.code}
              type="button"
              onClick={() => handleSend(preset.code)}
              disabled={busy}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-cyan-400 rounded-lg px-2.5 py-1.5 text-xs text-white cursor-pointer whitespace-nowrap"
            >
              {preset.text}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-72 overflow-y-auto space-y-2">
        {visibleMessages.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-4">No messages yet. Drop a preset or emote above!</div>
        ) : (
          visibleMessages.map((m) => (
            <div key={m.messageId} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <SizzlBrickAvatar photoURL={m.senderPhotoURL} displayName={m.senderDisplayName} sizeClass="w-7 h-7" />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-cyan-300">
                    @{m.senderUsername}
                  </div>
                  <div className="text-xs text-white">{m.text}</div>
                </div>
              </div>
              {currentUid && m.senderUid !== currentUid && (
                <div className="flex items-center gap-2 shrink-0 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setReportTarget({ uid: m.senderUid, username: m.senderUsername })}
                    className="text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBlock(m.senderUid, m.senderUsername)}
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {reportTarget && (
        <div className="bg-amber-950/50 border border-amber-500 rounded-xl p-4 space-y-3">
          <div className="text-xs font-bold text-amber-200">Report @{reportTarget.username}</div>
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value as ReportReason)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          >
            <option value="SPORTSMANSHIP">Poor Sportsmanship</option>
            <option value="SPAM">Reaction / Emote Spam</option>
            <option value="NAME_ABUSE">Inappropriate Band or Account Name</option>
            <option value="OTHER">Other</option>
          </select>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setReportTarget(null)} variant="secondary" className="text-xs !py-1.5">
              Cancel
            </Button>
            <Button onClick={handleSubmitReport} variant="danger" className="text-xs !py-1.5" disabled={busy}>
              Submit Report
            </Button>
          </div>
        </div>
      )}

      {blockedEdges.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-bold text-slate-400">Blocked Players ({blockedEdges.length})</div>
          <div className="flex flex-wrap gap-2">
            {blockedEdges.map((b) => (
              <div key={b.targetUid} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs flex items-center gap-2">
                <span className="text-slate-300">@{b.targetUsername}</span>
                <button
                  type="button"
                  onClick={() => handleUnblock(b.targetUid)}
                  className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface SeasonRewardsPanelProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  league: OnlineLeague;
  matchups: OnlineLeagueMatchup[];
  votes: LeagueVote[];
  currentUid: string | null;
  onNotice: (msg: string) => void;
}

export const SeasonRewardsPanel: React.FC<SeasonRewardsPanelProps> = ({
  gameState,
  setGameState,
  league,
  matchups,
  votes,
  currentUid,
  onNotice,
}) => {
  const stats = useMemo(() => {
    if (!currentUid) return { battlesPlayed: 0, wins: 0, votesCast: 0, isChampion: false };
    let battlesPlayed = 0;
    let wins = 0;
    for (const m of matchups) {
      if (m.status !== 'FINAL') continue;
      if (m.homeOwnerUid === currentUid && !m.homeIsCpu) {
        battlesPlayed++;
        if (m.winnerTeamId === m.homeTeamId) wins++;
      } else if (m.awayOwnerUid === currentUid && !m.awayIsCpu) {
        battlesPlayed++;
        if (m.winnerTeamId === m.awayTeamId) wins++;
      }
    }
    const votesCast = votes.filter((v) => v.voterUid === currentUid).length;
    const isChampion = league.status === 'COMPLETED' && league.championUid === currentUid;
    return { battlesPlayed, wins, votesCast, isChampion };
  }, [matchups, votes, league, currentUid]);

  const eligible = getEligibleSeasonRewards(stats);

  const handleClaim = (rewardId: string) => {
    const def = SEASON_REWARDS_CATALOG.find((r) => r.id === rewardId);
    if (!def) return;
    setGameState((prev) => {
      const unlocked = new Set(prev.unlockedItems || []);
      unlocked.add(def.id);
      let nextUniforms = prev.uniforms;
      if (def.uniformTemplate && !prev.uniforms.some((u) => u.id === def.id)) {
        nextUniforms = [
          ...prev.uniforms,
          {
            id: def.id,
            name: def.uniformTemplate.name || def.name,
            jacketColor: def.uniformTemplate.jacketColor || def.previewPrimary,
            pantsColor: def.uniformTemplate.pantsColor || '#111827',
            hatColor: def.uniformTemplate.hatColor || def.previewPrimary,
            plumeColor: def.uniformTemplate.plumeColor || def.previewSecondary,
            accentColor: def.uniformTemplate.accentColor || def.previewSecondary,
            shoeColor: def.uniformTemplate.shoeColor || '#09090b',
            gloveColor: def.uniformTemplate.gloveColor || '#ffffff',
            hatStyle: def.uniformTemplate.hatStyle || 'shako',
            jacketStyle: def.uniformTemplate.jacketStyle || 'hbcu_heritage',
            pantsStyle: def.uniformTemplate.pantsStyle || 'double_stripe',
            hasEpaulettes: def.uniformTemplate.hasEpaulettes,
            hasBaldric: def.uniformTemplate.hasBaldric,
            hasWaistSash: def.uniformTemplate.hasWaistSash,
            hasCape: def.uniformTemplate.hasCape,
            hasSpats: def.uniformTemplate.hasSpats,
          },
        ];
      }
      return {
        ...prev,
        unlockedItems: Array.from(unlocked),
        uniforms: nextUniforms,
      };
    });
    onNotice(`Claimed "${def.name}" — check your Uniforms & Band Locker!`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap gap-3 text-xs font-mono text-slate-300 tabular-nums">
        <span>Battles: <strong className="text-white">{stats.battlesPlayed}</strong></span>
        <span>·</span>
        <span>Wins: <strong className="text-emerald-300">{stats.wins}</strong></span>
        <span>·</span>
        <span>Votes Cast: <strong className="text-cyan-300">{stats.votesCast}</strong></span>
        <span>·</span>
        <span>Champion: <strong className="text-amber-300">{stats.isChampion ? 'YES' : 'No'}</strong></span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SEASON_REWARDS_CATALOG.map((reward) => {
          const isUnlocked = eligible.has(reward.id);
          const isClaimed = (gameState.unlockedItems || []).includes(reward.id);
          return (
            <div key={reward.id} className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className="w-12 h-12 rounded-xl border-2 shrink-0 flex items-center justify-center text-lg shadow"
                  style={{
                    backgroundColor: reward.previewPrimary,
                    borderColor: reward.previewSecondary,
                    color: reward.previewSecondary,
                  }}
                >
                  {reward.kind === 'UNIFORM' ? '🧥' : reward.kind === 'INSTRUMENT' ? '🎺' : '🥁'}
                </div>
                <div className="min-w-0">
                  <div className="font-black text-white text-sm">{reward.name}</div>
                  <div className="text-[10px] font-mono text-amber-300 uppercase">
                    {reward.kind.replace('_', ' ')} · {reward.requirementLabel}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{reward.description}</p>
                </div>
              </div>
              <Button
                onClick={() => handleClaim(reward.id)}
                variant={isClaimed ? 'secondary' : isUnlocked ? 'primary' : 'secondary'}
                className="w-full text-xs !py-1.5"
                disabled={!isUnlocked || isClaimed}
              >
                {isClaimed ? '✓ Claimed in Locker' : isUnlocked ? 'Claim Reward' : 'Locked'}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
