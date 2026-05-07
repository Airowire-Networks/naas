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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wifi, Download, Trash2, Plus, Phone, Upload, ImagePlus, CheckCircle2, X, ZoomIn, Paperclip, FileText, StickyNote, Store, Tag, MapPin, User, Settings, Pencil, BarChart2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { AddFieldDialog } from "@/components/AddFieldDialog";
import { DynamicField, getStoredFields, addField, removeField, generateRowId } from "@/lib/dynamicFields";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";

interface SavedPic {
  id: number;
  name: string;
  url: string;
}

interface PicCategory {
  key: string;
  label: string;
  placeholder: string;   // hint for the text input
  color: string;
  files: File[];
  previews: string[];
  text: string;          // written details / remarks
  savedPics: SavedPic[]; // pics already persisted in the backend
}

const DEFAULT_PIC_CATEGORIES: Omit<PicCategory, 'files' | 'previews' | 'text' | 'savedPics'>[] = [
  { key: 'wan',     label: 'WAN',          color: 'blue',   placeholder: 'e.g. Circuit ID, provider, bandwidth…'    },
  { key: 'ap',      label: 'AP',           color: 'purple', placeholder: 'e.g. AP serial, location, SSID…'          },
  { key: 'router',  label: 'Router',       color: 'green',  placeholder: 'e.g. Router model, IP, remarks…'         },
  { key: 'cabling', label: 'Cabling',      color: 'orange', placeholder: 'e.g. Cable type, length, route details…' },
  { key: 'misc',    label: 'Misc / Other', color: 'gray',   placeholder: 'Any additional notes or identifiers…'    },
];

const makeFreshCategories = (): PicCategory[] =>
  DEFAULT_PIC_CATEGORIES.map((c) => ({ ...c, files: [], previews: [], text: '', savedPics: [] }));

interface ISPLineDetails {
  providerName: string;
  circuitId: string;
  bandwidth: string;
  status: string;
  commissionDate: string;
  billingCycle: string;
  ispCost: string;
  oneTimeCost: string;
  pictures: File[];          // new (unsaved) files
  savedPicUrls: SavedPic[]; // already uploaded to backend
}

interface ISPUploadData {
  isp1: ISPLineDetails;
  isp2: ISPLineDetails;
}

const emptyISPLine = (): ISPLineDetails => ({
  providerName: "",
  circuitId: "",
  bandwidth: "",
  status: "",
  commissionDate: "",
  billingCycle: "",
  ispCost: "",
  oneTimeCost: "",
  pictures: [],
  savedPicUrls: [],
});

interface ISPProvider {
  id: string;
  store: string;
  storeCode: string;
  pocName: string;
  address: string;
  lat: string;
  lng: string;
  pocContact: string;
  providerName: string;
  circuitId: string;
  bandwidth: string;
  status: "active" | "inactive";
  uploadedFile?: File | null;
  ispUploadData?: ISPUploadData;
  picCategories?: PicCategory[];
  picsComplete?: boolean;
}

interface CustomRow {
  id: string;
  data: Record<string, any>;
}

interface BillingRecord {
  id: string;
  invoiceNumber: string;
  billingDate: string;
  billingDuration: string;
  storeCode: string;
  attachments: string[]; // URLs or file names
  notes?: string;
  files?: File[]; // New files to be uploaded
}

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

const VendorsISP = () => {
  const [providers, setProviders] = useState<ISPProvider[]>([
    {
      id: "1",
      store: "Mumbai Central Store",
      storeCode: "MUM-001",
      pocName: "Rahul Sharma",
      address: "123 Main St, Dadar, Mumbai - 400014",
      lat: "19.0176",
      lng: "72.8562",
      pocContact: "+91-9876543210",
      providerName: "Airtel Business",
      circuitId: "AIR-001-2024",
      bandwidth: "100 Mbps",
      status: "active",
    },
    {
      id: "2",
      store: "Bangalore HSR Store",
      storeCode: "BLR-002",
      pocName: "Priya Nair",
      address: "456 Outer Ring Road, HSR Layout, Bangalore - 560102",
      lat: "12.9116",
      lng: "77.6389",
      pocContact: "+91-9812345678",
      providerName: "Jio Business",
      circuitId: "JIO-002-2024",
      bandwidth: "200 Mbps",
      status: "active",
    },
    {
      id: "3",
      store: "Delhi North Branch",
      storeCode: "DEL-003",
      pocName: "Amit Verma",
      address: "789 Connaught Place, New Delhi - 110001",
      lat: "28.6315",
      lng: "77.2167",
      pocContact: "+91-9898765432",
      providerName: "BSNL",
      circuitId: "BSN-003-2024",
      bandwidth: "50 Mbps",
      status: "active",
    },
    {
      id: "4",
      store: "Chennai Anna Nagar",
      storeCode: "CHN-004",
      pocName: "Divya Krishnan",
      address: "12 Anna Salai, Chennai - 600002",
      lat: "13.0827",
      lng: "80.2707",
      pocContact: "+91-9845671230",
      providerName: "Vodafone Business",
      circuitId: "VOD-004-2024",
      bandwidth: "150 Mbps",
      status: "inactive",
    },
  ]);

  const [visibleColumns, setVisibleColumns] = useState({
    store: true,
    storeCode: true,
    pocName: true,
    address: true,
    lat: true,
    lng: true,
    pocContact: true,
    actions: true,
  });

  const [customFields, setCustomFields] = useState<DynamicField[]>([]);
  const [customRows, setCustomRows] = useState<CustomRow[]>([]);
  const [showAddFieldDialog, setShowAddFieldDialog] = useState(false);
  const [showAddRowDialog, setShowAddRowDialog] = useState(false);
  const [newRowData, setNewRowData] = useState<Record<string, any>>({});
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [ispUploadData, setIspUploadData] = useState<ISPUploadData>({
    isp1: emptyISPLine(),
    isp2: emptyISPLine(),
  });

  const [showPicsModal, setShowPicsModal]     = useState(false);
  const [picsProviderId, setPicsProviderId]   = useState<string | null>(null);
  const [picCategories, setPicCategories]     = useState<PicCategory[]>(makeFreshCategories());
  const [previewImg, setPreviewImg]           = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [selectedProviderIds, setSelectedProviderIds] = useState<Set<string>>(new Set());

  const toggleProviderSelection = (id: string) => {
    setSelectedProviderIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllProviders = () => {
    if (selectedProviderIds.size === providers.length) {
      setSelectedProviderIds(new Set());
    } else {
      setSelectedProviderIds(new Set(providers.map(p => p.id)));
    }
  };

  // Billing state
  type SavedFileUrl = { name: string; url: string };
  type BillingData = { files: File[]; savedFileUrls: SavedFileUrl[]; notes: string };
  const [billingData, setBillingData] = useState<Record<string, BillingData>>({});
  const [showBillingDialog, setShowBillingDialog] = useState(false);
  const [billingProviderId, setBillingProviderId] = useState<string | null>(null);
  const [billingNotesDraft, setBillingNotesDraft] = useState("");
  const [billingFilesDraft, setBillingFilesDraft] = useState<File[]>([]);
  const [billingSavedUrlsDraft, setBillingSavedUrlsDraft] = useState<SavedFileUrl[]>([]);
  const billingFileInputRef = useRef<HTMLInputElement | null>(null);
  
  // Billing records (for table display)
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([]);
  const [activeTab, setActiveTab] = useState<"providers" | "billing">("providers");
  const [billingAttachmentRef, setBillingAttachmentRef] = useState<HTMLInputElement | null>(null);
  const [selectedBillingRecordId, setSelectedBillingRecordId] = useState<string | null>(null);
  
  // Billing form state for new/editing record
  const [isEditingBilling, setIsEditingBilling] = useState(false);
  const [billingFormData, setBillingFormData] = useState({
    invoiceNumber: '',
    billingDate: '',
    billingDuration: 'Monthly',
  });

  const handleOpenBilling = (id: string) => {
    const existing = billingData[id];
    setBillingNotesDraft(existing?.notes ?? "");
    setBillingFilesDraft([]);  // new files always start empty; saved ones shown separately
    setBillingSavedUrlsDraft(existing?.savedFileUrls ?? []);
    setBillingProviderId(id);
    setShowBillingDialog(true);
  };

  const handleSaveBilling = async () => {
    if (!billingProviderId) return;
    
    // Find the provider to get store_code
    const provider = providers.find(p => p.id === billingProviderId);
    if (!provider) {
      toast({
        title: "Error",
        description: "Provider not found",
        variant: "destructive",
      });
      return;
    }

    // Update local state immediately for UI responsiveness
    setBillingData(prev => ({ ...prev, [billingProviderId]: { files: billingFilesDraft, savedFileUrls: billingData[billingProviderId]?.savedFileUrls ?? [], notes: billingNotesDraft } }));
    setShowBillingDialog(false);

    const token = getToken();
    if (!token) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      });
      return;
    }

    const authHeaders = { Authorization: `Bearer ${token}` };

    try {
      // POST billing record
      const billingRes = await fetch(`${API}/isp-billings/`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_code: provider.storeCode,
          notes: billingNotesDraft,
          status: 'pending'
        })
      });

      if (!billingRes.ok) {
        throw new Error(`Failed to save billing: ${billingRes.statusText}`);
      }

      const billing = await billingRes.json();

      // Upload files and collect saved URLs
      const newlySavedUrls: SavedFileUrl[] = [];
      for (const file of billingFilesDraft) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('store_code', provider.storeCode);
        fd.append('billing_id', billing.id);

        const fileRes = await fetch(`${API}/isp-billing-files/`, {
          method: 'POST',
          headers: authHeaders,
          body: fd
        });

        if (fileRes.ok) {
          const fd2 = await fileRes.json().catch(() => null);
          if (fd2?.file_url) newlySavedUrls.push({ name: fd2.file_name || file.name, url: fd2.file_url });
        } else {
          console.warn(`Warning: Could not upload billing file ${file.name}: ${fileRes.statusText}`);
        }
      }

      // Persist saved URLs in state so they survive navigation
      const allSavedUrls = [...(billingData[billingProviderId!]?.savedFileUrls ?? []), ...newlySavedUrls];
      setBillingData(prev => ({
        ...prev,
        [billingProviderId!]: { files: [], savedFileUrls: allSavedUrls, notes: billingNotesDraft },
      }));

      toast({
        title: "Success",
        description: "Billing information saved successfully",
        variant: "default",
      });
    } catch (error) {
      console.error('Error saving billing:', error);
      toast({
        title: "Error",
        description: "Failed to save billing information",
        variant: "destructive",
      });
    }
  };

  const handleBillingFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setBillingFilesDraft(prev => [...prev, ...Array.from(e.target.files!)]);
    e.target.value = "";
  };

  const handleRemoveBillingFile = (idx: number) => {
    setBillingFilesDraft(prev => prev.filter((_, i) => i !== idx));
  };

  // Restore saved pics when opening the modal
  const handleOpenPics = (providerId: string) => {
    const saved = providers.find((p) => p.id === providerId)?.picCategories;
    setPicCategories(saved ? saved.map((c: PicCategory) => ({ ...c })) : makeFreshCategories());
    setPicsProviderId(providerId);
    setShowPicsModal(true);
  };

  const handlePicUpload = (catKey: string, files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    const newPreviews = newFiles.map((f) => URL.createObjectURL(f));
    setPicCategories((prev) =>
      prev.map((c) =>
        c.key === catKey
          ? { ...c, files: [...c.files, ...newFiles], previews: [...c.previews, ...newPreviews] }
          : c
      )
    );
  };

  const handlePicText = (catKey: string, value: string) => {
    setPicCategories((prev) =>
      prev.map((c) => (c.key === catKey ? { ...c, text: value } : c))
    );
  };

  const handleRemovePic = (catKey: string, idx: number) => {
    setPicCategories((prev) =>
      prev.map((c) => {
        if (c.key !== catKey) return c;
        URL.revokeObjectURL(c.previews[idx]);
        return {
          ...c,
          files:    c.files.filter((_, i) => i !== idx),
          previews: c.previews.filter((_, i) => i !== idx),
        };
      })
    );
  };

  const handleCompletePics = async () => {
    if (!picsProviderId) return;
    const provider = providers.find(p => p.id === picsProviderId);
    if (!provider) return;

    const token = getToken();
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    const updatedCats: PicCategory[] = [];

    for (const cat of picCategories) {
      const newSaved: SavedPic[] = [...cat.savedPics];
      // Upload any new (unsaved) files
      for (const file of cat.files) {
        try {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('store_code', provider.storeCode);
          fd.append('isp_line', 'site');
          fd.append('category', cat.key);
          fd.append('category_text', cat.text);
          const r = await fetch(`${API}/isp-vendor-pics/`, { method: 'POST', headers, body: fd });
          if (r.ok) {
            const d = await r.json();
            newSaved.push({ id: d.id, name: d.file_name, url: d.file_url });
          }
        } catch (e) {
          console.error('Failed to upload site pic:', e);
        }
      }
      // Revoke blob URLs for uploaded files
      cat.previews.forEach(url => URL.revokeObjectURL(url));
      updatedCats.push({ ...cat, files: [], previews: [], savedPics: newSaved });
    }

    setProviders(prev =>
      prev.map(p =>
        p.id === picsProviderId ? { ...p, picCategories: updatedCats, picsComplete: true } : p
      )
    );

    // Write ISP billing data to localStorage so Finance / Subscriptions page can read it
    try {
      const totalCost =
        parseFloat(provider.ispUploadData?.isp1?.ispCost || '0') +
        parseFloat(provider.ispUploadData?.isp2?.ispCost || '0');
      const ispBillingEntry = {
        storeCode: provider.storeCode,
        storeName: provider.store,
        completedAt: new Date().toISOString(),
        totalCost,
        isp1Cost: parseFloat(provider.ispUploadData?.isp1?.ispCost || '0'),
        isp1OneTimeCost: parseFloat(provider.ispUploadData?.isp1?.oneTimeCost || '0'),
        isp2Cost: parseFloat(provider.ispUploadData?.isp2?.ispCost || '0'),
        isp2OneTimeCost: parseFloat(provider.ispUploadData?.isp2?.oneTimeCost || '0'),
        pics: updatedCats.flatMap(cat =>
          cat.savedPics.map(p => ({ category: cat.label, name: p.name, url: p.url }))
        ),
      };
      const existing = JSON.parse(localStorage.getItem('ispVendorBillings') || '{}');
      existing[provider.storeCode] = ispBillingEntry;
      localStorage.setItem('ispVendorBillings', JSON.stringify(existing));
    } catch (_) { /* localStorage unavailable */ }

    setShowPicsModal(false);
    setPicsProviderId(null);
  };

  const totalPicsUploaded = picCategories.reduce((s, c) => s + c.files.length + c.savedPics.length, 0);

  // Delete a persisted (already-saved) site pic
  const handleRemoveSavedPic = async (catKey: string, picId: number) => {
    const token = getToken();
    try {
      await fetch(`${API}/isp-vendor-pics/${picId}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {
      console.error('Failed to delete saved pic:', e);
    }
    setPicCategories(prev =>
      prev.map(c =>
        c.key === catKey ? { ...c, savedPics: c.savedPics.filter(p => p.id !== picId) } : c
      )
    );
  };

  // Delete a persisted ISP line pic
  const handleRemoveSavedLinePic = async (line: 'isp1' | 'isp2', picId: number) => {
    const token = getToken();
    try {
      await fetch(`${API}/isp-vendor-pics/${picId}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {
      console.error('Failed to delete saved ISP line pic:', e);
    }
    setIspUploadData(prev => ({
      ...prev,
      [line]: { ...prev[line], savedPicUrls: prev[line].savedPicUrls.filter(p => p.id !== picId) },
    }));
  };

  const handleOpenUpload = (providerId: string) => {
    setSelectedProviderId(providerId);
    const existing = providers.find((p) => p.id === providerId)?.ispUploadData;
    setIspUploadData(existing ?? { isp1: emptyISPLine(), isp2: emptyISPLine() });
    setShowUploadDialog(true);
  };

  const handleSaveUpload = async () => {
    if (!selectedProviderId) return;
    const provider = providers.find((p) => p.id === selectedProviderId);
    if (!provider) return;

    const token = getToken();
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

    try {
      // Upsert ISP text data via API
      await fetch(`${API}/isp-vendor-uploads/`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_code: provider.storeCode,
          isp1_provider:        ispUploadData.isp1.providerName,
          isp1_circuit_id:      ispUploadData.isp1.circuitId,
          isp1_bandwidth:       ispUploadData.isp1.bandwidth,
          isp1_status:          ispUploadData.isp1.status,
          isp1_commission_date: ispUploadData.isp1.commissionDate,
          isp1_billing_cycle:   ispUploadData.isp1.billingCycle,
          isp1_cost:            ispUploadData.isp1.ispCost || null,
          isp1_one_time_cost:   ispUploadData.isp1.oneTimeCost || null,
          isp2_provider:        ispUploadData.isp2.providerName,
          isp2_circuit_id:      ispUploadData.isp2.circuitId,
          isp2_bandwidth:       ispUploadData.isp2.bandwidth,
          isp2_status:          ispUploadData.isp2.status,
          isp2_commission_date: ispUploadData.isp2.commissionDate,
          isp2_billing_cycle:   ispUploadData.isp2.billingCycle,
          isp2_cost:            ispUploadData.isp2.ispCost || null,
          isp2_one_time_cost:   ispUploadData.isp2.oneTimeCost || null,
        }),
      });

      // Upload new pictures for isp1 and isp2
      const uploadLinePics = async (line: 'isp1' | 'isp2', newFiles: File[]): Promise<SavedPic[]> => {
        const saved: SavedPic[] = [];
        for (const file of newFiles) {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('store_code', provider.storeCode);
          fd.append('isp_line', line);
          fd.append('category', 'isp-line');
          const r = await fetch(`${API}/isp-vendor-pics/`, { method: 'POST', headers, body: fd });
          if (r.ok) {
            const d = await r.json();
            saved.push({ id: d.id, name: d.file_name, url: d.file_url });
          }
        }
        return saved;
      };

      const newIsp1Pics = await uploadLinePics('isp1', ispUploadData.isp1.pictures);
      const newIsp2Pics = await uploadLinePics('isp2', ispUploadData.isp2.pictures);

      const updatedData: ISPUploadData = {
        isp1: {
          ...ispUploadData.isp1,
          pictures: [],
          savedPicUrls: [...ispUploadData.isp1.savedPicUrls, ...newIsp1Pics],
        },
        isp2: {
          ...ispUploadData.isp2,
          pictures: [],
          savedPicUrls: [...ispUploadData.isp2.savedPicUrls, ...newIsp2Pics],
        },
      };

      setIspUploadData(updatedData);
      setProviders(prev => prev.map(p =>
        p.id === selectedProviderId ? { ...p, ispUploadData: updatedData } : p
      ));
    } catch (err) {
      console.error('Failed to save ISP upload data:', err);
      // Fallback: save in local state only
      setProviders(prev => prev.map(p =>
        p.id === selectedProviderId ? { ...p, ispUploadData } : p
      ));
    }

    setShowUploadDialog(false);
    setSelectedProviderId(null);
  };

  const updateISPLine = (line: "isp1" | "isp2", field: keyof ISPLineDetails, value: any) => {
    setIspUploadData((prev) => ({
      ...prev,
      [line]: { ...prev[line], [field]: value },
    }));
  };

  const addPictures = (line: "isp1" | "isp2", files: FileList | null) => {
    if (!files) return;
    setIspUploadData((prev) => ({
      ...prev,
      [line]: { ...prev[line], pictures: [...prev[line].pictures, ...Array.from(files)] },
    }));
  };

  const removePicture = (line: "isp1" | "isp2", index: number) => {
    setIspUploadData((prev) => ({
      ...prev,
      [line]: { ...prev[line], pictures: prev[line].pictures.filter((_, i) => i !== index) },
    }));
  };

  // ── API helpers ────────────────────────────────────────────
  const API = 'http://127.0.0.1:8000/api';
  const getToken = () => localStorage.getItem('token') || '';
  const { toast } = useToast();

  // ── Load persisted data on mount ───────────────────────────
  useEffect(() => {
    const fields = getStoredFields("isp_vendors");
    setCustomFields(fields);

    const token = getToken();
    if (!token) return;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // Helper to build ISP upload data from an API upload record
    const buildISPUploadData = (u: any): ISPUploadData => ({
      isp1: {
        providerName: u.isp1_provider || '',
        circuitId: u.isp1_circuit_id || '',
        bandwidth: u.isp1_bandwidth || '',
        status: u.isp1_status || '',
        commissionDate: u.isp1_commission_date || '',
        billingCycle: u.isp1_billing_cycle || '',
        ispCost: u.isp1_cost != null ? String(u.isp1_cost) : '',
        oneTimeCost: u.isp1_one_time_cost != null ? String(u.isp1_one_time_cost) : '',
        pictures: [],
        savedPicUrls: (u.isp1_pics || []).map((pic: any) => ({ id: pic.id, name: pic.file_name, url: pic.file_url })),
      },
      isp2: {
        providerName: u.isp2_provider || '',
        circuitId: u.isp2_circuit_id || '',
        bandwidth: u.isp2_bandwidth || '',
        status: u.isp2_status || '',
        commissionDate: u.isp2_commission_date || '',
        billingCycle: u.isp2_billing_cycle || '',
        ispCost: u.isp2_cost != null ? String(u.isp2_cost) : '',
        oneTimeCost: u.isp2_one_time_cost != null ? String(u.isp2_one_time_cost) : '',
        pictures: [],
        savedPicUrls: (u.isp2_pics || []).map((pic: any) => ({ id: pic.id, name: pic.file_name, url: pic.file_url })),
      },
    });

    // Load all three data sources in parallel, then reconcile
    Promise.all([
      fetch(`${API}/stores/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API}/isp-vendor-uploads/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API}/isp-vendor-pics/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API}/isp-billings/`, { headers: authHeaders }).then(r => r.ok ? r.json() : []).catch(() => []),
    ]).then(([storeData, uploadData, picData, billingData]) => {
      const stores: any[] = Array.isArray(storeData) ? storeData : (storeData.results ?? []);
      const uploads: any[] = Array.isArray(uploadData) ? uploadData : (uploadData.results ?? []);
      const pics: any[] = Array.isArray(picData) ? picData : (picData.results ?? []);
      const billings: any[] = Array.isArray(billingData) ? billingData : (billingData.results ?? []);

      // Parse billing records for the table
      const parsedBillingRecords: BillingRecord[] = billings.map((b: any, idx: number) => ({
        id: b.id?.toString() || `billing-${idx}`,
        invoiceNumber: b.invoice_number || `INV-${b.id || idx}`,
        billingDate: b.billing_date || b.saved_at?.split('T')[0] || new Date().toISOString().split('T')[0],
        billingDuration: b.billing_duration || 'Monthly',
        storeCode: b.store_code || '',
        // Use nested `files` from ISPBillingSerializer, fall back to attachment_urls legacy field
        attachments: (b.files || []).map((f: any) => f.file_url).filter(Boolean),
        notes: b.notes || '',
      }));
      setBillingRecords(parsedBillingRecords);

      if (stores.length === 0) {
        // Backend returned no stores — just enrich the existing hardcoded list
        setProviders(prev => prev.map(p => {
          const u = uploads.find((x: any) => x.store_code === p.storeCode);
          const storePics = pics.filter((pic: any) => pic.store_code === p.storeCode);
          const cats = makeFreshCategories().map(cat => {
            const catPics = storePics.filter((pic: any) => pic.category === cat.key);
            return { ...cat, text: catPics[0]?.category_text || '', savedPics: catPics.map((pic: any) => ({ id: pic.id, name: pic.file_name, url: pic.file_url })) };
          });
          const hasPics = storePics.length > 0;
          return {
            ...p,
            ...(u ? { ispUploadData: buildISPUploadData(u) } : {}),
            ...(hasPics ? { picCategories: cats, picsComplete: true } : {}),
          };
        }));

        // Load billing data for hardcoded providers (including persisted file URLs)
        const billingMap: Record<string, BillingData> = {};
        setProviders(prev => prev.map(p => {
          const b = billings.find((x: any) => x.store_code === p.storeCode);
          if (b) {
            const savedFileUrls = (b.files || []).map((f: any) => ({ name: f.file_name || '', url: f.file_url || '' })).filter((f: SavedFileUrl) => f.url);
            billingMap[p.id] = { files: [], savedFileUrls, notes: b.notes || '' };
          }
          return p;
        }));
        setBillingData(billingMap);
        return;
      }

      // Build providers from real stores data
      const enriched: ISPProvider[] = stores.map((s: any) => {
        const sc = s.store_code || '';
        const u = uploads.find((x: any) => x.store_code === sc);
        const storePics = pics.filter((pic: any) => pic.store_code === sc);
        const cats = makeFreshCategories().map(cat => {
          const catPics = storePics.filter((pic: any) => pic.category === cat.key);
          return { ...cat, text: catPics[0]?.category_text || '', savedPics: catPics.map((pic: any) => ({ id: pic.id, name: pic.file_name, url: pic.file_url })) };
        });
        const hasPics = storePics.length > 0;
        return {
          id: String(s.id || sc),
          store: s.store || s.store_name || s.name || sc,
          storeCode: sc,
          pocName: s.poc_name || s.manager_name || '',
          address: s.address || '',
          lat: String(s.latitude || s.lat || ''),
          lng: String(s.longitude || s.lng || ''),
          pocContact: s.poc_contact || s.phone || '',
          providerName: '',
          circuitId: '',
          bandwidth: '',
          status: 'active' as const,
          ...(u ? { ispUploadData: buildISPUploadData(u) } : {}),
          ...(hasPics ? { picCategories: cats, picsComplete: true } : {}),
        };
      });
      setProviders(enriched);

      // Load billing data for all providers (including persisted file URLs)
      const billingMap: Record<string, BillingData> = {};
      enriched.forEach(p => {
        const b = billings.find((x: any) => x.store_code === p.storeCode);
        if (b) {
          const savedFileUrls = (b.files || []).map((f: any) => ({ name: f.file_name || '', url: f.file_url || '' })).filter((f: SavedFileUrl) => f.url);
          billingMap[p.id] = { files: [], savedFileUrls, notes: b.notes || '' };
        }
      });
      setBillingData(billingMap);
    });
  }, []);

  const handleDownload = () => {
    const headers = ["Store", "Store Code", "Address", "POC Contact", "Provider Name", "Circuit ID", "Bandwidth", "Status"];
    const rows = providers.map((p) => [
      p.store,
      p.storeCode,
      p.address,
      p.pocContact,
      p.providerName,
      p.circuitId,
      p.bandwidth,
      p.status,
    ]);
    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `isp_providers_${new Date().toISOString().split("T")[0]}.csv`;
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
    const updated = addField("isp_vendors", field);
    setCustomFields(updated);
  };

  const handleRemoveField = (fieldId: string) => {
    removeField("isp_vendors", fieldId);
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

  const handleBillingAttachmentClick = (recordId: string) => {
    setSelectedBillingRecordId(recordId);
    billingAttachmentRef?.click();
  };

  const handleBillingAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !selectedBillingRecordId) return;

    setBillingRecords(prev =>
      prev.map((record) =>
        record.id === selectedBillingRecordId
          ? { ...record, files: [...(record.files || []), ...Array.from(e.target.files!)] }
          : record
      )
    );

    // Upload files to backend
    const uploadBillingAttachments = async () => {
      const record = billingRecords.find(r => r.id === selectedBillingRecordId);
      if (!record) return;

      const token = getToken();
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

      for (const file of Array.from(e.target.files!)) {
        try {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('store_code', record.storeCode);
          fd.append('billing_id', record.id);

          const r = await fetch(`${API}/isp-billing-files/`, { method: 'POST', headers, body: fd });
          if (r.ok) {
            const d = await r.json();
            setBillingRecords(prev =>
              prev.map((rec) =>
                rec.id === selectedBillingRecordId
                  ? { ...rec, attachments: [...rec.attachments, d.file_url || d.file_name] }
                  : rec
              )
            );
          }
        } catch (err) {
          console.error('Failed to upload billing attachment:', err);
        }
      }
    };

    uploadBillingAttachments();
    e.target.value = '';
    setSelectedBillingRecordId(null);
  };

  const handleDownloadBillingAttachment = (url: string) => {
    const link = document.createElement('a');
    link.href = url.startsWith('http') ? url : `/media/${url}`;
    link.target = '_blank';
    link.download = url.split('/').pop() || 'attachment';
    link.click();
  };

  const handleDownloadBillingExcel = () => {
    if (billingRecords.length === 0) {
      toast({
        title: "No Data",
        description: "No billing records to download",
        variant: "destructive",
      });
      return;
    }

    const excelData = billingRecords.map((record) => ({
      'Invoice Number': record.invoiceNumber,
      'Billing Date': new Date(record.billingDate).toLocaleDateString('en-IN'),
      'Billing Duration': record.billingDuration,
      'Attachments': record.attachments && record.attachments.length > 0 ? record.attachments.join(', ') : 'N/A',
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Billing Records');

    // Set column widths
    const colWidths = [
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 30 },
    ];
    worksheet['!cols'] = colWidths;

    XLSX.writeFile(workbook, `billing_records_${new Date().toISOString().split('T')[0]}.xlsx`);

    toast({
      title: "Success",
      description: "Billing records downloaded as Excel file",
      variant: "default",
    });
  };

  const handleDownloadISPProvidersExcel = () => {
    const source = selectedProviderIds.size > 0
      ? providers.filter(p => selectedProviderIds.has(p.id))
      : providers;
    if (source.length === 0) {
      toast({ title: "No Data", description: "No ISP providers to download", variant: "destructive" });
      return;
    }

    const excelData = source.map((provider) => ({
      'Store': provider.store,
      'Store Code': provider.storeCode,
      'POC Name': provider.pocName,
      'Address': provider.address,
      'POC Contact': provider.pocContact,
      'Provider Name': provider.providerName,
      'Circuit ID': provider.circuitId,
      'Bandwidth': provider.bandwidth,
      'Status': provider.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ISP Providers');
    worksheet['!cols'] = [{ wch: 20 },{ wch: 15 },{ wch: 18 },{ wch: 30 },{ wch: 18 },{ wch: 20 },{ wch: 15 },{ wch: 15 },{ wch: 12 }];
    XLSX.writeFile(workbook, `isp_providers_${selectedProviderIds.size > 0 ? 'selected_' : ''}${new Date().toISOString().split('T')[0]}.xlsx`);
    toast({ title: "Success", description: `${source.length} row(s) downloaded as Excel`, variant: "default" });
  };

  const handleSaveBillingRecord = () => {
    if (!billingFormData.invoiceNumber.trim()) {
      toast({
        title: "Error",
        description: "Invoice Number is required",
        variant: "destructive",
      });
      return;
    }

    if (!billingFormData.billingDate) {
      toast({
        title: "Error",
        description: "Billing Date is required",
        variant: "destructive",
      });
      return;
    }

    const newRecord: BillingRecord = {
      id: `billing-${Date.now()}`,
      invoiceNumber: billingFormData.invoiceNumber,
      billingDate: billingFormData.billingDate,
      billingDuration: billingFormData.billingDuration,
      storeCode: '',
      attachments: [],
      files: [],
    };

    setBillingRecords([...billingRecords, newRecord]);
    setIsEditingBilling(false);
    setBillingFormData({
      invoiceNumber: '',
      billingDate: '',
      billingDuration: 'Monthly',
    });

    toast({
      title: "Success",
      description: "Billing record added successfully",
      variant: "default",
    });
  };

  const handleDeleteBillingRecord = (recordId: string) => {
    setBillingRecords(billingRecords.filter(record => record.id !== recordId));
    toast({
      title: "Success",
      description: "Billing record deleted",
      variant: "default",
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Wifi className="w-8 h-8" />
          ISP Management
        </h1>
        <p className="text-muted-foreground mt-2">Manage Internet Service Providers and circuit details</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Stores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{providers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{providers.filter((p) => p.status === "active").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Inactive</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{providers.filter((p) => p.status === "inactive").length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>ISP Providers List</CardTitle>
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
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "providers" | "billing")} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="providers">ISP Provider List</TabsTrigger>
              <TabsTrigger value="billing">Billing {billingRecords.length > 0 ? `(${billingRecords.length})` : ''}</TabsTrigger>
            </TabsList>

            <TabsContent value="providers" className="mt-4">
              <div className="flex justify-end items-center gap-2 mb-4">
                {selectedProviderIds.size > 0 && (
                  <span className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded px-2 py-1">
                    {selectedProviderIds.size} selected
                  </span>
                )}
                <Button
                  onClick={handleDownloadISPProvidersExcel}
                  size="sm"
                  variant={selectedProviderIds.size > 0 ? 'default' : 'outline'}
                  className="gap-1"
                  title={selectedProviderIds.size > 0 ? 'Download selected rows' : 'Download all as Excel'}
                >
                  <Download className="w-4 h-4" />
                  {selectedProviderIds.size > 0 ? `Download (${selectedProviderIds.size})` : 'Download All'}
                </Button>
              </div>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <input
                          type="checkbox"
                          className="w-4 h-4 cursor-pointer"
                          checked={selectedProviderIds.size === providers.length && providers.length > 0}
                          ref={el => { if (el) el.indeterminate = selectedProviderIds.size > 0 && selectedProviderIds.size < providers.length; }}
                          onChange={toggleAllProviders}
                          title="Select all"
                        />
                      </TableHead>
                      {visibleColumns.store && <TableHead className="py-3 text-center text-2xl" title="Store">🏢</TableHead>}
                      {visibleColumns.storeCode && <TableHead className="py-3 text-center text-2xl" title="Store Code">🆔</TableHead>}
                      {visibleColumns.pocName && <TableHead className="py-3 text-center text-2xl" title="POC">🏢</TableHead>}
                      {visibleColumns.address && <TableHead className="py-3 text-center text-2xl" title="Address">📍</TableHead>}
                      {visibleColumns.lat && <TableHead className="py-3 text-center text-2xl" title="Latitude">📊</TableHead>}
                      {visibleColumns.lng && <TableHead className="py-3 text-center text-2xl" title="Longitude">📊</TableHead>}
                      {visibleColumns.pocContact && <TableHead className="py-3 text-center text-2xl" title="POC Contact">📍</TableHead>}
                      <TableHead className="py-3 text-center text-2xl" title="Pics">⬆️</TableHead>
                      {visibleColumns.actions && <TableHead className="py-3 text-center text-2xl" title="Actions">✏️</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {providers.map((provider) => (
                      <TableRow key={provider.id} className={selectedProviderIds.has(provider.id) ? 'bg-blue-50' : ''}>
                        <TableCell className="w-10">
                          <input
                            type="checkbox"
                            className="w-4 h-4 cursor-pointer"
                            checked={selectedProviderIds.has(provider.id)}
                            onChange={() => toggleProviderSelection(provider.id)}
                            onClick={e => e.stopPropagation()}
                          />
                        </TableCell>
                        {visibleColumns.store && <TableCell className="font-medium">{provider.store}</TableCell>}
                        {visibleColumns.storeCode && <TableCell className="font-mono text-sm">{provider.storeCode}</TableCell>}
                        {visibleColumns.pocName && <TableCell>{provider.pocName}</TableCell>}
                        {visibleColumns.address && <TableCell className="max-w-[200px] truncate" title={provider.address}>{provider.address}</TableCell>}
                        {visibleColumns.lat && <TableCell className="font-mono text-xs text-muted-foreground">{provider.lat}</TableCell>}
                        {visibleColumns.lng && <TableCell className="font-mono text-xs text-muted-foreground">{provider.lng}</TableCell>}
                        {visibleColumns.pocContact && (
                          <TableCell>
                            <a
                              href={`tel:${provider.pocContact}`}
                              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium text-sm"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              {provider.pocContact}
                            </a>
                          </TableCell>
                        )}
                        {/* Pics column */}
                        <TableCell className="text-center">
                          <button
                            onClick={() => handleOpenPics(provider.id)}
                            className="inline-flex flex-col items-center gap-0.5 group"
                            title="Upload site pictures"
                          >
                            <ImagePlus
                              className={`w-5 h-5 ${
                                provider.picsComplete
                                  ? 'text-green-600'
                                  : 'text-blue-500 group-hover:text-blue-700'
                              }`}
                            />
                            <span className={`text-[10px] font-medium ${
                              provider.picsComplete ? 'text-green-600' : 'text-blue-500'
                            }`}>
                              {provider.picsComplete ? '✓ Done' : 'Upload'}
                            </span>
                          </button>
                        </TableCell>
                        {/* Billing column removed */}
                        {visibleColumns.actions && (
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                size="sm"
                                className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => handleOpenUpload(provider.id)}
                              >
                                <Upload className="w-3.5 h-3.5" />
                                Upload
                              </Button>
                              {provider.ispUploadData && (
                                <span className="text-xs text-green-600 font-medium">✓ Filled</span>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="billing" className="mt-4">
              <div className="flex justify-end mb-4">
                <Button
                  onClick={handleDownloadBillingExcel}
                  size="sm"
                  variant="outline"
                  className="w-8 h-8 p-0"
                  title="Download as Excel"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-2xl" title="Invoice Number">📧</TableHead>
                      <TableHead className="text-2xl" title="Billing Date">📅</TableHead>
                      <TableHead className="text-2xl" title="Billing Duration">⏱️</TableHead>
                      <TableHead className="text-center text-2xl" title="Attachment">📎</TableHead>
                      <TableHead className="text-center text-2xl" title="Action">✏️</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billingRecords.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">{record.invoiceNumber}</TableCell>
                        <TableCell>
                          {new Date(record.billingDate).toLocaleDateString('en-IN')}
                        </TableCell>
                        <TableCell>{record.billingDuration}</TableCell>
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleBillingAttachmentClick(record.id)}
                              title="Upload attachment"
                              className={`flex items-center justify-center h-8 w-8 rounded-lg border transition ${
                                record.attachments && record.attachments.length > 0
                                  ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                  : 'border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-400'
                              }`}
                            >
                              <Paperclip className="h-4 w-4" />
                            </button>
                            {record.attachments && record.attachments.length > 0 && (
                              <button
                                onClick={() => handleDownloadBillingAttachment(record.attachments[0])}
                                title="Download attachment"
                                className="flex items-center justify-center h-8 w-8 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 transition"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleDeleteBillingRecord(record.id)}
                            title="Delete record"
                            className="flex items-center justify-center h-8 w-8 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      {!isEditingBilling ? (
                        <>
                          <TableCell className="text-muted-foreground">-</TableCell>
                          <TableCell className="text-muted-foreground">-</TableCell>
                          <TableCell className="text-muted-foreground">-</TableCell>
                          <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setIsEditingBilling(true)}
                                title="Add new billing record"
                                className="flex items-center justify-center h-8 w-8 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 transition"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleBillingAttachmentClick('new')}
                                title="Add attachment"
                                className="flex items-center justify-center h-8 w-8 rounded-lg border transition border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-400"
                              >
                                <Paperclip className="h-4 w-4" />
                              </button>
                            </div>
                          </TableCell>
                          <TableCell />
                        </>
                      ) : (
                        <>
                          <TableCell>
                            <Input
                              placeholder="Invoice Number"
                              value={billingFormData.invoiceNumber}
                              onChange={(e) => setBillingFormData({...billingFormData, invoiceNumber: e.target.value})}
                              className="text-sm"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={billingFormData.billingDate}
                              onChange={(e) => setBillingFormData({...billingFormData, billingDate: e.target.value})}
                              className="text-sm"
                            />
                          </TableCell>
                          <TableCell>
                            <Select value={billingFormData.billingDuration} onValueChange={(value) => setBillingFormData({...billingFormData, billingDuration: value})}>
                              <SelectTrigger className="text-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Monthly">Monthly</SelectItem>
                                <SelectItem value="Quarterly">Quarterly</SelectItem>
                                <SelectItem value="Half-Yearly">Half-Yearly</SelectItem>
                                <SelectItem value="Yearly">Yearly</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell />
                          <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                onClick={handleSaveBillingRecord}
                                size="sm"
                                className="h-8 px-2 bg-green-600 hover:bg-green-700 text-white"
                              >
                                Save
                              </Button>
                              <Button
                                onClick={() => {
                                  setIsEditingBilling(false);
                                  setBillingFormData({
                                    invoiceNumber: '',
                                    billingDate: '',
                                    billingDuration: 'Monthly',
                                  });
                                }}
                                size="sm"
                                variant="outline"
                                className="h-8 px-2"
                              >
                                Cancel
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Hidden file input for billing attachments */}
      <input
        ref={setBillingAttachmentRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
        className="hidden"
        onChange={handleBillingAttachmentUpload}
      />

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
                    <TableHead>S.No</TableHead>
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

      {/* ─── Pics Upload Modal ─────────────────────────────────────── */}
      <Dialog open={showPicsModal} onOpenChange={(open) => { if (!open) setShowPicsModal(false); }}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-blue-600" />
              Site Pictures — {providers.find((p) => p.id === picsProviderId)?.store}
            </DialogTitle>
            <DialogDescription>
              For each category: upload a photo <strong>and</strong> enter written details (identifiers, remarks, or descriptions).
            </DialogDescription>
          </DialogHeader>

          {/* Category grid — 2 columns on mobile, 3 on lg so each card has room for text */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
            {picCategories.map((cat) => {
              const borderHdr: Record<string, string> = {
                blue:   'border-blue-300   bg-blue-50    text-blue-800',
                purple: 'border-purple-300 bg-purple-50  text-purple-800',
                green:  'border-green-300  bg-green-50   text-green-800',
                orange: 'border-orange-300 bg-orange-50  text-orange-800',
                gray:   'border-gray-300   bg-gray-50    text-gray-800',
              };
              const uploadZone: Record<string, string> = {
                blue:   'border-blue-200   bg-blue-50/60   hover:bg-blue-100  text-blue-600',
                purple: 'border-purple-200 bg-purple-50/60 hover:bg-purple-100 text-purple-600',
                green:  'border-green-200  bg-green-50/60  hover:bg-green-100 text-green-600',
                orange: 'border-orange-200 bg-orange-50/60 hover:bg-orange-100 text-orange-600',
                gray:   'border-gray-200   bg-gray-50/60   hover:bg-gray-100  text-gray-600',
              };
              const focusRing: Record<string, string> = {
                blue:   'focus:ring-blue-300   focus:border-blue-400',
                purple: 'focus:ring-purple-300 focus:border-purple-400',
                green:  'focus:ring-green-300  focus:border-green-400',
                orange: 'focus:ring-orange-300 focus:border-orange-400',
                gray:   'focus:ring-gray-300   focus:border-gray-400',
              };
              return (
                <div key={cat.key} className={`rounded-lg border overflow-hidden flex flex-col ${borderHdr[cat.color].split(' ')[0]}`}>

                  {/* ── Card header ── */}
                  <div className={`flex items-center justify-between px-3 py-1.5 font-semibold text-sm ${borderHdr[cat.color]}`}>
                    <span>{cat.label}</span>
                    {(cat.files.length + cat.savedPics.length) > 0 && (
                      <span className="text-[10px] font-bold bg-white/70 rounded-full px-1.5 py-0.5">
                        {cat.files.length + cat.savedPics.length} pic{(cat.files.length + cat.savedPics.length) !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <div className="p-3 flex flex-col gap-2.5 flex-1">

                    {/* ── Picture upload zone ── */}
                    <label
                      className={`flex flex-col items-center justify-center gap-1.5 cursor-pointer rounded border-2 border-dashed min-h-[72px] transition ${uploadZone[cat.color]}`}
                      title={`Upload ${cat.label} pictures`}
                    >
                      <ImagePlus className="w-5 h-5 opacity-70" />
                      <span className="text-[11px] font-medium leading-none">Click to upload photo</span>
                      <input
                        ref={(el) => { fileInputRefs.current[cat.key] = el; }}
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePicUpload(cat.key, e.target.files)}
                      />
                    </label>

                    {/* ── Saved pics from backend ── */}
                    {cat.savedPics.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {cat.savedPics.map((sp) => (
                          <div key={sp.id} className="relative group w-11 h-11">
                            <img
                              src={sp.url.startsWith('/media') ? `http://127.0.0.1:8000${sp.url}` : sp.url}
                              alt={sp.name}
                              className="w-11 h-11 object-cover rounded border cursor-pointer ring-2 ring-green-300"
                              onClick={() => setPreviewImg(sp.url.startsWith('/media') ? `http://127.0.0.1:8000${sp.url}` : sp.url)}
                              onError={(e) => { (e.target as HTMLImageElement).src = ''; }}
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveSavedPic(cat.key, sp.id)}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ── Thumbnails (new, unsaved) ── */}
                    {cat.previews.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {cat.previews.map((src, i) => (
                          <div key={i} className="relative group w-11 h-11">
                            <img
                              src={src}
                              alt={`${cat.label} ${i + 1}`}
                              className="w-11 h-11 object-cover rounded border cursor-pointer"
                              onClick={() => setPreviewImg(src)}
                            />
                            <button
                              type="button"
                              onClick={() => handleRemovePic(cat.key, i)}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewImg(src)}
                              className="absolute bottom-0 left-0 right-0 bg-black/40 text-white text-[9px] flex items-center justify-center gap-0.5 py-0.5 rounded-b opacity-0 group-hover:opacity-100 transition"
                            >
                              <ZoomIn className="w-2.5 h-2.5" /> View
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ── Text details input ── */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                        {cat.label} Details
                      </label>
                      <textarea
                        rows={3}
                        placeholder={cat.placeholder}
                        value={cat.text}
                        onChange={(e) => handlePicText(cat.key, e.target.value)}
                        className={`w-full resize-none rounded border px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 ${focusRing[cat.color]}`}
                      />
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary bar */}
          <div className="flex items-center justify-between px-3 py-2 rounded bg-muted text-sm">
            <span className="text-muted-foreground">
              {totalPicsUploaded === 0 && picCategories.every((c) => !c.text.trim())
                ? 'Upload photos and enter details for each category'
                : `${totalPicsUploaded} photo${totalPicsUploaded !== 1 ? 's' : ''} · ${picCategories.filter((c) => c.text.trim()).length} of ${picCategories.length} categories have written details`}
            </span>
            {(totalPicsUploaded > 0 || picCategories.some((c) => c.text.trim())) && (
              <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ready to complete
              </span>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPicsModal(false)}>Cancel</Button>
            <Button
              className="bg-green-600 hover:bg-green-700 gap-2"
              onClick={handleCompletePics}
              disabled={totalPicsUploaded === 0 && picCategories.every((c) => !c.text.trim())}
            >
              <CheckCircle2 className="w-4 h-4" />
              Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Full-size image preview overlay ──────────────────────── */}
      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative max-w-3xl max-h-full">
            <img src={previewImg} alt="Preview" className="max-h-[85vh] max-w-full rounded shadow-2xl" />
            <button
              className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black/80"
              onClick={() => setPreviewImg(null)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Add Field Dialog */}
      <AddFieldDialog
        open={showAddFieldDialog}
        onOpenChange={setShowAddFieldDialog}
        onAddField={handleAddField}
      />

      {/* ISP Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-[820px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>ISP Details — {providers.find((p) => p.id === selectedProviderId)?.store}</DialogTitle>
            <DialogDescription>Fill in ISP line details and upload supporting pictures</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {(["isp1", "isp2"] as const).map((line, idx) => (
              <div key={line} className={`rounded-lg border overflow-hidden ${idx === 0 ? "border-blue-200" : "border-purple-200"}`}>
                {/* Section header */}
                <div className={`px-4 py-2.5 border-b font-semibold text-sm ${idx === 0 ? "bg-blue-50 border-blue-200 text-blue-900" : "bg-purple-50 border-purple-200 text-purple-900"}`}>
                  ISP-0{idx + 1}
                </div>

                <div className="p-4 space-y-3">
                  {/* Row: Provider Name + Circuit ID */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">ISP Provider Name</Label>
                      <Input
                        placeholder="e.g. Airtel Business"
                        value={ispUploadData[line].providerName}
                        onChange={(e) => updateISPLine(line, "providerName", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Circuit ID</Label>
                      <Input
                        placeholder="e.g. AIR-001-2024"
                        value={ispUploadData[line].circuitId}
                        onChange={(e) => updateISPLine(line, "circuitId", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Row: Bandwidth + Status */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Bandwidth</Label>
                      <Input
                        placeholder="e.g. 100 Mbps"
                        value={ispUploadData[line].bandwidth}
                        onChange={(e) => updateISPLine(line, "bandwidth", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Status</Label>
                      <Select
                        value={ispUploadData[line].status}
                        onValueChange={(val) => updateISPLine(line, "status", val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row: Commission Date + Billing Cycle */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">ISP Commission Date</Label>
                      <Input
                        type="date"
                        value={ispUploadData[line].commissionDate}
                        onChange={(e) => updateISPLine(line, "commissionDate", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Billing Cycle</Label>
                      <Select
                        value={ispUploadData[line].billingCycle}
                        onValueChange={(val) => updateISPLine(line, "billingCycle", val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select cycle" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Monthly">Monthly</SelectItem>
                          <SelectItem value="Quarterly">Quarterly</SelectItem>
                          <SelectItem value="Half-Yearly">Half-Yearly</SelectItem>
                          <SelectItem value="Yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row: ISP Cost + One Time Cost */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">ISP Cost (Monthly)</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 5000"
                        value={ispUploadData[line].ispCost}
                        onChange={(e) => updateISPLine(line, "ispCost", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">One Time Cost</Label>
                      <Input
                        type="number"
                        placeholder="e.g. 10000"
                        value={ispUploadData[line].oneTimeCost}
                        onChange={(e) => updateISPLine(line, "oneTimeCost", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Picture upload */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">Pictures (multiple allowed)</Label>
                    <label className={`flex items-center gap-2 cursor-pointer w-fit px-3 py-1.5 rounded-md border text-xs font-medium ${idx === 0 ? "border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700" : "border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-700"}`}>
                      <Upload className="w-3.5 h-3.5" />
                      Attach Pictures
                      <input
                        type="file"
                        multiple
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => addPictures(line, e.target.files)}
                      />
                    </label>
                    {/* Already-saved pics */}
                    {ispUploadData[line].savedPicUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {ispUploadData[line].savedPicUrls.map((sp) => (
                          <div key={sp.id} className="relative group flex items-center gap-1 bg-green-50 border border-green-200 rounded px-2 py-1 text-xs">
                            <CheckCircle2 className="w-3 h-3 text-green-600 shrink-0" />
                            <span className="max-w-[110px] truncate text-green-800" title={sp.name}>{sp.name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSavedLinePic(line, sp.id)}
                              className="text-red-400 hover:text-red-600 ml-0.5 font-bold"
                            >×</button>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* New unsaved pics */}
                    {ispUploadData[line].pictures.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {ispUploadData[line].pictures.map((file, i) => (
                          <div key={i} className="flex items-center gap-1 bg-muted rounded px-2 py-1 text-xs">
                            <span className="max-w-[120px] truncate" title={file.name}>{file.name}</span>
                            <button
                              type="button"
                              onClick={() => removePicture(line, i)}
                              className="text-red-500 hover:text-red-700 ml-1 font-bold"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>Cancel</Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={handleSaveUpload}>Save</Button>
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
              {billingProviderId && providers.find(p => p.id === billingProviderId)?.store}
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
              {billingData[billingProviderId!]?.savedFileUrls?.length > 0 && (
                <ul className="space-y-1 mb-2">
                  {billingData[billingProviderId!].savedFileUrls.map((f, i) => (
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
              ) : billingData[billingProviderId!]?.savedFileUrls?.length === 0 && (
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

export default VendorsISP;