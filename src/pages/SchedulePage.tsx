import { useState } from "react";
import { Calendar, Clock, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format, startOfWeek, addDays, isSameDay, parseISO } from "date-fns";
import Footer from "@/components/Footer";
import { Loader2 } from "lucide-react";

const SchedulePage = () => {
  const [weekOffset, setWeekOffset] = useState(0);
  const today = new Date();
  const weekStart = startOfWeek(addDays(today, weekOffset * 7), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const [selectedDay, setSelectedDay] = useState(today);

  const { data: schedule = [], isLoading } = useQuery({
    queryKey: ["anime_schedule", format(weekStart, "yyyy-MM-dd")],
    queryFn: async () => {
      const startDate = format(weekStart, "yyyy-MM-dd");
      const endDate = format(addDays(weekStart, 6), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("anime_schedule")
        .select("*, anime_series:anime_id(id, title, slug, poster_url, genres)")
        .gte("air_date", startDate)
        .lte("air_date", endDate)
        .order("air_date")
        .order("air_time");
      if (error) throw error;
      return data || [];
    },
  });

  const daySchedule = schedule.filter((s: any) =>
    isSameDay(parseISO(s.air_date), selectedDay)
  );

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
              <Calendar size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Schedule</h1>
              <p className="text-sm text-muted-foreground">Upcoming anime releases</p>
            </div>
          </div>

          {/* Week navigation */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-2 rounded-xl bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm font-medium text-foreground">
              {format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}
            </span>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-2 rounded-xl bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Day selector */}
          <div className="grid grid-cols-7 gap-2 mb-8">
            {weekDays.map((day) => {
              const isSelected = isSameDay(day, selectedDay);
              const isToday = isSameDay(day, today);
              const dayCount = schedule.filter((s: any) => isSameDay(parseISO(s.air_date), day)).length;

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDay(day)}
                  className={`flex flex-col items-center py-3 rounded-xl text-sm transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-lg"
                      : isToday
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  <span className="text-[10px] uppercase font-semibold opacity-70">{format(day, "EEE")}</span>
                  <span className="text-lg font-bold">{format(day, "d")}</span>
                  {dayCount > 0 && (
                    <span className={`text-[9px] mt-0.5 font-bold ${isSelected ? "text-primary-foreground/80" : "text-primary"}`}>
                      {dayCount} show{dayCount > 1 ? "s" : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Schedule list */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-foreground mb-4">
              {format(selectedDay, "EEEE, MMMM d")}
            </h2>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-primary" size={24} />
              </div>
            ) : daySchedule.length === 0 ? (
              <div className="text-center py-12 rounded-2xl bg-secondary/30 border border-border">
                <Calendar size={32} className="text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No releases scheduled for this day</p>
              </div>
            ) : (
              daySchedule.map((item: any, i: number) => {
                const anime = item.anime_series;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link
                      to={anime ? `/anime/${anime.slug}` : "#"}
                      className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-border hover:border-primary/30 transition-colors group"
                    >
                      {/* Time */}
                      <div className="flex-shrink-0 text-center w-16">
                        {item.air_time ? (
                          <span className="text-sm font-bold text-primary">{item.air_time.slice(0, 5)}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">TBA</span>
                        )}
                      </div>

                      {/* Poster */}
                      {anime?.poster_url ? (
                        <img src={anime.poster_url} alt={item.title} className="w-12 h-16 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-12 h-16 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                          <Play size={14} className="text-muted-foreground" />
                        </div>
                      )}

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                        {item.episode_label && (
                          <p className="text-xs text-primary font-medium mt-0.5">{item.episode_label}</p>
                        )}
                        {item.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{item.description}</p>
                        )}
                        {anime?.genres && (
                          <p className="text-[10px] text-muted-foreground/60 mt-1">
                            {anime.genres.slice(0, 3).join(" · ")}
                          </p>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default SchedulePage;
