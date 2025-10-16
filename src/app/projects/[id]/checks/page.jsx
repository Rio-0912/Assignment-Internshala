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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  EyeOff, 
  Trophy,
  AlertCircle,
  Play,
  Calendar
} from "lucide-react";
import { toast } from "react-hot-toast";
import { format, parseISO } from "date-fns";

const AI_ENGINES = {
  chatgpt: { name: 'ChatGPT', color: 'bg-green-500' },
  gemini: { name: 'Gemini', color: 'bg-blue-500' },
  claude: { name: 'Claude', color: 'bg-purple-500' },
  perplexity: { name: 'Perplexity', color: 'bg-yellow-500' },
  copilot: { name: 'Copilot', color: 'bg-red-500' }
};

export default function ChecksPage() {
  const params = useParams();
  const projectId = params.id;
  
  const [project, setProject] = useState(null);
  const [checks, setChecks] = useState([]);
  const [filteredChecks, setFilteredChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [runningChecks, setRunningChecks] = useState(false);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEngine, setSelectedEngine] = useState("all");
  const [presenceFilter, setPresenceFilter] = useState("all");
  const [dateRange, setDateRange] = useState("7"); // days

  useEffect(() => {
    fetchData();
  }, [projectId]);

  useEffect(() => {
    applyFilters();
  }, [checks, searchQuery, selectedEngine, presenceFilter, dateRange]);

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

      // Fetch checks based on date range
      const daysAgo = parseInt(dateRange);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysAgo);

      const { data: checksData, error: checksError } = await supabase
        .from("checks")
        .select(`
          *,
          keywords!inner(keyword, priority)
        `)
        .eq("project_id", projectId)
        .gte("timestamp", startDate.toISOString())
        .order("timestamp", { ascending: false });

      if (checksError) throw checksError;
      setChecks(checksData || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load checks");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...checks];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(check => 
        check.keyword.toLowerCase().includes(searchQuery.toLowerCase()) ||
        check.answer_snippet?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Engine filter
    if (selectedEngine !== "all") {
      filtered = filtered.filter(check => check.engine === selectedEngine);
    }

    // Presence filter
    if (presenceFilter === "visible") {
      filtered = filtered.filter(check => check.presence);
    } else if (presenceFilter === "hidden") {
      filtered = filtered.filter(check => !check.presence);
    }

    setFilteredChecks(filtered);
  };

  const runChecks = async () => {
    setRunningChecks(true);
    try {
      const response = await fetch('/api/checks/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId })
      });

      const result = await response.json();
      if (result.success) {
        toast.success(`Successfully ran ${result.checks} checks`);
        fetchData(); // Refresh data
      } else {
        toast.error(result.error || 'Failed to run checks');
      }
    } catch (error) {
      console.error('Error running checks:', error);
      toast.error('Failed to run checks');
    } finally {
      setRunningChecks(false);
    }
  };

  const getPositionBadge = (position, presence) => {
    if (!presence || !position) {
      return <Badge variant="secondary"><EyeOff className="w-3 h-3 mr-1" />Hidden</Badge>;
    }
    
    if (position <= 3) {
      return <Badge className="bg-green-500"><Trophy className="w-3 h-3 mr-1" />#{position}</Badge>;
    } else if (position <= 5) {
      return <Badge className="bg-yellow-500">#{position}</Badge>;
    } else {
      return <Badge variant="outline">#{position}</Badge>;
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 0.8) return "text-green-600";
    if (score >= 0.6) return "text-yellow-600";
    return "text-red-600";
  };

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading checks...</p>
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
                <BreadcrumbPage>Checks</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto">
            <Button 
              onClick={runChecks}
              disabled={runningChecks}
              size="sm"
            >
              <Play className="mr-2 h-4 w-4" />
              {runningChecks ? 'Running...' : 'Run New Checks'}
            </Button>
          </div>
        </header>

        <div className="flex-1 space-y-6 p-6">
          {/* Header Section */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">AI Search Engine Check Results</h1>
            <p className="text-lg text-muted-foreground">
              Detailed visibility analytics across ChatGPT, Gemini, Claude, Perplexity, and Copilot
            </p>
          </div>

          {/* Comprehensive Stats Overview */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-blue-50 to-white border border-blue-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Total Engine Checks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">{filteredChecks.length}</div>
                <p className="text-sm text-slate-500 mt-2">
                  Queries performed across all AI search engines
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Brand Visibility</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {filteredChecks.filter(c => c.presence).length}
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  {filteredChecks.length > 0 ? 
                    Math.round((filteredChecks.filter(c => c.presence).length / filteredChecks.length) * 100) 
                    : 0}% of queries show your brand
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-white border border-amber-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Top 3 Rankings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {filteredChecks.filter(c => c.presence && c.position && c.position <= 3).length}
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  High-priority mentions in AI responses
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-violet-50 to-white border border-violet-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Average Confidence</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {filteredChecks.length > 0 ? 
                    Math.round((filteredChecks.reduce((sum, c) => sum + (c.confidence_score || 0), 0) / filteredChecks.length) * 100)
                    : 0}%
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  Reliability score of AI engine results
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Advanced Analytics Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Advanced Analytics Filters</CardTitle>
              <CardDescription className="text-base">
                Drill down into specific AI engines, keywords, or time periods to analyze performance patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    placeholder="Search keywords or snippets..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full"
                  />
                </div>
                
                <Select value={selectedEngine} onValueChange={setSelectedEngine}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All Engines" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Engines</SelectItem>
                    {Object.entries(AI_ENGINES).map(([key, engine]) => (
                      <SelectItem key={key} value={key}>{engine.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={presenceFilter} onValueChange={setPresenceFilter}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Results</SelectItem>
                    <SelectItem value="visible">Visible Only</SelectItem>
                    <SelectItem value="hidden">Hidden Only</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={dateRange} onValueChange={(value) => {
                  setDateRange(value);
                  fetchData(); // Refetch with new date range
                }}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Last Day</SelectItem>
                    <SelectItem value="7">Last Week</SelectItem>
                    <SelectItem value="30">Last Month</SelectItem>
                    <SelectItem value="90">Last 3 Months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Analytics Results */}
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">AI Engine Check Analytics</CardTitle>
              <CardDescription className="text-base">
                Comprehensive breakdown of every AI search engine query with position rankings, confidence scores, and response snippets
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredChecks.length === 0 ? (
                <div className="text-center py-8">
                  <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No checks found</h3>
                  <p className="text-muted-foreground mb-4">
                    {checks.length === 0 
                      ? "No checks have been run yet. Click 'Run New Checks' to get started."
                      : "No checks match your current filters. Try adjusting your search criteria."
                    }
                  </p>
                  {checks.length === 0 && (
                    <Button onClick={runChecks} disabled={runningChecks}>
                      <Play className="mr-2 h-4 w-4" />
                      {runningChecks ? 'Running...' : 'Run New Checks'}
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="text-base">
                      <TableHead className="text-base font-semibold">Search Keyword</TableHead>
                      <TableHead className="text-base font-semibold">AI Engine</TableHead>
                      <TableHead className="text-base font-semibold">Ranking Position</TableHead>
                      <TableHead className="text-base font-semibold">Citations</TableHead>
                      <TableHead className="text-base font-semibold">Confidence Score</TableHead>
                      <TableHead className="text-base font-semibold">Check Time</TableHead>
                      <TableHead className="text-base font-semibold">AI Response Preview</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredChecks.map((check) => (
                      <TableRow key={check.id}>
                        <TableCell className="font-medium">
                          <div>
                            {check.keyword}
                            {check.keywords?.priority === 1 && (
                              <Badge variant="destructive" className=" mx-2 ml-2 text-white text-xs">High</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${AI_ENGINES[check.engine]?.color || 'bg-gray-500'}`}></div>
                            {AI_ENGINES[check.engine]?.name || check.engine}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getPositionBadge(check.position, check.presence)}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{check.citations_count || 0}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`text-sm font-medium ${getConfidenceColor(check.confidence_score)}`}>
                            {Math.round((check.confidence_score || 0) * 100)}%
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {format(parseISO(check.timestamp), 'MMM dd, HH:mm')}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          {check.answer_snippet ? (
                            <div className="text-sm text-muted-foreground truncate scrol" title={check.answer_snippet}>
                              {check.answer_snippet}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground italic">No Comments </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}