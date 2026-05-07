// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Map, Search, Eye, CheckCircle2, Clock, AlertCircle, XCircle, FileText, RefreshCw, Plus, UserPlus, Pencil, Store, Tag, User, Layers, BarChart2, MapPin, Settings, CalendarDays, FileUp } from "lucide-react";

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

type Assignment = {
  id: string;
  city: string;
  store_code: string;
  store: string;
  assigned_to: string | null;
  assigned_to_email?: string | null;
  assigned_to_name?: string | null;
  deadline_at: string | null;
  status: "Pending" | "In Progress" | "Done" | "Cancelled";
  config_status?: string | null;
  aps_needed?: number | null;
  floors?: number | null;
  floor_size?: string | null;
  heatmap_files?: string[] | null;
  floor_map_url?: string | null;
  completed_at?: string | null;
  remarks?: string | null;
  created_at: string;
  updated_at: string;
};

type KPIs = {
  pending: number;
  inprogress: number;
  done: number;
  cancelled: number;
  overdue: number;
  unassigned: number;
};

export default function ProjectOperationsHeatmap() {
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [kpis, setKpis] = useState<KPIs>({ pending: 0, inprogress: 0, done: 0, cancelled: 0, overdue: 0, unassigned: 0 });
  const [allStores, setAllStores] = useState<{store:string;store_code:string}[]>([]);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingAssignment, setViewingAssignment] = useState<Assignment | null>(null);
  const [userLabelById, setUserLabelById] = useState<Record<string, string>>({});
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignStores, setAssignStores] = useState<{id?:string;store:string;store_code:string}[]>([]);
  const [assignStoreQuery, setAssignStoreQuery] = useState("");
  const [assignStoreCode, setAssignStoreCode] = useState("");
  const [assignShowStores, setAssignShowStores] = useState(false);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignToName, setAssignToName] = useState("");
  const [assignToUserId, setAssignToUserId] = useState("");
  const [assignSubmitting, setAssignSubmitting] = useState(false);

  // Row-level inline editing
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [rowEditData, setRowEditData] = useState<any>({});
  const [engineeringUsers, setEngineeringUsers] = useState<{id:string;full_name:string|null;email:string}[]>([]);

  useEffect(() => {
    loadAssignments();
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/users/", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setEngineeringUsers(Array.isArray(data) ? data : (data.results || []));
      }
    } catch {}
  };

  function startRowEdit(a: Assignment) {
    const currentName = a.assigned_to_name || userLabelById[a.assigned_to] || '';
    setEditingRowId(a.id);
    setRowEditData({
      assigned_to: a.assigned_to || '',
      assigned_to_name_input: currentName,
      deadline_at: a.deadline_at ? new Date(a.deadline_at).toISOString().split('T')[0] : '',
      status: a.status,
      aps_needed: a.aps_needed?.toString() || '',
    });
  }

  async function saveRowEdit(id: string) {
    try {
      const token = localStorage.getItem("token");
      const updateData: any = {};
      if (rowEditData.deadline_at) updateData.deadline_at = new Date(rowEditData.deadline_at).toISOString();
      if (rowEditData.aps_needed !== '') updateData.aps_needed = parseInt(rowEditData.aps_needed) || null;
      updateData.status = rowEditData.status;

      // Resolve engineer: if user typed a name matching a known user, use their ID;
      // otherwise send as assigned_to_name (free text)
      const typedName = rowEditData.assigned_to_name_input || '';
      const matchedUser = engineeringUsers.find(
        u => (u.full_name || u.email || '').toLowerCase() === typedName.toLowerCase()
      );
      if (matchedUser) {
        updateData.assigned_to = matchedUser.id;
      } else if (typedName) {
        updateData.assigned_to_name = typedName;
      }

      const res = await fetch(`/api/site-assignments/${id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updateData),
      });
      if (!res.ok) throw new Error('Failed to update');
      toast({ title: "Saved", description: "Assignment updated successfully" });
      setEditingRowId(null);
      setRowEditData({});
      loadAssignments(true);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  }

  function cancelRowEdit() {
    setEditingRowId(null);
    setRowEditData({});
  }

  const loadAssignments = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const token = localStorage.getItem("token");

      // Fetch assignments and all stores in parallel
      const [assignRes, storesRes] = await Promise.all([
        fetch("/api/site-assignments/", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/stores/", { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (!assignRes.ok) throw new Error("Failed to load heatmap assignments");
      const data = await assignRes.json();
      const rows: Assignment[] = Array.isArray(data) ? data : (data.results || []);

      // Load all stores for auto-sync
      let storeList: {store:string;store_code:string}[] = [];
      if (storesRes.ok) {
        const storesData = await storesRes.json();
        storeList = Array.isArray(storesData) ? storesData : (storesData.results || []);
        setAllStores(storeList);
      }

      // Compute KPIs
      const now = Date.now();
      let pending = 0, inprogress = 0, done = 0, cancelled = 0, overdue = 0;
      for (const r of rows) {
        if (r.status === "Pending") pending++;
        else if (r.status === "In Progress") inprogress++;
        else if (r.status === "Done") done++;
        else if (r.status === "Cancelled") cancelled++;
        if (r.status !== "Done" && r.status !== "Cancelled" && r.deadline_at) {
          if (new Date(r.deadline_at).getTime() < now) overdue++;
        }
      }

      // Count unassigned stores (stores with no assignment entry)
      const assignedCodes = new Set(rows.map((r) => r.store_code));
      const unassigned = storeList.filter((s) => !assignedCodes.has(s.store_code)).length;
      setKpis({ pending, inprogress, done, cancelled, overdue, unassigned });

      // Unique stores from assignments and stores list
      const storeSet = new Set<string>();
      for (const r of rows) storeSet.add(r.store_code);
      for (const s of storeList) storeSet.add(s.store_code);

      // Load user names
      const userIds = Array.from(new Set(rows.map((r) => r.assigned_to).filter(Boolean)));
      if (userIds.length > 0) {
        const usersRes = await fetch("/api/users/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          const userList = Array.isArray(usersData) ? usersData : (usersData.results || []);
          const map: Record<string, string> = {};
          for (const u of userList) map[u.id] = u.full_name || u.email;
          setUserLabelById(map);
        }
      }

      setAssignments(rows);
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to load data", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };




  const openAssignDialog = () => {
    setAssignStoreQuery(""); setAssignStoreCode("");
    setAssignDeadline(""); setAssignToName(""); setAssignToUserId("");
    setAssignOpen(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!assignStoreCode || !assignDeadline || (!assignToUserId && !assignToName.trim())) {
      const missingFields = [];
      if (!assignStoreCode) missingFields.push("Store");
      if (!assignDeadline) missingFields.push("Deadline");
      if (!assignToUserId && !assignToName.trim()) missingFields.push("Assigned To");
      toast({ 
        title: "Required fields missing", 
        description: `Please fill: ${missingFields.join(", ")}`, 
        variant: "destructive" 
      });
      return;
    }

    setAssignSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const fd = new FormData();
      fd.append("store_code", assignStoreCode);
      fd.append("deadline_at", assignDeadline);
      // Send user ID if selected from dropdown (most reliable); always send name too
      if (assignToUserId) fd.append("assigned_to", assignToUserId);
      fd.append("assigned_to_name", assignToName.trim());
      const res = await fetch("/api/site-assignments/", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!res.ok) throw new Error("Failed to create assignment");
      toast({ title: "Assignment created", description: "Heatmap assigned successfully" });
      setAssignOpen(false);
      loadAssignments(true);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setAssignSubmitting(false);
    }
  };

  // Build synthetic rows for stores without any assignment, so they auto-appear in the table
  const assignedStoreCodes = new Set(assignments.map((a) => a.store_code));
  const unassignedRows: Assignment[] = allStores
    .filter((s) => !assignedStoreCodes.has(s.store_code))
    .map((s) => ({
      id: `unassigned-${s.store_code}`,
      city: s.city,
      store_code: s.store_code,
      store: s.store,
      assigned_to: null,
      deadline_at: null,
      status: "Not Assigned" as any,
      created_at: "",
      updated_at: "",
    }));

  const allRows = [...assignments, ...unassignedRows];

  const filteredAssignStores = assignStores.filter(s =>
    (assignStoreQuery.length < 2 || s.store.toLowerCase().includes(assignStoreQuery.toLowerCase()) || s.store_code.toLowerCase().includes(assignStoreQuery.toLowerCase()))
  ).slice(0, 10);



  const filteredAssignments = allRows.filter((a) => {

    if (statusFilter !== "All" && a.status !== statusFilter) return false;
    if (searchQuery.trim().length >= 2) {
      const q = searchQuery.toLowerCase();
      return (
        (a.store_code || "").toLowerCase().includes(q) ||
        (a.store || "").toLowerCase().includes(q) ||
        (a.city || "").toLowerCase().includes(q) ||
        (a.assigned_to_name || "").toLowerCase().includes(q) ||
        (userLabelById[a.assigned_to] || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Done":
        return <Badge className="bg-green-100 text-green-800 gap-1"><CheckCircle2 className="h-3 w-3" />Done</Badge>;
      case "In Progress":
        return <Badge className="bg-blue-100 text-blue-800 gap-1"><Clock className="h-3 w-3" />In Progress</Badge>;
      case "Pending":
        return <Badge className="bg-yellow-100 text-yellow-800 gap-1"><AlertCircle className="h-3 w-3" />Pending</Badge>;
      case "Cancelled":
        return <Badge className="bg-red-100 text-red-800 gap-1"><XCircle className="h-3 w-3" />Cancelled</Badge>;
      case "Not Assigned":
        return <Badge className="bg-slate-100 text-slate-600 gap-1">Not Assigned</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getConfigStatusBadge = (status: string | null | undefined) => {
    const s = status || "Not Started";
    if (s === "Completed") return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
    if (s === "In Progress") return <Badge className="bg-blue-100 text-blue-800">In Progress</Badge>;
    return <Badge className="bg-gray-100 text-gray-700">Not Started</Badge>;
  };

  const isOverdue = (assignment: Assignment) =>
    assignment.deadline_at &&
    assignment.status !== "Done" &&
    assignment.status !== "Cancelled" &&
    new Date(assignment.deadline_at).getTime() < Date.now();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Map className="h-8 w-8" />
            Heatmap Tracker
          </h1>
          <p className="text-muted-foreground mt-1">
            Live view of all Engineering heatmap assignments — synced automatically
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2" onClick={openAssignDialog}>
            <Plus className="h-4 w-4" />
            Assign Heatmap
          </Button>
          <Button variant="outline" onClick={() => loadAssignments(true)} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold tracking-widest text-yellow-600 mb-1">Pending</p>
            <div className="text-4xl font-bold text-yellow-600">{kpis.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold tracking-widest text-blue-600 mb-1">In Progress</p>
            <div className="text-4xl font-bold text-blue-600">{kpis.inprogress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold tracking-widest text-green-600 mb-1">Completed</p>
            <div className="text-4xl font-bold text-green-600">{kpis.done}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold tracking-widest text-red-500 mb-1">Cancelled</p>
            <div className="text-4xl font-bold text-red-500">{kpis.cancelled}</div>
          </CardContent>
        </Card>
        <Card className={kpis.overdue > 0 ? "border-red-300" : ""}>
          <CardContent className="p-4 text-center">
            <p className={`text-xs font-semibold tracking-widest mb-1 ${kpis.overdue > 0 ? 'text-red-600' : 'text-muted-foreground'}`}>Overdue</p>
            <div className={`text-4xl font-bold ${kpis.overdue > 0 ? 'text-red-600' : 'text-gray-400'}`}>{kpis.overdue}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold tracking-widest text-slate-500 mb-1">Not Assigned</p>
            <div className="text-4xl font-bold text-slate-500">{kpis.unassigned}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search store, code, engineer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="Not Assigned">Not Assigned</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Done">Done</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">
              {filteredAssignments.length} of {allRows.length} records
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Heatmap Assignments</CardTitle>
          <CardDescription>All heatmap assignments created by Engineering — read-only view for Project Operations</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading heatmap data...</div>
          ) : filteredAssignments.length === 0 ? (
            <div className="text-center py-12">
              <Map className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No heatmap assignments found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="py-3"><IcoBox bg="bg-blue-800"><Store className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3"><IcoBox bg="bg-blue-500"><User className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-slate-700"><BarChart2 className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-gray-200"><Layers className="h-4 w-4 text-gray-600" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-violet-600"><Tag className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-gray-400"><Settings className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-blue-500"><CalendarDays className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-rose-500"><MapPin className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-amber-500"><Pencil className="h-4 w-4 text-white" /></IcoBox></TableHead>
                    <TableHead className="py-3 text-center"><IcoBox bg="bg-blue-600"><FileUp className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssignments.map((a) => {
                    const isEditing = editingRowId === a.id;
                    return (
                    <TableRow key={a.id} className={isEditing ? "bg-blue-50 ring-2 ring-blue-300 ring-inset" : isOverdue(a) ? "bg-red-50" : "hover:bg-slate-50"}>
                      <TableCell>
                        <div>
                          <div className="font-semibold text-sm">{a.store || a.store_code}</div>
                          <div className="text-xs text-muted-foreground font-mono">{a.store_code}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {isEditing ? (
                          <div>
                            <input
                              list={`engineers-${a.id}`}
                              value={rowEditData.assigned_to_name_input || ''}
                              onChange={(e) => setRowEditData({...rowEditData, assigned_to_name_input: e.target.value})}
                              placeholder="Type or select name..."
                              className="border border-blue-300 rounded px-2 py-1 text-xs w-full min-w-[140px]"
                            />
                            <datalist id={`engineers-${a.id}`}>
                              {engineeringUsers.map(u => (
                                <option key={u.id} value={u.full_name || u.email} />
                              ))}
                            </datalist>
                          </div>
                        ) : (
                          a.assigned_to_name || userLabelById[a.assigned_to] || (
                            <span className="text-muted-foreground text-xs">Unassigned</span>
                          )
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            value={rowEditData.aps_needed || ''}
                            onChange={(e) => setRowEditData({...rowEditData, aps_needed: e.target.value})}
                            className="border border-blue-300 rounded px-1 py-1 text-xs w-12 text-center"
                            placeholder="0"
                          />
                        ) : (
                          a.aps_needed != null ? (
                            <Badge variant="outline">{a.aps_needed}</Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {a.floors != null ? (
                          <span className="text-sm font-medium">{a.floors}</span>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <select
                            value={rowEditData.status || 'Pending'}
                            onChange={(e) => setRowEditData({...rowEditData, status: e.target.value})}
                            className="border border-blue-300 rounded px-1 py-1 text-xs max-w-[100px]"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Done">Done</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        ) : getStatusBadge(a.status)}
                      </TableCell>
                      <TableCell>{getConfigStatusBadge(a.config_status)}</TableCell>
                      <TableCell>
                        {isEditing ? (
                          <input
                            type="date"
                            value={rowEditData.deadline_at || ''}
                            onChange={(e) => setRowEditData({...rowEditData, deadline_at: e.target.value})}
                            className="border border-blue-300 rounded px-1 py-1 text-xs max-w-[120px]"
                          />
                        ) : (
                          a.deadline_at ? (
                            <span className={`text-sm ${isOverdue(a) ? "text-red-600 font-semibold" : ""}`}>
                              {new Date(a.deadline_at).toLocaleDateString()}
                              {isOverdue(a) && <span className="block text-xs text-red-500">Overdue</span>}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )
                        )}
                      </TableCell>
                      <TableCell>
                        {a.heatmap_files && a.heatmap_files.length > 0 ? (
                          <Badge className="bg-emerald-100 text-emerald-800">
                            <FileText className="h-3 w-3 mr-1" />
                            {a.heatmap_files.length} file{a.heatmap_files.length > 1 ? "s" : ""}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">No files</span>
                        )}
                      </TableCell>
                      {/* Edit column */}
                      <TableCell>
                        {isEditing ? (
                          <div className="flex flex-col gap-1 min-w-[60px]">
                            <button
                              onClick={() => saveRowEdit(a.id)}
                              className="h-6 px-2 rounded text-xs font-medium bg-green-600 hover:bg-green-700 text-white w-full"
                            >✓ Save</button>
                            <button
                              onClick={cancelRowEdit}
                              className="h-6 px-2 rounded text-xs font-medium bg-slate-400 hover:bg-slate-500 text-white w-full"
                            >✕ Cancel</button>
                          </div>
                        ) : (
                          a.status !== "Not Assigned" && (
                            <button
                              title="Edit row"
                              onClick={() => startRowEdit(a)}
                              className="h-7 w-7 rounded flex items-center justify-center text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )
                        )}
                      </TableCell>
                      {/* Actions column */}
                      <TableCell>
                        {a.status === "Not Assigned" ? (
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white gap-1"
                            onClick={() => {
                              setAssignStoreQuery(a.store || "");
                              setAssignStoreCode(a.store_code || "");
                              setAssignOpen(true);
                            }}
                          >
                            <UserPlus className="h-3 w-3" /> Assign
                          </Button>
                        ) : (
                          !isEditing && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => { setViewingAssignment(a); setViewDialogOpen(true); }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )
                        )}
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assign Heatmap Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Site Loading Assignment</DialogTitle>
            <DialogDescription>Select site, pick deadline and assign to engineering user.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignSubmit} className="space-y-3 text-sm mt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">Site/Store *</Label>
                <div className="relative">
                  <Input
                    placeholder="Search or select site"
                    value={assignStoreQuery}
                    onChange={(e) => { setAssignStoreQuery(e.target.value); setAssignShowStores(true); }}
                    onFocus={() => setAssignShowStores(true)}
                    onBlur={() => setTimeout(() => setAssignShowStores(false), 200)}
                    className="h-9 text-sm" autoComplete="off"
                  />
                  {assignShowStores && filteredAssignStores.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto text-sm">
                      {filteredAssignStores.map(s => (
                        <button key={s.store_code} type="button"
                          className="w-full px-3 py-2 text-left hover:bg-blue-50 border-b last:border-0"
                          onMouseDown={() => { setAssignStoreQuery(s.store); setAssignStoreCode(s.store_code); setAssignShowStores(false); }}>
                          <div className="font-medium">{s.store}</div>
                          <div className="text-xs text-muted-foreground">{s.store_code}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">Site Code</Label>
                <Input value={assignStoreCode} disabled placeholder="Auto-filled" className="bg-slate-100 h-9 text-sm" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Deadline *</Label>
                <Input type="datetime-local" value={assignDeadline} onChange={(e) => setAssignDeadline(e.target.value)} className="h-9 text-sm" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Assigned To *</Label>
              <select
                value={assignToUserId}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  setAssignToUserId(selectedId);
                  const user = engineeringUsers.find(u => u.id === selectedId);
                  setAssignToName(user ? (user.full_name || user.email) : "");
                }}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select engineer...</option>
                {engineeringUsers.map(u => (
                  <option key={u.id} value={u.id}>{u.full_name || u.email}</option>
                ))}
              </select>
              <p className="text-xs text-slate-500">Select the engineering user — this ensures the assignment always appears in their My Heatmaps</p>
            </div>
            <Button type="submit" disabled={assignSubmitting} className="w-full bg-blue-600 hover:bg-blue-700">
              {assignSubmitting ? "Submitting..." : "Submit Assignment"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Map className="h-5 w-5" />
              Heatmap Details
            </DialogTitle>
          </DialogHeader>
          {viewingAssignment && (
            <div className="space-y-4">
              {/* Store Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Store</p>
                  <p className="font-semibold">{viewingAssignment.store || viewingAssignment.store_code}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Store Code</p>
                  <p className="font-mono text-sm">{viewingAssignment.store_code}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">City</p>
                  <p className="font-medium">{viewingAssignment.city}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Engineer</p>
                  <p className="font-medium">{viewingAssignment.assigned_to_name || userLabelById[viewingAssignment.assigned_to] || "Unassigned"}</p>
                </div>
              </div>

              {/* Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground mb-2">Heatmap Status</p>
                  {getStatusBadge(viewingAssignment.status)}
                </div>
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground mb-2">Config Status</p>
                  {getConfigStatusBadge(viewingAssignment.config_status)}
                </div>
              </div>

              {/* AP & Floor Info */}
              <div className="p-4 border rounded-lg">
                <p className="text-sm font-semibold mb-3">Configuration Details</p>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">APs</p>
                    <p className="font-medium">{viewingAssignment.aps_needed ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Floors</p>
                    <p className="font-medium">{viewingAssignment.floors ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Floor Size</p>
                    <p className="font-medium">{viewingAssignment.floor_size ?? "—"}</p>
                  </div>
                </div>
              </div>

              {/* Deadline & Completion */}
              <div className="p-4 border rounded-lg">
                <p className="text-sm font-semibold mb-3">Timeline</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Deadline</p>
                    <p className={`font-medium ${isOverdue(viewingAssignment) ? "text-red-600" : ""}`}>
                      {viewingAssignment.deadline_at
                        ? new Date(viewingAssignment.deadline_at).toLocaleDateString()
                        : "—"}
                      {isOverdue(viewingAssignment) && <span className="block text-xs text-red-500">Overdue</span>}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Completed At</p>
                    <p className="font-medium">
                      {viewingAssignment.completed_at
                        ? new Date(viewingAssignment.completed_at).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Last Updated</p>
                    <p className="font-medium">{new Date(viewingAssignment.updated_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Created</p>
                    <p className="font-medium">{new Date(viewingAssignment.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Heatmap Files */}
              {viewingAssignment.heatmap_files && viewingAssignment.heatmap_files.length > 0 && (
                <div className="p-4 border rounded-lg">
                  <p className="text-sm font-semibold mb-3">
                    Heatmap Files ({viewingAssignment.heatmap_files.length})
                  </p>
                  <div className="space-y-2">
                    {viewingAssignment.heatmap_files.map((file, idx) => (
                      <a
                        key={idx}
                        href={file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 rounded hover:bg-blue-50 text-blue-600 text-sm"
                      >
                        <Download className="h-4 w-4" />
                        {file.split("/").pop() || `File ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Floor Map */}
              {viewingAssignment.floor_map_url && (
                <div className="p-4 border rounded-lg">
                  <p className="text-sm font-semibold mb-3">Floor Map</p>
                  <a
                    href={viewingAssignment.floor_map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                  >
                    <Download className="h-4 w-4" />
                    View Floor Map
                  </a>
                </div>
              )}

              {/* Remarks */}
              {viewingAssignment.remarks && (
                <div className="p-4 border rounded-lg">
                  <p className="text-sm font-semibold mb-2">Remarks</p>
                  <p className="text-sm text-muted-foreground">{viewingAssignment.remarks}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
