import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      if (error) console.error(error);
      else setProjects(data);

      setLoading(false);
    };

    fetchProjects();

    // Subscribe to changes (Supabase v2)
    const subscription = supabase
      .channel("projects")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "projects" },
        (payload) => {
          setProjects((prev) => {
            const index = prev.findIndex((p) => p.id === payload.new?.id);
            if (payload.eventType === "DELETE") {
              return prev.filter((p) => p.id !== payload.old.id);
            }
            if (index > -1) {
              const updated = [...prev];
              updated[index] = payload.new;
              return updated;
            }
            return [payload.new, ...prev];
          });
        }
      )
      .subscribe();

    return () => supabase.removeChannel(subscription);
  }, []);

  return { projects, loading };
}
