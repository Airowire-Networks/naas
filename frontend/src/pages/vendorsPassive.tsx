import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Wifi, Download, Settings2, Trash2, Plus, Phone, Upload, Paperclip, FileText, StickyNote, X, Store, Tag, MapPin, User, Settings, Pencil, BarChart2, Map, FileUp } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { AddFieldDialog } from "@/components/AddFieldDialog";
import { DynamicField, getStoredFields, addField, removeField, generateRowId } from "@/lib/dynamicFields";

interface PassiveVendor {
  id: string;
  store: string;
  storeCode: string;
  address: string;
  poc: string;
  pocContact?: string;
  assignedVendor?: string;
  heatmap: string;
  document: string;
  status: "pending" | "completed";
  completion_details?: CompletionDetails;
}

interface CompletionDetails {
  raw_material_picture?: File | null;
  rack_installation_snapshot?: File | null;
  chiller_room_installation?: File | null;
  access_point_installation?: File | null;
  cable_laying_snapshot?: File | null;
  ssid_broadcast_snapshot?: File | null;
  ap_heatmap_verification?: File | null;
  completion_certificate?: File | null;
  fmc_test?: File | null;
  status_led_blinking_test?: File | null;
  ssid_broadcast_test?: File | null;
  speed_test_internal?: File | null;
  ping_latency_test?: File | null;
  ssid_broadcast_pictures?: File | null;
  apCount?: string;
  remarks?: string;
}

interface CustomRow {
  id: string;
  data: Record<string, any>;
}

const MATERIAL_ITEMS = [
  "Rack 6U+1Tray+1PDU",
  "Cat6 cable with laying upto 150mtrs",
  "PVC Pipe + Laying Charges [100mtrs]",
  "IOBox +1 patch for Chiller AP - Per Port",
  "IOBox +1 patch for Printer Port - Per Port",
  "Device Mounted [1 FW+1SW+6 AP]",
  "Accessories [3 Patch cables, Connectors, etc..]",
  "Additional Engineer Visit Charges, Post Live",
  "Additional Per Mtr Cat6 supply & Laying",
  "Additional Per Mtr PVC supply & Laying",
  "Additional per device Mounting Charges",
  "Additional Engineer Visit Charges, Revisit",
];

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

const VendorsPassive = () => {
  const API = 'http://127.0.0.1:8000/api';
  const getToken = () => localStorage.getItem('token') || '';

  const [vendors, setVendors] = useState<PassiveVendor[]>([
    {
      id: "1",
      store: "Store A",
      storeCode: "SA-001",
      address: "123 Main St, Mumbai",
      poc: "John Doe",
      pocContact: "+91-9876543210",
      heatmap: "heatmap_SA001.pdf",
      document: "doc_001.pdf",
      status: "pending",
    },
    {
      id: "2",
      store: "Store B",
      storeCode: "SB-002",
      address: "456 Park Ave, Bangalore",
      poc: "Jane Smith",
      pocContact: "+91-9812345678",
      heatmap: "heatmap_SB002.pdf",
      document: "doc_002.pdf",
      status: "completed",
    },
    {
      id: "3",
      store: "Store C",
      storeCode: "SC-003",
      address: "789 High St, Delhi",
      poc: "Mike Johnson",
      pocContact: "+91-9898765432",
      heatmap: "heatmap_SC003.pdf",
      document: "doc_003.pdf",
      status: "pending",
    },
  ]);

  const { toast } = useToast();

  const [visibleColumns, setVisibleColumns] = useState({
    store: true,
    storeCode: true,
    address: true,
    poc: true,
    pocContact: true,
    assignedVendor: true,
    heatmap: true,
    document: true,
    actions: true,
  });

  const [customFields, setCustomFields] = useState<DynamicField[]>([]);
  const [customRows, setCustomRows] = useState<CustomRow[]>([]);
  const [showAddFieldDialog, setShowAddFieldDialog] = useState(false);
  const [showAddRowDialog, setShowAddRowDialog] = useState(false);
  const [newRowData, setNewRowData] = useState<Record<string, any>>({});
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [selectedVendorForCompletion, setSelectedVendorForCompletion] = useState<string | null>(null);
  // Saved completion file URLs per vendor per field - persists across navigation
  const [savedCompletionFiles, setSavedCompletionFiles] = useState<Record<string, Record<string, { name: string; url: string }>>>({});
  const [completionDetails, setCompletionDetails] = useState<CompletionDetails>({
    remarks: "",
  });
  const [materialCosts, setMaterialCosts] = useState<{ qty: string; unitCost: string }[]>(
    MATERIAL_ITEMS.map(() => ({ qty: "", unitCost: "" }))
  );

  // Billing state
  type SavedFileUrl = { name: string; url: string };
  type BillingData = { files: File[]; savedFileUrls: SavedFileUrl[]; notes: string };
  const [selectedVendorIds, setSelectedVendorIds] = useState<Set<string>>(new Set());

  const [billingData, setBillingData] = useState<Record<string, BillingData>>({});
  const [showBillingDialog, setShowBillingDialog] = useState(false);
  const [billingVendorId, setBillingVendorId] = useState<string | null>(null);
  const [billingNotesDraft, setBillingNotesDraft] = useState("");
  const [billingFilesDraft, setBillingFilesDraft] = useState<File[]>([]);
  const billingFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleOpenBilling = (id: string) => {
    const existing = billingData[id];
    setBillingNotesDraft(existing?.notes ?? "");
    setBillingFilesDraft([]);  // new files always start empty; saved ones shown separately
    setBillingVendorId(id);
    setShowBillingDialog(true);
  };

  const handleSaveBilling = async () => {
    if (!billingVendorId) return;
    // Update local state immediately for UI responsiveness
    setBillingData(prev => ({ ...prev, [billingVendorId]: { files: billingFilesDraft, savedFileUrls: billingData[billingVendorId]?.savedFileUrls ?? [], notes: billingNotesDraft } }));
    setShowBillingDialog(false);

    // Persist billing files to backend via passive-vendor-completions
    const vendor = vendors.find(v => v.id === billingVendorId);
    if (!vendor || !billingFilesDraft.length) return;
    const token = getToken();
    if (!token) return;
    const authHeaders: Record<string, string> = { Authorization: `Bearer ${token}` };

    try {
      // Upsert a completion record for billing files
      const res = await fetch(`${API}/passive-vendor-completions/`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_code: vendor.storeCode,
          store_name: vendor.store,
          vendor_name: vendor.poc,
          remarks: billingNotesDraft,
          status: 'pending',
        }),
      });
      if (!res.ok) return;
      const completion = await res.json();
      // Upload each billing file and collect saved URLs
      const newlySavedUrls: SavedFileUrl[] = [];
      for (const file of billingFilesDraft) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('completion_id', String(completion.id));
        fd.append('file_type', 'billing');
        fd.append('file_category', 'Billing Attachment');
        const fileRes = await fetch(`${API}/passive-vendor-completion-files/`, { method: 'POST', headers: authHeaders, body: fd });
        if (fileRes.ok) {
          const fd2 = await fileRes.json().catch(() => null);
          if (fd2?.file_url) newlySavedUrls.push({ name: fd2.file_name || file.name, url: fd2.file_url });
        }
      }
      // Persist saved URLs in state so they survive navigation
      const allSavedUrls = [...(billingData[billingVendorId!]?.savedFileUrls ?? []), ...newlySavedUrls];
      setBillingData(prev => ({
        ...prev,
        [billingVendorId!]: { files: [], savedFileUrls: allSavedUrls, notes: billingNotesDraft },
      }));
    } catch (e) {
      console.error('Failed to save billing files:', e);
    }
  };

  const handleBillingFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setBillingFilesDraft(prev => [...prev, ...Array.from(e.target.files!)]);
    e.target.value = "";
  };

  const handleRemoveBillingFile = (idx: number) => {
    setBillingFilesDraft(prev => prev.filter((_, i) => i !== idx));
  };

  useEffect(() => {
    const fields = getStoredFields("passive_vendors");
    setCustomFields(fields);

    const token = getToken();
    if (!token) return;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // Load stores, completions, and completion files in parallel
    Promise.all([
      fetch(`${API}/stores/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API}/passive-vendor-completions/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API}/passive-vendor-completion-files/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
    ]).then(([storeData, completionData, fileData]) => {
      const stores: any[] = Array.isArray(storeData) ? storeData : (storeData.results ?? []);
      const completions: any[] = Array.isArray(completionData) ? completionData : (completionData.results ?? []);
      const allFiles: any[] = Array.isArray(fileData) ? fileData : (fileData.results ?? []);

      // Build saved completion files map: storeCode -> { file_category: {name, url} }
      // and billing files map: vendorId -> savedFileUrls[]
      const completionFilesMap: Record<string, Record<string, { name: string; url: string }>> = {};
      const billingFilesMap: Record<string, { name: string; url: string }[]> = {};

      allFiles.forEach((f: any) => {
        const sc = f.store_code || f.completion__store_code || '';
        if (!sc) return;
        if (f.file_type === 'billing') {
          if (!billingFilesMap[sc]) billingFilesMap[sc] = [];
          if (f.file_url) billingFilesMap[sc].push({ name: f.file_name || f.file_category || 'Attachment', url: f.file_url });
        } else {
          if (!completionFilesMap[sc]) completionFilesMap[sc] = {};
          const cat = f.file_category || '';
          if (f.file_url) completionFilesMap[sc][cat] = { name: f.file_name || cat, url: f.file_url };
        }
      });

      setSavedCompletionFiles(completionFilesMap);

      if (stores.length > 0) {
        // Build vendor list from real stores + merge completion status
        const enriched: PassiveVendor[] = stores.map((s: any) => {
          const sc = s.store_code || '';
          const c = completions.find((x: any) => x.store_code === sc);
          return {
            id: String(s.id || sc),
            store: s.store || s.store_name || s.name || sc,
            storeCode: sc,
            address: s.address || '',
            poc: s.poc_name || s.manager_name || '',
            pocContact: s.poc_contact || s.phone || '',
            heatmap: '',
            document: '',
            status: (c && ['completed', 'verified'].includes(c.status)) ? 'completed' : 'pending',
          };
        });
        setVendors(enriched);

        // Populate billing data from backend files
        const billingMap: Record<string, { files: File[]; savedFileUrls: { name: string; url: string }[]; notes: string }> = {};
        enriched.forEach(v => {
          const urls = billingFilesMap[v.storeCode] ?? [];
          if (urls.length > 0) billingMap[v.id] = { files: [], savedFileUrls: urls, notes: '' };
        });
        if (Object.keys(billingMap).length > 0) setBillingData(billingMap);

      } else if (completions.length > 0) {
        // No stores from API — just update status on existing hardcoded list
        setVendors(prev => {
          const updated = prev.map(v => {
            const c = completions.find((x: any) => x.store_code === v.storeCode);
            if (!c) return v;
            return { ...v, status: ['completed', 'verified'].includes(c.status) ? 'completed' : v.status };
          });
          // Populate billing data
          const billingMap: Record<string, { files: File[]; savedFileUrls: { name: string; url: string }[]; notes: string }> = {};
          updated.forEach(v => {
            const urls = billingFilesMap[v.storeCode] ?? [];
            if (urls.length > 0) billingMap[v.id] = { files: [], savedFileUrls: urls, notes: '' };
          });
          if (Object.keys(billingMap).length > 0) setBillingData(billingMap);
          return updated;
        });
      }
    });
  }, []);

  const toggleVendorSelection = (id: string) => {
    setSelectedVendorIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllVendors = () => {
    if (selectedVendorIds.size === vendors.length) {
      setSelectedVendorIds(new Set());
    } else {
      setSelectedVendorIds(new Set(vendors.map(v => v.id)));
    }
  };

  const handleDownload = () => {
    const source = selectedVendorIds.size > 0
      ? vendors.filter(v => selectedVendorIds.has(v.id))
      : vendors;
    const headers = ["Store", "Store Code", "Address", "POC", "Heatmap", "Document", "Status"];
    const rows = source.map((v) => [v.store, v.storeCode, v.address, v.poc, v.heatmap, v.document, v.status]);
    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `passive_vendors_${selectedVendorIds.size > 0 ? 'selected_' : ''}${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleColumn = (columnKey: keyof typeof visibleColumns) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [columnKey]: !prev[columnKey],
    }));
  };

  const handleAddField = (field: DynamicField) => {
    const updated = addField("passive_vendors", field);
    setCustomFields(updated);
  };

  const handleRemoveField = (fieldId: string) => {
    removeField("passive_vendors", fieldId);
    setCustomFields(customFields.filter((f) => f.id !== fieldId));
  };

  const handleAddCustomRow = () => {
    for (const field of customFields) {
      if (field.required && !newRowData[field.id]) {
        alert(`Field "${field.name}" is required`);
        return;
      }
    }

    const newRow: CustomRow = {
      id: generateRowId(),
      data: newRowData,
    };

    setCustomRows([...customRows, newRow]);
    setNewRowData({});
    setShowAddRowDialog(false);
  };

  const handleDeleteCustomRow = (rowId: string) => {
    setCustomRows(customRows.filter((r) => r.id !== rowId));
  };

  const handleStartVendor = (vendorId: string) => {
    setSelectedVendorForCompletion(vendorId);
    setCompletionDetails({
      remarks: "",
    });
    setMaterialCosts(MATERIAL_ITEMS.map(() => ({ qty: "", unitCost: "" })));
    setShowCompletionDialog(true);
  };

  const handleSubmitCompletion = async () => {
    if (!selectedVendorForCompletion) return;

    // Validate all required files
    const requiredFiles = [
      { field: completionDetails.raw_material_picture, name: "Raw Material Picture" },
      { field: completionDetails.rack_installation_snapshot, name: "Rack Installation Snapshot" },
      { field: completionDetails.chiller_room_installation, name: "Chiller Room Installation" },
      { field: completionDetails.access_point_installation, name: "Access Point Installation" },
      { field: completionDetails.cable_laying_snapshot, name: "Cable Laying Snapshot" },
      { field: completionDetails.ap_heatmap_verification, name: "AP Heatmap Verification" },
      { field: completionDetails.completion_certificate, name: "Completion Certificate" },
      { field: completionDetails.fmc_test, name: "FMC Test Report" },
      { field: completionDetails.status_led_blinking_test, name: "Status LED Blinking Test" },
      { field: completionDetails.speed_test_internal, name: "Speed Test Report" },
      { field: completionDetails.ping_latency_test, name: "Ping/Latency Test Report" },
    ];

    const missingFiles = requiredFiles.filter((item) => !item.field);

    if (missingFiles.length > 0) {
      toast({
        title: "Validation Error",
        description: `Please upload: ${missingFiles.map((m) => m.name).join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    const completedVendor = vendors.find((v) => v.id === selectedVendorForCompletion);
    if (!completedVendor) return;

    // Calculate material total
    const materialTotal = materialCosts.reduce((sum, c) => {
      return sum + (parseFloat(c.qty) || 0) * (parseFloat(c.unitCost) || 0);
    }, 0);

    const token = getToken();
    const authHeaders: Record<string, string> = { Authorization: `Bearer ${token}` };

    try {
      // Create completion record in backend
      const res = await fetch(`${API}/passive-vendor-completions/`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_code: completedVendor.storeCode,
          store_name: completedVendor.store,
          vendor_name: completedVendor.poc,
          ap_count: parseInt(completionDetails.apCount || '0') || null,
          remarks: completionDetails.remarks || '',
          material_costs: materialTotal,
          status: 'completed',
        }),
      });

      if (res.ok) {
        const completion = await res.json();
        const completionId = String(completion.id);

        // Define all file fields with their categories
        const fileFields: Array<[keyof CompletionDetails, string, string]> = [
          ['raw_material_picture',       'supporting_evidence', 'Raw Material Picture'],
          ['rack_installation_snapshot', 'supporting_evidence', 'Rack Installation Snapshot'],
          ['chiller_room_installation',  'supporting_evidence', 'Chiller Room Installation'],
          ['access_point_installation',  'supporting_evidence', 'Access Point Installation'],
          ['cable_laying_snapshot',      'supporting_evidence', 'Cable Laying Snapshot'],
          ['ssid_broadcast_snapshot',    'supporting_evidence', 'SSID Broadcast Snapshot'],
          ['ap_heatmap_verification',    'supporting_evidence', 'AP Heatmap Verification'],
          ['completion_certificate',     'certificate',         'Completion Certificate'],
          ['fmc_test',                   'test_report',         'FMC Test Report'],
          ['status_led_blinking_test',   'test_report',         'Status LED Blinking Test'],
          ['ssid_broadcast_test',        'test_report',         'SSID Broadcast Test'],
          ['speed_test_internal',        'test_report',         'Speed Test Report'],
          ['ping_latency_test',          'test_report',         'Ping/Latency Test Report'],
          ['ssid_broadcast_pictures',    'supporting_evidence', 'SSID Broadcast Pictures'],
        ];

        // Upload files sequentially
        for (const [field, fileType, category] of fileFields) {
          const file = completionDetails[field] as File | null | undefined;
          if (!file) continue;
          const fd = new FormData();
          fd.append('file', file);
          fd.append('completion_id', completionId);
          fd.append('file_type', fileType);
          fd.append('file_category', category);
          await fetch(`${API}/passive-vendor-completion-files/`, {
            method: 'POST',
            headers: authHeaders,
            body: fd,
          });
        }

        toast({ title: "Completion Saved", description: `Files uploaded for ${completedVendor.store}` });
      } else {
        const err = await res.json().catch(() => ({}));
        toast({ title: "Save Failed", description: err.detail || err.error || 'Backend error', variant: 'destructive' });
      }
    } catch (e) {
      console.error('Failed to submit completion:', e);
      toast({ title: "Network Error", description: "Could not reach backend. Data saved locally.", variant: 'destructive' });
    }

    // Persist billing data to localStorage so Finance / Subscriptions page can read it
    const billingEntry = {
      storeCode: completedVendor.storeCode,
      storeName: completedVendor.store,
      apCount: parseInt(completionDetails.apCount || '0') || 0,
      materialTotal,
      completedAt: new Date().toISOString(),
      materialItems: materialCosts.map((c, i) => ({
        description: MATERIAL_ITEMS[i],
        qty: parseFloat(c.qty) || 0,
        unitCost: parseFloat(c.unitCost) || 0,
        total: (parseFloat(c.qty) || 0) * (parseFloat(c.unitCost) || 0),
      })),
    };
    try {
      const existing = JSON.parse(localStorage.getItem('passiveVendorBillings') || '{}');
      existing[completedVendor.storeCode] = billingEntry;
      localStorage.setItem('passiveVendorBillings', JSON.stringify(existing));
    } catch (_) { /* localStorage unavailable */ }

    // Update local state regardless of API outcome
    setVendors(prev => prev.map((v) =>
      v.id === selectedVendorForCompletion
        ? { ...v, status: 'completed', completion_details: completionDetails }
        : v
    ));

    setShowCompletionDialog(false);
    setSelectedVendorForCompletion(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Passive Vendors</h1>
          <p className="text-muted-foreground mt-2">Manage passive infrastructure vendors and deployments</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedVendorIds.size > 0 && (
            <span className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded px-2 py-1">
              {selectedVendorIds.size} selected
            </span>
          )}
          <Button onClick={handleDownload} className="gap-2" variant={selectedVendorIds.size > 0 ? 'default' : 'outline'}>
            <Download className="w-4 h-4" />
            {selectedVendorIds.size > 0 ? `Download (${selectedVendorIds.size})` : 'Download All'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Stores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vendors.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{vendors.filter((v) => v.status === "completed").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{vendors.filter((v) => v.status === "pending").length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Passive Vendors List</CardTitle>
            <Button
              size="sm"
              variant="outline"
              className="w-8 h-8 p-0"
              onClick={() => setShowAddFieldDialog(true)}
              title="Add custom column"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      className="w-4 h-4 cursor-pointer"
                      checked={selectedVendorIds.size === vendors.length && vendors.length > 0}
                      ref={el => { if (el) el.indeterminate = selectedVendorIds.size > 0 && selectedVendorIds.size < vendors.length; }}
                      onChange={toggleAllVendors}
                      title="Select all"
                    />
                  </TableHead>
                  {visibleColumns.store && <TableHead className="py-3 text-center text-2xl" title="Store">🏢</TableHead>}
                  {visibleColumns.storeCode && <TableHead className="py-3 text-center text-2xl" title="Store Code">🆔</TableHead>}
                  {visibleColumns.address && <TableHead className="py-3 text-center text-2xl" title="Address">📍</TableHead>}
                  {visibleColumns.poc && <TableHead className="py-3 text-center text-2xl" title="POC">🏢</TableHead>}
                  {visibleColumns.pocContact && <TableHead className="py-3 text-center text-2xl" title="POC Contact">📍</TableHead>}
                  {visibleColumns.assignedVendor && <TableHead className="py-3 text-center text-2xl" title="Assign Vendor">🏢</TableHead>}
                  {visibleColumns.heatmap && <TableHead className="py-3 text-center text-2xl" title="Heatmap">📐</TableHead>}
                  {visibleColumns.document && <TableHead className="py-3 text-center text-2xl" title="Document">⬆️</TableHead>}
                  {visibleColumns.actions && <TableHead className="py-3 text-center text-2xl" title="Status">⚙️</TableHead>}
                  {visibleColumns.actions && <TableHead className="py-3 text-center text-2xl" title="Actions">✏️</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {vendors.map((vendor) => (
                  <TableRow key={vendor.id} className={selectedVendorIds.has(vendor.id) ? 'bg-blue-50' : ''}>
                    <TableCell className="w-10">
                      <input
                        type="checkbox"
                        className="w-4 h-4 cursor-pointer"
                        checked={selectedVendorIds.has(vendor.id)}
                        onChange={() => toggleVendorSelection(vendor.id)}
                        onClick={e => e.stopPropagation()}
                      />
                    </TableCell>
                    {visibleColumns.store && <TableCell className="font-medium">{vendor.store}</TableCell>}
                    {visibleColumns.storeCode && <TableCell>{vendor.storeCode}</TableCell>}
                    {visibleColumns.address && <TableCell>{vendor.address}</TableCell>}
                    {visibleColumns.poc && <TableCell>{vendor.poc}</TableCell>}
                    {visibleColumns.pocContact && (
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${vendor.pocContact}`}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800"
                          >
                            <Phone className="w-4 h-4" />
                            <span className="text-sm">{vendor.pocContact || "-"}</span>
                          </a>
                        </div>
                      </TableCell>
                    )}
                    {visibleColumns.assignedVendor && (
                      <TableCell>
                        <input
                          type="text"
                          className="w-full min-w-[140px] border rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                          placeholder="Assign vendor..."
                          value={vendor.assignedVendor || ''}
                          onChange={(e) => {
                            setVendors(prev => prev.map(v =>
                              v.id === vendor.id ? { ...v, assignedVendor: e.target.value } : v
                            ));
                          }}
                        />
                      </TableCell>
                    )}
                    {visibleColumns.heatmap && (
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => {
                            const link = document.createElement("a");
                            link.href = `/documents/${vendor.heatmap}`;
                            link.download = vendor.heatmap;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          title="Click to download heatmap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {vendor.heatmap}
                        </Button>
                      </TableCell>
                    )}
                    {visibleColumns.document && (
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => {
                            const link = document.createElement("a");
                            link.href = `/documents/${vendor.document}`;
                            link.download = vendor.document;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          title="Click to download document"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {vendor.document}
                        </Button>
                      </TableCell>
                    )}
                    {visibleColumns.actions && (
                      <TableCell>
                        <Badge
                          variant={vendor.status === "completed" ? "default" : "outline"}
                          className={vendor.status === "completed" ? "bg-green-600" : ""}
                        >
                          {vendor.status === "completed" ? "Completed" : "Pending"}
                        </Badge>
                      </TableCell>
                    )}
                    {visibleColumns.actions && (
                      <TableCell className="text-center">
                        {vendor.status === "pending" ? (
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 gap-1"
                            onClick={() => handleStartVendor(vendor.id)}
                            title="Upload completion documents"
                          >
                            <Upload className="w-4 h-4" />
                            Upload
                          </Button>
                        ) : (
                          <Button size="sm" disabled className="bg-gray-400">
                            Completed
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Custom Fields Display */}
      {customFields.length > 0 && (
        <Card className="shadow-md border-2 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">Custom Fields</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customFields.map((field) => (
                <div key={field.id} className="border rounded-lg p-4 bg-white hover:shadow-md transition">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-foreground">{field.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">Type: {field.type}</p>
                      {field.required && <Badge className="mt-2">Required</Badge>}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveField(field.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Custom Rows Table */}
      {customRows.length > 0 && (
        <Card className="shadow-md">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Custom Records</CardTitle>
              </div>
              <Button className="gap-2" onClick={() => setShowAddRowDialog(true)}>
                <Plus className="w-4 h-4" />
                Add Record
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-2xl" title="S.No">🔢</TableHead>
                    {customFields.map((field) => (
                      <TableHead key={field.id}>{field.name}</TableHead>
                    ))}
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customRows.map((row, index) => (
                    <TableRow key={row.id}>
                      <TableCell>{index + 1}</TableCell>
                      {customFields.map((field) => (
                        <TableCell key={field.id}>{row.data[field.id] || "-"}</TableCell>
                      ))}
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCustomRow(row.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Custom Row Dialog */}
      <Dialog open={showAddRowDialog} onOpenChange={setShowAddRowDialog}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Custom Record</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {customFields.map((field) => (
              <div key={field.id} className="grid gap-2">
                <label className="text-sm font-medium">
                  {field.name}
                  {field.required && <span className="text-red-500">*</span>}
                </label>

                {field.type === "text" && (
                  <Input
                    placeholder={`Enter ${field.name}`}
                    value={newRowData[field.id] || ""}
                    onChange={(e) => setNewRowData({ ...newRowData, [field.id]: e.target.value })}
                  />
                )}

                {field.type === "number" && (
                  <Input
                    type="number"
                    placeholder={`Enter ${field.name}`}
                    value={newRowData[field.id] || ""}
                    onChange={(e) => setNewRowData({ ...newRowData, [field.id]: e.target.value })}
                  />
                )}

                {field.type === "date" && (
                  <Input
                    type="date"
                    value={newRowData[field.id] || ""}
                    onChange={(e) => setNewRowData({ ...newRowData, [field.id]: e.target.value })}
                  />
                )}

                {field.type === "select" && (
                  <Select
                    value={newRowData[field.id] || ""}
                    onValueChange={(value) => setNewRowData({ ...newRowData, [field.id]: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${field.name}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {field.options?.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddRowDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddCustomRow}>Add Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Field Dialog */}
      <AddFieldDialog
        open={showAddFieldDialog}
        onOpenChange={setShowAddFieldDialog}
        onAddField={handleAddField}
      />

      {/* Completion Details Dialog */}
      <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Completion Documents</DialogTitle>
            <DialogDescription>
              Upload supporting evidence and test results for this vendor
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4">

            {/* Helper component inline: each row = label left, input right */}
            {/* Supporting Evidence */}
            <div className="rounded-lg border border-blue-200 overflow-hidden">
              <div className="bg-blue-50 border-b border-blue-200 px-4 py-2">
                <h3 className="font-semibold text-sm text-blue-900">Supporting Evidence (Attachments)</h3>
              </div>
              <div className="divide-y">
                {[
                  { label: "Raw Material Picture", field: "raw_material_picture" as keyof CompletionDetails, accept: "image/*" },
                  { label: "Rack Installation Snapshot", field: "rack_installation_snapshot" as keyof CompletionDetails, accept: "image/*" },
                  { label: "Chiller Room AP Installation (with IO Port)", field: "chiller_room_installation" as keyof CompletionDetails, accept: "image/*" },
                  { label: "Access Point Installation Snapshot", field: "access_point_installation" as keyof CompletionDetails, accept: "image/*" },
                  { label: "Cable Laying Snapshot", field: "cable_laying_snapshot" as keyof CompletionDetails, accept: "image/*" },
                  { label: "AP Position Verification on Heatmap (with Serial No.)", field: "ap_heatmap_verification" as keyof CompletionDetails, accept: "image/*" },
                ].map(({ label, field, accept }) => (
                  <div key={field} className="flex items-center px-4 py-2.5 gap-4 hover:bg-gray-50">
                    <label className="text-sm font-medium w-64 shrink-0">
                      {label} <span className="text-red-500">*</span>
                    </label>
                    <div className="flex-1 flex items-center gap-3">
                      <input
                        type="file"
                        accept={accept}
                        className="text-xs flex-1 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        onChange={(e) => setCompletionDetails({ ...completionDetails, [field]: e.target.files?.[0] || null })}
                      />
                      {completionDetails[field] ? (
                        <span className="text-xs text-green-600 font-medium whitespace-nowrap">✓ Selected</span>
                      ) : savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']?.[label] ? (
                        <a
                          href={savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? ''][label].url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-600 font-medium whitespace-nowrap hover:underline"
                        >
                          ✓ Saved
                        </a>
                      ) : null}
                    </div>
                  </div>
                ))}
                {/* SSID Broadcast Test Pictures - optional */}
                <div className="flex items-center px-4 py-2.5 gap-4 hover:bg-gray-50">
                  <label className="text-sm font-medium w-64 shrink-0">
                    SSID Broadcast Test Pictures
                    <span className="ml-1 text-xs text-gray-400 font-normal">(optional)</span>
                  </label>
                  <div className="flex-1 flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      className="text-xs flex-1 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      onChange={(e) => setCompletionDetails({ ...completionDetails, ssid_broadcast_pictures: e.target.files?.[0] || null })}
                    />
                    {completionDetails.ssid_broadcast_pictures ? (
                      <span className="text-xs text-green-600 font-medium whitespace-nowrap">✓ Selected</span>
                    ) : savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']?.['SSID Broadcast Pictures'] ? (
                      <a
                        href={savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']['SSID Broadcast Pictures'].url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 font-medium whitespace-nowrap hover:underline"
                      >
                        ✓ Saved
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* Used Materials */}
            <div className="rounded-lg border border-purple-200 overflow-hidden">
              <div className="bg-purple-50 border-b border-purple-200 px-4 py-2">
                <h3 className="font-semibold text-sm text-purple-900">Used Materials</h3>
              </div>
              <div className="flex items-center px-4 py-2.5 gap-4 hover:bg-gray-50">
                <label className="text-sm font-medium w-64 shrink-0">
                  Completion Certificate <span className="text-red-500">*</span>
                </label>
                <div className="flex-1 flex items-center gap-3">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="text-xs flex-1 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                    onChange={(e) => setCompletionDetails({ ...completionDetails, completion_certificate: e.target.files?.[0] || null })}
                  />
                  {completionDetails.completion_certificate ? (
                    <span className="text-xs text-green-600 font-medium whitespace-nowrap">✓ Selected</span>
                  ) : savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']?.['Completion Certificate'] ? (
                    <a
                      href={savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']['Completion Certificate'].url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-600 font-medium whitespace-nowrap hover:underline"
                    >
                      ✓ Saved
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Technical Validation */}
            <div className="rounded-lg border border-green-200 overflow-hidden">
              <div className="bg-green-50 border-b border-green-200 px-4 py-2">
                <h3 className="font-semibold text-sm text-green-900">Technical Validation (TEC Test)</h3>
              </div>
              <div className="divide-y">
                {[
                  { label: "FMC (Firewall Management Gateway) - Test Report", field: "fmc_test" as keyof CompletionDetails, accept: ".pdf,.doc,.docx,.jpg,.png" },
                  { label: "Status LED Blinking Confirmation - Test Report", field: "status_led_blinking_test" as keyof CompletionDetails, accept: ".pdf,.doc,.docx,.jpg,.png" },
                  { label: "Speed Test (Internal) - Test Report", field: "speed_test_internal" as keyof CompletionDetails, accept: ".pdf,.doc,.docx,.jpg,.png,.csv" },
                  { label: "Ping/Latency Test - Test Report", field: "ping_latency_test" as keyof CompletionDetails, accept: ".pdf,.doc,.docx,.jpg,.png,.csv" },
                ].map(({ label, field, accept }) => (
                  <div key={field} className="flex items-center px-4 py-2.5 gap-4 hover:bg-gray-50">
                    <label className="text-sm font-medium w-64 shrink-0">
                      {label} <span className="text-red-500">*</span>
                    </label>
                    <div className="flex-1 flex items-center gap-3">
                      <input
                        type="file"
                        accept={accept}
                        className="text-xs flex-1 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                        onChange={(e) => setCompletionDetails({ ...completionDetails, [field]: e.target.files?.[0] || null })}
                      />
                      {completionDetails[field] ? (
                        <span className="text-xs text-green-600 font-medium whitespace-nowrap">✓ Selected</span>
                      ) : savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? '']?.[label] ? (
                        <a
                          href={savedCompletionFiles[vendors.find(v => v.id === selectedVendorForCompletion)?.storeCode ?? ''][label].url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-600 font-medium whitespace-nowrap hover:underline"
                        >
                          ✓ Saved
                        </a>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Material & Cost Summary */}
            <div className="rounded-lg border border-orange-200 overflow-hidden">
              <div className="bg-orange-50 border-b border-orange-200 px-4 py-2">
                <h3 className="font-semibold text-sm text-orange-900">Material & Cost Summary</h3>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-orange-50">
                      <TableHead className="text-left w-8 text-orange-900">#</TableHead>
                      <TableHead className="text-left text-orange-900">Description</TableHead>
                      <TableHead className="text-center w-24 text-orange-900">Qty</TableHead>
                      <TableHead className="text-center w-32 text-orange-900">Unit Cost (₹)</TableHead>
                      <TableHead className="text-right w-32 text-orange-900">Total (₹)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {MATERIAL_ITEMS.map((item, idx) => {
                      const q = parseFloat(materialCosts[idx]?.qty) || 0;
                      const u = parseFloat(materialCosts[idx]?.unitCost) || 0;
                      const rowTotal = q * u;
                      return (
                        <TableRow key={idx} className="hover:bg-gray-50">
                          <TableCell className="text-gray-500 text-center">{idx + 1}</TableCell>
                          <TableCell>{item}</TableCell>
                          <TableCell>
                            <input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={materialCosts[idx]?.qty || ""}
                              onChange={(e) => {
                                const updated = [...materialCosts];
                                updated[idx] = { ...updated[idx], qty: e.target.value };
                                setMaterialCosts(updated);
                              }}
                              className="w-full border rounded px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-orange-300"
                            />
                          </TableCell>
                          <TableCell>
                            <input
                              type="number"
                              min="0"
                              placeholder="0.00"
                              value={materialCosts[idx]?.unitCost || ""}
                              onChange={(e) => {
                                const updated = [...materialCosts];
                                updated[idx] = { ...updated[idx], unitCost: e.target.value };
                                setMaterialCosts(updated);
                              }}
                              className="w-full border rounded px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-orange-300"
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {rowTotal > 0 ? rowTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow className="bg-orange-50 border-t-2 border-orange-300">
                      <TableCell colSpan={4} className="text-right font-semibold text-orange-900">Grand Total</TableCell>
                      <TableCell className="text-right font-bold text-orange-900">
                        ₹{materialCosts.reduce((sum, item) => {
                          const q = parseFloat(item.qty) || 0;
                          const u = parseFloat(item.unitCost) || 0;
                          return sum + q * u;
                        }, 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Remarks */}
            <div className="flex gap-4 items-start">
              <label className="text-sm font-medium w-64 shrink-0 pt-2">AP Count (No. of Access Points)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 6"
                className="w-32 border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                value={completionDetails.apCount || ""}
                onChange={(e) => setCompletionDetails({ ...completionDetails, apCount: e.target.value })}
              />
            </div>

            {/* Remarks */}
            <div className="flex gap-4 items-start">
              <label className="text-sm font-medium w-64 shrink-0 pt-2">Remarks / Observations</label>
              <textarea
                placeholder="Enter any remarks or observations..."
                className="flex-1 border rounded px-3 py-2 text-sm h-20 resize-none"
                value={completionDetails.remarks || ""}
                onChange={(e) => setCompletionDetails({ ...completionDetails, remarks: e.target.value })}
              />
            </div>

          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompletionDialog(false)}>
              Cancel
            </Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleSubmitCompletion}>
              Complete Vendor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Billing Dialog */}
      <Dialog open={showBillingDialog} onOpenChange={setShowBillingDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="h-5 w-5 text-blue-600" />
              Billing
            </DialogTitle>
            <DialogDescription>
              Attach billing documents and add notes for{" "}
              {billingVendorId && vendors.find(v => v.id === billingVendorId)?.store}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* File Attachments */}
            <div>
              <label className="text-sm font-medium flex items-center gap-2 mb-2">
                <Paperclip className="h-4 w-4" /> Attachments
              </label>
              <input
                ref={billingFileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleBillingFileAdd}
              />
              <Button
                variant="outline"
                size="sm"
                className="gap-2 mb-3"
                onClick={() => billingFileInputRef.current?.click()}
              >
                <Paperclip className="h-4 w-4" /> Attach Files
              </Button>
              {/* Previously saved file URLs */}
              {billingData[billingVendorId!]?.savedFileUrls?.length > 0 && (
                <ul className="space-y-1 mb-2">
                  {billingData[billingVendorId!].savedFileUrls.map((f, i) => (
                    <li key={`saved-${i}`} className="flex items-center justify-between text-sm bg-green-50 rounded px-3 py-1.5">
                      <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 truncate text-green-700 hover:underline">
                        <FileText className="h-4 w-4 text-green-600 shrink-0" />
                        <span className="truncate">{f.name || 'Attachment'}</span>
                      </a>
                      <span className="ml-2 text-xs text-green-600 shrink-0">Saved</span>
                    </li>
                  ))}
                </ul>
              )}
              {/* New files staged for upload */}
              {billingFilesDraft.length > 0 ? (
                <ul className="space-y-1">
                  {billingFilesDraft.map((f, i) => (
                    <li key={i} className="flex items-center justify-between text-sm bg-slate-50 rounded px-3 py-1.5">
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                        <span className="truncate">{f.name}</span>
                      </span>
                      <button
                        onClick={() => handleRemoveBillingFile(i)}
                        className="ml-2 text-red-500 hover:text-red-700 shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : billingData[billingVendorId!]?.savedFileUrls?.length === 0 && (
                <p className="text-xs text-muted-foreground">No files attached yet.</p>
              )}
            </div>

            {/* Notes */}
            <div>
              <label className="text-sm font-medium flex items-center gap-2 mb-2">
                <StickyNote className="h-4 w-4" /> Notes
              </label>
              <textarea
                value={billingNotesDraft}
                onChange={e => setBillingNotesDraft(e.target.value)}
                placeholder="Add billing notes, invoice numbers, payment status..."
                rows={4}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBillingDialog(false)}>Cancel</Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={handleSaveBilling}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VendorsPassive;