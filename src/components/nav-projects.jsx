"use client";

import { useProjects } from "@/hooks/use-projects";
import { Folder, Forward, MoreHorizontal, Trash2, Plus } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/lib/supabaseClient";
import { AddProjectModal } from "@/components/add-project-modal";

export function NavProjects() {
  const { projects, loading } = useProjects();
  const { isMobile } = useSidebar();

  const deleteProject = async (id) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) console.error(error);
  };

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {loading && <p className="px-2 text-sm">Loading...</p>}

        {projects.map((project) => (
          <SidebarMenuItem key={project.id}>
            <SidebarMenuButton asChild>
              <a href={`/projects/${project.id}`}>
                <Folder />
                <span>{project.name || project.domain}</span>
              </a>
            </SidebarMenuButton>

            <SidebarMenuSub>
              {/* Optional nested: keywords, checks */}
              <SidebarMenuSubButton asChild>
                <a href={`/projects/${project.id}/keywords`}>Keywords</a>
              </SidebarMenuSubButton>
              <SidebarMenuSubButton asChild>
                <a href={`/projects/${project.id}/checks`}>Checks</a>
              </SidebarMenuSubButton>
            </SidebarMenuSub>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuAction showOnHover>
                  <MoreHorizontal />
                  <span className="sr-only">More</span>
                </SidebarMenuAction>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-48 rounded-lg"
                side={isMobile ? "bottom" : "right"}
                align={isMobile ? "end" : "start"}
              >
                <DropdownMenuItem>
                  <Folder />
                  <span>View Project</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Forward />
                  <span>Share Project</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => deleteProject(project.id)}>
                  <Trash2 />
                  <span>Delete Project</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        ))}

        <SidebarMenuItem>
          <AddProjectModal>
            <SidebarMenuButton>
              <Plus />
              <span>Add Project</span>
            </SidebarMenuButton>
          </AddProjectModal>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}
