import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Plus, Trash2, Edit, Upload, Film, Tv, LayoutDashboard,
  ChevronRight, X, Save, Loader2, ImagePlus,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type Tab = "anime" | "episodes" | "upload";

const AdminDashboard = () => {
  const { user } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useIsAdmin();
  const [tab, setTab] = useState<Tab>("anime");
  const navigate = useNavigate();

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
    { id: "episodes", label: "Episodes", icon: <Film size={16} /> },
    { id: "upload", label: "Video Upload", icon: <Upload size={16} /> },
  ];

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-8">
            <LayoutDashboard size={28} className="text-primary" />
            <h1 className="font-display text-3xl font-bold text-foreground">Admin Dashboard</h1>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 flex-wrap">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  tab === t.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {tab === "anime" && <AnimeManager />}
          {tab === "episodes" && <EpisodeManager />}
          {tab === "upload" && <VideoUploader />}
        </motion.div>
      </div>
    </main>
  );
};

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
      const { data, error } = await supabase
        .from("anime_series")
        .select("*")
        .order("created_at", { ascending: false });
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
      if (posterFile) {
        poster_url = await uploadPoster();
      }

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
      title: anime.title || "",
      japanese_title: anime.japanese_title || "",
      slug: anime.slug || "",
      description: anime.description || "",
      genres: (anime.genres || []).join(", "),
      rating: anime.rating || "TV-PG",
      score: String(anime.score || 0),
      year: String(anime.year || new Date().getFullYear()),
      status: anime.status || "Airing",
      studio: anime.studio || "",
      languages: (anime.languages || []).join(", "),
    });
    setPosterFile(null);
    setPosterPreview(anime.poster_url || null);
    setShowForm(true);
  };

  const handlePosterSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold text-foreground">
          Anime Series ({animeList.length})
        </h2>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus size={16} /> Add Anime
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="glass rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">{editId ? "Edit Anime" : "New Anime"}</h3>
            <button onClick={resetForm} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              ["title", "Title *", "text"],
              ["japanese_title", "Japanese Title", "text"],
              ["slug", "Slug (auto-generated)", "text"],
              ["studio", "Studio", "text"],
              ["year", "Year", "number"],
              ["score", "Score (0-10)", "number"],
              ["genres", "Genres (comma-separated)", "text"],
              ["languages", "Languages (comma-separated)", "text"],
            ] as const).map(([key, label, type]) => (
              <div key={key}>
                <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            ))}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="Airing">Airing</option>
                <option value="Completed">Completed</option>
                <option value="Upcoming">Upcoming</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Rating</label>
              <select
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              >
                {["TV-PG", "TV-14", "TV-MA", "G", "PG", "PG-13", "R"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          {/* Poster Upload */}
          <div className="mt-4">
            <label className="text-xs text-muted-foreground mb-1 block">Poster Image</label>
            <div className="flex items-start gap-4">
              {posterPreview ? (
                <div className="relative w-24 h-36 rounded-lg overflow-hidden border border-border flex-shrink-0">
                  <img src={posterPreview} alt="Poster preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setPosterFile(null); setPosterPreview(null); }}
                    className="absolute top-1 right-1 p-0.5 rounded-full bg-background/80 text-foreground hover:bg-background"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-24 h-36 rounded-lg border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-colors flex-shrink-0">
                  <ImagePlus size={20} className="text-muted-foreground mb-1" />
                  <span className="text-[10px] text-muted-foreground">Upload</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handlePosterSelect} />
                </label>
              )}
              {uploadingPoster && <Loader2 size={16} className="animate-spin text-primary mt-2" />}
            </div>
          </div>
          <div className="mt-4">
            <label className="text-xs text-muted-foreground mb-1 block">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => saveMutation.mutate()}
              disabled={!form.title || saveMutation.isPending || uploadingPoster}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {saveMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {editId ? "Update" : "Create"}
            </button>
            <button onClick={resetForm} className="px-6 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-center py-12"><Loader2 className="animate-spin text-primary mx-auto" size={24} /></div>
      ) : animeList.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No anime added yet.</div>
      ) : (
        <div className="flex flex-col gap-3">
          {animeList.map((anime) => (
            <div key={anime.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
              {anime.poster_url ? (
                <img src={anime.poster_url} alt={anime.title} className="w-10 h-14 rounded-md object-cover flex-shrink-0" />
              ) : (
                <div className="w-10 h-14 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
                  <ImagePlus size={14} className="text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground text-sm">{anime.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {anime.studio} · {anime.year} · {anime.status} · {(anime.genres || []).join(", ")}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startEdit(anime)} className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => { if (confirm("Delete this anime?")) deleteMutation.mutate(anime.id); }}
                  className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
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

// ─── Episode Manager ─────────────────────────────────────────

const EpisodeManager = () => {
  const queryClient = useQueryClient();
  const [selectedAnime, setSelectedAnime] = useState<string>("");
  const [selectedSeason, setSelectedSeason] = useState<string>("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", episode_number: "1", duration_minutes: "24" });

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
      const { data, error } = await supabase
        .from("anime_seasons")
        .select("*")
        .eq("anime_id", selectedAnime)
        .order("season_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAnime,
  });

  const { data: episodes = [], isLoading: episodesLoading } = useQuery({
    queryKey: ["admin_episodes", selectedSeason],
    queryFn: async () => {
      if (!selectedSeason) return [];
      const { data, error } = await supabase
        .from("anime_episodes")
        .select("*")
        .eq("season_id", selectedSeason)
        .order("episode_number");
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

  const addEpisodeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSeason) throw new Error("Select a season");
      const { error } = await supabase.from("anime_episodes").insert({
        season_id: selectedSeason,
        title: form.title,
        description: form.description || null,
        episode_number: parseInt(form.episode_number) || 1,
        duration_minutes: parseInt(form.duration_minutes) || 24,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_episodes"] });
      toast.success("Episode added!");
      setShowForm(false);
      setForm({ title: "", description: "", episode_number: String(episodes.length + 2), duration_minutes: "24" });
    },
    onError: (e) => toast.error(e.message),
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

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-6">Episode Manager</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Select Anime</label>
          <select
            value={selectedAnime}
            onChange={(e) => { setSelectedAnime(e.target.value); setSelectedSeason(""); }}
            className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="">-- Select --</option>
            {animeList.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Select Season</label>
          <div className="flex gap-2">
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="flex-1 bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              disabled={!selectedAnime}
            >
              <option value="">-- Select --</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>Season {s.season_number}</option>
              ))}
            </select>
            {selectedAnime && (
              <button
                onClick={() => addSeasonMutation.mutate()}
                className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
              >
                <Plus size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {selectedSeason && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground text-sm">Episodes ({episodes.length})</h3>
            <button
              onClick={() => {
                setForm({ title: "", description: "", episode_number: String(episodes.length + 1), duration_minutes: "24" });
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
            >
              <Plus size={16} /> Add Episode
            </button>
          </div>

          {showForm && (
            <div className="glass rounded-2xl p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Episode #</label>
                    <input
                      type="number"
                      value={form.episode_number}
                      onChange={(e) => setForm({ ...form, episode_number: e.target.value })}
                      className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Duration (min)</label>
                    <input
                      type="number"
                      value={form.duration_minutes}
                      onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                      className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <label className="text-xs text-muted-foreground mb-1 block">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => addEpisodeMutation.mutate()}
                  disabled={!form.title || addEpisodeMutation.isPending}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  {addEpisodeMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Add Episode
                </button>
                <button onClick={() => setShowForm(false)} className="px-6 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {episodesLoading ? (
            <Loader2 className="animate-spin text-primary mx-auto" size={24} />
          ) : episodes.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No episodes yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {episodes.map((ep) => (
                <div key={ep.id} className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border">
                  <span className="text-xs font-bold text-primary w-8">E{ep.episode_number}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{ep.title}</p>
                    <p className="text-xs text-muted-foreground">{ep.duration_minutes}m · {ep.video_path ? "Video ✓" : "No video"}</p>
                  </div>
                  <button
                    onClick={() => { if (confirm("Delete this episode?")) deleteEpisodeMutation.mutate(ep.id); }}
                    className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ─── Video Uploader ──────────────────────────────────────────

const VideoUploader = () => {
  const queryClient = useQueryClient();
  const [selectedAnime, setSelectedAnime] = useState("");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [selectedEpisode, setSelectedEpisode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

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

  const { data: episodes = [] } = useQuery({
    queryKey: ["admin_episodes", selectedSeason],
    queryFn: async () => {
      if (!selectedSeason) return [];
      const { data, error } = await supabase.from("anime_episodes").select("*").eq("season_id", selectedSeason).order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedSeason,
  });

  const handleUpload = async () => {
    if (!file || !selectedEpisode) return;
    setUploading(true);
    setProgress(10);

    const ext = file.name.split(".").pop();
    const filePath = `${selectedAnime}/${selectedSeason}/${selectedEpisode}.${ext}`;

    setProgress(30);

    const { error: uploadError } = await supabase.storage
      .from("videos")
      .upload(filePath, file, { cacheControl: "3600", upsert: true });

    if (uploadError) {
      toast.error("Upload failed: " + uploadError.message);
      setUploading(false);
      return;
    }

    setProgress(80);

    // Update episode with video path
    const { error: updateError } = await supabase
      .from("anime_episodes")
      .update({ video_path: filePath })
      .eq("id", selectedEpisode);

    if (updateError) {
      toast.error("Failed to link video: " + updateError.message);
    } else {
      toast.success("Video uploaded and linked to episode!");
      queryClient.invalidateQueries({ queryKey: ["admin_episodes"] });
    }

    setProgress(100);
    setFile(null);
    setUploading(false);
  };

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-6">Upload Video</h2>

      <div className="glass rounded-2xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Anime</label>
            <select
              value={selectedAnime}
              onChange={(e) => { setSelectedAnime(e.target.value); setSelectedSeason(""); setSelectedEpisode(""); }}
              className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">-- Select --</option>
              {animeList.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Season</label>
            <select
              value={selectedSeason}
              onChange={(e) => { setSelectedSeason(e.target.value); setSelectedEpisode(""); }}
              className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              disabled={!selectedAnime}
            >
              <option value="">-- Select --</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>Season {s.season_number}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Episode</label>
            <select
              value={selectedEpisode}
              onChange={(e) => setSelectedEpisode(e.target.value)}
              className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
              disabled={!selectedSeason}
            >
              <option value="">-- Select --</option>
              {episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>E{ep.episode_number} - {ep.title}</option>
              ))}
            </select>
          </div>
        </div>

        {/* File picker */}
        <div className="border-2 border-dashed border-border rounded-xl p-8 text-center mb-6">
          {file ? (
            <div>
              <Film size={32} className="text-primary mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
              <button onClick={() => setFile(null)} className="text-xs text-destructive mt-2 hover:underline">
                Remove
              </button>
            </div>
          ) : (
            <label className="cursor-pointer">
              <Upload size={32} className="text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Click to select a video file</p>
              <p className="text-xs text-muted-foreground mt-1">MP4, WebM, MKV supported</p>
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          )}
        </div>

        {/* Progress */}
        {uploading && (
          <div className="mb-6">
            <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">Uploading... {progress}%</p>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={!file || !selectedEpisode || uploading}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {uploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          {uploading ? "Uploading..." : "Upload Video"}
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;
