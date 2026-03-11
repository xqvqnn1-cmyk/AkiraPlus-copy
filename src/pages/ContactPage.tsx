import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Mail, MessageSquare, Send, Loader2, User, Shield } from "lucide-react";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const ContactPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["support_messages", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("support_chat")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "support_messages",
        filter: `user_id=eq.${user.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ["support_messages", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, queryClient]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMutation = useMutation({
    mutationFn: async (msg: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("support_messages").insert({
        user_id: user.id,
        sender_id: user.id,
        message: msg,
        is_admin: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["support_messages", user?.id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    sendMutation.mutate(trimmed);
  };

  return (
    <main className="min-h-screen bg-background pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">Contact Us</h1>
          <p className="text-muted-foreground mb-8">We're here to help. Reach out anytime.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Email Card */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Mail size={20} className="text-primary" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">Email Us</h2>
                  <p className="text-xs text-muted-foreground">We typically respond within 24 hours</p>
                </div>
              </div>
              <a
                href="mailto:support@sevenstudio.digital"
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity w-fit"
              >
                <Mail size={16} />
                support@sevenstudio.digital
              </a>
            </div>

            {/* Live Support Info Card */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <MessageSquare size={20} className="text-primary" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">Live Support</h2>
                  <p className="text-xs text-muted-foreground">Chat with our support team below</p>
                </div>
              </div>
              {!user ? (
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-secondary text-foreground font-semibold text-sm hover:bg-secondary/80 transition-colors w-fit"
                >
                  Sign in to chat
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">Use the chat below to send us a message. An admin will reply as soon as possible.</p>
              )}
            </div>
          </div>

          {/* Support Chat */}
          {user && (
            <div className="mt-8 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center gap-3">
                <MessageSquare size={18} className="text-primary" />
                <h3 className="font-semibold text-foreground text-sm">Support Chat</h3>
              </div>

              <div className="h-80 overflow-y-auto p-5 space-y-3 scrollbar-hide">
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="animate-spin text-primary" size={20} />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare size={32} className="text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No messages yet. Send us a message!</p>
                  </div>
                ) : (
                  messages.map((msg: any) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2 ${msg.is_admin ? "justify-start" : "justify-end"}`}
                    >
                      {msg.is_admin && (
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                          <Shield size={12} className="text-primary" />
                        </div>
                      )}
                      <div
                        className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                          msg.is_admin
                            ? "bg-secondary text-foreground rounded-tl-md"
                            : "bg-primary text-primary-foreground rounded-tr-md"
                        }`}
                      >
                        <p>{msg.message}</p>
                        <p className={`text-[10px] mt-1 ${msg.is_admin ? "text-muted-foreground" : "text-primary-foreground/60"}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      {!msg.is_admin && (
                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                          <User size={12} className="text-primary" />
                        </div>
                      )}
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="px-5 py-4 border-t border-border flex gap-3">
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                  placeholder="Type your message..."
                  className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all placeholder:text-muted-foreground/40"
                />
                <button
                  onClick={handleSend}
                  disabled={!message.trim() || sendMutation.isPending}
                  className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {sendMutation.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default ContactPage;
