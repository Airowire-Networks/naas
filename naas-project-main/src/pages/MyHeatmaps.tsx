import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  Map, Store, Tag, Layers, CalendarDays, BarChart2,
  MapPin, Settings, Pencil, Upload, FileUp, Download, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const API = `${API_BASE}/api`;

function apiHeaders(json = false): Record<string, string> {
  const token = localStorage.getItem('auth_token');
  const h: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

interface Assignment {
  id: number;
  store_code: string;
  store: string;
  city: string;
  deadline_at: string | null;
  status: 'Pending' | 'In Progress' | 'Done' | 'Cancelled';
  aps_needed: number | null;
  remarks: string | null;
  floors: number | null;
  floor_size: string | null;
}

const STATUS_OPTIONS: Assignment['status'][] = ['Pending', 'In Progress', 'Done', 'Cancelled'];

function IconCol({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

export default function MyHeatmaps() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState<Assignment | null>(null);
  const [editAps, setEditAps] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [editFloors, setEditFloors] = useState('');
  const [editFloorSize, setEditFloorSize] = useState('');
  const [saving, setSaving] = useState(false);

  // Upload dialog
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadRow, setUploadRow] = useState<Assignment | null>(null);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/my-assignments/`, { headers: apiHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: Assignment[] = await res.json();
      setRows(data);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to load heatmaps', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: number, status: Assignment['status']) {
    setUpdatingId(id);
    try {
      const res = await fetch(`${API}/site-assignments/${id}/`, {
        method: 'PATCH',
        headers: apiHeaders(true),
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRows(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch (err: any) {
      toast({ title: 'Status Update Failed', description: err.message, variant: 'destructive' });
    } finally {
      setUpdatingId(null);
    }
  }

  function openEdit(row: Assignment) {
    setEditRow(row);
    setEditAps(row.aps_needed != null ? String(row.aps_needed) : '');
    setEditRemarks(row.remarks || '');
    setEditFloors(row.floors != null ? String(row.floors) : '');
    setEditFloorSize(row.floor_size || '');
    setEditOpen(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editRow) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = { remarks: editRemarks.trim() };
      if (editAps.trim()) body.aps_needed = Number(editAps);
      if (editFloors.trim()) body.floors = Number(editFloors);
      if (editFloorSize.trim()) body.floor_size = editFloorSize.trim();
      const res = await fetch(`${API}/site-assignments/${editRow.id}/`, {
        method: 'PATCH',
        headers: apiHeaders(true),
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated: Assignment = await res.json();
      setRows(prev => prev.map(r => r.id === updated.id ? updated : r));
      toast({ title: 'Saved', description: 'Assignment updated successfully.' });
      setEditOpen(false);
    } catch (err: any) {
      toast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  function openUpload(row: Assignment) {
    setUploadRow(row);
    setUploadFiles([]);
    setUploadOpen(true);
  }

  async function handleUploadFiles(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadRow || uploadFiles.length === 0) return;
    setUploading(true);
    try {
      for (const file of uploadFiles) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('assignment_id', String(uploadRow.id));
        const res = await fetch(`${API}/upload-heatmap/`, {
          method: 'POST',
          headers: apiHeaders(false),
          body: fd,
        });
        if (!res.ok) throw new Error(`Upload failed: HTTP ${res.status}`);
      }
      toast({ title: 'Uploaded', description: `${uploadFiles.length} file(s) uploaded successfully.` });
      setUploadOpen(false);
      setUploadFiles([]);
    } catch (err: any) {
      toast({ title: 'Upload Failed', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  }

  function handleDownload() {
    if (rows.length === 0) return;
    const headers = ['Store', 'Store Code', 'City', 'Deadline', 'APs Needed', 'Floors', 'Floor Size', 'Status', 'Remarks'];
    const csvRows = rows.map(r => [
      r.store, r.store_code, r.city,
      r.deadline_at ? new Date(r.deadline_at).toLocaleDateString() : '',
      r.aps_needed ?? '', r.floors ?? '', r.floor_size ?? '',
      r.status, r.remarks ?? '',
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'heatmaps.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  const total = rows.length;
  const pending = rows.filter(r => r.status === 'Pending').length;
  const inProgress = rows.filter(r => r.status === 'In Progress').length;
  const completed = rows.filter(r => r.status === 'Done').length;
  const uploaded = rows.filter(r => r.status === 'Done' && r.aps_needed != null).length;

  const statCards = [
    { label: 'TOTAL',       value: total,      sub: 'All Heatmaps', border: 'border-t-4 border-t-gray-400',   color: 'text-gray-700'   },
    { label: 'PENDING',     value: pending,    sub: 'Not Started',  border: 'border-t-4 border-t-yellow-400', color: 'text-yellow-500' },
    { label: 'IN PROGRESS', value: inProgress, sub: 'Active Work',  border: 'border-t-4 border-t-blue-500',   color: 'text-blue-500'   },
    { label: 'COMPLETED',   value: completed,  sub: 'Done',         border: 'border-t-4 border-t-green-500',  color: 'text-green-500'  },
    { label: 'UPLOADED',    value: uploaded,   sub: 'File Data',    border: 'border-t-4 border-t-orange-400', color: 'text-orange-400' },
  ];

  const colHeaders = [
    { emoji: '🏢', title: 'Store Name' },
    { emoji: '🆔', title: 'Store Code' },
    { emoji: '📐', title: 'Floors' },
    { emoji: '📅', title: 'Deadline' },
    { emoji: '📊', title: 'AP Count' },
    { emoji: '📍', title: 'City' },
    { emoji: '⚙️', title: 'Status' },
    { emoji: '✏️', title: 'Edit' },
    { emoji: '⬆️', title: 'Upload' },
  ];

  return (
    <div className="p-6 flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Map className="h-8 w-8" />
          Engineering HeatMaps
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Track assigned heatmaps and site load details.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className={s.border}>
            <CardContent className="p-4 text-center">
              <p className={`text-xs font-medium uppercase ${s.color} mb-2`}>{s.label}</p>
              <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table Card */}
      <Card>
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <div>
            <h2 className="text-lg font-semibold">Assigned HeatMaps</h2>
            <p className="text-sm text-muted-foreground">View and manage heatmap data</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => uploadInputRef.current?.click()}>
              <Upload className="h-4 w-4 mr-1" /> Upload
            </Button>
            <input ref={uploadInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.zip" className="hidden" onChange={() => {}} />
            <Button variant="outline" size="sm" onClick={() => bulkInputRef.current?.click()}>
              <Upload className="h-4 w-4 mr-1" /> Bulk Upload
            </Button>
            <input ref={bulkInputRef} type="file" accept=".csv" className="hidden" onChange={() => {}} />
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-1" /> Download
            </Button>
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  {colHeaders.map((col, i) => (
                    <TableHead key={i} className="text-center py-3 text-2xl" title={col.title}>
                      {col.emoji}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin inline mr-2" />Loading...
                    </TableCell>
                  </TableRow>
                )}
                {!loading && rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No assignments yet.
                    </TableCell>
                  </TableRow>
                )}
                {!loading && rows.map(r => {
                  const deadline = r.deadline_at ? new Date(r.deadline_at) : null;
                  const deadlineStr = deadline
                    ? deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : '—';
                  const isOverdue = deadline && r.status !== 'Done' && r.status !== 'Cancelled' && deadline < new Date();
                  return (
                    <TableRow key={r.id} className="hover:bg-muted/40">
                      <TableCell className="font-medium min-w-[120px]">{r.store || r.store_code}</TableCell>
                      <TableCell className="font-mono text-sm">{r.store_code}</TableCell>
                      <TableCell className="text-center text-sm">
                        {r.floors != null ? `${r.floors} fl` : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className={`whitespace-nowrap text-sm ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
                        {deadlineStr}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        {r.aps_needed != null ? r.aps_needed : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.city || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={r.status}
                          onValueChange={(v) => updateStatus(r.id, v as Assignment['status'])}
                          disabled={updatingId === r.id}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map(s => (
                              <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-500 hover:text-orange-600" onClick={() => openEdit(r)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700" onClick={() => openUpload(r)}>
                          <FileUp className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Edit Assignment</DialogTitle>
            <DialogDescription>{editRow?.store || editRow?.store_code} — update details below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>APs Needed</Label>
                <Input type="number" min={0} value={editAps} onChange={e => setEditAps(e.target.value)} placeholder="e.g. 12" />
              </div>
              <div className="space-y-1">
                <Label>No. of Floors</Label>
                <Input type="number" min={0} value={editFloors} onChange={e => setEditFloors(e.target.value)} placeholder="e.g. 3" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Floor Size</Label>
              <Input value={editFloorSize} onChange={e => setEditFloorSize(e.target.value)} placeholder="e.g. 12,000 sqft" />
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Input value={editRemarks} onChange={e => setEditRemarks(e.target.value)} placeholder="Optional remarks" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Upload Heatmap Files</DialogTitle>
            <DialogDescription>{uploadRow?.store || uploadRow?.store_code} — attach heatmap files.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadFiles} className="space-y-4">
            <div className="space-y-2">
              <Label>Files <span className="text-red-500">*</span></Label>
              <Input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.zip"
                onChange={e => setUploadFiles(Array.from(e.target.files || []))} required />
              {uploadFiles.length > 0 && (
                <p className="text-xs text-muted-foreground">{uploadFiles.length} file(s) selected</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={uploading || uploadFiles.length === 0}>
                {uploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Upload
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
