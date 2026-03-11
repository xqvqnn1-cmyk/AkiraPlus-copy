import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare, Send, Loader2, User, Shield, ChevronRight,
  Trash2, Lock, Unlock, UserCheck, X, AlertTriangle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type ConfirmAction = {
  title: string;
  message: string;
  onConfirm: () => void;
};

const ConfirmDialog = ({ action, onClose }: { action: ConfirmAction; onClose: () => void }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      onClick={(e) => e.stopPropagation()}
      className="bg-card border border-border rounded-2xl p-6 shadow-2xl max-w-sm w-full mx-4"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-destructive/10">
          <AlertTriangle size={18} className="text-destructive" />
        </div>
        <h3 className="font-semibold text-foreground">{action.title}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-6">{action.message}</p>
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          Cancel
        </button>
        <button
          onClick={() => { action.onConfirm(); onClose(); }}
          className="px-4 py-2 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Confirm
        </button>
      </div>
    </motion.div>
  </motion.div>
);

const SupportManager = () => {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  // Fetch all unique user conversations with chat metadata
  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["admin_support_conversations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_messages")
        .select("user_id, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const seen = new Map<string, string>();
      (data || []).forEach((m) => {
        if (!seen.has(m.user_id)) seen.set(m.user_id, m.created_at);
      });

      const userIds = Array.from(seen.keys());
      if (userIds.length === 0) return [];

      const [{ data: profiles }, { data: chats }] = await Promise.all([
        supabase.from("profiles").select("user_id, username, avatar_url, bio").in("user_id", userIds),
        supabase.from("support_chats").select("*").in("user_id", userIds),
      ]);

      const profileMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));
      const chatMap = Object.fromEntries((chats || []).map((c: any) => [c.user_id, c]));

      // Collect claimed_by IDs to resolve mod names
      const claimedByIds = [...new Set(
        Object.values(chatMap)
          .map((c: any) => c.claimed_by)
          .filter(Boolean)
      )] as string[];

      let modProfileMap: Record<string, any> = {};
      if (claimedByIds.length > 0) {
        const { data: modProfiles } = await supabase
          .from("profiles")
          .select("user_id, username, avatar_url")
          .in("user_id", claimedByIds);
        modProfileMap = Object.fromEntries((modProfiles || []).map((p) => [p.user_id, p]));
      }

      return userIds.map((uid) => ({
        user_id: uid,
        username: profileMap[uid]?.username || "User",
        avatar_url: profileMap[uid]?.avatar_url || null,
        bio: profileMap[uid]?.bio || null,
        last_message_at: seen.get(uid)!,
        claimed_by: chatMap[uid]?.claimed_by || null,
        claimed_by_name: chatMap[uid]?.claimed_by
          ? modProfileMap[chatMap[uid].claimed_by]?.username || "Unknown Mod"
          : null,
        is_locked: chatMap[uid]?.is_locked || false,
      }));
    },
  });

  // Fetch messages for selected user
  const { data: messages = [] } = useQuery({
    queryKey: ["admin_support_messages", selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("user_id", selectedUserId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedUserId,
  });

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("admin_support")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_messages" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin_support_conversations"] });
        if (selectedUserId) {
          queryClient.invalidateQueries({ queryKey: ["admin_support_messages", selectedUserId] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient, selectedUserId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectedConvo = conversations.find((c) => c.user_id === selectedUserId);

  const sendReply = useMutation({
    mutationFn: async (msg: string) => {
      if (!user || !selectedUserId) throw new Error("Missing context");
      if (selectedConvo?.is_locked) throw new Error("Chat is locked");
      const { error } = await supabase.from("support_messages").insert({
        user_id: selectedUserId,
        sender_id: user.id,
        message: msg,
        is_admin: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setReply("");
      queryClient.invalidateQueries({ queryKey: ["admin_support_messages", selectedUserId] });
      toast.success("Reply sent");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMessage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("support_messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_support_messages", selectedUserId] });
      toast.success("Message deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteChat = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("support_messages").delete().eq("user_id", userId);
      if (error) throw error;
      await supabase.from("support_chats").delete().eq("user_id", userId);
    },
    onSuccess: () => {
      setSelectedUserId(null);
      queryClient.invalidateQueries({ queryKey: ["admin_support_conversations"] });
      toast.success("Chat deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleLock = useMutation({
    mutationFn: async ({ userId, lock }: { userId: string; lock: boolean }) => {
      const { error } = await supabase.from("support_chats").upsert(
        { user_id: userId, is_locked: lock } as any,
        { onConflict: "user_id" }
      );
      if (error) throw error;
    },
    onSuccess: (_, { lock }) => {
      queryClient.invalidateQueries({ queryKey: ["admin_support_conversations"] });
      toast.success(lock ? "Chat locked" : "Chat unlocked");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const claimChat = useMutation({
    mutationFn: async (userId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("support_chats").upsert(
        { user_id: userId, claimed_by: user.id } as any,
        { onConflict: "user_id" }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_support_conversations"] });
      toast.success("Chat claimed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const unclaimChat = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("support_chats").update({ claimed_by: null } as any).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_support_conversations"] });
      toast.success("Chat released");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-2">Support Messages</h2>
      <p className="text-xs text-muted-foreground mb-6">Manage user support conversations</p>

      <AnimatePresence>
        {confirmAction && (
          <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ minHeight: 400 }}>
        {/* Conversation List */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Conversations</h3>
          </div>
          <div className="overflow-y-auto max-h-96">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin text-primary" size={20} />
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare size={28} className="text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No support messages yet</p>
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.user_id}
                  onClick={() => setSelectedUserId(c.user_id)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-secondary/60 transition-colors border-b border-border/50 ${
                    selectedUserId === c.user_id ? "bg-primary/10 border-l-2 border-l-primary" : ""
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {c.avatar_url ? (
                      <img src={c.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User size={14} className="text-primary" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-foreground truncate">{c.username}</p>
                      {c.is_locked && <Lock size={10} className="text-destructive flex-shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(c.last_message_at).toLocaleDateString()}
                      </p>
                      {c.claimed_by && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                          {c.claimed_by_name}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Panel */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card overflow-hidden flex flex-col">
          {!selectedUserId ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare size={32} className="text-muted-foreground/20 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Select a conversation</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                      {selectedConvo?.avatar_url ? (
                        <img src={selectedConvo.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User size={14} className="text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{selectedConvo?.username || "User"}</p>
                      {selectedConvo?.bio && (
                        <p className="text-[10px] text-muted-foreground truncate max-w-48">{selectedConvo.bio}</p>
                      )}
                    </div>
                    {selectedConvo?.is_locked && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-destructive/10 text-destructive text-[10px] font-bold">
                        <Lock size={8} /> Locked
                      </span>
                    )}
                    {selectedConvo?.claimed_by && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        <UserCheck size={8} /> {selectedConvo.claimed_by_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!selectedConvo?.claimed_by ? (
                      <button
                        onClick={() => claimChat.mutate(selectedUserId)}
                        className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                        title="Claim chat"
                      >
                        <UserCheck size={14} />
                      </button>
                    ) : isAdmin ? (
                      <button
                        onClick={() => unclaimChat.mutate(selectedUserId)}
                        className="p-2 rounded-lg hover:bg-secondary text-primary hover:text-foreground transition-colors"
                        title="Release chat"
                      >
                        <UserCheck size={14} />
                      </button>
                    ) : null}
                    {isAdmin && (
                      <button
                        onClick={() => toggleLock.mutate({ userId: selectedUserId, lock: !selectedConvo?.is_locked })}
                        className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                        title={selectedConvo?.is_locked ? "Unlock chat" : "Lock chat"}
                      >
                        {selectedConvo?.is_locked ? <Unlock size={14} /> : <Lock size={14} />}
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => setConfirmAction({
                          title: "Delete Chat",
                          message: `Delete all messages with ${selectedConvo?.username || "this user"}? This cannot be undone.`,
                          onConfirm: () => deleteChat.mutate(selectedUserId),
                        })}
                        className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete entire chat"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-72 scrollbar-hide">
                {messages.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 group ${msg.is_admin ? "justify-end" : "justify-start"}`}
                  >
                    {!msg.is_admin && (
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-1">
                        <User size={10} className="text-muted-foreground" />
                      </div>
                    )}
                    <div className="relative">
                      <div
                        className={`max-w-[70%] px-3 py-2 rounded-2xl text-sm ${
                          msg.is_admin
                            ? "bg-primary text-primary-foreground rounded-tr-md"
                            : "bg-secondary text-foreground rounded-tl-md"
                        }`}
                      >
                        <p>{msg.message}</p>
                        <p className={`text-[10px] mt-1 ${msg.is_admin ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          onClick={() => setConfirmAction({
                            title: "Delete Message",
                            message: "Delete this message?",
                            onConfirm: () => deleteMessage.mutate(msg.id),
                          })}
                          className="absolute -top-2 -right-2 p-1 rounded-full bg-card border border-border shadow-sm text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <X size={10} />
                        </button>
                      )}
                    </div>
                    {msg.is_admin && (
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <Shield size={10} className="text-primary" />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Reply bar */}
              {selectedConvo?.is_locked ? (
                <div className="px-4 py-3 border-t border-border text-center">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                    <Lock size={12} /> This chat is locked
                  </p>
                </div>
              ) : (
                <div className="px-4 py-3 border-t border-border flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && reply.trim() && sendReply.mutate(reply.trim())}
                    placeholder="Type a reply..."
                    className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/40"
                  />
                  <button
                    onClick={() => reply.trim() && sendReply.mutate(reply.trim())}
                    disabled={!reply.trim() || sendReply.isPending}
                    className="px-3 py-2 rounded-xl bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    {sendReply.isPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportManager;
