import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Building2, Settings, Eye, EyeOff, GripVertical, Trash2, Upload, Download } from "lucide-react";
import * as XLSX from "xlsx";

interface Store {
  id: string;
  store_name: string;
  store_code: string;
  status: "active" | "cancel";
  passive_pas: number;
  additional_pas: number[];  // Array of additional PA values
  custom_columns_data?: Record<string, string>; // Custom columns - text-based like Excel
}

type ColumnKey = "store_name" | "store_code";

interface ColumnState {
  visible: boolean;
  order: number;
}

interface CustomColumn {
  id: string;
  name: string;
  visible: boolean;
  order: number;
  dataTypes: ("text" | "number" | "attachment")[];
  linkedColumn?: string;
}

const defaultColumns: Record<ColumnKey, ColumnState> = {
  store_name: { visible: true, order: 0 },
  store_code: { visible: true, order: 1 },
};

const columnLabels: Record<ColumnKey, string> = {
  store_name: "Store Name",
  store_code: "Store Code",
};

const MOCK_STORES: Store[] = [
  { id: "1", store_name: "Bangalore Store", store_code: "BAL-001", status: "active", passive_pas: 8, additional_pas: [4] },
  { id: "2", store_name: "Mumbai Store", store_code: "MUM-002", status: "active", passive_pas: 12, additional_pas: [5, 2] },
  { id: "3", store_name: "Delhi Store", store_code: "DEL-003", status: "cancel", passive_pas: 10, additional_pas: [3] },
  { id: "4", store_name: "Chennai Store", store_code: "CHN-004", status: "active", passive_pas: 6, additional_pas: [2, 1] },
];

export default function SalesManagement() {
  const [stores, setStores] = useState<Store[]>(MOCK_STORES);
  const [filteredStores, setFilteredStores] = useState<Store[]>(MOCK_STORES);
  const [loading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [createColumnOpen, setCreateColumnOpen] = useState(false);
  const [additionalPaColumnCount, setAdditionalPaColumnCount] = useState(1);

  const [storeName, setStoreName] = useState("");
  const [storeCode, setStoreCode] = useState("");
  const [storeStatus, setStoreStatus] = useState<"active" | "cancel">("active");
  const [additionalPas, setAdditionalPas] = useState<number[]>([0]);

  const [columnConfig, setColumnConfig] = useState<Record<ColumnKey, ColumnState>>(defaultColumns);
  const [draggedColumn, setDraggedColumn] = useState<ColumnKey | null>(null);
  
  const [customColumns, setCustomColumns] = useState<CustomColumn[]>([]);
  const [newColumnName, setNewColumnName] = useState("");
  const [selectedDataTypes, setSelectedDataTypes] = useState<("text" | "number" | "attachment")[]>(["text"]);
  const [linkedColumnName, setLinkedColumnName] = useState<string>("");
  
  // Inline editing state for Excel-like editing
  const [editingCell, setEditingCell] = useState<{ storeId: string; columnId: string } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) navigate("/login");
  }, [navigate]);

  // Load custom columns from localStorage on mount
  useEffect(() => {
    const savedColumns = localStorage.getItem("salesManagementCustomColumns");
    if (savedColumns) {
      try {
        const parsed = JSON.parse(savedColumns);
        setCustomColumns(parsed);
      } catch (e) {
        // Silently fail if parse error
      }
    }
  }, []);

  // Save custom columns to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("salesManagementCustomColumns", JSON.stringify(customColumns));
  }, [customColumns]);

  useEffect(() => {
    let result = stores;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.store_name.toLowerCase().includes(q) ||
        s.store_code.toLowerCase().includes(q)
      );
    }
    setFilteredStores(result);
  }, [stores, searchQuery]);

  function resetForm() {
    setStoreName("");
    setStoreCode("");
    setStoreStatus("active");
    setAdditionalPas([0]);
    setAdditionalPaColumnCount(1);
  }

  // Excel-like inline cell editing
  function startEditingCell(storeId: string, columnId: string, currentValue: string) {
    setEditingCell({ storeId, columnId });
    setEditValue(currentValue);
  }

  function saveCellValue(storeId: string, columnId: string) {
    setStores(prev => prev.map(store => {
      if (store.id === storeId) {
        return {
          ...store,
          custom_columns_data: {
            ...store.custom_columns_data,
            [columnId]: editValue,
          },
        };
      }
      return store;
    }));
    setEditingCell(null);
    setEditValue("");
  }

  function cancelEditing() {
    setEditingCell(null);
    setEditValue("");
  }

  function toggleColumnVisibility(column: ColumnKey) {
    setColumnConfig(prev => ({
      ...prev,
      [column]: { ...prev[column], visible: !prev[column].visible },
    }));
  }

  function reorderColumns(draggedCol: ColumnKey, targetCol: ColumnKey) {
    setColumnConfig(prev => {
      const newConfig = { ...prev };
      const draggedOrder = newConfig[draggedCol].order;
      const targetOrder = newConfig[targetCol].order;
      newConfig[draggedCol].order = targetOrder;
      newConfig[targetCol].order = draggedOrder;
      return newConfig;
    });
  }

  function handleAddStore(e: React.FormEvent) {
    e.preventDefault();
    if (!storeName.trim() || !storeCode.trim()) {
      toast({ title: "Error", description: "Store Name and Store Code are required", variant: "destructive" });
      return;
    }
    const newStore: Store = {
      id: String(Date.now()),
      store_name: storeName,
      store_code: storeCode,
      status: storeStatus,
      passive_pas: 0,
      additional_pas: additionalPas.filter(pa => pa > 0 || additionalPas.indexOf(pa) === 0),
      custom_columns_data: {},
    };
    // Initialize custom columns with empty strings (text-based, not numeric)
    customColumns.forEach(col => {
      newStore.custom_columns_data![col.id] = "";
    });
    setStores(prev => [newStore, ...prev]);
    toast({ title: "Success", description: "Store added successfully" });
    setAddDialogOpen(false);
    resetForm();
  }

  function handleCreateCustomColumn() {
    // Determine column name to use
    const finalColumnName = linkedColumnName === "create-new" ? newColumnName : linkedColumnName;
    
    if (!finalColumnName.trim()) {
      toast({ title: "Error", description: "Column name is required", variant: "destructive" });
      return;
    }
    if (selectedDataTypes.length === 0) {
      toast({ title: "Error", description: "Please select at least one data type", variant: "destructive" });
      return;
    }
    
    const newColumn: CustomColumn = {
      id: String(Date.now()),
      name: finalColumnName,
      visible: true,
      order: customColumns.length,
      dataTypes: selectedDataTypes,
      linkedColumn: linkedColumnName !== "create-new" ? linkedColumnName : undefined,
    };
    setCustomColumns(prev => [...prev, newColumn]);
    // Add this column to all existing stores with empty string (not numeric default)
    setStores(prev => prev.map(store => ({
      ...store,
      custom_columns_data: {
        ...store.custom_columns_data,
        [newColumn.id]: "",
      },
    })));
    setNewColumnName("");
    setSelectedDataTypes(["text"]);
    setLinkedColumnName("");
    setCreateColumnOpen(false);
    toast({ title: "Success", description: `Column "${finalColumnName}" created with data types: ${selectedDataTypes.join(", ")}` });
  }

  function handleDeleteCustomColumn(columnId: string) {
    setCustomColumns(prev => prev.filter(col => col.id !== columnId));
    setStores(prev => prev.map(store => {
      const newData = { ...store.custom_columns_data };
      delete newData[columnId];
      return { ...store, custom_columns_data: newData };
    }));
    toast({ title: "Success", description: "Column deleted successfully" });
  }

  function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const csv = event.target?.result as string;
        const lines = csv.split("\n").filter(line => line.trim());
        
        if (lines.length < 2) {
          toast({ title: "Error", description: "CSV must have at least a header and one data row", variant: "destructive" });
          return;
        }

        // Parse header
        const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
        const storeNameIndex = headers.indexOf("store_name");
        const storeCodeIndex = headers.indexOf("store_code");
        const statusIndex = headers.indexOf("status");

        if (storeNameIndex === -1 || storeCodeIndex === -1) {
          toast({ title: "Error", description: "CSV must have 'store_name' and 'store_code' columns", variant: "destructive" });
          return;
        }

        // Identify custom column indices (exclude store_name, store_code, and status)
        const customColumnHeaders = headers.filter((h, i) => i !== storeNameIndex && i !== storeCodeIndex && i !== statusIndex);

        // Create custom columns if they don't exist
        const newColumnsMap: Record<string, string> = {}; // header name -> column id
        const existingColumns = new Map(customColumns.map(c => [c.name.toLowerCase(), c.id]));

        for (const header of customColumnHeaders) {
          let columnId: string;
          if (existingColumns.has(header)) {
            columnId = existingColumns.get(header)!;
          } else {
            columnId = String(Date.now()) + Math.random();
            const newColumn: CustomColumn = {
              id: columnId,
              name: header.charAt(0).toUpperCase() + header.slice(1),
              visible: true,
              order: customColumns.length,
              dataTypes: ["text", "number", "attachment"],
            };
            setCustomColumns(prev => [...prev, newColumn]);
          }
          newColumnsMap[header] = columnId;
        }

        // Parse data rows
        const newStores: Store[] = [];
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(",").map(v => v.trim());
          if (values.length < 2) continue;

          const customData: Record<string, string> = {};
          for (const [header, columnId] of Object.entries(newColumnsMap)) {
            const headerIndex = headers.indexOf(header);
            customData[columnId] = headerIndex !== -1 ? values[headerIndex] || "" : "";
          }

          let storeStatus: "active" | "cancel" = "active";
          if (statusIndex !== -1 && values[statusIndex]) {
            const statusVal = values[statusIndex].toLowerCase().trim();
            if (statusVal === "active" || statusVal === "cancel") {
              storeStatus = statusVal;
            }
          }

          const newStore: Store = {
            id: String(Date.now()) + Math.random(),
            store_name: values[storeNameIndex] || "",
            store_code: values[storeCodeIndex] || "",
            status: storeStatus,
            passive_pas: 0,
            additional_pas: [],
            custom_columns_data: customData,
          };
          newStores.push(newStore);
        }

        setStores(prev => [...prev, ...newStores]);
        setBulkUploadOpen(false);
        toast({ title: "Success", description: `Added ${newStores.length} stores from CSV` });
      } catch (error) {
        toast({ title: "Error", description: "Failed to parse CSV file", variant: "destructive" });
      }
    };
    reader.readAsText(file);
  }

  function handleDownload() {
    // Build headers: store_name, store_code, status, then custom columns
    const headers = ["Store Name", "Store Code", "Status", ...customColumns.map(col => col.name)];
    
    // Build data rows
    const data = stores.map(store => {
      const row = [store.store_name, store.store_code, store.status];
      // Add custom column values in order
      for (const col of customColumns) {
        row.push(store.custom_columns_data?.[col.id] || "");
      }
      return row;
    });

    // Combine headers and data
    const worksheetData = [headers, ...data];

    // Create workbook and worksheet
    const ws = XLSX.utils.aoa_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Management");

    // Apply styling to headers
    const headerStyle = {
      fill: { fgColor: { rgb: "4F46E5" } }, // indigo background
      font: { bold: true, color: { rgb: "FFFFFF" } }, // white bold text
      alignment: { horizontal: "center", vertical: "center" },
      border: {
        top: { style: "thin", color: { rgb: "000000" } },
        bottom: { style: "thin", color: { rgb: "000000" } },
        left: { style: "thin", color: { rgb: "000000" } },
        right: { style: "thin", color: { rgb: "000000" } },
      },
    };

    // Apply borders to all cells
    const cellStyle = {
      border: {
        top: { style: "thin", color: { rgb: "E5E7EB" } },
        bottom: { style: "thin", color: { rgb: "E5E7EB" } },
        left: { style: "thin", color: { rgb: "E5E7EB" } },
        right: { style: "thin", color: { rgb: "E5E7EB" } },
      },
      alignment: { horizontal: "left", vertical: "center" },
    };

    // Apply styles to worksheet
    if (!ws["!cols"]) ws["!cols"] = [];
    ws["!cols"] = headers.map(() => ({ wch: 20 })); // Set column width

    // Style header row
    for (let i = 0; i < headers.length; i++) {
      const cellRef = XLSX.utils.encode_cell({ r: 0, c: i });
      if (!ws[cellRef]) continue;
      ws[cellRef].s = headerStyle;
    }

    // Style data rows
    for (let row = 1; row < worksheetData.length; row++) {
      for (let col = 0; col < headers.length; col++) {
        const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
        if (ws[cellRef]) {
          ws[cellRef].s = cellStyle;
        }
      }
    }

    // Generate filename with date
    const today = new Date().toISOString().split("T")[0];
    const filename = `sales_management_${today}.xlsx`;

    // Write file
    XLSX.writeFile(wb, filename);

    toast({ title: "Success", description: `Downloaded Excel file with ${stores.length} stores` });
  }

  const totalStores = stores.length;
  const totalCustomColumns = customColumns.length;
  const totalActive = stores.filter(s => s.status === "active").length;
  const totalCancel = stores.filter(s => s.status === "cancel").length;
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-2">Sales Management</h1>
              <p className="text-slate-600">Manage stores and additional positions</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleDownload}
                variant="outline"
                className="h-9 w-9 p-0 flex items-center justify-center"
                title="Download stores"
              >
                <Download size={18} />
              </Button>
              <Button
                onClick={() => { setBulkUploadOpen(true); }}
                variant="outline"
                className="h-9 w-9 p-0 flex items-center justify-center"
                title="Bulk upload stores"
              >
                <Upload size={18} />
              </Button>
              <Button
                onClick={() => { resetForm(); setAddDialogOpen(true); }}
                className="bg-blue-600 hover:bg-blue-700 text-white h-9 w-9 p-0 flex items-center justify-center"
                title="Add new store"
              >
                <Plus size={18} />
              </Button>
            </div>
          </div>

          {/* Stats Cards - Multiple Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Total Stores</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{totalStores}</p>
                  </div>
                  <Building2 className="text-blue-500" size={20} />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Active Stores</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">{totalActive}</p>
                  </div>
                  <Building2 className="text-green-500" size={20} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Cancel Stores</p>
                    <p className="text-2xl font-bold text-red-600 mt-1">{totalCancel}</p>
                  </div>
                  <Building2 className="text-red-500" size={20} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search & Table */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex gap-4 items-center flex-wrap justify-between">
              <div className="flex-1 relative min-w-[200px]">
                <Search className="absolute left-3 top-3 text-slate-400" size={20} />
                <Input
                  placeholder="Search by store name or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 border-slate-200"
                />
              </div>
              <Button
                onClick={() => { setCreateColumnOpen(true); }}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Plus size={18} />
                Add Column
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <p className="text-slate-500">Loading stores...</p>
              </div>
            ) : filteredStores.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                <Building2 className="mx-auto mb-4 text-slate-400" size={48} />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">No stores found</h3>
                <p className="text-slate-600 mb-4">
                  {searchQuery
                    ? "Try adjusting your search"
                    : "No stores yet. Create one to get started!"}
                </p>
                {!searchQuery && (
                  <Button onClick={() => { resetForm(); setAddDialogOpen(true); }} className="bg-blue-600 hover:bg-blue-700">
                    <Plus size={18} className="mr-2" />
                    Add First Store
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      {/* Render visible columns based on columnConfig */}
                      {(Object.entries(columnConfig) as [ColumnKey, ColumnState][])
                        .filter(([_, config]) => config.visible)
                        .sort(([_, a], [__, b]) => a.order - b.order)
                        .map(([columnKey, _]) => (
                          <th
                            key={columnKey}
                            draggable
                            onDragStart={() => setDraggedColumn(columnKey)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (draggedColumn && draggedColumn !== columnKey) {
                                reorderColumns(draggedColumn, columnKey);
                              }
                              setDraggedColumn(null);
                            }}
                            className="text-left py-3 px-4 font-semibold text-slate-700 cursor-move hover:bg-slate-100 transition"
                          >
                            <div className="flex items-center gap-2">
                              <GripVertical size={16} className="text-slate-400" />
                              <span>{columnLabels[columnKey]}</span>
                            </div>
                          </th>
                        ))}
                      
                      {/* Status column header */}
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Status</th>
                      
                      {/* Render custom column headers */}
                      {customColumns
                        .filter(col => col.visible)
                        .sort((a, b) => a.order - b.order)
                        .map((col) => (
                          <th
                            key={`custom-${col.id}`}
                            draggable
                            className="text-left py-3 px-4 font-semibold text-slate-700 cursor-move hover:bg-slate-100 transition"
                          >
                            <div className="flex items-center gap-2 justify-between">
                              <div className="flex items-center gap-2 flex-1">
                                <GripVertical size={16} className="text-slate-400" />
                                <span>{col.name}</span>
                              </div>
                              <button
                                onClick={() => handleDeleteCustomColumn(col.id)}
                                className="text-red-600 hover:bg-red-50 rounded px-2 py-1 transition"
                                title="Delete column"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStores.map((store) => (
                      <tr key={store.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                        {/* Render visible columns data */}
                        {(Object.entries(columnConfig) as [ColumnKey, ColumnState][])
                          .filter(([_, config]) => config.visible)
                          .sort(([_, a], [__, b]) => a.order - b.order)
                          .map(([columnKey, _]) => (
                            <td key={`${store.id}-${columnKey}`} className="py-3 px-4 text-slate-700">
                              {columnKey === "store_name" && <span className="font-medium text-slate-900">{store.store_name}</span>}
                              {columnKey === "store_code" && <span className="font-mono text-slate-700">{store.store_code}</span>}
                            </td>
                          ))}
                        
                        {/* Status column data - clean dropdown with color badge */}
                        <td className="py-3 px-4 text-slate-700">
                          <Select 
                            value={store.status} 
                            onValueChange={(newStatus) => {
                              setStores(prev => prev.map(s => 
                                s.id === store.id ? { ...s, status: newStatus as "active" | "cancel" } : s
                              ));
                            }}
                          >
                            <SelectTrigger className="w-auto border-0 bg-transparent p-0 h-auto shadow-none focus:ring-0 [&>svg]:hidden">
                              <div className={`px-3 py-1 rounded-full text-sm font-semibold cursor-pointer ${
                                store.status === "active"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}>
                                {store.status === "active" ? "Active" : "Cancel"}
                              </div>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="cancel">Cancel</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        
                        {/* Render custom column data - Excel-like inline editing */}
                        {customColumns
                          .filter(col => col.visible)
                          .sort((a, b) => a.order - b.order)
                          .map((col) => {
                            const isEditing = editingCell?.storeId === store.id && editingCell?.columnId === col.id;
                            const cellValue = store.custom_columns_data?.[col.id] || "";
                            const isNumberOnly = col.dataTypes.length === 1 && col.dataTypes[0] === "number";
                            const hasAttachment = col.dataTypes.includes("attachment");
                            const isAttachmentValue = cellValue.startsWith("__file__:");
                            const attachmentName = isAttachmentValue ? cellValue.replace("__file__:", "") : "";

                            return (
                              <td key={`${store.id}-custom-${col.id}`} className="py-3 px-4 text-slate-700">
                                {isEditing ? (
                                  <div className="space-y-1">
                                    {hasAttachment ? (
                                      <div className="flex flex-col gap-1">
                                        {!isNumberOnly && (
                                          <Input
                                            value={isAttachmentValue ? "" : editValue}
                                            onChange={(e) => setEditValue(e.target.value)}
                                            onBlur={() => saveCellValue(store.id, col.id)}
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter") saveCellValue(store.id, col.id);
                                              if (e.key === "Escape") cancelEditing();
                                            }}
                                            className="h-8 px-2 text-sm border-blue-500"
                                            placeholder="Type value or upload file..."
                                          />
                                        )}
                                        <label className="flex items-center gap-2 text-xs text-blue-600 cursor-pointer hover:text-blue-800">
                                          <Upload className="h-3 w-3" />
                                          <span>Upload File</span>
                                          <input
                                            type="file"
                                            className="hidden"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                setStores(prev => prev.map(s => {
                                                  if (s.id !== store.id) return s;
                                                  return {
                                                    ...s,
                                                    custom_columns_data: {
                                                      ...s.custom_columns_data,
                                                      [col.id]: `__file__:${file.name}`,
                                                    },
                                                  };
                                                }));
                                                setEditingCell(null);
                                              }
                                            }}
                                          />
                                        </label>
                                      </div>
                                    ) : (
                                      <Input
                                        ref={(node) => { if (node) node.focus(); }}
                                        value={editValue}
                                        onChange={(e) => {
                                          let value = e.target.value;
                                          if (isNumberOnly && value && !/^[0-9.,\-]*$/.test(value)) return;
                                          setEditValue(value);
                                        }}
                                        onBlur={() => saveCellValue(store.id, col.id)}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") saveCellValue(store.id, col.id);
                                          if (e.key === "Escape") cancelEditing();
                                        }}
                                        className="h-8 px-2 text-sm border-blue-500"
                                        placeholder={isNumberOnly ? "Enter number..." : "Type value..."}
                                        type={isNumberOnly ? "number" : "text"}
                                      />
                                    )}
                                    <p className="text-xs text-slate-400">Allowed: {col.dataTypes.join(", ")}</p>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => startEditingCell(store.id, col.id, cellValue)}
                                    className="p-1 rounded cursor-pointer hover:bg-slate-100 transition min-h-8 text-left text-sm flex items-center gap-1"
                                  >
                                    {isAttachmentValue ? (
                                      <span className="flex items-center gap-1 text-blue-600 font-medium">
                                        <Upload className="h-3 w-3" />
                                        {attachmentName}
                                      </span>
                                    ) : cellValue ? (
                                      <span className="font-mono">{cellValue}</span>
                                    ) : (
                                      <span className="text-slate-300 italic">—</span>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Store Dialog */}
      <Dialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          if (!open) { setAddDialogOpen(false); resetForm(); }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Store</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddStore} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Store Name *</label>
              <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="e.g. Bangalore Store" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Store Code *</label>
              <Input value={storeCode} onChange={(e) => setStoreCode(e.target.value)} placeholder="e.g. BAL-001" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status *</label>
              <Select value={storeStatus} onValueChange={(value) => setStoreStatus(value as "active" | "cancel")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="cancel">Cancel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => { setAddDialogOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Create Store
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Custom Column Dialog */}
      <Dialog open={createColumnOpen} onOpenChange={setCreateColumnOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Column with Data Type Configuration</DialogTitle>
          </DialogHeader>

          <form 
            onSubmit={(e) => { 
              e.preventDefault(); 
              handleCreateCustomColumn(); 
            }} 
            className="space-y-6"
          >
            {/* Column Name Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Column Name *</label>
              <p className="text-xs text-slate-500 mb-2">Select from existing columns or enter a custom name:</p>
              <Select value={linkedColumnName} onValueChange={setLinkedColumnName}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select existing column or type custom name" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="create-new">--- Create New Column ---</SelectItem>
                  {customColumns.map(col => (
                    <SelectItem key={col.id} value={col.name}>{col.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {linkedColumnName === "create-new" && (
                <div className="mt-3">
                  <Input 
                    value={newColumnName} 
                    onChange={(e) => setNewColumnName(e.target.value)} 
                    placeholder="e.g. Inventory, Sales, Targets" 
                    required 
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-1">Custom column name</p>
                </div>
              )}
            </div>

            {/* Data Type Selection - Multi-Select */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Data Types * (Select one or more)</label>
              <div className="space-y-2 p-3 border border-slate-200 rounded-lg bg-slate-50">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDataTypes.includes("text")}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedDataTypes(prev => [...prev, "text"]);
                      } else {
                        setSelectedDataTypes(prev => prev.filter(t => t !== "text"));
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-700">Text</span>
                  <span className="text-xs text-slate-500">String values, labels, names</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDataTypes.includes("number")}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedDataTypes(prev => [...prev, "number"]);
                      } else {
                        setSelectedDataTypes(prev => prev.filter(t => t !== "number"));
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-700">Number</span>
                  <span className="text-xs text-slate-500">Integers, decimals, quantities</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDataTypes.includes("attachment")}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedDataTypes(prev => [...prev, "attachment"]);
                      } else {
                        setSelectedDataTypes(prev => prev.filter(t => t !== "attachment"));
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-700">Attachment</span>
                  <span className="text-xs text-slate-500">Files, images, documents</span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-2">Selected: {selectedDataTypes.length > 0 ? selectedDataTypes.join(", ") : "None"}</p>
            </div>

            {/* Configuration Summary */}
            {selectedDataTypes.length > 0 && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm font-medium text-blue-900 mb-2">Configuration Summary:</p>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>• Column Name: <span className="font-semibold">{linkedColumnName || newColumnName || "(not specified)"}</span></li>
                  <li>• Allowed Data Types: <span className="font-semibold">{selectedDataTypes.join(", ")}</span></li>
                  {selectedDataTypes.includes("number") && <li>• Number values will validate as integers or decimals</li>}
                  {selectedDataTypes.includes("attachment") && <li>• Attachment fields will support file uploads</li>}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { 
                setCreateColumnOpen(false); 
                setNewColumnName(""); 
                setSelectedDataTypes(["text"]);
                setLinkedColumnName("");
              }}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Create Column
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Dialog */}
      <Dialog open={bulkUploadOpen} onOpenChange={setBulkUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Upload Stores</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Upload a CSV file with columns: store_name, store_code, and any custom column names.
            </p>

            <input
              type="file"
              accept=".csv"
              onChange={handleBulkUpload}
              className="block w-full text-sm text-slate-500
                file:mr-4 file:py-2 file:px-4
                file:rounded file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100"
            />

            <p className="text-xs text-slate-500">
              Note: CSV must have store_name and store_code columns. Additional columns will be created automatically.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setBulkUploadOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
