import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Users, Calendar, MapPin, Sparkles, Download, Share2, 
  Check, Heart, AlertTriangle, ArrowUp, Shield, HelpCircle, Loader2, MessageSquare, Send, ImageOff
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'motion/react';
import { CivicIssue, IssueComment, UserProfile } from '../types';
import { upvoteCivicIssue, resolveCivicIssue, addCommentToIssue, listenToIssueComments } from '../dbService';

interface IssueDetailPageProps {
  issue: CivicIssue;
  userId: string | null;
  userProfile?: UserProfile | null;
  onBack: () => void;
  onLogin: () => void;
}

export default function IssueDetailPage({ 
  issue, 
  userId, 
  userProfile = null,
  onBack,
  onLogin
}: IssueDetailPageProps) {
  const [upvoting, setUpvoting] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Comments state
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);

  const isUpvoted = userId ? issue.upvotes.includes(userId) : false;

  // Sync comments in real-time
  useEffect(() => {
    setLoadingComments(true);
    const unsubscribe = listenToIssueComments(issue.id, (fetchedComments) => {
      setComments(fetchedComments);
      setLoadingComments(false);
    });
    return () => {
      unsubscribe();
    };
  }, [issue.id]);

  const handleUpvote = async () => {
    if (!userId) {
      onLogin();
      return;
    }
    setUpvoting(true);
    try {
      await upvoteCivicIssue(issue.id, userId);
    } catch (err) {
      console.error("Upvote error:", err);
    } finally {
      setUpvoting(false);
    }
  };

  const handleResolve = async () => {
    if (!userId) {
      onLogin();
      return;
    }
    setResolving(true);
    try {
      await resolveCivicIssue(issue.id);
    } catch (err) {
      console.error("Resolve error:", err);
    } finally {
      setResolving(false);
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      onLogin();
      return;
    }
    if (!newComment.trim()) return;

    setPostingComment(true);
    try {
      const name = userProfile?.name || 'Anonymous Hero';
      const photo = userProfile?.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${userId}`;
      await addCommentToIssue(issue.id, userId, name, photo, newComment.trim());
      setNewComment('');
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setPostingComment(false);
    }
  };

  const formatRelativeTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  // PDF Generation function
  const downloadLetterAsPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const x = 20;
    let y = 30;

    // Header Title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text("CITIZEN COMPLAINT PETITION", x, y);
    y += 6;

    // Meta subtitle
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Community Hero Civic Network  |  Report Date: ${new Date(issue.createdAt).toLocaleDateString()}`, x, y);
    y += 3;

    // Divider line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(x, y, 190, y);
    y += 12;

    // Add Letter Body with auto line breaks
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85); // slate-700
    
    const letterText = issue.aiAnalysis.authorityLetter;
    const splitText = doc.splitTextToSize(letterText, 170); // A4 width is 210 minus margins
    
    splitText.forEach((line: string) => {
      if (y > 270) {
        doc.addPage();
        y = 30;
      }
      doc.text(line, x, y);
      y += 6; // line spacing
    });

    // Verification Stamp
    y += 12;
    if (y > 270) {
      doc.addPage();
      y = 30;
    }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(249, 115, 22); // orange-500
    doc.text("COGNITIVE VERIFICATION STAMP", x, y);
    y += 5;
    doc.setFont("Helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`This document is dynamically compiled using autonomous Vision Diagnostics, GPS mapping, and Community Upvotes. Verification Count: ${issue.upvotes.length} Citizens.`, x, y);

    doc.save(`Municipal_Petition_${issue.id}.pdf`);
  };

  const getStatusStepIndex = (status: CivicIssue['status']) => {
    switch (status) {
      case 'Reported': return 0;
      case 'Verified': return 1;
      case 'In Progress': return 2;
      case 'Resolved': return 3;
      default: return 0;
    }
  };

  const statusSteps = ['Reported', 'Verified', 'In Progress', 'Resolved'];
  const activeStepIdx = getStatusStepIndex(issue.status);

  return (
    <div id="issue-detail-view" className="max-w-4xl mx-auto px-4 py-12 text-slate-100 space-y-8 animate-fadeIn">
      {/* Back button */}
      <button 
        onClick={onBack}
        className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors duration-150 font-sans text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Directory</span>
      </button>

      {/* Main Grid: Issue header & Timeline */}
      <div className="grid md:grid-cols-3 gap-8">
        
        {/* Left 2 columns: Image, Description, Letter & Comments */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            {/* Image banner */}
            <div className="h-64 md:h-80 relative bg-[#0B1222]">
              {issue.imageUrl === "No verified image available" ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500 p-8 text-center border-b border-slate-800">
                  <ImageOff className="h-12 w-12 text-slate-600 mb-2" />
                  <span className="text-sm font-sans font-medium text-slate-400">No verified image available</span>
                  <span className="text-xs font-mono text-slate-500 mt-1">This report does not contain a verified photograph</span>
                </div>
              ) : (
                <img 
                  src={issue.imageUrl} 
                  alt={issue.title} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="absolute top-4 left-4 bg-red-500/10 backdrop-blur-md text-red-400 border border-red-500/20 px-3 py-1 rounded-full text-xs font-mono font-bold">
                {issue.severity} Severity
              </div>
            </div>

            {/* Details and Description */}
            <div className="p-8 space-y-6">
              <div>
                <span className="text-xs font-mono text-[#F97316] uppercase font-bold tracking-widest">{issue.category} Issue</span>
                <h1 className="font-sans font-black text-2xl md:text-3xl text-white mt-1 leading-snug">{issue.title}</h1>
                <div className="flex items-center space-x-1 text-slate-500 font-sans text-xs mt-3">
                  <MapPin className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
                  <span className="truncate">{issue.location.address}</span>
                </div>
              </div>

              <div className="border-t border-slate-800/60 pt-6">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Reporter's Narrative</span>
                <p className="text-slate-300 font-sans text-sm md:text-base leading-relaxed mt-2">{issue.description}</p>
              </div>

              {/* Authority letter section */}
              <div className="border-t border-slate-800/60 pt-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-1.5 text-orange-400 font-sans font-bold text-sm">
                    <Sparkles className="h-4 w-4 text-[#F97316]" />
                    <span>Auto-Generated Petition Letter</span>
                  </div>
                  <button
                    onClick={downloadLetterAsPDF}
                    className="flex items-center space-x-1.5 bg-[#F97316] hover:bg-orange-600 text-white font-sans font-bold text-xs px-3.5 py-2 rounded-xl transition-all duration-150 shadow-md"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </button>
                </div>

                <div className="bg-[#0B1222] border border-slate-800 p-6 rounded-2xl max-h-60 overflow-y-auto font-mono text-xs text-slate-400 leading-relaxed whitespace-pre-line select-text">
                  {issue.aiAnalysis.authorityLetter}
                </div>
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-8 shadow-xl space-y-6">
            <div className="flex items-center space-x-2 border-b border-slate-800/60 pb-4">
              <MessageSquare className="h-5 w-5 text-[#F97316]" />
              <h2 className="font-sans font-black text-xl text-white">Community Comments</h2>
              <span className="bg-slate-800 text-slate-400 text-xs px-2.5 py-1 rounded-full font-mono font-bold">
                {comments.length}
              </span>
            </div>

            {/* Comment box form */}
            {userId ? (
              <form onSubmit={handlePostComment} className="flex gap-4">
                <img 
                  src={userProfile?.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${userId}`} 
                  alt={userProfile?.name || 'My Avatar'} 
                  className="w-10 h-10 rounded-full border border-slate-700 object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 space-y-2">
                  <textarea
                    rows={3}
                    placeholder="Provide additional details, verify if fixed, or leave general notes..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="w-full bg-[#0B1222] border border-slate-800 text-slate-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#F97316] transition-all resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={postingComment || !newComment.trim()}
                      className="bg-[#F97316] hover:bg-orange-600 disabled:opacity-40 disabled:hover:bg-[#F97316] text-white font-sans font-bold text-xs px-4 py-2 rounded-xl flex items-center space-x-2 transition-all shadow-md"
                    >
                      {postingComment ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>Post Comment</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="bg-[#0B1222] border border-slate-800 rounded-2xl p-5 text-center space-y-3">
                <p className="text-sm text-slate-400 font-sans">
                  Join the local civic dialog. Log in to upvote, post comments, and earn hero points!
                </p>
                <button
                  onClick={onLogin}
                  className="bg-orange-500/10 hover:bg-orange-500/20 text-[#F97316] border border-orange-500/30 font-sans font-bold text-xs px-4 py-2 rounded-xl transition-all"
                >
                  Log In with Google
                </button>
              </div>
            )}

            {/* Comment Feed */}
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
              {loadingComments ? (
                <div className="flex flex-col items-center justify-center py-8 text-slate-500 space-y-2">
                  <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                  <p className="text-xs font-mono">Syncing thread...</p>
                </div>
              ) : comments.length > 0 ? (
                comments.map((comment) => (
                  <div 
                    key={comment.id} 
                    className="flex gap-4 border-b border-slate-800/40 pb-4 last:border-0 last:pb-0 animate-fadeIn"
                  >
                    <img 
                      src={comment.userPhoto} 
                      alt={comment.userName} 
                      className="w-9 h-9 rounded-full border border-slate-800 object-cover shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-sans font-bold text-white">{comment.userName}</span>
                        <span className="text-slate-500 font-sans text-[10px]">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-300 font-sans text-sm leading-relaxed whitespace-pre-wrap select-text">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 border border-dashed border-slate-800/60 rounded-2xl text-slate-500">
                  <MessageSquare className="h-8 w-8 text-slate-600 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-sans font-medium">No comments yet</p>
                  <p className="text-xs font-sans text-slate-650 mt-1">Start the conversation about this civic concern.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 column: Stats, upvote mechanism, timeline */}
        <div className="space-y-6">
          {/* Real-time verification controls */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <span className="text-xs font-mono text-slate-400">CITIZEN BACKING</span>
              <span className="bg-orange-500/10 text-orange-400 text-xs font-mono font-bold px-2.5 py-1 rounded-full border border-orange-500/20">
                {issue.upvotes.length} Votes
              </span>
            </div>

            <div className="space-y-2">
              <button
                onClick={handleUpvote}
                disabled={upvoting}
                className={`w-full py-3 px-5 rounded-2xl font-sans font-bold text-sm flex items-center justify-center space-x-2 border transition-all duration-150 ${
                  isUpvoted 
                    ? 'bg-orange-500/10 text-[#F97316] border-orange-500/30 shadow-inner' 
                    : 'bg-[#F97316] hover:bg-orange-600 text-white border-orange-500/10 hover:shadow-lg'
                }`}
              >
                {upvoting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Heart className={`h-4 w-4 ${isUpvoted ? 'fill-[#F97316] stroke-[#F97316]' : 'fill-none'}`} />
                    <span>{isUpvoted ? 'Backed & Confirmed' : 'Upvote & Verify'}</span>
                  </>
                )}
              </button>
              <p className="text-[10px] text-slate-500 leading-normal text-center font-sans">
                Upvoting awards you <span className="text-orange-400 font-bold">+2 points</span>. Needs 5 total votes to reach "Verified" status.
              </p>
            </div>

            {/* Resolve button for community champions / reporter */}
            {userId === issue.reportedBy && issue.status !== 'Resolved' && (
              <div className="border-t border-slate-800/60 pt-4">
                <button
                  onClick={handleResolve}
                  disabled={resolving}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 py-3 px-5 rounded-2xl font-sans font-bold text-sm flex items-center justify-center space-x-2"
                >
                  {resolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 stroke-[3px]" />}
                  <span>Mark Issue as Resolved</span>
                </button>
                <p className="text-[10px] text-center text-slate-500 mt-2">
                  Resolving awards you <span className="text-emerald-400 font-bold">+25 bonus points</span>!
                </p>
              </div>
            )}

            {/* Share link action */}
            <button
              onClick={handleShare}
              className="w-full py-3 px-5 rounded-2xl border border-slate-800 text-slate-300 hover:bg-slate-800 text-xs font-sans font-bold flex items-center justify-center space-x-2 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copied ? 'Link Copied!' : 'Share Petition Link'}</span>
            </button>
          </div>

          {/* Timeline Tracking widget */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl">
            <span className="text-xs font-mono text-slate-400 block mb-6">RESOLUTION TIMELINE</span>
            <div className="relative space-y-8">
              {statusSteps.map((step, idx) => {
                const isActive = activeStepIdx === idx;
                const isCompleted = activeStepIdx > idx;
                const upvotePercentage = Math.min(100, (issue.upvotes.length / 5) * 100);

                return (
                  <motion.div 
                    layout="position"
                    key={idx} 
                    className={`flex items-start space-x-4 relative transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : isCompleted ? 'opacity-70' : 'opacity-40'
                    }`}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  >
                    {/* Left Column for Dot & Vertical Connection Line */}
                    <div className="relative flex flex-col items-center justify-start mt-1 shrink-0">
                      {/* Interactive Dot wrapper */}
                      <motion.div 
                        layout
                        className="z-10 flex items-center justify-center"
                      >
                        {isCompleted ? (
                          <motion.div 
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            className="bg-emerald-500 p-1 rounded-full text-slate-950"
                          >
                            <Check className="h-3 w-3 stroke-[3px]" />
                          </motion.div>
                        ) : isActive ? (
                          <motion.div 
                            initial={{ scale: 0.9 }}
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="bg-[#F97316]/20 border-2 border-[#F97316] p-1.5 rounded-full text-[#F97316]"
                          >
                            <div className="h-1.5 w-1.5 bg-[#F97316] rounded-full" />
                          </motion.div>
                        ) : (
                          <div className="bg-[#0B1222] border border-slate-800 p-2 rounded-full text-slate-600">
                            <div className="h-1 w-1 bg-slate-800 rounded-full" />
                          </div>
                        )}
                      </motion.div>

                      {/* Line connector stretching to next item */}
                      {idx < statusSteps.length - 1 && (
                        <div className="absolute top-8 bottom-[-32px] left-1/2 -translate-x-1/2 w-[2px] bg-slate-800/60 overflow-hidden">
                          <motion.div 
                            className="w-full bg-emerald-500 origin-top h-full"
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: isCompleted ? 1 : 0 }}
                            transition={{ duration: 0.5, ease: "easeInOut" }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Step details container */}
                    <div className="flex-1 min-w-0">
                      <p className={`font-sans font-bold text-sm transition-colors duration-200 ${isActive ? 'text-orange-400' : 'text-slate-200'}`}>
                        {step}
                      </p>
                      
                      <p className="text-[10px] text-slate-500 font-sans mt-0.5 leading-normal">
                        {idx === 0 && 'Issue filed by community member.'}
                        {idx === 1 && (
                          issue.upvotes.length >= 5 
                            ? 'Verified by 5+ citizen validations.' 
                            : `Awaiting validations (${issue.upvotes.length}/5 votes).`
                        )}
                        {idx === 2 && (
                          issue.upvotes.length >= 5 
                            ? 'Municipality petitioned for action.' 
                            : 'Will automatically progress once verified.'
                        )}
                        {idx === 3 && 'Issue fully resolved and closed.'}
                      </p>

                      {/* Smooth Expanding Details for active step */}
                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginTop: 8 }}
                            exit={{ height: 0, opacity: 0, marginTop: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden bg-[#0B1222]/50 border border-slate-800/40 rounded-xl p-3 text-xs font-sans text-slate-400 space-y-2"
                          >
                            {idx === 0 && (
                              <p>Successfully registered in Community Hero civic ledger. Now open for public review and validation.</p>
                            )}
                            {idx === 1 && (
                              <div className="space-y-2">
                                <p>To proceed, this petition requires validation and upvotes from community members.</p>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                                    <span>Goal Progress</span>
                                    <span>{issue.upvotes.length} / 5 Votes</span>
                                  </div>
                                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                                    <motion.div 
                                      className="h-full bg-orange-500"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${upvotePercentage}%` }}
                                      transition={{ duration: 0.6, ease: 'easeOut' }}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                            {idx === 2 && (
                              <p>Formal appeal compiled and submitted to municipal council. Awaiting action or scheduling from maintenance crews.</p>
                            )}
                            {idx === 3 && (
                              <p>Resolution confirmed! Awarded rewards to contributing citizens. This petition is now successfully closed.</p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
