"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { toast } from "react-hot-toast";

export function AddProjectModal({ children }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    domain: "",
    name: "",
    competitors: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("You must be logged in to create a project");
        return;
      }

      // Parse competitors (comma-separated)
      const competitorArray = formData.competitors
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      const { data, error } = await supabase
        .from("projects")
        .insert({
          owner_id: user.id,
          domain: formData.domain.trim(),
          name: formData.name.trim() || null,
          competitors: competitorArray.length > 0 ? competitorArray : null,
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating project:", error);
        toast.error("Failed to create project");
        return;
      }

      toast.success("Project created successfully!");
      setOpen(false);
      setFormData({ domain: "", name: "", competitors: "" });

      // Redirect to the new project
      window.location.href = `/projects/${data.id}`;
    } catch (error) {
      console.error("Error:", error);
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Project
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Project</DialogTitle>
          <DialogDescription>
            Create a new project to track AI search visibility for your brand.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="domain">Domain *</Label>
              <Input
                id="domain"
                placeholder="example.com"
                value={formData.domain}
                onChange={(e) =>
                  setFormData({ ...formData, domain: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Project Name</Label>
              <Input
                id="name"
                placeholder="Your Project Name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="competitors">Competitors</Label>
              <Input
                id="competitors"
                placeholder="competitor1.com, competitor2.com"
                value={formData.competitors}
                onChange={(e) =>
                  setFormData({ ...formData, competitors: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                Comma-separated list of competitor domains
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !formData.domain.trim()}>
              {loading ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}