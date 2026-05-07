import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Download, TrendingUp, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import * as XLSX from "xlsx";

interface StoreReport {
  store_code: string;
  store_name: string;
  city: string;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  heatmap_status: "Pending" | "In Progress" | "Done" | "Cancelled";
  devices_configured: number;
  last_updated: string;
  completion_percentage: number;
}

interface TaskMetrics {
  total_tasks: number;
  completed: number;
  in_progress: number;
  pending: number;
  cancelled: number;
  completion_rate: number;
}

export default function ProjectOperationsReports() {
  const { toast } = useToast();
  const [stores, setStores] = useState<{ id: string; store_code: string; store: string; city: string }[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>("All");
  const [reports, setReports] = useState<StoreReport[]>([]);
  const [metrics, setMetrics] = useState<TaskMetrics>({
    total_tasks: 0,
    completed: 0,
    in_progress: 0,
    pending: 0,
    cancelled: 0,
    completion_rate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStores();
    loadReports();
  }, [selectedStore]);

  const loadStores = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/stores/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load stores");
      const data = await res.json();
      setStores(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      console.error("Error loading stores:", error);
      toast({ title: "Error", description: "Failed to load stores", variant: "destructive" });
    }
  };

  const loadReports = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      
      // Fetch site assignments for all stores
      const res = await fetch("/api/site-assignments/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load assignments");
      const assignments = await res.json();

      // Filter by selected store if not "All"
      const filtered = selectedStore === "All" 
        ? assignments 
        : assignments.filter((a: any) => a.store_code === selectedStore);

      // Transform data into reports
      const reportData: StoreReport[] = filtered.map((assignment: any) => ({
        store_code: assignment.store_code,
        store_name: assignment.store || "Unknown",
        city: assignment.city || "Unknown",
        total_tasks: 1,
        completed_tasks: assignment.status === "Done" ? 1 : 0,
        pending_tasks: assignment.status === "Pending" ? 1 : 0,
        in_progress_tasks: assignment.status === "In Progress" ? 1 : 0,
        heatmap_status: assignment.status || "Pending",
        devices_configured: assignment.aps_needed ? (assignment.aps_needed > 0 ? 1 : 0) : 0,
        last_updated: assignment.updated_at || assignment.created_at || new Date().toISOString(),
        completion_percentage: assignment.status === "Done" ? 100 : assignment.status === "In Progress" ? 50 : 0,
      }));

      setReports(reportData);

      // Calculate metrics
      const total = reportData.length;
      const completed = reportData.filter(r => r.heatmap_status === "Done").length;
      const inProgress = reportData.filter(r => r.heatmap_status === "In Progress").length;
      const pending = reportData.filter(r => r.heatmap_status === "Pending").length;
      const cancelled = reportData.filter(r => r.heatmap_status === "Cancelled").length;

      setMetrics({
        total_tasks: total,
        completed,
        in_progress: inProgress,
        pending,
        cancelled,
        completion_rate: total > 0 ? Math.round((completed / total) * 100) : 0,
      });
    } catch (error) {
      console.error("Error loading reports:", error);
      toast({ title: "Error", description: "Failed to load reports", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    try {
      const data = reports.map(r => ({
        "Store Code": r.store_code,
        "Store Name": r.store_name,
        "City": r.city,
        "Total Tasks": r.total_tasks,
        "Completed": r.completed_tasks,
        "In Progress": r.in_progress_tasks,
        "Pending": r.pending_tasks,
        "Heatmap Status": r.heatmap_status,
        "Devices Configured": r.devices_configured,
        "Completion %": r.completion_percentage,
        "Last Updated": new Date(r.last_updated).toLocaleDateString(),
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      ws['!cols'] = [
        { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
        { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 18 }
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Project Operations Report");
      XLSX.writeFile(wb, `project_operations_report_${new Date().toISOString().slice(0, 10)}.xlsx`);

      toast({ title: "Success", description: "Report downloaded successfully" });
    } catch (error) {
      console.error("Error downloading report:", error);
      toast({ title: "Error", description: "Failed to download report", variant: "destructive" });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "Done":
        return "default";
      case "In Progress":
        return "secondary";
      case "Pending":
        return "outline";
      case "Cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Done":
        return <CheckCircle2 className="h-4 w-4" />;
      case "In Progress":
        return <Clock className="h-4 w-4" />;
      case "Pending":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Project Operations Reports</h1>
        <p className="text-muted-foreground">Monitor and analyze store deployment progress</p>
      </div>

      {/* Lightweight Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Project Operations Overview</CardTitle>
          <CardDescription>High-level progress summary</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            For detailed task-level progress, site assignments, work staging, and engineering heatmaps, please visit the <strong>Project Operations</strong> module.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
