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
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  Eye, 
  Search, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Play
} from "lucide-react";
import { format, subDays } from "date-fns";
import { toast } from "react-hot-toast";

const AI_ENGINES = [
  { key: 'chatgpt', name: 'ChatGPT', color: '#10B981' },
  { key: 'gemini', name: 'Gemini', color: '#3B82F6' },
  { key: 'claude', name: 'Claude', color: '#8B5CF6' },
  { key: 'perplexity', name: 'Perplexity', color: '#F59E0B' },
  { key: 'copilot', name: 'Copilot', color: '#EF4444' }
];

export default function ProjectPage() {
  const params = useParams();
  const projectId = params.id;
  
  const [project, setProject] = useState(null);
  const [keywords, setKeywords] = useState([]);
  const [checks, setChecks] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);
  const [runningChecks, setRunningChecks] = useState(false);

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  const fetchProjectData = async () => {
    try {
      // Fetch project details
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
        .order("created_at", { ascending: true });

      if (keywordsError) throw keywordsError;
      setKeywords(keywordsData || []);

      // Fetch recent checks (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: checksData, error: checksError } = await supabase
        .from("checks")
        .select("*")
        .eq("project_id", projectId)
        .gte("timestamp", thirtyDaysAgo.toISOString())
        .order("timestamp", { ascending: false });

      if (checksError) throw checksError;
      setChecks(checksData || []);
      
      // Calculate analytics
      calculateAnalytics(checksData || [], keywordsData || []);
    } catch (error) {
      console.error("Error fetching project data:", error);
      toast.error("Failed to load project data");
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (checksData, keywordsData) => {
    if (!checksData.length) {
      setAnalytics({
        visibilityScore: 0,
        totalKeywords: keywordsData.length,
        avgPosition: 0,
        totalChecks: 0,
        presenceRate: 0,
        engineBreakdown: {},
        trends: [],
        recommendations: []
      });
      return;
    }

    // Calculate overall visibility score (0-100)
    const presenceChecks = checksData.filter(c => c.presence);
    const presenceRate = presenceChecks.length / checksData.length;
    const avgPosition = presenceChecks.length > 0 
      ? presenceChecks.reduce((sum, c) => sum + (c.position || 10), 0) / presenceChecks.length 
      : 10;
    
    // Visibility score: presence rate (60%) + position score (40%)
    const positionScore = Math.max(0, (11 - avgPosition) / 10);
    const visibilityScore = Math.round((presenceRate * 0.6 + positionScore * 0.4) * 100);

    // Engine breakdown
    const engineBreakdown = {};
    AI_ENGINES.forEach(engine => {
      const engineChecks = checksData.filter(c => c.engine === engine.key);
      const enginePresence = engineChecks.filter(c => c.presence);
      engineBreakdown[engine.key] = {
        name: engine.name,
        color: engine.color,
        presence: enginePresence.length,
        total: engineChecks.length,
        rate: engineChecks.length > 0 ? (enginePresence.length / engineChecks.length * 100) : 0,
        avgPosition: enginePresence.length > 0 
          ? enginePresence.reduce((sum, c) => sum + (c.position || 10), 0) / enginePresence.length 
          : null
      };
    });

    // Trends (last 7 days)
    const trends = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));
      
      const dayChecks = checksData.filter(c => {
        const checkDate = new Date(c.timestamp);
        return checkDate >= dayStart && checkDate <= dayEnd;
      });
      
      const dayPresence = dayChecks.filter(c => c.presence);
      trends.push({
        date: format(dayStart, 'MMM dd'),
        visibility: dayChecks.length > 0 ? Math.round(dayPresence.length / dayChecks.length * 100) : 0,
        checks: dayChecks.length
      });
    }

    // Generate recommendations
    const recommendations = [];
    
    // Missing engines
    const missingEngines = AI_ENGINES.filter(e => engineBreakdown[e.key].total === 0);
    if (missingEngines.length > 0) {
      recommendations.push({
        type: 'warning',
        title: 'Missing Engine Coverage',
        description: `No data found for ${missingEngines.map(e => e.name).join(', ')}`
      });
    }

    // Low performing engines
    const lowPerformingEngines = AI_ENGINES.filter(e => 
      engineBreakdown[e.key].total > 0 && engineBreakdown[e.key].rate < 50
    );
    if (lowPerformingEngines.length > 0) {
      recommendations.push({
        type: 'alert',
        title: 'Low Visibility Engines',
        description: `Poor performance on ${lowPerformingEngines.map(e => e.name).join(', ')}`
      });
    }

    // High performing keywords
    const keywordPerformance = {};
    checksData.forEach(check => {
      if (!keywordPerformance[check.keyword]) {
        keywordPerformance[check.keyword] = { presence: 0, total: 0 };
      }
      keywordPerformance[check.keyword].total++;
      if (check.presence) keywordPerformance[check.keyword].presence++;
    });

    const bestKeywords = Object.entries(keywordPerformance)
      .filter(([_, perf]) => perf.total >= 5 && perf.presence / perf.total >= 0.8)
      .map(([keyword]) => keyword)
      .slice(0, 3);

    if (bestKeywords.length > 0) {
      recommendations.push({
        type: 'success',
        title: 'High Performing Keywords',
        description: `Strong visibility for: ${bestKeywords.join(', ')}`
      });
    }

    setAnalytics({
      visibilityScore,
      totalKeywords: keywordsData.length,
      avgPosition: Math.round(avgPosition * 10) / 10,
      totalChecks: checksData.length,
      presenceRate: Math.round(presenceRate * 100),
      engineBreakdown,
      trends,
      recommendations
    });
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
        fetchProjectData(); // Refresh data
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

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading project...</p>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!project) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold">Project Not Found</h2>
              <p className="text-muted-foreground">The project you're looking for doesn't exist or you don't have access to it.</p>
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
                <BreadcrumbPage>{project.name || project.domain}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto">
            <Button 
              onClick={runChecks}
              disabled={runningChecks || keywords.length === 0}
              size="sm"
            >
              <Play className="mr-2 h-4 w-4" />
              {runningChecks ? 'Running...' : 'Run Checks'}
            </Button>
          </div>
        </header>

        <div className="flex-1 space-y-6 p-6">
          {/* Header Section */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
            <p className="text-lg text-muted-foreground">
              AI Search Visibility Analytics for {project.domain}
            </p>
          </div>

          {/* Key Metrics Cards - Clean & Minimal */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-slate-50 to-white border border-slate-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Overall Visibility Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">{analytics.visibilityScore}%</div>
                <Progress value={analytics.visibilityScore} className="mt-3 h-2" />
                <p className="text-sm text-slate-500 mt-2">
                  Based on presence rate (60%) + position score (40%)
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Keywords Tracked</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">{analytics.totalKeywords}</div>
                <p className="text-sm text-slate-500 mt-2">
                  {analytics.presenceRate}% average visibility across all keywords
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-white border border-amber-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">Average Position</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">
                  {analytics.avgPosition > 0 ? `#${analytics.avgPosition}` : 'N/A'}
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  When your brand appears in AI responses
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-white border border-blue-200/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-slate-700">AI Engine Checks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-slate-800 mb-3">{analytics.totalChecks}</div>
                <p className="text-sm text-slate-500 mt-2">
                  Across ChatGPT, Gemini, Claude, Perplexity & Copilot
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Analytics Charts - Larger and More Detailed */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Trends Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">AI Search Visibility Trend</CardTitle>
                <CardDescription className="text-base">
                  7-day trend showing how often your brand appears in AI search results
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={analytics.trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${value}%`, 'Visibility']} />
                    <Line 
                      type="monotone" 
                      dataKey="visibility" 
                      stroke="#3B82F6" 
                      strokeWidth={2}
                      dot={{ fill: '#3B82F6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Engine Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">AI Engine Performance</CardTitle>
                <CardDescription className="text-base">
                  Compare your visibility across different AI search engines
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart 
                    data={Object.values(analytics.engineBreakdown)} 
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${Math.round(value)}%`, 'Visibility Rate']} />
                    <Bar dataKey="rate" fill="#8884d8">
                      {Object.values(analytics.engineBreakdown).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Recommendations */}
          {analytics.recommendations && analytics.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
                <CardDescription>Insights to improve your AI search visibility</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 rounded-lg border">
                      {rec.type === 'success' && <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />}
                      {rec.type === 'warning' && <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5 flex-shrink-0" />}
                      {rec.type === 'alert' && <XCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />}
                      <div>
                        <h4 className="font-medium">{rec.title}</h4>
                        <p className="text-sm text-muted-foreground">{rec.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Project Info */}
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Domain</h4>
                <p className="text-sm text-muted-foreground">{project.domain}</p>
              </div>
              {project.name && (
                <div>
                  <h4 className="font-medium mb-2">Project Name</h4>
                  <p className="text-sm text-muted-foreground">{project.name}</p>
                </div>
              )}
              {project.competitors && project.competitors.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Competitors</h4>
                  <div className="flex flex-wrap gap-2">
                    {project.competitors.map((competitor, index) => (
                      <Badge key={index} variant="secondary">
                        {competitor}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}