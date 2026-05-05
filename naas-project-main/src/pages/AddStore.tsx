import React from "react";
import { useForm, UseFormSetValue, UseFormWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { BulkStoreUpload } from "@/components/BulkStoreUpload";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const API = `${API_BASE}/api`;
function apiHeaders(json = false): Record<string, string> {
  const token = localStorage.getItem('auth_token');
  const h: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (json) h['Content-Type'] = 'application/json';
  return h;
}
import { Upload, Eye, CheckCircle, XCircle, Trash2, Pencil, ChevronDown, X, Download, Building2, Hash, MapPin, User, Phone, Navigation, Globe, FileImage, Settings2, Ban, CalendarDays, MessageSquare, Store, Layers, BarChart2, Target } from "lucide-react";

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-8 h-8 rounded ${bg}`}>
      {children}
    </span>
  );
}
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type FormValues = {
  priority: string;
  city: string;
  store: string;
  storeCode: string;
  address: string;
  poc: string;
  pocNo: string;
  siteReadiness: "Existing site" | "New site" | "Canceled";
};

type StoreDetails = {
  id: string;
  store_code: string;
  city: string;
  store: string;
  address?: string;
  poc?: string;
  poc_no?: string;
  priority?: string;
  site_readiness?: string;
  created_at: string;
  deviceCount?: number;
  hasFloorPlan?: boolean;
  has_floor_plan?: boolean;
  floor_plan_files?: Array<{name: string; path: string; url: string}>;
  status?: string;
  cancel_remarks?: string;
  cancelled_at?: string;
};

type DeviceInfo = {
  id: string;
  type: string;
  make: string;
  model?: string;
  serial: string;
  in_use: boolean;
};

const AddStore: React.FC = () => {
  const navigate = useNavigate();
  const { register, handleSubmit, formState, setValue, watch, reset } = useForm<FormValues>({
    defaultValues: {
      priority: "Medium",
      city: "",
      store: "",
      storeCode: "",
      address: "",
      poc: "",
      pocNo: "",
      siteReadiness: "Existing site",
    },
  });

  // Watch city and store values for suggestions
  const selectedCity = watch("city");
  const selectedStore = watch("store") || "";
  const [storeSuggestions, setStoreSuggestions] = React.useState<StoreRow[]>([]);
  
  // State for store list and details
  const [storeList, setStoreList] = React.useState<StoreDetails[]>([]);
  const [loadingStores, setLoadingStores] = React.useState(false);
  const [selectedStoreForView, setSelectedStoreForView] = React.useState<StoreDetails | null>(null);
  const [deviceList, setDeviceList] = React.useState<DeviceInfo[]>([]);
  const [loadingDevices, setLoadingDevices] = React.useState(false);
  const [heatmapFiles, setHeatmapFiles] = React.useState<Array<{name: string; url: string}>>([]);
  const [loadingHeatmaps, setLoadingHeatmaps] = React.useState(false);
  const [documentFiles, setDocumentFiles] = React.useState<Array<{name: string; url: string; created_at?: string}>>([]);
  const [loadingDocuments, setLoadingDocuments] = React.useState(false);
  const [floorPlanFiles, setFloorPlanFiles] = React.useState<File[]>([]);
  const [uploadingFloorPlan, setUploadingFloorPlan] = React.useState(false);
  const [floorPlanUrls, setFloorPlanUrls] = React.useState<Array<{name: string; url: string}>>([]);
  const [loadingFloorPlan, setLoadingFloorPlan] = React.useState(false);
  const [addStoreDialogOpen, setAddStoreDialogOpen] = React.useState(false);
  const [bulkUploadDialogOpen, setBulkUploadDialogOpen] = React.useState(false);
  const [editStoreDialogOpen, setEditStoreDialogOpen] = React.useState(false);

  const [editingStore, setEditingStore] = React.useState<StoreDetails | null>(null);
  const [storeInfoDialogOpen, setStoreInfoDialogOpen] = React.useState(false);
  const [selectedStoreForInfo, setSelectedStoreForInfo] = React.useState<StoreDetails | null>(null);
  
  // Filter states
  const [filterStoreCode, setFilterStoreCode] = React.useState("");
  const [filterCity, setFilterCity] = React.useState("");
  const [filterStoreName, setFilterStoreName] = React.useState("");
  
  // Pagination states
  const [currentPage, setCurrentPage] = React.useState(1);
  const [itemsPerPage, setItemsPerPage] = React.useState(100);
  
  // Row selection state
  const [selectedStoreIds, setSelectedStoreIds] = React.useState<Set<string>>(new Set());

  const toggleStoreSelection = (id: string) => {
    setSelectedStoreIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllVisibleStores = (visibleIds: string[]) => {
    const allSelected = visibleIds.every(id => selectedStoreIds.has(id));
    if (allSelected) {
      setSelectedStoreIds(prev => {
        const next = new Set(prev);
        visibleIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelectedStoreIds(prev => {
        const next = new Set(prev);
        visibleIds.forEach(id => next.add(id));
        return next;
      });
    }
  };

  const handleDownloadSelectedStores = (sourceStores: StoreDetails[]) => {
    const toExport = selectedStoreIds.size > 0
      ? sourceStores.filter(s => selectedStoreIds.has(s.id))
      : sourceStores;
    if (toExport.length === 0) return;
    const headers = ["Store Code", "City", "Store Name", "POC", "POC No", "Address", "Priority", "Site Readiness", "Status"];
    const rows = toExport.map(s => [
      s.store_code, s.city, s.store,
      s.poc || '', s.poc_no || '', s.address || '',
      s.priority || '', s.site_readiness || '', s.status || ''
    ]);
    const csvContent = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `stores_${selectedStoreIds.size > 0 ? 'selected_' : ''}${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  // Cancel states
  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [cancelingStore, setCancelingStore] = React.useState<StoreDetails | null>(null);
  const [cancelRemarks, setCancelRemarks] = React.useState("");
  
  // Tab state
  const [activeTab, setActiveTab] = React.useState<"existing" | "new" | "cancelled">("existing");

  // Load stores on component mount
  React.useEffect(() => {
    loadStores();
  }, []);

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filterStoreCode, filterCity, filterStoreName]);

  const loadStores = async () => {
    setLoadingStores(true);
    try {
      const res = await fetch(`${API}/stores/`, { headers: apiHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const stores: any[] = Array.isArray(data) ? data : (data.results ?? []);

      const storesWithDetails = stores.map((store: any) => ({
        ...store,
        // Map Django model field names to frontend field names
        poc: store.poc_name || store.poc || '',
        poc_no: store.poc_contact || store.poc_no || '',
        site_readiness: store.status === 'new' ? 'New site'
          : store.status === 'cancelled' ? 'Cancelled'
          : 'Existing site',
        deviceCount: store.device_count || 0,
        hasFloorPlan: store.has_floor_plan || false,
      }));

      setStoreList(storesWithDetails);
    } catch (error) {
      console.error('Error loading stores:', error);
      toast({
        title: "Error",
        description: "Failed to load stores.",
        variant: "destructive",
      });
    } finally {
      setLoadingStores(false);
    }
  };

  // Update store suggestions when city changes
  React.useEffect(() => {
    async function updateSuggestions() {
      if (selectedCity) {
        try {
          const res = await fetch(`${API}/stores/?city=${encodeURIComponent(selectedCity)}`, { headers: apiHeaders() });
          const data = res.ok ? await res.json() : [];
          const stores: any[] = Array.isArray(data) ? data : (data.results ?? []);
          if (selectedStore.length >= 2) {
            const searchTerm = selectedStore.toLowerCase();
            setStoreSuggestions(stores.filter((s: any) =>
              (s.store || '').toLowerCase().includes(searchTerm) ||
              (s.store_code || '').toLowerCase().includes(searchTerm)
            ));
          } else {
            setStoreSuggestions(stores);
          }
        } catch {
          setStoreSuggestions([]);
        }
      } else {
        setStoreSuggestions([]);
        setValue("store", "");
        setValue("storeCode", "");
      }
    }
    updateSuggestions();
  }, [selectedCity, selectedStore, setValue]);

  // Handle store selection
  const handleStoreSelect = (storeData: StoreRow) => {
    setValue("store", storeData.store);
    setValue("storeCode", storeData.store_code);
    setStoreSuggestions([]);
  };

  const onSubmit = async (data: FormValues) => {
    try {
      // Use the form values directly - they already match the DB constraint
      // "Existing site" or "New site"
      const newStore = {
        city: data.city,
        store: data.store,
        store_code: data.storeCode,
        address: data.address,
        poc_name: data.poc,
        poc_contact: data.pocNo,
        priority: data.priority,
        status: data.siteReadiness === 'New site' ? 'new' : 'existing',
        has_floor_plan: false,
      };
      
      // Create store via Django REST API
      const createRes = await fetch(`${API}/stores/`, {
        method: 'POST',
        headers: apiHeaders(true),
        body: JSON.stringify(newStore),
      });
      if (!createRes.ok) {
        const err = await createRes.json().catch(() => ({}));
        throw new Error(err.detail || err.error || `HTTP ${createRes.status}`);
      }

      // Upload floor plans if selected
      if (floorPlanFiles.length > 0) {
        const uploadedFiles = await uploadFloorPlans(data.storeCode);
        if (uploadedFiles.length > 0) {
          console.log('Updating newly created store with floor plan data:', uploadedFiles);
          await fetch(`${API}/stores/${data.storeCode}/`, {
            method: 'PATCH',
            headers: apiHeaders(true),
            body: JSON.stringify({ floor_plan_files: uploadedFiles, has_floor_plan: true }),
          });
        }
      }
      
      toast({ title: "Store added", description: `${data.store} (${data.storeCode}) added successfully.` });
      reset();
      setFloorPlanFiles([]);
      loadStores(); // Refresh the store list
    } catch (error) {
      console.error("Failed to add store:", error);
      toast({ 
        title: "Error adding store", 
        description: "Failed to add store. Please try again.",
        variant: "destructive"
      });
    }
  };

  const uploadFloorPlans = async (storeCode: string): Promise<Array<{name: string; path: string; url: string}>> => {
    if (floorPlanFiles.length === 0) return [];
    
    setUploadingFloorPlan(true);
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const token = localStorage.getItem('auth_token');
    try {
      let successCount = 0;
      let errorCount = 0;
      const uploadedFiles: Array<{name: string; path: string; url: string}> = [];

      for (const file of floorPlanFiles) {
        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('store_code', storeCode);

          const res = await fetch(`${API_URL}/api/stores/${storeCode}/upload-floor-plan/`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData,
          });

          if (!res.ok) {
            // Fallback: store file as base64 URL if backend endpoint doesn't exist
            const reader = new FileReader();
            const dataUrl = await new Promise<string>((resolve) => {
              reader.onload = (e) => resolve(e.target?.result as string);
              reader.readAsDataURL(file);
            });
            uploadedFiles.push({ name: file.name, path: `${storeCode}/${file.name}`, url: dataUrl });
            successCount++;
            continue;
          }

          const data = await res.json();
          uploadedFiles.push({
            name: file.name,
            path: data.path || `${storeCode}/${file.name}`,
            url: data.url || ''
          });
          successCount++;
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Upload Complete",
          description: `${successCount} floor plan(s) uploaded successfully.${errorCount > 0 ? ` ${errorCount} failed.` : ''}`,
        });
        return uploadedFiles;
      } else {
        throw new Error('All uploads failed');
      }
    } catch (error) {
      console.error('Error uploading floor plans:', error);
      toast({
        title: "Error",
        description: "Failed to upload floor plans.",
        variant: "destructive",
      });
      return [];
    } finally {
      setUploadingFloorPlan(false);
    }
  };

  const handleRowClick = async (store: StoreDetails) => {
    setSelectedStoreForInfo(store);
    setStoreInfoDialogOpen(true);
    // Load full details
    await handleViewStoreDetails(store);
  };

  const handleViewDevices = async (store: StoreDetails) => {
    setSelectedStoreForView(store);
    setLoadingDevices(true);
    
    try {
      // Load only devices
      const { data: devices, error: devError } = await supabase
        .from('inventory')
        .select('*')
        .eq('store_code', store.store_code);

      if (devError) throw devError;
      setDeviceList(devices || []);
    } catch (error) {
      console.error('Error loading devices:', error);
      toast({
        title: "Error",
        description: "Failed to load device information.",
        variant: "destructive",
      });
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleViewStoreDetails = async (store: StoreDetails) => {
    setSelectedStoreForView(store);
    setLoadingDevices(true);
    setLoadingHeatmaps(true);
    setLoadingDocuments(true);
    
    try {
      // Load devices
      const { data: devices, error: devError } = await supabase
        .from('inventory')
        .select('*')
        .eq('store_code', store.store_code);

      if (devError) throw devError;
      setDeviceList(devices || []);

      // Load heatmaps from storage
      try {
        const { data: files, error: storageError } = await supabase
          .storage
          .from('heatmaps')
          .list(store.store_code);

        if (storageError) {
          console.warn('No heatmaps found for this store');
          setHeatmapFiles([]);
        } else {
          // Get signed URLs for each file
          const filesWithUrls = await Promise.all(
            (files || []).map(async (file) => {
              const { data: urlData } = await supabase
                .storage
                .from('heatmaps')
                .getPublicUrl(`${store.store_code}/${file.name}`);
              return {
                name: file.name,
                url: urlData?.publicUrl || ''
              };
            })
          );
          setHeatmapFiles(filesWithUrls);
        }
      } catch (err) {
        console.warn('Error loading heatmaps:', err);
        setHeatmapFiles([]);
      }

      // Load documents from documents table
      try {
        const { data: docs, error: docsError } = await supabase
          .from('documents')
          .select('id, file_name, store_code, created_at')
          .eq('store_code', store.store_code)
          .order('created_at', { ascending: false });

        if (docsError) {
          console.warn('No documents found for this store');
          setDocumentFiles([]);
        } else {
          // Get signed URLs for each document
          const docsWithUrls = await Promise.all(
            (docs || []).map(async (doc) => {
              const { data: urlData } = await supabase
                .storage
                .from('documents')
                .getPublicUrl(`${store.store_code}/${doc.file_name}`);
              return {
                name: doc.file_name,
                url: urlData?.publicUrl || '',
                created_at: doc.created_at
              };
            })
          );
          setDocumentFiles(docsWithUrls);
        }
      } catch (err) {
        console.warn('Error loading documents:', err);
        setDocumentFiles([]);
      }

      // Load floor plans from floor_plan_files column in database
      setLoadingFloorPlan(true);
      try {
        if (store.has_floor_plan && store.floor_plan_files) {
          // Parse the floor_plan_files JSON - use stored URL if available, otherwise generate
          const files = Array.isArray(store.floor_plan_files) ? store.floor_plan_files : [];
          console.log('Loading floor plans from database:', files);
          const filesWithUrls = files.map((file: any) => {
            return {
              name: file.name,
              url: file.url || '' // Use the URL stored in database
            };
          });
          console.log('Floor plan URLs set to:', filesWithUrls);
          setFloorPlanUrls(filesWithUrls);
        } else {
          console.log('No floor plans found for store');
          setFloorPlanUrls([]);
        }
      } catch (err) {
        console.error('Error loading floor plans:', err);
        setFloorPlanUrls([]);
      } finally {
        setLoadingFloorPlan(false);
      }
    } catch (error) {
      console.error('Error loading store details:', error);
      toast({
        title: "Error",
        description: "Failed to load store information.",
        variant: "destructive",
      });
    } finally {
      setLoadingDevices(false);
      setLoadingHeatmaps(false);
      setLoadingDocuments(false);
      setLoadingFloorPlan(false);
    }
  };

  const handleEditStore = (store: StoreDetails) => {
    setEditingStore(store);
    // Populate form with store data
    setValue("priority", store.priority || "Medium");
    setValue("city", store.city);
    setValue("store", store.store);
    setValue("storeCode", store.store_code);
    setValue("address", store.address || "");
    setValue("poc", store.poc || store.poc_name || "");
    setValue("pocNo", store.poc_no || store.poc_contact || "");
    setValue("siteReadiness", store.site_readiness === "New site" ? "New site" : "Existing site");
    setEditStoreDialogOpen(true);
  };

  const handleUpdateStore = async (data: FormValues) => {
    if (!editingStore) return;

    try {
      // Upload floor plans first if selected
      let uploadedFiles: Array<{name: string; path: string; url: string}> = [];
      if (floorPlanFiles.length > 0) {
        console.log('Starting floor plan upload for store:', data.storeCode);
        uploadedFiles = await uploadFloorPlans(data.storeCode);
        console.log('Upload completed. Files:', uploadedFiles);
      }

      // Update store record - include floor plan data if files were uploaded
      const updateData: any = {
        city: data.city,
        store: data.store,
        store_code: data.storeCode,
        address: data.address,
        poc_name: data.poc,
        poc_contact: data.pocNo,
        priority: data.priority,
        status: data.siteReadiness === 'New site' ? 'new' : 'existing',
      };
      
      // Add floor plan data if files were uploaded
      if (uploadedFiles.length > 0) {
        updateData.floor_plan_files = uploadedFiles;
        updateData.has_floor_plan = true;
        console.log('UPDATING DATABASE with floor plan data:', JSON.stringify(updateData, null, 2));
      } else {
        console.log('No files uploaded, updating without floor plan data');
      }

      console.log('Updating store with store_code:', editingStore.store_code);
      const updateRes = await fetch(`${API}/stores/${editingStore.store_code}/`, {
        method: 'PATCH',
        headers: apiHeaders(true),
        body: JSON.stringify(updateData),
      });
      if (!updateRes.ok) {
        const err = await updateRes.json().catch(() => ({}));
        console.error('DATABASE UPDATE ERROR:', err);
        throw new Error(err.detail || err.error || `HTTP ${updateRes.status}`);
      }
      const resultData = await updateRes.json();
      console.log('Database update result:', resultData);

      toast({
        title: "Success",
        description: "Store updated successfully.",
      });

      setEditStoreDialogOpen(false);
      setEditingStore(null);
      reset();
      setFloorPlanFiles([]);
      
      // Wait a moment for database to sync, then reload
      setTimeout(() => {
        loadStores();
      }, 500);
    } catch (error) {
      console.error('Error updating store:', error);
      toast({
        title: "Error",
        description: "Failed to update store.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteStore = async (storeId: string, storeCode: string) => {
    if (!confirm('Are you sure you want to delete this store? This action cannot be undone.')) {
      return;
    }

    try {
      const delRes = await fetch(`${API}/stores/${storeCode}/`, {
        method: 'DELETE',
        headers: apiHeaders(),
      });
      if (!delRes.ok && delRes.status !== 204) {
        const err = await delRes.json().catch(() => ({}));
        throw new Error(err.detail || err.error || `HTTP ${delRes.status}`);
      }

      toast({
        title: "Success",
        description: "Store deleted successfully.",
      });
      loadStores();
    } catch (error) {
      console.error('Error deleting store:', error);
      toast({
        title: "Error",
        description: "Failed to delete store.",
        variant: "destructive",
      });
    }
  };

  const handleCancelStore = (store: StoreDetails) => {
    setCancelingStore(store);
    setCancelRemarks("");
    setCancelDialogOpen(true);
  };

  const confirmCancelStore = async () => {
    if (!cancelingStore || !cancelRemarks.trim()) {
      toast({
        title: "Error",
        description: "Please provide remarks for cancellation.",
        variant: "destructive",
      });
      return;
    }

    try {
      const cancelRes = await fetch(`${API}/stores/${cancelingStore.store_code}/`, {
        method: 'PATCH',
        headers: apiHeaders(true),
        body: JSON.stringify({
          status: 'cancelled',
          cancel_remarks: cancelRemarks,
          cancelled_at: new Date().toISOString(),
        }),
      });
      if (!cancelRes.ok) {
        const err = await cancelRes.json().catch(() => ({}));
        throw new Error(err.detail || err.error || `HTTP ${cancelRes.status}`);
      }

      toast({
        title: "Success",
        description: "Store cancelled successfully.",
      });
      
      setCancelDialogOpen(false);
      setCancelingStore(null);
      setCancelRemarks("");
      loadStores();
    } catch (error) {
      console.error('Error cancelling store:', error);
      toast({
        title: "Error",
        description: "Failed to cancel store.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header with Action Buttons */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Store Management</h1>
          <p className="text-muted-foreground mt-1">Manage store locations, devices, and floor plans</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={addStoreDialogOpen} onOpenChange={setAddStoreDialogOpen}>
            <DialogTrigger asChild>
              <Button>Add Store</Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle>Add New Store</DialogTitle>
                <DialogDescription>Fill the form to register a new store location and upload floor plans.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(async (data) => {
                await onSubmit(data);
                setAddStoreDialogOpen(false);
              })} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label>Priority</Label>
                  <select {...register("priority")} className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>

                <div className="relative">
                  <Label>City</Label>
                  <Input {...register("city", { required: true })} autoComplete="off" />
                  <CitySuggestions watch={watch} setValue={setValue} />
                </div>

                <div className="relative">
                  <Label>Store</Label>
                  <Input {...register("store", { required: true })} autoComplete="off" />
                  <StoreSuggestions 
                    suggestions={storeSuggestions} 
                    onSelect={handleStoreSelect}
                  />
                </div>

                <div>
                  <Label>Store Code</Label>
                  <Input {...register("storeCode", { required: true })} />
                </div>

                <div className="md:col-span-2">
                  <Label>Address</Label>
                  <Textarea {...register("address")} />
                </div>

                <div>
                  <Label>POC</Label>
                  <Input {...register("poc")} />
                </div>

                <div>
                  <Label>POC No</Label>
                  <Input {...register("pocNo")} />
                </div>

                <div>
                  <Label>Site readiness</Label>
                  <select {...register("siteReadiness")} className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option>Existing site</option>
                    <option>New site</option>
                    <option>Canceled</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <Label>Floor Plans (Optional - Multiple files allowed)</Label>
                  <div className="mt-2 space-y-2">
                    <Input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.dwg"
                      multiple
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setFloorPlanFiles(files);
                      }}
                    />
                    {floorPlanFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {floorPlanFiles.map((file, index) => (
                          <Badge key={index} variant="outline" className="flex items-center gap-1">
                            <Upload className="h-3 w-3" />
                            {file.name}
                            <button
                              type="button"
                              onClick={() => setFloorPlanFiles(files => files.filter((_, i) => i !== index))}
                              className="ml-1 hover:text-destructive"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Supported formats: PDF, PNG, JPG, DWG. You can select multiple files.
                  </p>
                </div>

                <div className="md:col-span-2 flex items-center justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setAddStoreDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={uploadingFloorPlan}>
                    {uploadingFloorPlan ? "Creating..." : "Create Store"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={bulkUploadDialogOpen} onOpenChange={setBulkUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle>Bulk Store Upload</DialogTitle>
                <DialogDescription>Upload multiple stores at once using CSV file</DialogDescription>
              </DialogHeader>
              <BulkStoreUpload />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Facts Cards - Store Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Existing Stores</p>
              <div className="text-2xl font-bold text-blue-600">
                {storeList.filter(s => s.status !== 'cancelled' && (s.site_readiness || '').trim().toLowerCase() === 'existing site').length}
              </div>
              <p className="text-xs text-muted-foreground">Existing sites</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">New Stores</p>
              <div className="text-2xl font-bold text-green-600">
                {storeList.filter(s => s.status !== 'cancelled' && (s.site_readiness || '').trim().toLowerCase() === 'new site').length}
              </div>
              <p className="text-xs text-muted-foreground">New sites</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Cancelled Stores</p>
              <div className="text-2xl font-bold text-orange-600">
                {storeList.filter(s => s.status === 'cancelled').length}
              </div>
              <p className="text-xs text-muted-foreground">Cancelled locations</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Cities</p>
              <div className="text-2xl font-bold">
                {new Set(storeList.map(s => s.city)).size}
              </div>
              <p className="text-xs text-muted-foreground">Unique cities</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Stores with Devices</p>
              <div className="text-2xl font-bold">
                {storeList.filter(s => (s.deviceCount || 0) > 0).length}
              </div>
              <p className="text-xs text-muted-foreground">Have allocated devices</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Stores with Floor Plans</p>
              <div className="text-2xl font-bold">
                {storeList.filter(s => s.hasFloorPlan).length}
              </div>
              <p className="text-xs text-muted-foreground">Floor plans uploaded</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Store Dialog */}
      <Dialog open={editStoreDialogOpen} onOpenChange={setEditStoreDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Edit Store</DialogTitle>
            <DialogDescription>Update store information and floor plans.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(async (data) => {
            await handleUpdateStore(data);
          })} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label>Priority</Label>
              <select {...register("priority")} className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>

            <div className="relative">
              <Label>City</Label>
              <Input {...register("city", { required: true })} autoComplete="off" />
              <CitySuggestions watch={watch} setValue={setValue} />
            </div>

            <div className="relative">
              <Label>Store</Label>
              <Input {...register("store", { required: true })} autoComplete="off" />
              <StoreSuggestions 
                suggestions={storeSuggestions} 
                onSelect={handleStoreSelect}
              />
            </div>

            <div>
              <Label>Store Code</Label>
              <Input {...register("storeCode", { required: true })} />
            </div>

            <div className="md:col-span-2">
              <Label>Address</Label>
              <Textarea {...register("address")} />
            </div>

            <div>
              <Label>POC</Label>
              <Input {...register("poc")} />
            </div>

            <div>
              <Label>POC No</Label>
              <Input {...register("pocNo")} />
            </div>

            <div>
              <Label>Site readiness</Label>
              <select {...register("siteReadiness")} className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option>Existing site</option>
                <option>New site</option>
                <option>Canceled</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <Label>Floor Plans (Optional - Multiple files allowed)</Label>
              <div className="mt-2 space-y-2">
                <Input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.dwg"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setFloorPlanFiles(files);
                  }}
                />
                {floorPlanFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {floorPlanFiles.map((file, index) => (
                      <Badge key={index} variant="outline" className="flex items-center gap-1">
                        <Upload className="h-3 w-3" />
                        {file.name}
                        <button
                          type="button"
                          onClick={() => setFloorPlanFiles(files => files.filter((_, i) => i !== index))}
                          className="ml-1 hover:text-destructive"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Supported formats: PDF, PNG, JPG, DWG. You can select multiple files.
              </p>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => {
                setEditStoreDialogOpen(false);
                setEditingStore(null);
                reset();
                setFloorPlanFiles([]);
              }}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploadingFloorPlan}>
                {uploadingFloorPlan ? "Updating..." : "Update Store"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Store Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Store</DialogTitle>
            <DialogDescription>
              You are about to cancel <strong>{cancelingStore?.store}</strong> (Code: {cancelingStore?.store_code}). 
              Please provide remarks for this cancellation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="cancel-remarks">Remarks *</Label>
              <Textarea
                id="cancel-remarks"
                placeholder="Enter the reason for cancelling this store..."
                value={cancelRemarks}
                onChange={(e) => setCancelRemarks(e.target.value)}
                rows={4}
                className="mt-1"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCancelDialogOpen(false);
                  setCancelingStore(null);
                  setCancelRemarks("");
                }}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmCancelStore}
                disabled={!cancelRemarks.trim()}
              >
                Confirm Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Store List with Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "existing" | "new" | "cancelled")} className="w-full">
        <TabsList className="grid w-full max-w-2xl grid-cols-3">
          <TabsTrigger value="existing">Existing Stores</TabsTrigger>
          <TabsTrigger value="new">New Stores</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled Stores</TabsTrigger>
        </TabsList>

        <TabsContent value="existing" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Existing Stores</CardTitle>
                  <CardDescription>View all existing site stores with device information and floor plans</CardDescription>
                </div>
                {(filterStoreCode || filterCity || filterStoreName) && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setFilterStoreCode("");
                      setFilterCity("");
                      setFilterStoreName("");
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
          {loadingStores ? (
            <div className="text-center py-8 text-muted-foreground">Loading stores...</div>
          ) : storeList.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No stores added yet. Add a store using the form above.
            </div>
          ) : (
            <>
              {/* Top Pagination Controls */}
              {(() => {
                const filteredStores = storeList.filter((store) => {
                  // Filter out cancelled stores and only show existing site stores
                  if (store.status === 'cancelled') return false;
                  // Check for "Existing site" (case-insensitive and trim whitespace)
                  const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
                  if (siteReadiness !== 'existing site') return false;
                  
                  const matchesStoreCode = !filterStoreCode || 
                    store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
                  const matchesCity = !filterCity || 
                    store.city.toLowerCase().includes(filterCity.toLowerCase());
                  const matchesStoreName = !filterStoreName || 
                    store.store.toLowerCase().includes(filterStoreName.toLowerCase());
                  return matchesStoreCode && matchesCity && matchesStoreName;
                });
                
                const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
                const startIndex = (currentPage - 1) * itemsPerPage;
                const endIndex = Math.min(startIndex + itemsPerPage, filteredStores.length);
                
                return (
                  <div className="flex items-center justify-between px-6 py-4 border-b">
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {filteredStores.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredStores.length} stores
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-muted-foreground">Rows per page:</label>
                        <Select value={itemsPerPage.toString()} onValueChange={(val) => {
                          setItemsPerPage(parseInt(val));
                          setCurrentPage(1);
                        }}>
                          <SelectTrigger className="w-[100px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                            <SelectItem value="200">200</SelectItem>
                            <SelectItem value="500">500</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {totalPages > 1 && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center gap-2 px-3">
                          <span className="text-sm">Page {currentPage} of {totalPages}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage >= totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })()}
              
              <TooltipProvider>
              <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Store Name">🏢</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Store Code">🆔</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Address">📍</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="POC">🏢</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="POC Contact">📍</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Coordinates">📊</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="City">📍</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Floor Plan">⬆️</TableHead>
                  <TableHead className="py-3 text-center text-2xl" title="Status">⚙️</TableHead>
                </TableRow>
                <TableRow>
                  <TableHead></TableHead>
                  <TableHead>
                    <Input
                      placeholder="Filter..."
                      value={filterStoreName}
                      onChange={(e) => setFilterStoreName(e.target.value)}
                      className="h-8"
                    />
                  </TableHead>
                  <TableHead>
                    <Input
                      placeholder="Filter..."
                      value={filterStoreCode}
                      onChange={(e) => setFilterStoreCode(e.target.value)}
                      className="h-8"
                    />
                  </TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(() => {
                  const filteredStores = storeList.filter((store) => {
                    // Filter out cancelled stores and only show existing site stores
                    if (store.status === 'cancelled') return false;
                    // Check for "Existing site" (case-insensitive and trim whitespace)
                    const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
                    if (siteReadiness !== 'existing site') return false;
                    
                    const matchesStoreCode = !filterStoreCode || 
                      store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
                    const matchesCity = !filterCity || 
                      store.city.toLowerCase().includes(filterCity.toLowerCase());
                    const matchesStoreName = !filterStoreName || 
                      store.store.toLowerCase().includes(filterStoreName.toLowerCase());
                    return matchesStoreCode && matchesCity && matchesStoreName;
                  });
                  
                  const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
                  const startIndex = (currentPage - 1) * itemsPerPage;
                  const endIndex = startIndex + itemsPerPage;
                  const paginatedStores = filteredStores.slice(startIndex, endIndex);
                  const visibleIds = paginatedStores.map(s => s.id);
                  const allVisible = visibleIds.length > 0 && visibleIds.every(id => selectedStoreIds.has(id));
                  const someVisible = visibleIds.some(id => selectedStoreIds.has(id)) && !allVisible;
                  
                  return (
                    <>
                      <TableRow>
                        <TableCell colSpan={8} className="py-1 px-4 bg-muted/20">
                          <div className="flex items-center gap-2">
                            <input type="checkbox" className="w-4 h-4 cursor-pointer"
                              checked={allVisible}
                              ref={el => { if (el) el.indeterminate = someVisible; }}
                              onChange={() => toggleAllVisibleStores(visibleIds)}
                            />
                            <span className="text-xs text-muted-foreground">
                              {allVisible ? 'Deselect' : 'Select'} all {visibleIds.length} visible rows
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                      {paginatedStores.map((store) => (
                    <Tooltip key={store.id}>
                      <TooltipTrigger asChild>
                        <TableRow 
                          className={`cursor-pointer hover:bg-muted/50 ${selectedStoreIds.has(store.id) ? 'bg-blue-50' : ''}`}
                          onClick={() => handleRowClick(store)}
                        >
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <input type="checkbox" className="w-4 h-4 cursor-pointer"
                              checked={selectedStoreIds.has(store.id)}
                              onChange={() => toggleStoreSelection(store.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{store.store}</TableCell>
                          <TableCell className="font-mono">{store.store_code}</TableCell>
                          <TableCell className="max-w-xs truncate">{store.address || '—'}</TableCell>
                          <TableCell>{store.poc || '—'}</TableCell>
                          <TableCell>{store.poc_no || '—'}</TableCell>
                          <TableCell className="font-mono text-xs">{(store as any).latitude || '—'}</TableCell>
                          <TableCell className="font-mono text-xs">{(store as any).longitude || '—'}</TableCell>
                          <TableCell>
                            {store.hasFloorPlan ? (
                              <Badge variant="default" className="flex items-center gap-1 w-fit">
                                <CheckCircle className="h-3 w-3" />
                                Yes
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                <XCircle className="h-3 w-3" />
                                No
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleViewDevices(store)}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  Devices
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Devices - {store.store}</DialogTitle>
                                  <DialogDescription>
                                    Store Code: {store.store_code}
                                  </DialogDescription>
                                </DialogHeader>
                                {loadingDevices ? (
                                  <div className="text-center py-8">Loading devices...</div>
                                ) : deviceList.length === 0 ? (
                                  <div className="text-center py-8 text-muted-foreground">
                                    No devices allocated to this store yet.
                                  </div>
                                ) : (
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Make</TableHead>
                                        <TableHead>Model</TableHead>
                                        <TableHead>Serial Number</TableHead>
                                        <TableHead>Status</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {deviceList.map((device) => (
                                        <TableRow key={device.id}>
                                          <TableCell className="font-medium">{device.type}</TableCell>
                                          <TableCell>{device.make}</TableCell>
                                          <TableCell>{device.model || '-'}</TableCell>
                                          <TableCell className="font-mono text-sm">{device.serial}</TableCell>
                                          <TableCell>
                                            <Badge variant={device.in_use ? "default" : "secondary"}>
                                              {device.in_use ? "In Use" : "Free"}
                                            </Badge>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                )}
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditStore(store)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCancelStore(store)}
                        >
                          <X className="h-4 w-4 text-orange-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteStore(store.id, store.store_code)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="max-w-sm p-4">
                        <div className="space-y-2 text-sm">
                          <div className="font-semibold text-base mb-2">{store.store}</div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                            <span className="text-muted-foreground">Store Code:</span>
                            <span className="font-mono">{store.store_code}</span>
                            <span className="text-muted-foreground">City:</span>
                            <span>{store.city}</span>
                            <span className="text-muted-foreground">Priority:</span>
                            <span>{store.priority || 'N/A'}</span>
                            <span className="text-muted-foreground">POC:</span>
                            <span>{store.poc || 'N/A'}</span>
                            <span className="text-muted-foreground">POC Number:</span>
                            <span>{store.poc_no || 'N/A'}</span>
                            <span className="text-muted-foreground">Site Readiness:</span>
                            <span>{store.site_readiness || 'N/A'}</span>
                            <span className="text-muted-foreground">Devices:</span>
                            <span>{store.deviceCount || 0}</span>
                          </div>
                          {store.address && (
                            <div className="pt-1 border-t">
                              <span className="text-muted-foreground">Address: </span>
                              <span className="text-xs">{store.address}</span>
                            </div>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                  </>
                  );
                })()}
              </TableBody>
            </Table>
            </TooltipProvider>
            
            {/* Bottom Pagination Controls */}
          {!loadingStores && storeList.length > 0 && (() => {
            const filteredStores = storeList.filter((store) => {
              // Filter out cancelled stores and only show existing site stores
              if (store.status === 'cancelled') return false;
              // Check for "Existing site" (case-insensitive and trim whitespace)
              const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
              if (siteReadiness !== 'existing site') return false;
              
              const matchesStoreCode = !filterStoreCode || 
                store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
              const matchesCity = !filterCity || 
                store.city.toLowerCase().includes(filterCity.toLowerCase());
              const matchesStoreName = !filterStoreName || 
                store.store.toLowerCase().includes(filterStoreName.toLowerCase());
              return matchesStoreCode && matchesCity && matchesStoreName;
            });
            
            const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filteredStores.length);
            
            return (
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {filteredStores.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredStores.length} stores
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-muted-foreground">Rows per page:</label>
                    <Select value={itemsPerPage.toString()} onValueChange={(val) => {
                      setItemsPerPage(parseInt(val));
                      setCurrentPage(1);
                    }}>
                      <SelectTrigger className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                        <SelectItem value="200">200</SelectItem>
                        <SelectItem value="500">500</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {totalPages > 1 && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <div className="flex items-center gap-2 px-3">
                      <span className="text-sm">Page {currentPage} of {totalPages}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            );
          })()}
            </>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="new" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>New Stores</CardTitle>
                  <CardDescription>View all new site stores with device information and floor plans</CardDescription>
                </div>
                {(filterStoreCode || filterCity || filterStoreName) && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setFilterStoreCode("");
                      setFilterCity("");
                      setFilterStoreName("");
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
          {loadingStores ? (
            <div className="text-center py-8 text-muted-foreground">Loading stores...</div>
          ) : storeList.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No stores added yet. Add a store using the form above.
            </div>
          ) : (
            <>
              {/* Top Pagination Controls */}
              {(() => {
                const filteredStores = storeList.filter((store) => {
                  // Filter out cancelled stores and only show new site stores
                  if (store.status === 'cancelled') return false;
                  // Check for "New site" (case-insensitive and trim whitespace)
                  const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
                  if (siteReadiness !== 'new site') return false;
                  
                  const matchesStoreCode = !filterStoreCode || 
                    store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
                  const matchesCity = !filterCity || 
                    store.city.toLowerCase().includes(filterCity.toLowerCase());
                  const matchesStoreName = !filterStoreName || 
                    store.store.toLowerCase().includes(filterStoreName.toLowerCase());
                  return matchesStoreCode && matchesCity && matchesStoreName;
                });
                
                const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
                const startIndex = (currentPage - 1) * itemsPerPage;
                const endIndex = Math.min(startIndex + itemsPerPage, filteredStores.length);
                
                return (
                  <div className="flex items-center justify-between px-6 py-4 border-b">
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {filteredStores.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredStores.length} stores
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-muted-foreground">Rows per page:</label>
                        <Select value={itemsPerPage.toString()} onValueChange={(val) => {
                          setItemsPerPage(parseInt(val));
                          setCurrentPage(1);
                        }}>
                          <SelectTrigger className="w-[100px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                            <SelectItem value="200">200</SelectItem>
                            <SelectItem value="500">500</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedStoreIds.size > 0 && (
                        <span className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded px-2 py-1">
                          {selectedStoreIds.size} selected
                        </span>
                      )}
                      <Button
                        variant={selectedStoreIds.size > 0 ? 'default' : 'outline'}
                        size="sm"
                        className="gap-1"
                        onClick={() => handleDownloadSelectedStores(filteredStores)}
                        title={selectedStoreIds.size > 0 ? 'Download selected rows' : 'Download all rows'}
                      >
                        <Download className="h-4 w-4" />
                        {selectedStoreIds.size > 0 ? `Download (${selectedStoreIds.size})` : 'Download All'}
                      </Button>
                      {totalPages > 1 && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Previous</Button>
                          <span className="text-sm px-2">Page {currentPage} of {totalPages}</span>
                          <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}>Next</Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}

            <TooltipProvider>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-purple-600"><Building2 className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-purple-400"><Hash className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-pink-500"><MapPin className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-blue-500"><User className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-green-500"><Phone className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-teal-500"><Navigation className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-cyan-500"><Globe className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"><IcoBox bg="bg-orange-500"><FileImage className="h-4 w-4 text-white" /></IcoBox></TableHead>
                  <TableHead className="py-3"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(() => {
                  const filteredStores = storeList.filter((store) => {
                    // Filter out cancelled stores and only show new site stores
                    if (store.status === 'cancelled') return false;
                    // Check for "New site" (case-insensitive and trim whitespace)
                    const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
                    if (siteReadiness !== 'new site') return false;
                    
                    const matchesStoreCode = !filterStoreCode || 
                      store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
                    const matchesCity = !filterCity || 
                      store.city.toLowerCase().includes(filterCity.toLowerCase());
                    const matchesStoreName = !filterStoreName || 
                      store.store.toLowerCase().includes(filterStoreName.toLowerCase());
                    return matchesStoreCode && matchesCity && matchesStoreName;
                  });
                  
                  const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
                  const startIndex = (currentPage - 1) * itemsPerPage;
                  const endIndex = startIndex + itemsPerPage;
                  const paginatedStores = filteredStores.slice(startIndex, endIndex);
                  const visibleIdsN = paginatedStores.map(s => s.id);
                  const allVisibleN = visibleIdsN.length > 0 && visibleIdsN.every(id => selectedStoreIds.has(id));
                  const someVisibleN = visibleIdsN.some(id => selectedStoreIds.has(id)) && !allVisibleN;
                  
                  return (
                    <>
                      <TableRow>
                        <TableCell colSpan={10} className="py-1 px-4 bg-muted/20">
                          <div className="flex items-center gap-2">
                            <input type="checkbox" className="w-4 h-4 cursor-pointer"
                              checked={allVisibleN}
                              ref={el => { if (el) el.indeterminate = someVisibleN; }}
                              onChange={() => toggleAllVisibleStores(visibleIdsN)}
                            />
                            <span className="text-xs text-muted-foreground">
                              {allVisibleN ? 'Deselect' : 'Select'} all {visibleIdsN.length} visible rows
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                      {paginatedStores.map((store) => (
                    <Tooltip key={store.id}>
                      <TooltipTrigger asChild>
                        <TableRow 
                          className={`cursor-pointer hover:bg-muted/50 ${selectedStoreIds.has(store.id) ? 'bg-blue-50' : ''}`}
                          onClick={() => handleRowClick(store)}
                        >
                          <TableCell className="w-10" onClick={e => e.stopPropagation()}>
                            <input type="checkbox" className="w-4 h-4 cursor-pointer"
                              checked={selectedStoreIds.has(store.id)}
                              onChange={() => toggleStoreSelection(store.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{store.store}</TableCell>
                          <TableCell className="font-mono">{store.store_code}</TableCell>
                          <TableCell className="max-w-xs truncate">{store.address || '—'}</TableCell>
                          <TableCell>{store.poc || '—'}</TableCell>
                          <TableCell>{store.poc_no || '—'}</TableCell>
                          <TableCell className="font-mono text-xs">{(store as any).latitude || '—'}</TableCell>
                          <TableCell className="font-mono text-xs">{(store as any).longitude || '—'}</TableCell>
                          <TableCell>
                            {store.hasFloorPlan ? (
                              <Badge variant="default" className="flex items-center gap-1 w-fit">
                                <CheckCircle className="h-3 w-3" />
                                Yes
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                <XCircle className="h-3 w-3" />
                                No
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleViewDevices(store)}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  Devices
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Devices - {store.store}</DialogTitle>
                                  <DialogDescription>
                                    Store Code: {store.store_code}
                                  </DialogDescription>
                                </DialogHeader>
                                {loadingDevices ? (
                                  <div className="text-center py-8">Loading devices...</div>
                                ) : deviceList.length === 0 ? (
                                  <div className="text-center py-8 text-muted-foreground">
                                    No devices allocated to this store yet.
                                  </div>
                                ) : (
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Make</TableHead>
                                        <TableHead>Model</TableHead>
                                        <TableHead>Serial Number</TableHead>
                                        <TableHead>Status</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {deviceList.map((device) => (
                                        <TableRow key={device.id}>
                                          <TableCell className="font-medium">{device.type}</TableCell>
                                          <TableCell>{device.make}</TableCell>
                                          <TableCell>{device.model || '-'}</TableCell>
                                          <TableCell className="font-mono text-sm">{device.serial}</TableCell>
                                          <TableCell>
                                            <Badge variant={device.in_use ? "default" : "secondary"}>
                                              {device.in_use ? "In Use" : "Free"}
                                            </Badge>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                )}
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditStore(store)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCancelStore(store)}
                        >
                          <X className="h-4 w-4 text-orange-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteStore(store.id, store.store_code)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="max-w-sm p-4">
                        <div className="space-y-2 text-sm">
                          <div className="font-semibold text-base mb-2">{store.store}</div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                            <span className="text-muted-foreground">Store Code:</span>
                            <span className="font-mono">{store.store_code}</span>
                            <span className="text-muted-foreground">City:</span>
                            <span>{store.city}</span>
                            <span className="text-muted-foreground">Priority:</span>
                            <span>{store.priority || 'N/A'}</span>
                            <span className="text-muted-foreground">POC:</span>
                            <span>{store.poc || 'N/A'}</span>
                            <span className="text-muted-foreground">POC Number:</span>
                            <span>{store.poc_no || 'N/A'}</span>
                            <span className="text-muted-foreground">Site Readiness:</span>
                            <span>{store.site_readiness || 'N/A'}</span>
                            <span className="text-muted-foreground">Devices:</span>
                            <span>{store.deviceCount || 0}</span>
                          </div>
                          {store.address && (
                            <div className="pt-1 border-t">
                              <span className="text-muted-foreground">Address: </span>
                              <span className="text-xs">{store.address}</span>
                            </div>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                  </>
                  );
                })()}
              </TableBody>
            </Table>
            </TooltipProvider>
            
            {/* Bottom Pagination Controls */}
          {!loadingStores && storeList.length > 0 && (() => {
            const filteredStores = storeList.filter((store) => {
              // Filter out cancelled stores and only show new site stores
              if (store.status === 'cancelled') return false;
              // Check for "New site" (case-insensitive and trim whitespace)
              const siteReadiness = (store.site_readiness || '').trim().toLowerCase();
              if (siteReadiness !== 'new site') return false;
              
              const matchesStoreCode = !filterStoreCode || 
                store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
              const matchesCity = !filterCity || 
                store.city.toLowerCase().includes(filterCity.toLowerCase());
              const matchesStoreName = !filterStoreName || 
                store.store.toLowerCase().includes(filterStoreName.toLowerCase());
              return matchesStoreCode && matchesCity && matchesStoreName;
            });
            
            const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filteredStores.length);
            
            return (
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {filteredStores.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredStores.length} stores
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-muted-foreground">Rows per page:</label>
                    <Select value={itemsPerPage.toString()} onValueChange={(val) => {
                      setItemsPerPage(parseInt(val));
                      setCurrentPage(1);
                    }}>
                      <SelectTrigger className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                        <SelectItem value="200">200</SelectItem>
                        <SelectItem value="500">500</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {totalPages > 1 && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <div className="flex items-center gap-2 px-3">
                      <span className="text-sm">Page {currentPage} of {totalPages}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            );
          })()}
            </>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="cancelled" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Cancelled Stores</CardTitle>
                  <CardDescription>View all cancelled stores with cancellation remarks</CardDescription>
                </div>
                {(filterStoreCode || filterCity || filterStoreName) && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setFilterStoreCode("");
                      setFilterCity("");
                      setFilterStoreName("");
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loadingStores ? (
                <div className="text-center py-8 text-muted-foreground">Loading stores...</div>
              ) : (() => {
                const cancelledStores = storeList.filter((store) => store.status === 'cancelled');
                
                if (cancelledStores.length === 0) {
                  return (
                    <div className="text-center py-8 text-muted-foreground">
                      No cancelled stores found.
                    </div>
                  );
                }

                const filteredStores = cancelledStores.filter((store) => {
                  const matchesStoreCode = !filterStoreCode || 
                    store.store_code.toLowerCase().includes(filterStoreCode.toLowerCase());
                  const matchesCity = !filterCity || 
                    store.city.toLowerCase().includes(filterCity.toLowerCase());
                  const matchesStoreName = !filterStoreName || 
                    store.store.toLowerCase().includes(filterStoreName.toLowerCase());
                  return matchesStoreCode && matchesCity && matchesStoreName;
                });

                const totalPages = Math.ceil(filteredStores.length / itemsPerPage);
                const startIndex = (currentPage - 1) * itemsPerPage;
                const endIndex = startIndex + itemsPerPage;
                const paginatedStores = filteredStores.slice(startIndex, endIndex);

                return (
                  <>
                    {/* Top Pagination Controls */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {startIndex + 1} to {Math.min(endIndex, filteredStores.length)} of {filteredStores.length} cancelled stores
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">Rows per page:</span>
                          <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                            setItemsPerPage(Number(value));
                            setCurrentPage(1);
                          }}>
                            <SelectTrigger className="w-20">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="50">50</SelectItem>
                              <SelectItem value="100">100</SelectItem>
                              <SelectItem value="200">200</SelectItem>
                              <SelectItem value="500">500</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {totalPages > 1 && (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                            >
                              Previous
                            </Button>
                            <div className="flex items-center gap-2 px-3">
                              <span className="text-sm">Page {currentPage} of {totalPages}</span>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                              disabled={currentPage >= totalPages}
                            >
                              Next
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cancelled Stores Table */}
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="py-3"><IcoBox bg="bg-purple-600"><Building2 className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-purple-400"><Hash className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-pink-500"><MapPin className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-blue-500"><User className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-green-500"><Phone className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-teal-500"><Navigation className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-cyan-500"><Globe className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-orange-500"><FileImage className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-red-500"><Ban className="h-4 w-4 text-white" /></IcoBox></TableHead>
                          <TableHead className="py-3"><IcoBox bg="bg-slate-500"><CalendarDays className="h-4 w-4 text-white" /></IcoBox></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedStores.map((store) => (
                          <TableRow key={store.id}>
                            <TableCell className="font-medium">{store.store}</TableCell>
                            <TableCell className="font-mono">{store.store_code}</TableCell>
                            <TableCell className="max-w-xs truncate">{store.address || '—'}</TableCell>
                            <TableCell>{store.poc || '—'}</TableCell>
                            <TableCell>{store.poc_no || '—'}</TableCell>
                            <TableCell className="font-mono text-xs">{(store as any).latitude || '—'}</TableCell>
                            <TableCell className="font-mono text-xs">{(store as any).longitude || '—'}</TableCell>
                            <TableCell>
                              <Badge variant={
                                store.priority === "High" ? "destructive" :
                                store.priority === "Medium" ? "default" : "secondary"
                              }>
                                {store.priority || "Medium"}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-md">
                              <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                                {store.cancel_remarks || "No remarks provided"}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">
                              {store.cancelled_at 
                                ? new Date(store.cancelled_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : '-'
                              }
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    {/* Bottom Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between mt-4">
                        <div className="text-sm text-muted-foreground">
                          Showing {startIndex + 1} to {Math.min(endIndex, filteredStores.length)} of {filteredStores.length} cancelled stores
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Rows per page:</span>
                            <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                              setItemsPerPage(Number(value));
                              setCurrentPage(1);
                            }}>
                              <SelectTrigger className="w-20">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                                <SelectItem value="200">200</SelectItem>
                                <SelectItem value="500">500</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                            >
                              Previous
                            </Button>
                            <div className="flex items-center gap-2 px-3">
                              <span className="text-sm">Page {currentPage} of {totalPages}</span>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                              disabled={currentPage >= totalPages}
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Full Store Information Dialog (triggered by row click) */}
      <Dialog open={storeInfoDialogOpen} onOpenChange={setStoreInfoDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedStoreForInfo && (
            <>
              <DialogHeader>
                <DialogTitle>Store Details - {selectedStoreForInfo.store}</DialogTitle>
                <DialogDescription>
                  Store Code: {selectedStoreForInfo.store_code} | City: {selectedStoreForInfo.city}
                </DialogDescription>
              </DialogHeader>

              {/* Store Information Section */}
              <div className="bg-slate-50 rounded-lg p-4 mb-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-semibold text-gray-700">Store Name:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.store}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Store Code:</span>
                  <p className="text-gray-600 font-mono">{selectedStoreForInfo.store_code}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">City:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.city}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Priority:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.priority || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <span className="font-semibold text-gray-700">Address:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.address || 'N/A'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">POC:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.poc || 'N/A'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">POC Number:</span>
                  <p className="text-gray-600">{selectedStoreForInfo.poc_no || 'N/A'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Site Readiness:</span>
                  <Badge className="mt-1">{selectedStoreForInfo.site_readiness || 'N/A'}</Badge>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Status:</span>
                  <Badge variant="secondary" className="mt-1">{selectedStoreForInfo.status || 'Active'}</Badge>
                </div>
                {selectedStoreForInfo.cancelled_at && (
                  <div className="col-span-2">
                    <span className="font-semibold text-gray-700">Cancellation Remarks:</span>
                    <p className="text-gray-600">{selectedStoreForInfo.cancel_remarks || 'N/A'}</p>
                  </div>
                )}
              </div>

              <Tabs defaultValue="info" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="info">Info</TabsTrigger>
                  <TabsTrigger value="devices">Devices ({deviceList.length})</TabsTrigger>
                  <TabsTrigger value="heatmaps">Heatmaps ({heatmapFiles.length})</TabsTrigger>
                  <TabsTrigger value="documents">Documents ({documentFiles.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="mt-4">
                  <div className="bg-blue-50 rounded-lg p-4 text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Created:</span>
                      <span>{new Date(selectedStoreForInfo.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Total Devices:</span>
                      <span>{selectedStoreForInfo.deviceCount || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Floor Plan:</span>
                      {loadingFloorPlan ? (
                        <span className="text-sm text-muted-foreground">Loading...</span>
                      ) : floorPlanUrls.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {floorPlanUrls.map((file) => (
                            <a
                              key={file.name}
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                            >
                              <Eye className="h-3 w-3" />
                              View Floor Plan
                            </a>
                          ))}
                        </div>
                      ) : (
                        <Badge variant="outline">No Floor Plan</Badge>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="devices" className="mt-4">
                  {loadingDevices ? (
                    <div className="text-center py-8">Loading devices...</div>
                  ) : deviceList.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No devices allocated to this store yet.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Make</TableHead>
                          <TableHead>Model</TableHead>
                          <TableHead>Serial Number</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {deviceList.map((device) => (
                          <TableRow key={device.id}>
                            <TableCell className="font-medium">{device.type}</TableCell>
                            <TableCell>{device.make}</TableCell>
                            <TableCell>{device.model || '-'}</TableCell>
                            <TableCell className="font-mono text-sm">{device.serial}</TableCell>
                            <TableCell>
                              <Badge variant={device.in_use ? "default" : "secondary"}>
                                {device.in_use ? "In Use" : "Free"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>

                <TabsContent value="heatmaps" className="mt-4">
                  {loadingHeatmaps ? (
                    <div className="text-center py-8">Loading heatmaps...</div>
                  ) : heatmapFiles.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No heatmaps available for this store.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {heatmapFiles.map((file) => {
                        const isPDF = file.name.toLowerCase().endsWith('.pdf');
                        const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
                        return (
                          <div key={file.name} className="border rounded-lg p-4">
                            {isPDF ? (
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline flex items-center gap-2"
                              >
                                📄 Open PDF: {file.name}
                              </a>
                            ) : isImage ? (
                              <div className="flex flex-col gap-2">
                                <span className="text-sm font-medium">{file.name}</span>
                                <img
                                  src={file.url}
                                  alt={file.name}
                                  className="max-w-full max-h-96 rounded border"
                                />
                              </div>
                            ) : (
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                📎 {file.name}
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="documents" className="mt-4">
                  {loadingDocuments ? (
                    <div className="text-center py-8">Loading documents...</div>
                  ) : documentFiles.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No documents attached to this store.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {documentFiles.map((file) => {
                        const isPDF = file.name.toLowerCase().endsWith('.pdf');
                        const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
                        return (
                          <div key={file.name} className="border rounded-lg p-3 flex items-center justify-between hover:bg-gray-50">
                            <div className="flex items-center gap-3 flex-1">
                              {isPDF && <span className="text-lg">📄</span>}
                              {isImage && <span className="text-lg">🖼️</span>}
                              {!isPDF && !isImage && <span className="text-lg">📎</span>}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{file.name}</p>
                                {file.created_at && (
                                  <p className="text-xs text-gray-500">
                                    {new Date(file.created_at).toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                              Open
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

function CitySuggestions({
  watch,
  setValue,
}: {
  watch: UseFormWatch<FormValues>;
  setValue: UseFormSetValue<FormValues>;
}) {
  const query = watch("city") || "";
  const [suggestions, setSuggestions] = React.useState<string[]>([]);

  React.useEffect(() => {
    async function updateSuggestions() {
      const q = (query || "").trim();
      if (q.length >= 2) {
        const qLower = q.toLowerCase();
        try {
          const res = await fetch(`${API}/stores/`, { headers: apiHeaders() });
          const data = res.ok ? await res.json() : [];
          const stores: any[] = Array.isArray(data) ? data : (data.results ?? []);
          const cities = Array.from(new Set(stores.map((s: any) => s.city).filter(Boolean))) as string[];
          const matched = cities.filter((c) => c.toLowerCase().includes(qLower));
          setSuggestions(Array.from(new Set(matched)).slice(0, 10));
        } catch {
          setSuggestions([]);
        }
      } else {
        setSuggestions([]);
      }
    }
    updateSuggestions();
  }, [query]);

  if (suggestions.length === 0) return null;

  return (
    <div className="absolute z-50 mt-1 w-full max-h-48 overflow-auto rounded-md border bg-background shadow">
      {suggestions.map((s) => (
        <button
          type="button"
          key={s}
          className="w-full px-3 py-2 text-left hover:bg-accent/30"
          onClick={() => {
            setValue("city", s, { shouldDirty: true, shouldValidate: true });
            setSuggestions([]);
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function StoreSuggestions({
  suggestions,
  onSelect,
}: {
  suggestions: StoreRow[];
  onSelect: (store: StoreRow) => void;
}) {
  if (suggestions.length === 0) return null;

  return (
    <div className="absolute z-50 mt-1 w-full max-h-48 overflow-auto rounded-md border bg-background shadow">
      {suggestions.map((store) => (
        <button
          type="button"
          key={store.store_code}
          className="w-full px-3 py-2 text-left hover:bg-accent/30"
          onClick={() => onSelect(store)}
        >
          <div className="font-medium">{store.store}</div>
          <div className="text-sm text-muted-foreground">{store.store_code}</div>
        </button>
      ))}
    </div>
  );
}

export default AddStore;
