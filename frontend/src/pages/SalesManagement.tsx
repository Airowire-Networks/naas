import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Download } from "lucide-react";
import * as XLSX from "xlsx";

interface Store {
  id: string;
  store_name: string;
  store_code: string;
  status: "active" | "cancel";
}

const MOCK_STORES: Store[] = [
  { id: "1", store_name: "Bangalore Store", store_code: "BAL-001", status: "active" },
  { id: "2", store_name: "Mumbai Store", store_code: "MUM-002", status: "active" },
];

export default function SalesManagement() {
  const [stores, setStores] = useState<Store[]>(MOCK_STORES);
  const [filteredStores, setFilteredStores] = useState<Store[]>(MOCK_STORES);
  const [searchQuery, setSearchQuery] = useState("");

  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [storeName, setStoreName] = useState("");
  const [storeCode, setStoreCode] = useState("");
  const [storeStatus, setStoreStatus] = useState<"active" | "cancel">("active");

  const navigate = useNavigate();

  // ✅ FIXED REDIRECT
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/auth");
    }
  }, [navigate]);

  useEffect(() => {
    let result = stores;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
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
  }

  function handleAddStore(e: React.FormEvent) {
    e.preventDefault();

    if (!storeName.trim() || !storeCode.trim()) {
      alert("Store Name and Store Code are required");
      return;
    }

    const newStore: Store = {
      id: String(Date.now()),
      store_name: storeName,
      store_code: storeCode,
      status: storeStatus,
    };

    setStores((prev) => [newStore, ...prev]);

    setAddDialogOpen(false);
    resetForm();
  }

  function handleDownload() {
    const headers = ["Store Name", "Store Code", "Status"];
    const data = stores.map((s) => [s.store_name, s.store_code, s.status]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");

    XLSX.writeFile(wb, "sales.xlsx");
  }

  return (
    <div className="p-8">
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Sales Management</h1>

        <div className="flex gap-2">
          <Button onClick={handleDownload}>
            <Download size={16} />
          </Button>

          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus size={16} />
          </Button>
        </div>
      </div>

      <Input
        placeholder="Search..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="mb-4"
      />

      <Card>
        <CardContent>
          <table className="w-full">
            <thead>
              <tr>
                <th>Store Name</th>
                <th>Store Code</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredStores.map((store) => (
                <tr key={store.id}>
                  <td>{store.store_name}</td>
                  <td>{store.store_code}</td>
                  <td>{store.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Add Store Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Store</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddStore} className="space-y-3">
            <Input
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Store Name"
            />

            <Input
              value={storeCode}
              onChange={(e) => setStoreCode(e.target.value)}
              placeholder="Store Code"
            />

            <Select
              value={storeStatus}
              onValueChange={(v) => setStoreStatus(v as any)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="cancel">Cancel</SelectItem>
              </SelectContent>
            </Select>

            <Button type="submit">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
