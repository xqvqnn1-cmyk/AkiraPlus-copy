import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit, Upload, Film, Tv, LayoutDashboard,
  X, Save, Loader2, ImagePlus, ChevronDown, Play, Clock,
  Hash, FileText, Video, Image as ImageIcon, Check,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type Tab = "anime" | "episodes";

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
  ];

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-primary/10">
              <LayoutDashboard size={22} className="text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">Manage anime, seasons & episodes</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-6 mb-8 p-1 bg-secondary/50 rounded-2xl w-fit">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  tab === t.id
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:text-foreground"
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
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </main>
  );
};

// ─── Shared Input Component ─────────────────────────────────
const FormInput = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
    <input
      {...props}
      className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all placeholder:text-muted-foreground/50"
    />
  </div>
);

const FormSelect = ({ label, children, ...props }: { label: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <div>
    <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
    <select
      {...props}
      className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all appearance-none"
    />
  </div>
);

const FormTextarea = ({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div>
    <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
    <textarea
      {...props}
      className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all resize-none placeholder:text-muted-foreground/50"
    />
  </div>
);

// ─── Anime Manager ───────────────────────────────────────────

const AnimeManager = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [uploadingPoster, setUploadingPoster] = useState(false);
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
    onError: (e) => toast.error(e.message),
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
    onError: (e) => toast.error(e.message),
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">Anime Series</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{animeList.length} titles</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
        >
          <Plus size={16} /> Add Anime
        </button>
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-border bg-card p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-foreground text-lg">{editId ? "Edit Anime" : "New Anime"}</h3>
                <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><X size={18} /></button>
              </div>

              <div className="flex gap-6">
                {/* Poster */}
                <div className="flex-shrink-0">
                  {posterPreview ? (
                    <div className="relative w-32 h-44 rounded-xl overflow-hidden border border-border group">
                      <img src={posterPreview} alt="Poster" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { setPosterFile(null); setPosterPreview(null); }}
                        className="absolute inset-0 flex items-center justify-center bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={18} className="text-foreground" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-32 h-44 rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-colors bg-background/50">
                      <ImagePlus size={24} className="text-muted-foreground mb-2" />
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
                    <FormInput label="Japanese Title" type="text" value={form.japanese_title} onChange={(e) => setForm({ ...form, japanese_title: e.target.value })} placeholder="進撃の巨人" />
                    <FormInput label="Slug (auto)" type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
                    <FormInput label="Studio" type="text" value={form.studio} onChange={(e) => setForm({ ...form, studio: e.target.value })} placeholder="MAPPA" />
                    <FormInput label="Year" type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
                    <FormInput label="Score (0-10)" type="number" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
                    <FormInput label="Genres (comma-sep)" type="text" value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} placeholder="Action, Fantasy" />
                    <FormInput label="Languages (comma-sep)" type="text" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Japanese, English" />
                    <FormSelect label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="Airing">Airing</option>
                      <option value="Completed">Completed</option>
                      <option value="Upcoming">Upcoming</option>
                    </FormSelect>
                    <FormSelect label="Rating" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                      {["TV-PG", "TV-14", "TV-MA", "G", "PG", "PG-13", "R"].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </FormSelect>
                  </div>
                  <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="A brief synopsis..." />
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => saveMutation.mutate()}
                      disabled={!form.title || saveMutation.isPending || uploadingPoster}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-md"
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
      ) : animeList.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <Tv size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No anime added yet</p>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="mt-3 text-primary text-sm font-semibold hover:underline">
            Add your first anime →
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {animeList.map((anime) => (
            <motion.div
              key={anime.id}
              layout
              className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors group"
            >
              {anime.poster_url ? (
                <img src={anime.poster_url} alt={anime.title} className="w-12 h-16 rounded-lg object-cover flex-shrink-0" />
              ) : (
                <div className="w-12 h-16 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <ImagePlus size={16} className="text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground text-sm">{anime.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                  {anime.studio && <span>{anime.studio}</span>}
                  {anime.year && <span>· {anime.year}</span>}
                  {anime.status && <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${anime.status === "Airing" ? "bg-green-500/10 text-green-400" : anime.status === "Completed" ? "bg-blue-500/10 text-blue-400" : "bg-yellow-500/10 text-yellow-400"}`}>{anime.status}</span>}
                </p>
              </div>
              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => startEdit(anime)} className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => { if (confirm("Delete this anime?")) deleteMutation.mutate(anime.id); }}
                  className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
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

// ─── Episode Manager (Unified with Video Upload) ─────────────

const EpisodeManager = () => {
  const queryClient = useQueryClient();
  const [selectedAnime, setSelectedAnime] = useState("");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editEpisodeId, setEditEpisodeId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", episode_number: "1", duration_minutes: "24" });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState("");

  const { data: animeList = [] } = useQuery({
    queryKey: ["admin_anime"],
    queryFn: async () => {
      const { data, error } = await supabase.from("anime_series").select("*").order("title");
      if (error) throw error;
      return data;
    },
  });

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
      const { error } = await supabase.from("anime_seasons").insert({
        anime_id: selectedAnime,
        season_number: nextNumber,
        title: `Season ${nextNumber}`,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_seasons"] });
      toast.success("Season added!");
    },
    onError: (e) => toast.error(e.message),
  });

  const saveEpisodeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSeason) throw new Error("Select a season");
      setUploading(true);

      let thumbnail_url: string | null = null;
      let video_path: string | null = null;

      // Upload thumbnail if provided
      if (thumbnailFile) {
        setUploadStep("Uploading thumbnail...");
        const ext = thumbnailFile.name.split(".").pop();
        const filePath = `episode-thumbs/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("thumbnails").upload(filePath, thumbnailFile, { upsert: true });
        if (error) throw new Error("Thumbnail upload failed: " + error.message);
        const { data: urlData } = supabase.storage.from("thumbnails").getPublicUrl(filePath);
        thumbnail_url = urlData.publicUrl;
      }

      // Upload video if provided
      if (videoFile) {
        setUploadStep("Uploading video...");
        const ext = videoFile.name.split(".").pop();
        const filePath = `${selectedAnime}/${selectedSeason}/${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("videos").upload(filePath, videoFile, { cacheControl: "3600", upsert: true });
        if (error) throw new Error("Video upload failed: " + error.message);
        video_path = filePath;
      }

      setUploadStep("Saving episode...");

      if (editEpisodeId) {
        // Update existing episode
        const updatePayload: any = {
          title: form.title,
          description: form.description || null,
          episode_number: parseInt(form.episode_number) || 1,
          duration_minutes: parseInt(form.duration_minutes) || 24,
        };
        if (thumbnail_url) updatePayload.thumbnail_url = thumbnail_url;
        if (video_path) updatePayload.video_path = video_path;

        const { error } = await supabase.from("anime_episodes").update(updatePayload).eq("id", editEpisodeId);
        if (error) throw error;
      } else {
        // Insert new episode
        const insertPayload: any = {
          season_id: selectedSeason,
          title: form.title,
          description: form.description || null,
          episode_number: parseInt(form.episode_number) || 1,
          duration_minutes: parseInt(form.duration_minutes) || 24,
        };
        if (thumbnail_url) insertPayload.thumbnail_url = thumbnail_url;
        if (video_path) insertPayload.video_path = video_path;

        const { error } = await supabase.from("anime_episodes").insert(insertPayload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_episodes"] });
      toast.success(editEpisodeId ? "Episode updated!" : "Episode added!");
      resetEpisodeForm();
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => {
      setUploading(false);
      setUploadStep("");
    },
  });

  const deleteEpisodeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("anime_episodes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_episodes"] });
      toast.success("Episode deleted!");
    },
    onError: (e) => toast.error(e.message),
  });

  const resetEpisodeForm = () => {
    setShowForm(false);
    setEditEpisodeId(null);
    setForm({ title: "", description: "", episode_number: String(episodes.length + 1), duration_minutes: "24" });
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
      duration_minutes: String(ep.duration_minutes || 24),
    });
    setThumbnailFile(null);
    setThumbnailPreview(ep.thumbnail_url || null);
    setVideoFile(null);
    setShowForm(true);
  };

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-1">Seasons & Episodes</h2>
      <p className="text-xs text-muted-foreground mb-6">Select an anime and season, then manage episodes with optional video & thumbnail uploads.</p>

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <FormSelect label="Select Anime" value={selectedAnime} onChange={(e) => { setSelectedAnime(e.target.value); setSelectedSeason(""); resetEpisodeForm(); }}>
          <option value="">Choose an anime...</option>
          {animeList.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </FormSelect>
        <div>
          <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">Season</label>
          <div className="flex gap-2">
            <select
              value={selectedSeason}
              onChange={(e) => { setSelectedSeason(e.target.value); resetEpisodeForm(); }}
              disabled={!selectedAnime}
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all disabled:opacity-50"
            >
              <option value="">Choose a season...</option>
              {seasons.map((s) => <option key={s.id} value={s.id}>Season {s.season_number}{s.title && s.title !== `Season ${s.season_number}` ? ` — ${s.title}` : ""}</option>)}
            </select>
            {selectedAnime && (
              <button
                onClick={() => addSeasonMutation.mutate()}
                disabled={addSeasonMutation.isPending}
                className="px-3 py-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                title="Add Season"
              >
                {addSeasonMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Episodes Section */}
      {selectedSeason && (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Film size={16} className="text-primary" />
              <h3 className="font-semibold text-foreground">Episodes</h3>
              <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{episodes.length}</span>
            </div>
            <button
              onClick={() => {
                resetEpisodeForm();
                setForm({ title: "", description: "", episode_number: String(episodes.length + 1), duration_minutes: "24" });
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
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
                <div className="rounded-2xl border border-border bg-card p-6 mb-6">
                  <div className="flex items-center justify-between mb-5">
                    <h4 className="font-semibold text-foreground">{editEpisodeId ? "Edit Episode" : "New Episode"}</h4>
                    <button onClick={resetEpisodeForm} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><X size={16} /></button>
                  </div>

                  {/* Episode details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="md:col-span-1">
                      <FormInput label="Episode #" type="number" value={form.episode_number} onChange={(e) => setForm({ ...form, episode_number: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <FormInput label="Title *" type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="The Beginning" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <FormInput label="Duration (min)" type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
                    <div className="md:col-span-2">
                      <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Episode synopsis..." />
                    </div>
                  </div>

                  {/* Media uploads */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 pt-5 border-t border-border">
                    {/* Thumbnail */}
                    <div>
                      <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <ImageIcon size={12} /> Thumbnail (optional)
                      </label>
                      {thumbnailPreview ? (
                        <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-border group">
                          <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => { setThumbnailFile(null); setThumbnailPreview(null); }}
                            className="absolute top-2 right-2 p-1 rounded-lg bg-background/80 text-foreground hover:bg-background opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full aspect-video rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-colors bg-background/30">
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

                    {/* Video */}
                    <div>
                      <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Video size={12} /> Video File (optional)
                      </label>
                      {videoFile ? (
                        <div className="w-full aspect-video rounded-xl border border-border bg-background/30 flex flex-col items-center justify-center">
                          <Video size={28} className="text-primary mb-2" />
                          <p className="text-xs font-medium text-foreground">{videoFile.name}</p>
                          <p className="text-[10px] text-muted-foreground">{(videoFile.size / 1024 / 1024).toFixed(1)} MB</p>
                          <button onClick={() => setVideoFile(null)} className="text-[10px] text-destructive mt-1.5 hover:underline">Remove</button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full aspect-video rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-colors bg-background/30">
                          <Upload size={24} className="text-muted-foreground mb-1.5" />
                          <span className="text-xs text-muted-foreground">Click to upload</span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">MP4, WebM, MKV</span>
                          <input type="file" accept="video/*" className="hidden" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Upload progress */}
                  {uploading && (
                    <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-3">
                      <Loader2 size={16} className="animate-spin text-primary" />
                      <span className="text-sm text-foreground">{uploadStep}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 mt-5">
                    <button
                      onClick={() => saveEpisodeMutation.mutate()}
                      disabled={!form.title || uploading}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-md"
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
            <div className="text-center py-12 rounded-2xl border border-dashed border-border">
              <Film size={36} className="text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No episodes yet</p>
              <p className="text-xs text-muted-foreground mt-1">Click "Add Episode" to create your first one</p>
            </div>
          ) : (
            <div className="grid gap-2">
              {episodes.map((ep) => (
                <motion.div
                  key={ep.id}
                  layout
                  className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors group"
                >
                  {/* Thumbnail mini */}
                  <div className="w-20 aspect-video rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                    {ep.thumbnail_url ? (
                      <img src={ep.thumbnail_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play size={12} className="text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary">E{ep.episode_number}</span>
                      <span className="text-sm font-medium text-foreground line-clamp-1">{ep.title}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      {ep.duration_minutes && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock size={10} /> {ep.duration_minutes}m
                        </span>
                      )}
                      <span className={`flex items-center gap-1 text-[10px] font-medium ${ep.video_path ? "text-green-400" : "text-muted-foreground"}`}>
                        <Video size={10} /> {ep.video_path ? "Video ✓" : "No video"}
                      </span>
                      {ep.thumbnail_url && (
                        <span className="flex items-center gap-1 text-[10px] text-blue-400 font-medium">
                          <ImageIcon size={10} /> Thumb ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => startEditEpisode(ep)} className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => { if (confirm("Delete this episode?")) deleteEpisodeMutation.mutate(ep.id); }}
                      className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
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

      {!selectedSeason && selectedAnime && seasons.length === 0 && (
        <div className="text-center py-12 rounded-2xl border border-dashed border-border">
          <p className="text-muted-foreground text-sm mb-2">No seasons yet for this anime</p>
          <button
            onClick={() => addSeasonMutation.mutate()}
            disabled={addSeasonMutation.isPending}
            className="text-primary text-sm font-semibold hover:underline"
          >
            Create Season 1 →
          </button>
        </div>
      )}

      {!selectedAnime && (
        <div className="text-center py-12 rounded-2xl border border-dashed border-border">
          <Tv size={36} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Select an anime to manage its episodes</p>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
