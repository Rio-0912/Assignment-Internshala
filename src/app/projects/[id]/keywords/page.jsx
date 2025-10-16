"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { AppSidebar } from "@/components/app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbLink,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Search, Edit2, Trash2, Target, TrendingUp, Eye, Download, Upload, Play, CheckSquare, Square, MoreHorizontal, Filter, BarChart3 } from "lucide-react";
import { toast } from "react-hot-toast";
import { format } from "date-fns";

const PRIORITY_LABELS = {
  1: { label: "High", color: "destructive" ,className: "text-white"  },
  2: { label: "Medium", color: "default" },
  3: { label: "Low", color: "secondary" }
};

export default function KeywordsPage() {
  const params = useParams();
  const projectId = params.id;
  
  const [project, setProject] = useState(null);
  const [keywords, setKeywords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState(null);
  const [formData, setFormData] = useState({
    keyword: "",
    target_position: 1,
    priority: 1
  });
  const [bulkKeywords, setBulkKeywords] = useState("");
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedKeywords, setSelectedKeywords] = useState([]);
  const [isRunningChecks, setIsRunningChecks] = useState(false);
  const [recentChecks, setRecentChecks] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      // Fetch project
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (projectError) throw projectError;
      setProject(projectData);

      // Fetch keywords
      const { data: keywordsData, error: keywordsError } = await supabase
        .from("keywords")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

      if (keywordsError) throw keywordsError;
      setKeywords(keywordsData || []);

      // Fetch recent check stats for each keyword
      if (keywordsData && keywordsData.length > 0) {
        const keywordIds = keywordsData.map(k => k.id);
        const { data: checksData, error: checksError } = await supabase
          .from("checks")
          .select("keyword_id, presence, position, engine, timestamp")
          .in("keyword_id", keywordIds)
          .gte("timestamp", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
          .order("timestamp", { ascending: false });

        if (!checksError && checksData) {
          // Group by keyword_id and calculate stats
          const checkStats = {};
          checksData.forEach(check => {
            if (!checkStats[check.keyword_id]) {
              checkStats[check.keyword_id] = {
                total: 0,
                present: 0,
                bestPosition: null,
                lastCheck: null,
                engines: new Set()
              };
            }
            
            const stat = checkStats[check.keyword_id];
            stat.total++;
            stat.engines.add(check.engine);
            
            if (check.presence) {
              stat.present++;
              if (check.position && (stat.bestPosition === null || check.position < stat.bestPosition)) {
                stat.bestPosition = check.position;
              }
            }
            
            if (!stat.lastCheck || new Date(check.timestamp) > new Date(stat.lastCheck)) {
              stat.lastCheck = check.timestamp;
            }
          });

          setRecentChecks(checkStats);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load keywords");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const payload = {
        project_id: projectId,
        keyword: formData.keyword.trim(),
        target_position: parseInt(formData.target_position),
        priority: parseInt(formData.priority)
      };

      let result;
      if (editingKeyword) {
        result = await supabase
          .from("keywords")
          .update(payload)
          .eq("id", editingKeyword.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("keywords")
          .insert(payload)
          .select()
          .single();
      }

      if (result.error) throw result.error;

      toast.success(editingKeyword ? "Keyword updated!" : "Keyword added!");
      setShowAddModal(false);
      setEditingKeyword(null);
      setFormData({ keyword: "", target_position: 1, priority: 1 });
      fetchData();
    } catch (error) {
      console.error("Error saving keyword:", error);
      toast.error("Failed to save keyword");
    }
  };

  const handleEdit = (keyword) => {
    setEditingKeyword(keyword);
    setFormData({
      keyword: keyword.keyword,
      target_position: keyword.target_position || 1,
      priority: keyword.priority || 1
    });
    setShowAddModal(true);
  };

  const handleDelete = async (keyword) => {
    if (!confirm(`Are you sure you want to delete "${keyword.keyword}"?`)) return;
    
    try {
      const { error } = await supabase
        .from("keywords")
        .delete()
        .eq("id", keyword.id);

      if (error) throw error;
      
      toast.success("Keyword deleted");
      fetchData();
    } catch (error) {
      console.error("Error deleting keyword:", error);
      toast.error("Failed to delete keyword");
    }
  };

  const resetModal = () => {
    setShowAddModal(false);
    setEditingKeyword(null);
    setFormData({ keyword: "", target_position: 1, priority: 1 });
  };

  // Helper functions for bulk operations and filtering
  const filteredKeywords = keywords.filter(keyword => {
    const matchesSearch = keyword.keyword.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === "all" || keyword.priority.toString() === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  const toggleKeywordSelection = (keywordId) => {
    setSelectedKeywords(prev => 
      prev.includes(keywordId) 
        ? prev.filter(id => id !== keywordId)
        : [...prev, keywordId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedKeywords.length === filteredKeywords.length && filteredKeywords.length > 0) {
      setSelectedKeywords([]);
    } else {
      setSelectedKeywords(filteredKeywords.map(k => k.id));
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedKeywords.length} keywords?`)) return;
    
    try {
      const { error } = await supabase
        .from("keywords")
        .delete()
        .in("id", selectedKeywords);

      if (error) throw error;
      
      toast.success(`${selectedKeywords.length} keywords deleted`);
      setSelectedKeywords([]);
      fetchData();
    } catch (error) {
      console.error("Error deleting keywords:", error);
      toast.error("Failed to delete keywords");
    }
  };

  const handleBulkRunChecks = async () => {
    setIsRunningChecks(true);
    try {
      const response = await fetch(`/api/checks/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          projectId, 
          keywordIds: selectedKeywords 
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('API Error Response:', errorData);
        throw new Error(`Failed to run checks: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Bulk check result:', result);
      
      toast.success(`Running checks for ${selectedKeywords.length} keywords`);
      setSelectedKeywords([]);
      setTimeout(() => fetchData(), 2000); // Refresh data after checks
    } catch (error) {
      console.error('Error running checks:', error);
      toast.error(`Failed to run checks: ${error.message}`);
    } finally {
      setIsRunningChecks(false);
    }
  };

  const handleBulkPriorityChange = async () => {
    const newPriority = prompt("Enter new priority (1=High, 2=Medium, 3=Low):");
    if (!newPriority || !['1', '2', '3'].includes(newPriority)) return;

    try {
      const { error } = await supabase
        .from("keywords")
        .update({ priority: parseInt(newPriority) })
        .in("id", selectedKeywords);

      if (error) throw error;
      
      toast.success(`Priority updated for ${selectedKeywords.length} keywords`);
      setSelectedKeywords([]);
      fetchData();
    } catch (error) {
      console.error("Error updating priority:", error);
      toast.error("Failed to update priority");
    }
  };

  const handleRunAllChecks = async () => {
    if (keywords.length === 0) return;
    
    console.log('Running checks for project:', projectId);
    console.log('Keywords available:', keywords.length);
    
    setIsRunningChecks(true);
    try {
      const requestBody = { projectId };
      console.log('Request body:', requestBody);
      
      const response = await fetch(`/api/checks/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('API Error Response:', errorData);
        throw new Error(`Failed to run checks: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Check result:', result);
      
      toast.success(`Running checks for all ${keywords.length} keywords`);
      setTimeout(() => fetchData(), 3000); // Refresh data after checks
    } catch (error) {
      console.error('Error running checks:', error);
      toast.error(`Failed to run checks: ${error.message}`);
    } finally {
      setIsRunningChecks(false);
    }
  };

  const handleRunSingleCheck = async (keywordId) => {
    setIsRunningChecks(true);
    try {
      const response = await fetch(`/api/checks/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          projectId, 
          keywordIds: [keywordId] 
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('API Error Response:', errorData);
        throw new Error(`Failed to run check: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Single check result:', result);
      
      toast.success('Running check for keyword');
      setTimeout(() => fetchData(), 2000); // Refresh data after check
    } catch (error) {
      console.error('Error running check:', error);
      toast.error(`Failed to run check: ${error.message}`);
    } finally {
      setIsRunningChecks(false);
    }
  };

  const handleBulkAdd = async () => {
    if (!bulkKeywords.trim()) return;
    
    const keywords = bulkKeywords
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    
    if (keywords.length === 0) {
      toast.error('Please enter at least one keyword');
      return;
    }

    try {
      const keywordData = keywords.map(keyword => ({
        project_id: projectId,
        keyword: keyword,
        target_position: 1,
        priority: 2 // Default to medium priority
      }));

      const { error } = await supabase
        .from('keywords')
        .insert(keywordData);

      if (error) throw error;

      toast.success(`Added ${keywords.length} keywords`);
      setShowBulkModal(false);
      setBulkKeywords('');
      fetchData();
    } catch (error) {
      console.error('Error adding keywords:', error);
      toast.error('Failed to add keywords');
    }
  };

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading keywords...</p>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href={`/projects/${projectId}`}>
                  {project?.name || project?.domain}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbPage>Keywords</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex items-center gap-2">
            <Button 
              onClick={() => setShowBulkModal(true)}
              variant="outline" 
              size="sm"
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              Bulk Add
            </Button>
            <Button 
              onClick={() => setShowAddModal(true)}
              size="sm"
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Keyword
            </Button>
          </div>
        </header>

        <div className="flex-1 space-y-6 p-6">
          {/* Header Section */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">Keyword Performance Analytics</h1>
              <p className="text-xl text-muted-foreground">
                Track how your keywords perform across AI search engines
              </p>
            </div>
            
            {/* Bulk Actions Bar */}
            {selectedKeywords.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-blue-900">
                      {selectedKeywords.length} keyword{selectedKeywords.length !== 1 ? 's' : ''} selected
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={handleBulkDelete}>
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete Selected
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleBulkRunChecks}>
                        <Play className="h-4 w-4 mr-1" />
                        Run Checks
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleBulkPriorityChange}>
                        <Target className="h-4 w-4 mr-1" />
                        Change Priority
                      </Button>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedKeywords([])}>
                    Clear Selection
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Enhanced Stats Cards */}
          <div className="grid gap-6 md:grid-cols-4">
            <Card className="bg-gradient-to-br from-blue-50 to-white border border-blue-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Total Keywords</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">{keywords.length}</div>
                <p className="text-sm text-slate-500 mt-2">
                  Actively monitored across all AI engines
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-white border border-red-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">High Priority</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {keywords.filter(k => k.priority === 1).length}
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  Critical keywords for your brand visibility
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Avg Target Position</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  #{keywords.length > 0 
                    ? Math.round(keywords.reduce((sum, k) => sum + (k.target_position || 1), 0) / keywords.length)
                    : 0
                  }
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  Target ranking position across keywords
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-violet-50 to-white border border-violet-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Visibility Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {Object.keys(recentChecks).length > 0 
                    ? Math.round(Object.values(recentChecks).reduce((sum, stat) => sum + (stat.present / stat.total * 100), 0) / Object.keys(recentChecks).length)
                    : 0}%
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  Average visibility across all tracked keywords
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="1">High Priority</SelectItem>
                  <SelectItem value="2">Medium Priority</SelectItem>
                  <SelectItem value="3">Low Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={handleRunAllChecks}
                disabled={isRunningChecks || keywords.length === 0}
                className="gap-2"
              >
                {isRunningChecks ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {isRunningChecks ? 'Running...' : 'Run All Checks'}
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Button>
            </div>
          </div>

          {/* Keywords Performance Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">Keyword Performance Dashboard</CardTitle>
                  <CardDescription className="text-base">
                    Real-time analytics showing how each keyword performs across AI search engines
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={toggleSelectAll}>
                    {selectedKeywords.length === filteredKeywords.length && filteredKeywords.length > 0 ? (
                      <CheckSquare className="h-4 w-4 mr-1" />
                    ) : (
                      <Square className="h-4 w-4 mr-1" />
                    )}
                    Select All
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {keywords.length === 0 ? (
                <div className="text-center py-12">
                  <Search className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
                  <h3 className="text-2xl font-medium mb-4">No Keywords Being Tracked</h3>
                  <p className="text-muted-foreground text-lg mb-6">
                    This project doesn't have any keywords set up for AI search visibility tracking.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Keywords are automatically tracked from your project configuration.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="text-base">
                      <TableHead className="w-12">
                        <input
                          type="checkbox"
                          checked={selectedKeywords.length === filteredKeywords.length && filteredKeywords.length > 0}
                          onChange={toggleSelectAll}
                          className="rounded"
                        />
                      </TableHead>
                      <TableHead className="text-base font-semibold">Keyword</TableHead>
                      <TableHead className="text-base font-semibold">Priority Level</TableHead>
                      <TableHead className="text-base font-semibold">Target Position</TableHead>
                      <TableHead className="text-base font-semibold">AI Visibility Performance</TableHead>
                      <TableHead className="text-base font-semibold">Last Check</TableHead>
                      <TableHead className="text-base font-semibold">Engines Checked</TableHead>
                      <TableHead className="text-base font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredKeywords.map((keyword) => {
                      const stats = recentChecks[keyword.id];
                      const visibilityRate = stats ? Math.round((stats.present / stats.total) * 100) : 0;
                      
                      return (
                        <TableRow key={keyword.id} className="h-16">
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedKeywords.includes(keyword.id)}
                              onChange={() => toggleKeywordSelection(keyword.id)}
                              className="rounded"
                            />
                          </TableCell>
                          <TableCell className="font-semibold text-base">
                            <div className="space-y-1">
                              <div>{keyword.keyword}</div>
                              <div className="text-sm text-muted-foreground">
                                Added {format(new Date(keyword.created_at), 'MMM dd, yyyy')}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={PRIORITY_LABELS[keyword.priority]?.color || "outline"}
                              className="text-sm px-3 py-1 text"
                            >
                              {PRIORITY_LABELS[keyword.priority]?.label || "Unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-base font-medium">
                            #{keyword.target_position}
                          </TableCell>
                          <TableCell>
                            {stats ? (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <Eye className="h-4 w-4 text-green-600" />
                                  <span className="text-base font-semibold text-green-600">
                                    {visibilityRate}% visible
                                  </span>
                                </div>
                                {stats.bestPosition && (
                                  <div className="text-sm text-blue-600 font-medium">
                                    🏆 Best position: #{stats.bestPosition}
                                  </div>
                                )}
                                <div className="text-sm text-muted-foreground">
                                  {stats.total} total checks performed
                                </div>
                              </div>
                            ) : (
                              <div className="text-muted-foreground">
                                <div className="text-sm">No recent data</div>
                                <div className="text-xs">Checks not yet performed</div>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            {stats?.lastCheck ? (
                              <div className="space-y-1">
                                <span className="text-base font-medium">
                                  {format(new Date(stats.lastCheck), 'MMM dd, HH:mm')}
                                </span>
                                <div className="text-xs text-muted-foreground">
                                  {Math.round((Date.now() - new Date(stats.lastCheck).getTime()) / (1000 * 60 * 60))}h ago
                                </div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Never checked</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-base font-medium">
                              {stats ? (
                                <div className="space-y-1">
                                  <div>{stats.engines.size}/5 AI engines</div>
                                  <div className="text-xs text-muted-foreground">
                                    ChatGPT, Gemini, Claude, Perplexity, Copilot
                                  </div>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">Not checked</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRunSingleCheck(keyword.id)}
                                disabled={isRunningChecks}
                                className="gap-1"
                              >
                                <Play className="h-3 w-3" />
                                Check
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(keyword)}
                              >
                                <Edit2 className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(keyword)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Add/Edit Keyword Modal */}
        <Dialog open={showAddModal} onOpenChange={(open) => !open && resetModal()}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingKeyword ? "Edit Keyword" : "Add New Keyword"}
              </DialogTitle>
              <DialogDescription>
                {editingKeyword 
                  ? "Update the keyword details below." 
                  : "Add a new keyword to track across AI search engines."
                }
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="keyword">Keyword *</Label>
                  <Input
                    id="keyword"
                    placeholder="e.g. AI chatbot development"
                    value={formData.keyword}
                    onChange={(e) => setFormData({ ...formData, keyword: e.target.value })}
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority.toString()}
                    onValueChange={(value) => setFormData({ ...formData, priority: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">High Priority</SelectItem>
                      <SelectItem value="2">Medium Priority</SelectItem>
                      <SelectItem value="3">Low Priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="target_position">Target Position</Label>
                  <Select
                    value={formData.target_position.toString()}
                    onValueChange={(value) => setFormData({ ...formData, target_position: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1,2,3,4,5].map(pos => (
                        <SelectItem key={pos} value={pos.toString()}>
                          Position #{pos}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!formData.keyword.trim()}>
                  {editingKeyword ? "Update" : "Add"} Keyword
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Bulk Add Keywords Modal */}
        <Dialog open={showBulkModal} onOpenChange={(open) => !open && setShowBulkModal(false)}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Bulk Add Keywords</DialogTitle>
              <DialogDescription>
                Add multiple keywords at once. Enter one keyword per line.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="bulk-keywords">Keywords (one per line)</Label>
                <Textarea
                  id="bulk-keywords"
                  placeholder={`AI chatbot development
machine learning consulting
artificial intelligence solutions
data science services
automated customer support`}
                  value={bulkKeywords}
                  onChange={(e) => setBulkKeywords(e.target.value)}
                  className="min-h-32"
                />
                <div className="text-sm text-muted-foreground">
                  {bulkKeywords.split('\n').filter(line => line.trim()).length} keywords ready to add
                </div>
              </div>
              <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded">
                <strong>Note:</strong> All keywords will be added with Medium priority and target position #1. 
                You can edit individual keywords after adding them.
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowBulkModal(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleBulkAdd} 
                disabled={!bulkKeywords.trim()}
              >
                Add Keywords
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
