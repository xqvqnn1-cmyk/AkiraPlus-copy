import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit, Upload, Film, Tv, LayoutDashboard,
  X, Save, Loader2, ImagePlus, Play, Clock,
  Video, Image as ImageIcon, Search, ChevronRight,
  Layers, Calendar, Star, Globe, Users, AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import SupportManager from "@/components/admin/SupportManager";
import UserManager from "@/components/admin/UserManager";
import AdManager from "@/components/admin/AdManager";

type Tab = "anime" | "episodes" | "schedule" | "ads" | "users" | "support";

type ConfirmAction = {
  title: string;
  message: string;
  onConfirm: () => void;
};

const InlineConfirmDialog = ({ action, onClose }: { action: ConfirmAction; onClose: () => void }) => (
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

const AdminDashboard = () => {
  const { user } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useIsAdmin();
  const [tab, setTab] = useState<Tab>("anime");

  if (roleLoading) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <LayoutDashboard size={48} className="text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Access denied. Admin only.</p>
        </div>
      </main>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "anime", label: "Anime Series", icon: <Tv size={16} /> },
    { id: "episodes", label: "Seasons & Episodes", icon: <Film size={16} /> },
    { id: "schedule", label: "Schedule", icon: <Calendar size={16} /> },
    { id: "ads", label: "Ads", icon: <Play size={16} /> },
    { id: "users", label: "Users", icon: <Users size={16} /> },
    { id: "support", label: "Support", icon: <Clock size={16} /> },
  ];

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
              <LayoutDashboard size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Admin Panel</h1>
              <p className="text-sm text-muted-foreground">Manage anime, seasons & episodes</p>
            </div>
          </div>

          <div className="flex gap-1 mb-8 p-1 bg-secondary/50 rounded-2xl w-fit border border-border/50">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  tab === t.id
                    ? "bg-primary text-primary-foreground shadow-lg"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {tab === "anime" && <AnimeManager />}
              {tab === "episodes" && <EpisodeManager />}
              {tab === "schedule" && <ScheduleManager />}
              {tab === "ads" && <AdManager />}
              {tab === "users" && <UserManager />}
              {tab === "support" && <SupportManager />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </main>
  );
};

// ─── Shared Form Components ─────────────────────────────────
const FormInput = ({ label, icon, ...props }: { label: string; icon?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
    <div className="relative">
      {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</div>}
      <input
        {...props}
        className={`w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all placeholder:text-muted-foreground/40 ${icon ? "pl-10" : ""}`}
      />
    </div>
  </div>
);

const FormTextarea = ({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div>
    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
    <textarea
      {...props}
      className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all resize-none placeholder:text-muted-foreground/40"
    />
  </div>
);

// ─── Anime Manager ───────────────────────────────────────────

const AnimeManager = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [form, setForm] = useState({
    title: "", japanese_title: "", slug: "", description: "",
    genres: "", rating: "TV-PG", score: "0", year: String(new Date().getFullYear()),
    status: "Airing", studio: "", languages: "Japanese",
  });

  const { data: animeList = [], isLoading } = useQuery({
    queryKey: ["admin_anime"],
    queryFn: async () => {
      const { data, error } = await supabase.from("anime_series").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filteredAnime = animeList.filter((a) =>
    a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.studio && a.studio.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const uploadPoster = async (): Promise<string | null> => {
    if (!posterFile) return null;
    setUploadingPoster(true);
    const ext = posterFile.name.split(".").pop();
    const filePath = `posters/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("thumbnails").upload(filePath, posterFile, { upsert: true });
    setUploadingPoster(false);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from("thumbnails").getPublicUrl(filePath);
    return urlData.publicUrl;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      let poster_url: string | null | undefined = undefined;
      if (posterFile) poster_url = await uploadPoster();

      const payload: any = {
        title: form.title,
        japanese_title: form.japanese_title || null,
        slug: form.slug || form.title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
        description: form.description || null,
        genres: form.genres.split(",").map((g) => g.trim()).filter(Boolean),
        rating: form.rating,
        score: parseFloat(form.score) || 0,
        year: parseInt(form.year) || new Date().getFullYear(),
        status: form.status,
        studio: form.studio || null,
        languages: form.languages.split(",").map((l) => l.trim()).filter(Boolean),
      };
      if (poster_url !== undefined) payload.poster_url = poster_url;

      if (editId) {
        const { error } = await supabase.from("anime_series").update(payload).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("anime_series").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_anime"] });
      toast.success(editId ? "Anime updated!" : "Anime created!");
      resetForm();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("anime_series").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_anime"] });
      toast.success("Anime deleted!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, featured }: { id: string; featured: boolean }) => {
      const { error } = await supabase.from("anime_series").update({ featured } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_anime"] });
      queryClient.invalidateQueries({ queryKey: ["featured_anime"] });
      toast.success("Featured status updated!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setPosterFile(null);
    setPosterPreview(null);
    setForm({
      title: "", japanese_title: "", slug: "", description: "",
      genres: "", rating: "TV-PG", score: "0", year: String(new Date().getFullYear()),
      status: "Airing", studio: "", languages: "Japanese",
    });
  };

  const startEdit = (anime: any) => {
    setEditId(anime.id);
    setForm({
      title: anime.title || "", japanese_title: anime.japanese_title || "",
      slug: anime.slug || "", description: anime.description || "",
      genres: (anime.genres || []).join(", "), rating: anime.rating || "TV-PG",
      score: String(anime.score || 0), year: String(anime.year || new Date().getFullYear()),
      status: anime.status || "Airing", studio: anime.studio || "",
      languages: (anime.languages || []).join(", "),
    });
    setPosterFile(null);
    setPosterPreview(anime.poster_url || null);
    setShowForm(true);
  };

  return (
    <div>
      <AnimatePresence>
        {confirmAction && <InlineConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />}
      </AnimatePresence>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">Anime Series</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{animeList.length} titles in library</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg"
        >
          <Plus size={16} /> Add Anime
        </button>
      </div>

      {animeList.length > 0 && (
        <div className="relative mb-6">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search anime..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all placeholder:text-muted-foreground/40"
          />
        </div>
      )}

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-primary/20 bg-card p-6 mb-8 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-primary/10">
                    {editId ? <Edit size={16} className="text-primary" /> : <Plus size={16} className="text-primary" />}
                  </div>
                  <h3 className="font-semibold text-foreground text-lg">{editId ? "Edit Anime" : "New Anime"}</h3>
                </div>
                <button onClick={resetForm} className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="flex gap-6">
                {/* Poster */}
                <div className="flex-shrink-0">
                  {posterPreview ? (
                    <div className="relative w-36 h-48 rounded-xl overflow-hidden border border-border group shadow-md">
                      <img src={posterPreview} alt="Poster" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { setPosterFile(null); setPosterPreview(null); }}
                        className="absolute inset-0 flex items-center justify-center bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={20} className="text-foreground" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-36 h-48 rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-all hover:bg-primary/5 bg-background/50">
                      <ImagePlus size={28} className="text-muted-foreground mb-2" />
                      <span className="text-[10px] text-muted-foreground font-medium">Upload Poster</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setPosterFile(file);
                        setPosterPreview(URL.createObjectURL(file));
                      }} />
                    </label>
                  )}
                  {uploadingPoster && <Loader2 size={14} className="animate-spin text-primary mt-2 mx-auto" />}
                </div>

                {/* Fields */}
                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput label="Title *" type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Attack on Titan" />
                    <FormInput label="Japanese Title" type="text" value={form.japanese_title} onChange={(e) => setForm({ ...form, japanese_title: e.target.value })} placeholder="進撃の巨人" icon={<Globe size={14} />} />
                    <FormInput label="Slug (auto)" type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
                    <FormInput label="Studio" type="text" value={form.studio} onChange={(e) => setForm({ ...form, studio: e.target.value })} placeholder="MAPPA" />
                    <FormInput label="Year" type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} icon={<Calendar size={14} />} />
                    
                    <FormInput label="Genres (comma-sep)" type="text" value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} placeholder="Action, Fantasy" />
                    <FormInput label="Languages (comma-sep)" type="text" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Japanese, English" />
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Status</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all"
                      >
                        <option value="Airing">Airing</option>
                        <option value="Completed">Completed</option>
                        <option value="Upcoming">Upcoming</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Rating</label>
                      <select
                        value={form.rating}
                        onChange={(e) => setForm({ ...form, rating: e.target.value })}
                        className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all"
                      >
                        {["TV-PG", "TV-14", "TV-MA", "G", "PG", "PG-13", "R"].map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="A brief synopsis..." />
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => saveMutation.mutate()}
                      disabled={!form.title || saveMutation.isPending || uploadingPoster}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-lg"
                    >
                      {saveMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {editId ? "Update" : "Create"}
                    </button>
                    <button onClick={resetForm} className="px-6 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      {isLoading ? (
        <div className="text-center py-12"><Loader2 className="animate-spin text-primary mx-auto" size={24} /></div>
      ) : filteredAnime.length === 0 && !searchTerm ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border bg-card/50">
          <Tv size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No anime added yet</p>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="mt-3 text-primary text-sm font-semibold hover:underline">
            Add your first anime →
          </button>
        </div>
      ) : filteredAnime.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No results for "{searchTerm}"</div>
      ) : (
        <div className="grid gap-3">
          {filteredAnime.map((anime) => (
            <motion.div
              key={anime.id}
              layout
              className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all group hover:shadow-md"
            >
              {anime.poster_url ? (
                <img src={anime.poster_url} alt={anime.title} className="w-14 h-[72px] rounded-lg object-cover flex-shrink-0 shadow-sm" />
              ) : (
                <div className="w-14 h-[72px] rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <ImagePlus size={18} className="text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-foreground text-sm">{anime.title}</h3>
                  {(anime as any).featured && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                      <Star size={10} /> Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                  {anime.studio && <span>{anime.studio}</span>}
                  {anime.year && <span>· {anime.year}</span>}
                  {anime.status && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      anime.status === "Airing" ? "bg-green-500/10 text-green-400" :
                      anime.status === "Completed" ? "bg-blue-500/10 text-blue-400" :
                      "bg-yellow-500/10 text-yellow-400"
                    }`}>
                      {anime.status}
                    </span>
                  )}
                </p>
                {anime.genres && anime.genres.length > 0 && (
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {anime.genres.slice(0, 3).map((g) => (
                      <span key={g} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{g}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => toggleFeaturedMutation.mutate({ id: anime.id, featured: !(anime as any).featured })}
                  className={`p-2.5 rounded-xl transition-colors ${
                    (anime as any).featured
                      ? "bg-primary/10 text-primary hover:bg-primary/20"
                      : "hover:bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                  title={(anime as any).featured ? "Remove from featured" : "Set as featured"}
                >
                  <Star size={14} />
                </button>
                <button onClick={() => startEdit(anime)} className="p-2.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Edit">
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => setConfirmAction({ title: "Delete Anime", message: `Delete "${anime.title}"? This will remove all seasons and episodes.`, onConfirm: () => deleteMutation.mutate(anime.id) })}
                  className="p-2.5 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

// Duration parsing helpers (supports "mm:ss" or plain minutes)
const parseDurationToSeconds = (val: string): number => {
  if (val.includes(":")) {
    const [m, s] = val.split(":").map(Number);
    return (m || 0) * 60 + (s || 0);
  }
  return (parseInt(val) || 0) * 60;
};
const parseDurationToMinutes = (val: string): number => {
  return Math.round(parseDurationToSeconds(val) / 60) || 1;
};

// ─── Episode Manager ─────────────────────────────────────────

const EpisodeManager = () => {
  const queryClient = useQueryClient();
  const [selectedAnime, setSelectedAnime] = useState("");
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [selectedSeason, setSelectedSeason] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editEpisodeId, setEditEpisodeId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", episode_number: "1", duration_minutes: "24", skip_intro_start: "", skip_intro_end: "" });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [animeSearch, setAnimeSearch] = useState("");
  const [showAnimeDropdown, setShowAnimeDropdown] = useState(false);

  const { data: animeList = [] } = useQuery({
    queryKey: ["admin_anime_episodes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("anime_series").select("*").order("title");
      if (error) throw error;
      return data;
    },
  });

  const selectedAnimeData = animeList.find((a) => a.id === selectedAnime);

  const filteredAnimeList = animeList.filter((a) =>
    a.title.toLowerCase().includes(animeSearch.toLowerCase())
  );

  const { data: seasons = [] } = useQuery({
    queryKey: ["admin_seasons", selectedAnime],
    queryFn: async () => {
      if (!selectedAnime) return [];
      const { data, error } = await supabase.from("anime_seasons").select("*").eq("anime_id", selectedAnime).order("season_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAnime,
  });

  useEffect(() => {
    if (seasons.length > 0 && !selectedSeason) {
      setSelectedSeason(seasons[0].id);
    }
  }, [seasons, selectedSeason]);

  const { data: episodes = [], isLoading: episodesLoading } = useQuery({
    queryKey: ["admin_episodes", selectedSeason],
    queryFn: async () => {
      if (!selectedSeason) return [];
      const { data, error } = await supabase.from("anime_episodes").select("*").eq("season_id", selectedSeason).order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedSeason,
  });

  const addSeasonMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAnime) throw new Error("Select an anime first");
      const nextNumber = seasons.length > 0 ? Math.max(...seasons.map((s) => s.season_number)) + 1 : 1;
      const { data, error } = await supabase.from("anime_seasons").insert({
        anime_id: selectedAnime,
        season_number: nextNumber,
        title: `Season ${nextNumber}`,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin_seasons", selectedAnime] });
      if (data) setSelectedSeason(data.id);
      toast.success("Season added!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteSeasonMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("anime_seasons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_seasons", selectedAnime] });
      setSelectedSeason("");
      toast.success("Season deleted!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveEpisodeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSeason) throw new Error("Select a season");
      setUploading(true);

      let thumbnail_url: string | null = null;
      let video_path: string | null = null;

      try {
        if (thumbnailFile) {
          setUploadStep("Uploading thumbnail...");
          const ext = thumbnailFile.name.split(".").pop();
          const filePath = `episode-thumbs/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error } = await supabase.storage.from("thumbnails").upload(filePath, thumbnailFile, { upsert: true });
          if (error) throw new Error("Thumbnail upload failed: " + error.message);
          const { data: urlData } = supabase.storage.from("thumbnails").getPublicUrl(filePath);
          thumbnail_url = urlData.publicUrl;
        }

        if (videoFile) {
          setUploadStep("Uploading video...");
          setUploadProgress(0);
          const ext = videoFile.name.split(".").pop();
          const filePath = `${selectedAnime}/${selectedSeason}/${Date.now()}.${ext}`;
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token || "";

          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            const url = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/videos/${filePath}`;

            xhr.upload.addEventListener("progress", (e) => {
              if (e.lengthComputable) {
                setUploadProgress(Math.round((e.loaded / e.total) * 100));
              }
            });
            xhr.addEventListener("load", () => {
              if (xhr.status >= 200 && xhr.status < 300) resolve();
              else reject(new Error("Video upload failed: " + xhr.responseText));
            });
            xhr.addEventListener("error", () => reject(new Error("Video upload network error")));

            xhr.open("POST", url);
            xhr.setRequestHeader("Authorization", `Bearer ${token}`);
            xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
            xhr.setRequestHeader("x-upsert", "true");
            xhr.setRequestHeader("Cache-Control", "max-age=3600");
            xhr.send(videoFile);
          });

          video_path = filePath;
          setUploadProgress(100);
        }

        setUploadStep("Saving episode...");

        const basePayload: any = {
          title: form.title,
          description: form.description || null,
          episode_number: parseInt(form.episode_number) || 1,
          duration_minutes: parseDurationToMinutes(form.duration_minutes),
          duration_seconds: parseDurationToSeconds(form.duration_minutes),
          skip_intro_start: form.skip_intro_start ? parseInt(form.skip_intro_start) : null,
          skip_intro_end: form.skip_intro_end ? parseInt(form.skip_intro_end) : null,
        };
        if (thumbnail_url) basePayload.thumbnail_url = thumbnail_url;
        if (video_path) basePayload.video_path = video_path;

        if (editEpisodeId) {
          const { error } = await supabase.from("anime_episodes").update(basePayload).eq("id", editEpisodeId);
          if (error) throw error;
        } else {
          basePayload.season_id = selectedSeason;
          // Check if episode_number already exists and find next available
          const { data: existing } = await supabase
            .from("anime_episodes")
            .select("episode_number")
            .eq("season_id", selectedSeason)
            .eq("episode_number", basePayload.episode_number);
          if (existing && existing.length > 0) {
            const { data: allEps } = await supabase
              .from("anime_episodes")
              .select("episode_number")
              .eq("season_id", selectedSeason)
              .order("episode_number", { ascending: false })
              .limit(1);
            basePayload.episode_number = (allEps?.[0]?.episode_number || 0) + 1;
          }
          const { error } = await supabase.from("anime_episodes").insert(basePayload);
          if (error) throw error;
        }
      } finally {
        setUploading(false);
        setUploadStep("");
        setUploadProgress(0);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_episodes", selectedSeason] });
      toast.success(editEpisodeId ? "Episode updated!" : "Episode added!");
      resetEpisodeForm();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteEpisodeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("anime_episodes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_episodes", selectedSeason] });
      toast.success("Episode deleted!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetEpisodeForm = () => {
    setShowForm(false);
    setEditEpisodeId(null);
    setForm({ title: "", description: "", episode_number: String((episodes?.length || 0) + 1), duration_minutes: "24", skip_intro_start: "", skip_intro_end: "" });
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setVideoFile(null);
  };

  const startEditEpisode = (ep: any) => {
    setEditEpisodeId(ep.id);
    setForm({
      title: ep.title || "",
      description: ep.description || "",
      episode_number: String(ep.episode_number),
      duration_minutes: ep.duration_seconds ? `${Math.floor(ep.duration_seconds / 60)}:${(ep.duration_seconds % 60).toString().padStart(2, "0")}` : String(ep.duration_minutes || 24),
      skip_intro_start: ep.skip_intro_start ? String(ep.skip_intro_start) : "",
      skip_intro_end: ep.skip_intro_end ? String(ep.skip_intro_end) : "",
    });
    setThumbnailFile(null);
    setThumbnailPreview(ep.thumbnail_url || null);
    setVideoFile(null);
    setShowForm(true);
  };

  return (
    <div>
      <AnimatePresence>
        {confirmAction && <InlineConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />}
      </AnimatePresence>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">Seasons & Episodes</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Select an anime, then manage seasons and episodes</p>
        </div>
      </div>

      {/* Anime Selector */}
      <div className="mb-6">
        <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Select Anime</label>
        <div className="relative">
          <div
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground cursor-pointer flex items-center justify-between hover:border-primary/30 transition-colors"
            onClick={() => setShowAnimeDropdown(!showAnimeDropdown)}
          >
            {selectedAnimeData ? (
              <div className="flex items-center gap-3">
                {selectedAnimeData.poster_url && (
                  <img src={selectedAnimeData.poster_url} alt="" className="w-8 h-10 rounded object-cover" />
                )}
                <div>
                  <p className="font-medium">{selectedAnimeData.title}</p>
                  <p className="text-[10px] text-muted-foreground">{selectedAnimeData.studio} · {selectedAnimeData.year}</p>
                </div>
              </div>
            ) : (
              <span className="text-muted-foreground">Choose an anime...</span>
            )}
            <ChevronRight size={16} className={`text-muted-foreground transition-transform ${showAnimeDropdown ? "rotate-90" : ""}`} />
          </div>

          <AnimatePresence>
            {showAnimeDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-72 flex flex-col"
              >
                <div className="p-2 border-b border-border">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      autoFocus
                      value={animeSearch}
                      onChange={(e) => setAnimeSearch(e.target.value)}
                      placeholder="Search anime..."
                      className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40 placeholder:text-muted-foreground/40"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
                <div className="overflow-y-auto flex-1">
                  {filteredAnimeList.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">No anime found</p>
                  ) : (
                    filteredAnimeList.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setSelectedAnime(a.id);
                          setSelectedSeason("");
                          setShowAnimeDropdown(false);
                          setAnimeSearch("");
                          resetEpisodeForm();
                        }}
                        className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-secondary/80 transition-colors ${
                          selectedAnime === a.id ? "bg-primary/10 border-l-2 border-primary" : ""
                        }`}
                      >
                        {a.poster_url ? (
                          <img src={a.poster_url} alt="" className="w-8 h-10 rounded object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-8 h-10 rounded bg-secondary flex items-center justify-center flex-shrink-0">
                            <Tv size={12} className="text-muted-foreground" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                          <p className="text-[10px] text-muted-foreground">{a.studio || "Unknown"} · {a.year || "N/A"}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Seasons bar */}
      {selectedAnime && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Layers size={12} /> Seasons
            </label>
            <button
              onClick={() => addSeasonMutation.mutate()}
              disabled={addSeasonMutation.isPending}
              className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              {addSeasonMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
              Add Season
            </button>
          </div>

          {seasons.length === 0 ? (
            <div className="text-center py-8 rounded-xl border border-dashed border-border bg-card/50">
              <Layers size={24} className="text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-2">No seasons yet</p>
              <button
                onClick={() => addSeasonMutation.mutate()}
                disabled={addSeasonMutation.isPending}
                className="text-primary text-sm font-semibold hover:underline"
              >
                Create Season 1 →
              </button>
            </div>
          ) : (
            <div className="flex gap-2 flex-wrap">
              {seasons.map((s) => (
                <div key={s.id} className="relative group">
                  <button
                    onClick={() => { setSelectedSeason(s.id); resetEpisodeForm(); }}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      selectedSeason === s.id
                        ? "bg-primary text-primary-foreground shadow-lg"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
                    }`}
                  >
                    Season {s.season_number}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmAction({ title: "Delete Season", message: `Delete Season ${s.season_number} and all its episodes?`, onConfirm: () => deleteSeasonMutation.mutate(s.id) });
                    }}
                    className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                    title="Delete season"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Episodes Section */}
      {selectedSeason && (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Film size={16} className="text-primary" />
              <h3 className="font-semibold text-foreground">Episodes</h3>
              <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-full">{episodes.length}</span>
            </div>
            <button
              onClick={() => {
                resetEpisodeForm();
                setForm({ title: "", description: "", episode_number: String(episodes.length + 1), duration_minutes: "24", skip_intro_start: "", skip_intro_end: "" });
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg"
            >
              <Plus size={14} /> Add Episode
            </button>
          </div>

          {/* Episode Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-primary/20 bg-card p-6 mb-6 shadow-lg">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-primary/10">
                        {editEpisodeId ? <Edit size={14} className="text-primary" /> : <Plus size={14} className="text-primary" />}
                      </div>
                      <h4 className="font-semibold text-foreground">{editEpisodeId ? "Edit Episode" : "New Episode"}</h4>
                    </div>
                    <button onClick={resetEpisodeForm} className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <FormInput label="Episode #" type="number" value={form.episode_number} onChange={(e) => setForm({ ...form, episode_number: e.target.value })} />
                    <div className="md:col-span-2">
                      <FormInput label="Title *" type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="The Beginning" />
                    </div>
                    <FormInput label="Duration" type="text" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} icon={<Clock size={14} />} placeholder="Auto-detected" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <FormInput label="Skip Intro Start (sec)" type="number" value={form.skip_intro_start} onChange={(e) => setForm({ ...form, skip_intro_start: e.target.value })} placeholder="e.g. 0" />
                    <FormInput label="Skip Intro End (sec)" type="number" value={form.skip_intro_end} onChange={(e) => setForm({ ...form, skip_intro_end: e.target.value })} placeholder="e.g. 90" />
                    <div className="flex items-end">
                      <p className="text-[10px] text-muted-foreground pb-2">Leave empty if no intro to skip</p>
                    </div>
                  </div>
                  <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Episode synopsis..." />

                  {/* Media uploads */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 pt-5 border-t border-border">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <ImageIcon size={12} /> Thumbnail
                      </label>
                      {thumbnailPreview ? (
                        <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-border group shadow-sm">
                          <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => { setThumbnailFile(null); setThumbnailPreview(null); }}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-background/80 text-foreground hover:bg-background opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full aspect-video rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-all hover:bg-primary/5 bg-background/30">
                          <ImageIcon size={24} className="text-muted-foreground mb-1.5" />
                          <span className="text-xs text-muted-foreground">Click to upload</span>
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setThumbnailFile(f);
                            setThumbnailPreview(URL.createObjectURL(f));
                          }} />
                        </label>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Video size={12} /> Video File
                      </label>
                      {videoFile ? (
                        <div className="w-full aspect-video rounded-xl border border-border bg-card flex flex-col items-center justify-center shadow-sm">
                          <Video size={28} className="text-primary mb-2" />
                          <p className="text-xs font-medium text-foreground">{videoFile.name}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{(videoFile.size / 1024 / 1024).toFixed(1)} MB</p>
                          <button onClick={() => setVideoFile(null)} className="text-[10px] text-destructive mt-2 hover:underline font-medium">Remove</button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full aspect-video rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-all hover:bg-primary/5 bg-background/30">
                          <Upload size={24} className="text-muted-foreground mb-1.5" />
                          <span className="text-xs text-muted-foreground">Click to upload</span>
                          <span className="text-[10px] text-muted-foreground/60 mt-0.5">MP4, WebM, MKV · Up to 40GB</span>
                          <input type="file" accept="video/*" className="hidden" onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            setVideoFile(file);
                            if (file) {
                              const video = document.createElement("video");
                              video.preload = "metadata";
                              video.onloadedmetadata = () => {
                                const totalSecs = Math.round(video.duration);
                                const mins = Math.floor(totalSecs / 60);
                                const secs = totalSecs % 60;
                                setForm((f) => ({ ...f, duration_minutes: `${mins}:${secs.toString().padStart(2, "0")}` }));

                                // Auto-generate thumbnail from video at 10% mark
                                if (!thumbnailFile && !thumbnailPreview) {
                                  video.currentTime = Math.min(video.duration * 0.1, 5);
                                }
                              };
                              video.onseeked = () => {
                                try {
                                  const canvas = document.createElement("canvas");
                                  canvas.width = video.videoWidth || 640;
                                  canvas.height = video.videoHeight || 360;
                                  const ctx = canvas.getContext("2d");
                                  if (ctx) {
                                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                                    canvas.toBlob((blob) => {
                                      if (blob) {
                                        const thumbFile = new File([blob], "auto-thumb.jpg", { type: "image/jpeg" });
                                        setThumbnailFile(thumbFile);
                                        setThumbnailPreview(URL.createObjectURL(blob));
                                      }
                                      URL.revokeObjectURL(video.src);
                                    }, "image/jpeg", 0.85);
                                  } else {
                                    URL.revokeObjectURL(video.src);
                                  }
                                } catch {
                                  URL.revokeObjectURL(video.src);
                                }
                              };
                              video.src = URL.createObjectURL(file);
                            }
                          }} />
                        </label>
                      )}
                    </div>
                  </div>

                  {uploading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        <Loader2 size={16} className="animate-spin text-primary" />
                        <span className="text-sm text-foreground font-medium flex-1">{uploadStep}</span>
                        {uploadStep.includes("video") && uploadProgress > 0 && (
                          <span className="text-xs font-bold text-primary">{uploadProgress}%</span>
                        )}
                      </div>
                      {uploadStep.includes("video") && (
                        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-primary rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      )}
                    </motion.div>
                  )}

                  <div className="flex gap-3 mt-5">
                    <button
                      onClick={() => saveEpisodeMutation.mutate()}
                      disabled={!form.title || uploading}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-lg"
                    >
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {editEpisodeId ? "Update Episode" : "Add Episode"}
                    </button>
                    <button onClick={resetEpisodeForm} className="px-6 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Episode list */}
          {episodesLoading ? (
            <div className="text-center py-8"><Loader2 className="animate-spin text-primary mx-auto" size={24} /></div>
          ) : episodes.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border border-dashed border-border bg-card/50">
              <Film size={36} className="text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No episodes yet</p>
              <p className="text-xs text-muted-foreground mt-1">Click "Add Episode" to create your first one</p>
            </div>
          ) : (
            <div className="grid gap-2">
              {episodes.map((ep, i) => (
                <motion.div
                  key={ep.id}
                  layout
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border hover:border-primary/20 transition-all group hover:shadow-sm"
                >
                  <div className="w-24 aspect-video rounded-lg overflow-hidden bg-secondary flex-shrink-0 shadow-sm">
                    {ep.thumbnail_url ? (
                      <img src={ep.thumbnail_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play size={14} className="text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">E{ep.episode_number}</span>
                      <span className="text-sm font-medium text-foreground line-clamp-1">{ep.title}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {ep.duration_minutes && (
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Clock size={10} /> {(ep as any).duration_seconds ? `${Math.floor((ep as any).duration_seconds / 60)}m ${((ep as any).duration_seconds % 60).toString().padStart(2, "0")}s` : `${ep.duration_minutes}m`}
                        </span>
                      )}
                      <span className={`flex items-center gap-1 text-[11px] font-medium ${ep.video_path ? "text-green-400" : "text-muted-foreground/50"}`}>
                        <Video size={10} /> {ep.video_path ? "Video ✓" : "No video"}
                      </span>
                      {ep.thumbnail_url && (
                        <span className="flex items-center gap-1 text-[11px] text-blue-400 font-medium">
                          <ImageIcon size={10} /> Thumb ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => startEditEpisode(ep)} className="p-2.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Edit">
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => setConfirmAction({ title: "Delete Episode", message: `Delete "${ep.title}"?`, onConfirm: () => deleteEpisodeMutation.mutate(ep.id) })}
                      className="p-2.5 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {!selectedAnime && (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border bg-card/50">
          <Tv size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Select an anime above to manage its episodes</p>
        </div>
      )}
    </div>
  );
};

// ── Schedule Manager ──────────────────────────────────────────
const ScheduleManager = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [animeId, setAnimeId] = useState("");
  const [title, setTitle] = useState("");
  const [episodeLabel, setEpisodeLabel] = useState("");
  const [airDate, setAirDate] = useState("");
  const [airTime, setAirTime] = useState("");
  const [description, setDescription] = useState("");

  const { data: animeList = [] } = useQuery({
    queryKey: ["admin_anime_schedule_list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("anime_series").select("id, title, slug").order("title");
      if (error) throw error;
      return data;
    },
  });

  const { data: scheduleItems = [], isLoading } = useQuery({
    queryKey: ["admin_schedule"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_schedule")
        .select("*, anime_series:anime_id(title)")
        .order("air_date", { ascending: true })
        .order("air_time", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!animeId || !title || !airDate) throw new Error("Fill required fields");
      const payload: any = {
        anime_id: animeId,
        title,
        episode_label: episodeLabel || null,
        air_date: airDate,
        air_time: airTime || null,
        description: description || null,
      };
      if (editId) {
        const { error } = await supabase.from("anime_schedule").update(payload).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("anime_schedule").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_schedule"] });
      toast.success(editId ? "Schedule updated!" : "Schedule added!");
      resetForm();
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("anime_schedule").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_schedule"] });
      toast.success("Schedule entry deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setAnimeId("");
    setTitle("");
    setEpisodeLabel("");
    setAirDate("");
    setAirTime("");
    setDescription("");
  };

  const editItem = (item: any) => {
    setEditId(item.id);
    setAnimeId(item.anime_id);
    setTitle(item.title);
    setEpisodeLabel(item.episode_label || "");
    setAirDate(item.air_date);
    setAirTime(item.air_time || "");
    setDescription(item.description || "");
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {confirmAction && <InlineConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />}
      </AnimatePresence>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold text-foreground">Anime Schedule</h2>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus size={16} /> Add Entry
        </button>
      </div>

      {showForm && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Anime *</label>
              <select
                value={animeId}
                onChange={(e) => {
                  setAnimeId(e.target.value);
                  const a = animeList.find((x) => x.id === e.target.value);
                  if (a && !title) setTitle(a.title);
                }}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
              >
                <option value="">Select anime...</option>
                {animeList.map((a) => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Title *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
                placeholder="e.g. Attack on Titan Episode 5"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Episode Label</label>
              <input
                value={episodeLabel}
                onChange={(e) => setEpisodeLabel(e.target.value)}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
                placeholder="e.g. Episode 5 / S2 E3"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Air Date *</label>
              <input
                type="date"
                value={airDate}
                onChange={(e) => setAirDate(e.target.value)}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Air Time</label>
              <input
                type="time"
                value={airTime}
                onChange={(e) => setAirTime(e.target.value)}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none"
                placeholder="Brief description..."
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {saveMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {editId ? "Update" : "Add"}
            </button>
            <button onClick={resetForm} className="px-4 py-2 rounded-xl bg-secondary text-foreground text-sm hover:bg-secondary/80">
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" size={24} /></div>
      ) : scheduleItems.length === 0 ? (
        <div className="text-center py-12 rounded-2xl bg-secondary/30 border border-border">
          <Calendar size={32} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No schedule entries yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {scheduleItems.map((item: any) => (
            <div key={item.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
              <div className="flex-shrink-0 w-20 text-center">
                <p className="text-xs font-bold text-primary">{item.air_date}</p>
                {item.air_time && <p className="text-[10px] text-muted-foreground">{item.air_time.slice(0, 5)}</p>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground line-clamp-1">{item.title}</p>
                {item.episode_label && <p className="text-xs text-primary">{item.episode_label}</p>}
                <p className="text-[10px] text-muted-foreground">{(item.anime_series as any)?.title || ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => editItem(item)} className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground">
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => setConfirmAction({ title: "Delete Schedule", message: "Delete this schedule entry?", onConfirm: () => deleteMutation.mutate(item.id) })}
                  className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-destructive"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
