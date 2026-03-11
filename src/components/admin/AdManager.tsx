import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Upload, Video, Search, X, Save, Loader2,
  Clock, Play, ChevronRight, Tv, Shuffle, Check,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const formatSeconds = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const AdManager = () => {
  const queryClient = useQueryClient();
  const [selectedAnime, setSelectedAnime] = useState("");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [selectedEpisode, setSelectedEpisode] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [animeSearch, setAnimeSearch] = useState("");
  const [showAnimeDropdown, setShowAnimeDropdown] = useState(false);

  // Single ad form
  const [adForm, setAdForm] = useState({ title: "", trigger_at_seconds: "0" });
  const [adVideoFile, setAdVideoFile] = useState<File | null>(null);
  const [detectedDuration, setDetectedDuration] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Bulk form
  const [bulkFiles, setBulkFiles] = useState<File[]>([]);
  const [bulkDurations, setBulkDurations] = useState<Record<string, number>>({});
  const [bulkAdsPerEpisode, setBulkAdsPerEpisode] = useState("2");
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });

  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  // Auto-detect video duration
  const detectVideoDuration = useCallback((file: File): Promise<number> => {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src);
        resolve(Math.ceil(video.duration));
      };
      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        resolve(15); // fallback
      };
      video.src = URL.createObjectURL(file);
    });
  }, []);

  const handleAdFileSelect = useCallback(async (file: File) => {
    setAdVideoFile(file);
    const dur = await detectVideoDuration(file);
    setDetectedDuration(dur);
  }, [detectVideoDuration]);

  const handleBulkFilesSelect = useCallback(async (files: FileList) => {
    const arr = Array.from(files);
    setBulkFiles(arr);
    const durations: Record<string, number> = {};
    await Promise.all(arr.map(async (f) => {
      durations[f.name] = await detectVideoDuration(f);
    }));
    setBulkDurations(durations);
  }, [detectVideoDuration]);

  // Anime list
  const { data: animeList = [] } = useQuery({
    queryKey: ["admin_anime_ads"],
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

  // Seasons
  const { data: seasons = [] } = useQuery({
    queryKey: ["admin_ad_seasons", selectedAnime],
    queryFn: async () => {
      if (!selectedAnime) return [];
      const { data, error } = await supabase.from("anime_seasons").select("*").eq("anime_id", selectedAnime).order("season_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAnime,
  });

  // Episodes
  const { data: episodes = [] } = useQuery({
    queryKey: ["admin_ad_episodes", selectedSeason],
    queryFn: async () => {
      if (!selectedSeason) return [];
      const { data, error } = await supabase.from("anime_episodes").select("*").eq("season_id", selectedSeason).order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedSeason,
  });

  // All episodes for the selected anime (for bulk)
  const { data: allEpisodes = [] } = useQuery({
    queryKey: ["admin_all_episodes_for_anime", selectedAnime],
    queryFn: async () => {
      if (!selectedAnime) return [];
      const { data: s } = await supabase.from("anime_seasons").select("id").eq("anime_id", selectedAnime);
      if (!s?.length) return [];
      const { data, error } = await supabase.from("anime_episodes").select("*").in("season_id", s.map(x => x.id)).order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAnime,
  });

  // Ads for selected episode
  const { data: ads = [], isLoading: adsLoading } = useQuery({
    queryKey: ["episode_ads", selectedEpisode],
    queryFn: async () => {
      if (!selectedEpisode) return [];
      const { data, error } = await supabase
        .from("episode_ads")
        .select("*")
        .eq("episode_id", selectedEpisode)
        .order("trigger_at_seconds");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedEpisode,
  });

  const uploadAdVideo = async (file: File): Promise<string> => {
    const ext = file.name.split(".").pop();
    const filePath = `ads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token || "";

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/videos/${filePath}`;
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
      });
      xhr.addEventListener("load", () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error("Upload failed: " + xhr.responseText));
      });
      xhr.addEventListener("error", () => reject(new Error("Upload network error")));
      xhr.open("POST", url);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
      xhr.setRequestHeader("x-upsert", "true");
      xhr.setRequestHeader("Cache-Control", "max-age=3600");
      xhr.send(file);
    });

    return filePath;
  };

  const saveAdMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEpisode || !adVideoFile) throw new Error("Episode and ad video required");
      setUploading(true);
      setUploadProgress(0);
      try {
        const filePath = await uploadAdVideo(adVideoFile);
        const { error } = await supabase.from("episode_ads").insert({
          episode_id: selectedEpisode,
          trigger_at_seconds: parseInt(adForm.trigger_at_seconds) || 0,
          duration_seconds: detectedDuration || 15,
          video_path: filePath,
          title: adForm.title || null,
        } as any);
        if (error) throw error;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["episode_ads", selectedEpisode] });
      toast.success("Ad added!");
      resetAdForm();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async () => {
      if (!bulkFiles.length || !allEpisodes.length) throw new Error("Upload ad videos and select an anime first");
      setBulkUploading(true);
      const adsPerEp = parseInt(bulkAdsPerEpisode) || 2;
      const totalOps = allEpisodes.length * adsPerEp;
      setBulkProgress({ current: 0, total: totalOps });

      // Upload all ad videos first
      const uploadedAds: { path: string; duration: number; name: string }[] = [];
      for (const file of bulkFiles) {
        const filePath = await uploadAdVideo(file);
        uploadedAds.push({
          path: filePath,
          duration: bulkDurations[file.name] || 15,
          name: file.name,
        });
      }

      // For each episode, pick random ads and random trigger times
      let completed = 0;
      for (const ep of allEpisodes) {
        const epDuration = (ep.duration_minutes || 24) * 60;
        const usedTimes = new Set<number>();

        for (let i = 0; i < adsPerEp; i++) {
          const ad = uploadedAds[Math.floor(Math.random() * uploadedAds.length)];
          // Random trigger between 10% and 85% of episode
          let triggerAt: number;
          let attempts = 0;
          do {
            triggerAt = Math.floor(epDuration * (0.1 + Math.random() * 0.75));
            triggerAt = Math.round(triggerAt / 10) * 10; // round to nearest 10s
            attempts++;
          } while (usedTimes.has(triggerAt) && attempts < 20);
          usedTimes.add(triggerAt);

          await supabase.from("episode_ads").insert({
            episode_id: ep.id,
            trigger_at_seconds: triggerAt,
            duration_seconds: ad.duration,
            video_path: ad.path,
            title: ad.name.replace(/\.[^.]+$/, ""),
          } as any);

          completed++;
          setBulkProgress({ current: completed, total: totalOps });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["episode_ads"] });
      toast.success("Ads distributed across all episodes!");
      setBulkFiles([]);
      setBulkDurations({});
      setShowBulkForm(false);
      setBulkUploading(false);
    },
    onError: (e: any) => {
      toast.error(e.message);
      setBulkUploading(false);
    },
  });

  const deleteAdMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("episode_ads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["episode_ads", selectedEpisode] });
      toast.success("Ad removed!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetAdForm = () => {
    setShowForm(false);
    setAdForm({ title: "", trigger_at_seconds: "0" });
    setAdVideoFile(null);
    setDetectedDuration(null);
  };

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-2">Episode Ads</h2>
      <p className="text-xs text-muted-foreground mb-6">Upload ad videos — duration is auto-detected. Use bulk mode to distribute across all episodes.</p>

      {/* Anime Selector */}
      <div className="mb-4">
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
                className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-60 flex flex-col"
              >
                <div className="p-2 border-b border-border">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      autoFocus
                      value={animeSearch}
                      onChange={(e) => setAnimeSearch(e.target.value)}
                      placeholder="Search..."
                      className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40 placeholder:text-muted-foreground/40"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
                <div className="overflow-y-auto flex-1">
                  {filteredAnimeList.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setSelectedAnime(a.id);
                        setSelectedSeason("");
                        setSelectedEpisode("");
                        setShowAnimeDropdown(false);
                        setAnimeSearch("");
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
                      <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bulk Assign Button */}
      {selectedAnime && (
        <div className="mb-6">
          <button
            onClick={() => { setShowBulkForm(!showBulkForm); setShowForm(false); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:opacity-90 transition-opacity border border-border"
          >
            <Shuffle size={14} /> Bulk Auto-Assign Ads to All Episodes
          </button>
        </div>
      )}

      {/* Bulk Form */}
      <AnimatePresence>
        {showBulkForm && selectedAnime && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-primary/20 bg-card p-6 mb-6 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-primary/10">
                    <Shuffle size={14} className="text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Bulk Auto-Assign</h4>
                    <p className="text-[10px] text-muted-foreground">Upload ad videos → they'll be randomly distributed across {allEpisodes.length} episodes</p>
                  </div>
                </div>
                <button onClick={() => setShowBulkForm(false)} className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="mb-4">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Ads per episode</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={bulkAdsPerEpisode}
                  onChange={(e) => setBulkAdsPerEpisode(e.target.value)}
                  className="w-32 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                />
              </div>

              {/* Bulk file upload */}
              <div className="mb-4">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Video size={12} /> Ad Videos (upload multiple)
                </label>
                {bulkFiles.length > 0 ? (
                  <div className="space-y-2">
                    {bulkFiles.map((f) => (
                      <div key={f.name} className="rounded-xl border border-border bg-background p-3 flex items-center gap-3">
                        <Video size={16} className="text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{f.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {(f.size / 1024 / 1024).toFixed(1)} MB
                            {bulkDurations[f.name] && (
                              <span className="ml-2 text-primary">· {bulkDurations[f.name]}s detected</span>
                            )}
                          </p>
                        </div>
                        <Check size={14} className="text-green-500 flex-shrink-0" />
                      </div>
                    ))}
                    <button onClick={() => { setBulkFiles([]); setBulkDurations({}); }} className="text-[10px] text-destructive hover:underline font-medium">
                      Clear all
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full py-8 rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-all hover:bg-primary/5 bg-background/30">
                    <Upload size={24} className="text-muted-foreground mb-1.5" />
                    <span className="text-xs text-muted-foreground">Click to upload ad videos (select multiple)</span>
                    <span className="text-[10px] text-muted-foreground/60 mt-0.5">MP4, WebM — duration auto-detected</span>
                    <input type="file" accept="video/*" multiple className="hidden" onChange={(e) => e.target.files && handleBulkFilesSelect(e.target.files)} />
                  </label>
                )}
              </div>

              {bulkUploading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
                  <div className="flex items-center gap-3">
                    <Loader2 size={16} className="animate-spin text-primary" />
                    <span className="text-sm text-foreground font-medium flex-1">
                      Assigning ads... {bulkProgress.current}/{bulkProgress.total}
                    </span>
                    <span className="text-xs font-bold text-primary">
                      {bulkProgress.total ? Math.round((bulkProgress.current / bulkProgress.total) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${bulkProgress.total ? (bulkProgress.current / bulkProgress.total) * 100 : 0}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </motion.div>
              )}

              <button
                onClick={() => bulkAssignMutation.mutate()}
                disabled={!bulkFiles.length || bulkUploading || !allEpisodes.length}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-lg"
              >
                {bulkUploading ? <Loader2 size={16} className="animate-spin" /> : <Shuffle size={16} />}
                Distribute to {allEpisodes.length} Episodes
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Season & Episode selectors */}
      {selectedAnime && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Season</label>
            <select
              value={selectedSeason}
              onChange={(e) => { setSelectedSeason(e.target.value); setSelectedEpisode(""); }}
              className="w-full bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            >
              <option value="">Select season...</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>Season {s.season_number}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Episode</label>
            <select
              value={selectedEpisode}
              onChange={(e) => setSelectedEpisode(e.target.value)}
              className="w-full bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              disabled={!selectedSeason}
            >
              <option value="">Select episode...</option>
              {episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>Ep {ep.episode_number} — {ep.title}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Ads list for single episode */}
      {selectedEpisode && (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Play size={16} className="text-primary" />
              <h3 className="font-semibold text-foreground">Ads</h3>
              <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-full">{ads.length}</span>
            </div>
            <button
              onClick={() => { resetAdForm(); setShowForm(true); setShowBulkForm(false); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg"
            >
              <Plus size={14} /> Add Ad
            </button>
          </div>

          {/* Add Ad Form */}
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
                        <Plus size={14} className="text-primary" />
                      </div>
                      <h4 className="font-semibold text-foreground">New Ad Break</h4>
                    </div>
                    <button onClick={resetAdForm} className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Ad Title (optional)</label>
                      <input
                        type="text"
                        value={adForm.title}
                        onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                        placeholder="Sponsor ad"
                        className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all placeholder:text-muted-foreground/40"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Trigger at (seconds)</label>
                      <div className="relative">
                        <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="number"
                          value={adForm.trigger_at_seconds}
                          onChange={(e) => setAdForm({ ...adForm, trigger_at_seconds: e.target.value })}
                          placeholder="e.g. 300"
                          className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all placeholder:text-muted-foreground/40"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ad video upload */}
                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Video size={12} /> Ad Video
                    </label>
                    {adVideoFile ? (
                      <div className="rounded-xl border border-border bg-background p-4 flex items-center gap-4">
                        <Video size={24} className="text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{adVideoFile.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {(adVideoFile.size / 1024 / 1024).toFixed(1)} MB
                            {detectedDuration && (
                              <span className="ml-2 text-primary font-semibold">· Duration: {detectedDuration}s (auto-detected)</span>
                            )}
                          </p>
                        </div>
                        <button onClick={() => { setAdVideoFile(null); setDetectedDuration(null); }} className="text-[10px] text-destructive hover:underline font-medium">Remove</button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full py-8 rounded-xl border-2 border-dashed border-border hover:border-primary/50 cursor-pointer transition-all hover:bg-primary/5 bg-background/30">
                        <Upload size={24} className="text-muted-foreground mb-1.5" />
                        <span className="text-xs text-muted-foreground">Click to upload ad video</span>
                        <span className="text-[10px] text-muted-foreground/60 mt-0.5">MP4, WebM — duration auto-detected</span>
                        <input type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleAdFileSelect(e.target.files[0])} />
                      </label>
                    )}
                  </div>

                  {uploading && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
                      <div className="flex items-center gap-3">
                        <Loader2 size={16} className="animate-spin text-primary" />
                        <span className="text-sm text-foreground font-medium flex-1">Uploading ad video...</span>
                        <span className="text-xs font-bold text-primary">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                        <motion.div className="h-full bg-primary rounded-full" initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }} transition={{ duration: 0.3 }} />
                      </div>
                    </motion.div>
                  )}

                  <div className="flex gap-3 mt-5">
                    <button
                      onClick={() => saveAdMutation.mutate()}
                      disabled={!adVideoFile || uploading}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-lg"
                    >
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      Save Ad
                    </button>
                    <button onClick={resetAdForm} className="px-6 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Existing ads */}
          {adsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" size={20} /></div>
          ) : ads.length === 0 && !showForm ? (
            <div className="text-center py-12 rounded-2xl border border-dashed border-border bg-card/50">
              <Play size={32} className="text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No ads for this episode</p>
              <button onClick={() => { resetAdForm(); setShowForm(true); }} className="mt-3 text-primary text-sm font-semibold hover:underline">
                Add first ad →
              </button>
            </div>
          ) : (
            <div className="grid gap-2">
              {ads.map((ad: any) => (
                <div key={ad.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                    <Play size={16} className="text-yellow-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground">{ad.title || "Ad Break"}</h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Triggers at {formatSeconds(ad.trigger_at_seconds)} · Duration: {ad.duration_seconds}s
                    </p>
                  </div>
                  <div className="px-2.5 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-[10px] font-bold flex-shrink-0">
                    {formatSeconds(ad.trigger_at_seconds)}
                  </div>
                  <button
                    onClick={() => { if (confirm("Remove this ad?")) deleteAdMutation.mutate(ad.id); }}
                    className="p-2.5 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <video ref={videoPreviewRef} className="hidden" />
    </div>
  );
};

export default AdManager;
