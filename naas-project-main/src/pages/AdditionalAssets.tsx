import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const API = `${API_BASE}/api`;

function apiHeaders(json = false): Record<string, string> {
  const token = localStorage.getItem("auth_token");
  const h: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (json) h["Content-Type"] = "application/json";
  return h;
}

interface AdditionalAsset {
  id: number;
  store_code: string;
  store_name?: string;
  device_type: "AP" | "Switch" | "Firewall" | "Cables";
  quantity: number;
  date: string;
  note: string;
  bill_file_name?: string;
  bill_file_url?: string;
}

interface Store {
  id: string;
  store_code: string;
  store: string;
  city: string;
}

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

export default function AdditionalAssets() {
  const { toast } = useToast();

  // State for stores and filtering
  const [stores, setStores] = useState<Store[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  // State for assets
  const [assets, setAssets] = useState<AdditionalAsset[]>([]);
  const [loading, setLoading] = useState(false);

  // State for editing
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");

  // State for note dialog
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteValue, setNoteValue] = useState("");
  const [noteAssetId, setNoteAssetId] = useState<number | null>(null);

  // State for new asset form
  const [newAsset, setNewAsset] = useState({
    store_code: "",
    device_type: "AP" as const,
    quantity: "",
    date: "",
    note: ""
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [deviceFilter, setDeviceFilter] = useState("all");

  useEffect(() => {
    loadStores();
  }, []);

  const loadStores = async () => {
    try {
      const res = await fetch(`${API}/stores/`, { headers: apiHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStores(data || []);
      setFilteredStores(data || []);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to load stores",
        variant: "destructive"
      });
    }
  };

  const handleStoreSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = stores.filter(s =>
      s.store.toLowerCase().includes(query.toLowerCase()) ||
      s.store_code.toLowerCase().includes(query.toLowerCase()) ||
      s.city.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredStores(filtered);
  };

  const selectStore = (store: Store) => {
    setSelectedStore(store);
    setSearchQuery("");
    setFilteredStores([]);
    loadAssets(store.store_code);
  };

  const loadAssets = async (storeCode: string) => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/additional-assets/?store_code=${storeCode}`, { headers: apiHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAssets(data || []);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to load assets",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAsset = async () => {
    if (!selectedStore || !newAsset.store_code || !newAsset.device_type || !newAsset.quantity || !newAsset.date) {
      toast({
        title: "Error",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const res = await fetch(`${API}/additional-assets/`, {
        method: "POST",
        headers: apiHeaders(true),
        body: JSON.stringify({
          store_code: newAsset.store_code,
          device_type: newAsset.device_type,
          quantity: parseInt(newAsset.quantity),
          date: newAsset.date,
          note: newAsset.note
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadAssets(selectedStore.store_code);
      setNewAsset({ store_code: "", device_type: "AP", quantity: "", date: "", note: "" });
      setShowAddForm(false);
      toast({ title: "Success", description: "Asset added successfully" });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to add asset",
        variant: "destructive"
      });
    }
  };

  const handleCellChange = async (assetId: number, field: string, value: string) => {
    try {
      const asset = assets.find(a => a.id === assetId);
      if (!asset) return;

      const updateData: any = { ...asset };
      if (field === "quantity") updateData.quantity = parseInt(value);
      else if (field === "date") updateData.date = value;
      else updateData[field] = value;

      const res = await fetch(`${API}/additional-assets/${assetId}/`, {
        method: "PATCH",
        headers: apiHeaders(true),
        body: JSON.stringify(updateData)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      
      await loadAssets(selectedStore!.store_code);
      setEditingId(null);
      setEditingField(null);
      toast({ title: "Success", description: "Asset updated" });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to update asset",
        variant: "destructive"
      });
    }
  };

  const openNoteDialog = (asset: AdditionalAsset) => {
    setNoteAssetId(asset.id);
    setNoteValue(asset.note || "");
    setNoteDialogOpen(true);
  };

  const saveNote = async () => {
    if (!noteAssetId || !selectedStore) return;
    await handleCellChange(noteAssetId, "note", noteValue);
    setNoteDialogOpen(false);
  };

  const handleUploadBill = async (assetId: number, file: File) => {
    try {
      const formData = new FormData();
      formData.append("bill_file", file);

      const res = await fetch(`${API}/additional-assets/${assetId}/upload-bill/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("auth_token")}` },
        body: formData
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadAssets(selectedStore!.store_code);
      toast({ title: "Success", description: "Bill uploaded successfully" });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to upload bill",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="p-6 flex flex-col gap-4">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Additional Assets</h1>
          <p className="text-sm text-muted-foreground mt-1">Click any row to edit inline. All fields editable in place.</p>
        </div>
        <Button
          onClick={() => { setShowAddForm(true); setNewAsset({ store_code: selectedStore?.store_code || "", device_type: "AP", quantity: "1", date: new Date().toISOString().split("T")[0], note: "" }); }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" /> Add Entry
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-6 items-end">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Filter by Store</span>
          <div className="relative">
            <Input
              placeholder="Store code or name…"
              value={searchQuery}
              onChange={(e) => handleStoreSearch(e.target.value)}
              className="w-64 pl-3"
            />
            {searchQuery && filteredStores.length > 0 && (
              <div className="absolute z-20 mt-1 w-full border rounded-md bg-white shadow-md max-h-48 overflow-y-auto">
                {filteredStores.map(store => (
                  <button
                    key={store.id}
                    onClick={() => selectStore(store)}
                    className="w-full text-left px-3 py-2 hover:bg-muted text-sm border-b last:border-0"
                  >
                    <span className="font-medium">{store.store}</span>
                    <span className="text-muted-foreground ml-2">{store.store_code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Filter by Device</span>
          <Select value={deviceFilter} onValueChange={setDeviceFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Devices</SelectItem>
              <SelectItem value="AP">AP</SelectItem>
              <SelectItem value="Switch">Switch</SelectItem>
              <SelectItem value="Firewall">Firewall</SelectItem>
              <SelectItem value="Cables">Cables</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {selectedStore && (
          <div className="ml-auto flex items-center gap-2 text-sm text-blue-700 bg-blue-50 border border-blue-200 px-3 py-2 rounded-md">
            <span className="font-medium">{selectedStore.store}</span>
            <span className="text-blue-400">·</span>
            <span className="font-mono">{selectedStore.store_code}</span>
            <button onClick={() => { setSelectedStore(null); setAssets([]); }} className="ml-1 text-blue-400 hover:text-blue-700" title="Clear">✕</button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
          <span className="font-semibold text-sm">
            Assets ({(deviceFilter === "all" ? assets : assets.filter(a => a.device_type === deviceFilter)).length})
          </span>
          {selectedStore && (
            <span className="text-xs text-muted-foreground">Click a row to edit. Save or press Enter to confirm changes.</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20 text-xs uppercase tracking-wide">
                <TableHead className="w-48">Store</TableHead>
                <TableHead className="w-28">Code</TableHead>
                <TableHead className="w-32">Device</TableHead>
                <TableHead className="w-16 text-center">Qty</TableHead>
                <TableHead className="w-32">Date</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="w-36">Certificate</TableHead>
                <TableHead className="w-36">Bill / Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Existing assets */}
              {!selectedStore ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                    Search for a store above to view its assets
                  </TableCell>
                </TableRow>
              ) : loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-sm">Loading…</TableCell>
                </TableRow>
              ) : (
                (deviceFilter === "all" ? assets : assets.filter(a => a.device_type === deviceFilter)).map(asset => (
                  <TableRow key={asset.id} className="hover:bg-muted/30 transition-colors">
                    {/* Store Name */}
                    <TableCell className="font-medium text-sm">{selectedStore.store}</TableCell>

                    {/* Store Code */}
                    <TableCell
                      className="font-mono text-sm cursor-pointer hover:bg-muted/50"
                      onClick={() => { setEditingId(asset.id); setEditingField("store_code"); setEditingValue(asset.store_code); }}
                    >
                      {editingId === asset.id && editingField === "store_code" ? (
                        <Input autoFocus value={editingValue} onChange={e => setEditingValue(e.target.value)}
                          onBlur={() => handleCellChange(asset.id, "store_code", editingValue)}
                          onKeyDown={e => { if (e.key === "Enter") handleCellChange(asset.id, "store_code", editingValue); if (e.key === "Escape") { setEditingId(null); setEditingField(null); } }}
                          className="h-7 w-24 text-xs" />
                      ) : asset.store_code}
                    </TableCell>

                    {/* Device Type */}
                    <TableCell
                      className="text-sm cursor-pointer hover:bg-muted/50"
                      onClick={() => { setEditingId(asset.id); setEditingField("device_type"); setEditingValue(asset.device_type); }}
                    >
                      {editingId === asset.id && editingField === "device_type" ? (
                        <Select value={editingValue} onValueChange={v => { setEditingValue(v); handleCellChange(asset.id, "device_type", v); }}>
                          <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AP">AP</SelectItem>
                            <SelectItem value="Switch">Switch</SelectItem>
                            <SelectItem value="Firewall">Firewall</SelectItem>
                            <SelectItem value="Cables">Cables</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : asset.device_type}
                    </TableCell>

                    {/* Quantity */}
                    <TableCell
                      className="text-center text-sm cursor-pointer hover:bg-muted/50"
                      onClick={() => { setEditingId(asset.id); setEditingField("quantity"); setEditingValue(asset.quantity.toString()); }}
                    >
                      {editingId === asset.id && editingField === "quantity" ? (
                        <Input type="number" autoFocus value={editingValue} onChange={e => setEditingValue(e.target.value)}
                          onBlur={() => handleCellChange(asset.id, "quantity", editingValue)}
                          onKeyDown={e => { if (e.key === "Enter") handleCellChange(asset.id, "quantity", editingValue); if (e.key === "Escape") { setEditingId(null); setEditingField(null); } }}
                          className="h-7 w-14 text-xs text-center" />
                      ) : asset.quantity}
                    </TableCell>

                    {/* Date */}
                    <TableCell
                      className="text-sm cursor-pointer hover:bg-muted/50 whitespace-nowrap"
                      onClick={() => { setEditingId(asset.id); setEditingField("date"); setEditingValue(asset.date); }}
                    >
                      {editingId === asset.id && editingField === "date" ? (
                        <Input type="date" autoFocus value={editingValue} onChange={e => setEditingValue(e.target.value)}
                          onBlur={() => handleCellChange(asset.id, "date", editingValue)}
                          onKeyDown={e => { if (e.key === "Enter") handleCellChange(asset.id, "date", editingValue); if (e.key === "Escape") { setEditingId(null); setEditingField(null); } }}
                          className="h-7 text-xs" />
                      ) : asset.date || "—"}
                    </TableCell>

                    {/* Note */}
                    <TableCell className="text-sm max-w-[200px]">
                      <button onClick={() => openNoteDialog(asset)}
                        className="text-left w-full truncate hover:text-blue-600 transition-colors"
                        title={asset.note || "Add note"}>
                        {asset.note
                          ? <span className="truncate">{asset.note}</span>
                          : <span className="text-muted-foreground italic text-xs">Add note</span>}
                      </button>
                    </TableCell>

                    {/* Certificate */}
                    <TableCell>
                      <input type="file" id={`cert-${asset.id}`} className="hidden"
                        onChange={e => { if (e.target.files?.[0]) handleUploadBill(asset.id, e.target.files[0]); }} />
                      <button onClick={() => document.getElementById(`cert-${asset.id}`)?.click()}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline whitespace-nowrap"
                        title="Upload Certificate">
                        <Plus className="h-3 w-3" />
                        {asset.bill_file_name ? asset.bill_file_name : "Upload Certificate"}
                      </button>
                    </TableCell>

                    {/* Bill */}
                    <TableCell>
                      <input type="file" id={`bill-${asset.id}`} className="hidden"
                        onChange={e => { if (e.target.files?.[0]) handleUploadBill(asset.id, e.target.files[0]); }} />
                      <button onClick={() => document.getElementById(`bill-${asset.id}`)?.click()}
                        className="text-xs text-blue-600 hover:underline whitespace-nowrap"
                        title="Upload Bill">
                        {asset.bill_file_name ? asset.bill_file_name : "Bill info…"}
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}

              {/* Inline Add Row */}
              {showAddForm && (
                <TableRow className="bg-blue-50/60 border-t-2 border-blue-200">
                  <TableCell>
                    <div className="relative">
                      <Input
                        placeholder="Search store…"
                        value={newAsset.store_code || searchQuery}
                        onChange={e => {
                          setNewAsset({ ...newAsset, store_code: e.target.value });
                          handleStoreSearch(e.target.value);
                        }}
                        className="h-7 text-xs w-40"
                      />
                      {searchQuery && filteredStores.length > 0 && (
                        <div className="absolute z-30 mt-1 w-48 border rounded-md bg-white shadow-md max-h-40 overflow-y-auto">
                          {filteredStores.map(store => (
                            <button key={store.id} onClick={() => {
                              setNewAsset({ ...newAsset, store_code: store.store_code });
                              setSelectedStore(store);
                              setSearchQuery("");
                              setFilteredStores([]);
                              loadAssets(store.store_code);
                            }}
                              className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs border-b last:border-0">
                              {store.store} · {store.store_code}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground font-mono">{newAsset.store_code || "auto"}</span>
                  </TableCell>
                  <TableCell>
                    <Select value={newAsset.device_type} onValueChange={v => setNewAsset({ ...newAsset, device_type: v as any })}>
                      <SelectTrigger className="h-7 w-28 text-xs"><SelectValue placeholder="Select…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AP">AP</SelectItem>
                        <SelectItem value="Switch">Switch</SelectItem>
                        <SelectItem value="Firewall">Firewall</SelectItem>
                        <SelectItem value="Cables">Cables</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input type="number" placeholder="1" value={newAsset.quantity} onChange={e => setNewAsset({ ...newAsset, quantity: e.target.value })}
                      className="h-7 w-14 text-xs text-center" />
                  </TableCell>
                  <TableCell>
                    <Input type="date" value={newAsset.date} onChange={e => setNewAsset({ ...newAsset, date: e.target.value })}
                      className="h-7 text-xs" />
                  </TableCell>
                  <TableCell>
                    <Input placeholder="Add note" value={newAsset.note} onChange={e => setNewAsset({ ...newAsset, note: e.target.value })}
                      className="h-7 text-xs" />
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">Upload Certificate</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button onClick={handleAddAsset} size="sm" className="h-6 text-xs px-2">Save</Button>
                      <Button onClick={() => setShowAddForm(false)} variant="ghost" size="sm" className="h-6 text-xs px-2">✕</Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>✏️ Edit Note</DialogTitle>
          </DialogHeader>
          <Textarea
            value={noteValue}
            onChange={e => setNoteValue(e.target.value)}
            placeholder="Enter note…"
            rows={4}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveNote}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
