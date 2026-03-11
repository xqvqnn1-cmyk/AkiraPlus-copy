import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Loader2, User, Shield, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const SupportManager = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch all unique user conversations
  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["admin_support_conversations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_messages")
        .select("user_id, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Deduplicate by user_id, keep latest
      const seen = new Map<string, string>();
      (data || []).forEach((m) => {
        if (!seen.has(m.user_id)) seen.set(m.user_id, m.created_at);
      });

      const userIds = Array.from(seen.keys());
      if (userIds.length === 0) return [];

      // Fetch profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, username")
        .in("user_id", userIds);
      const profileMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));

      return userIds.map((uid) => ({
        user_id: uid,
        username: profileMap[uid]?.username || "User",
        last_message_at: seen.get(uid)!,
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
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "support_messages",
      }, () => {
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

  const sendReply = useMutation({
    mutationFn: async (msg: string) => {
      if (!user || !selectedUserId) throw new Error("Missing context");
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
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-2">Support Messages</h2>
      <p className="text-xs text-muted-foreground mb-6">Manage user support conversations</p>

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
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User size={14} className="text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">{c.username}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(c.last_message_at).toLocaleDateString()}
                    </p>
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
              <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                <User size={14} className="text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  {conversations.find((c) => c.user_id === selectedUserId)?.username || "User"}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-72 scrollbar-hide">
                {messages.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${msg.is_admin ? "justify-end" : "justify-start"}`}
                  >
                    {!msg.is_admin && (
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-1">
                        <User size={10} className="text-muted-foreground" />
                      </div>
                    )}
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
                    {msg.is_admin && (
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <Shield size={10} className="text-primary" />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportManager;
