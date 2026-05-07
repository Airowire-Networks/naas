import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Plus, Trash2, TrendingUp } from "lucide-react";

// Mock data - no API calls
const mockSalesData = [
  {
    id: 1,
    store_name: "Bangalore Central",
    store_code: "BNG-001",
    total_sales: 450000,
    status: "completed",
    created_at: "2024-05-01",
  },
  {
    id: 2,
    store_name: "Mumbai West",
    store_code: "MUM-002",
    total_sales: 520000,
    status: "in_progress",
    created_at: "2024-05-02",
  },
  {
    id: 3,
    store_name: "Delhi North",
    store_code: "DEL-003",
    total_sales: 380000,
    status: "pending",
    created_at: "2024-05-03",
  },
];

interface SalesRecord {
  id: number;
  store_name: string;
  store_code: string;
  total_sales: number;
  status: string;
  created_at: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<SalesRecord[]>(mockSalesData);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newSale, setNewSale] = useState({
    store_name: "",
    store_code: "",
    total_sales: 0,
  });

  const filteredSales = sales.filter((sale) =>
    sale.store_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.store_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddSale = () => {
    if (newSale.store_name && newSale.store_code && newSale.total_sales > 0) {
      const sale: SalesRecord = {
        id: sales.length + 1,
        ...newSale,
        status: "pending",
        created_at: new Date().toISOString().split("T")[0],
      };
      setSales([...sales, sale]);
      setNewSale({ store_name: "", store_code: "", total_sales: 0 });
      setIsDialogOpen(false);
    }
  };

  const handleDeleteSale = (id: number) => {
    setSales(sales.filter((sale) => sale.id !== id));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const totalSales = sales.reduce((sum, sale) => sum + sale.total_sales, 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center gap-4 border-b p-4">
        <SidebarTrigger />
        <h1 className="text-2xl font-bold">Sales Management</h1>
      </div>

      <div className="space-y-6 p-6">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Sales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{(totalSales / 100000).toFixed(1)}L</div>
              <p className="text-xs text-muted-foreground">Across all stores</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Stores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sales.length}</div>
              <p className="text-xs text-muted-foreground">Registered locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Average Sales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{((totalSales / sales.length) / 100000).toFixed(1)}L</div>
              <p className="text-xs text-muted-foreground">Per store</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Add */}
        <div className="flex gap-4">
          <Input
            placeholder="Search by store name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Sale
          </Button>
        </div>

        {/* Sales Table */}
        <Card>
          <CardHeader>
            <CardTitle>Sales Records</CardTitle>
            <CardDescription>All registered sales across stores</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Store Name</TableHead>
                    <TableHead>Store Code</TableHead>
                    <TableHead className="text-right">Total Sales</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">{sale.store_name}</TableCell>
                      <TableCell>{sale.store_code}</TableCell>
                      <TableCell className="text-right">₹{(sale.total_sales / 100000).toFixed(1)}L</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(sale.status)}>
                          {sale.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{sale.created_at}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteSale(sale.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Sale Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Sale</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Store Name</label>
              <Input
                placeholder="e.g., Bangalore Central"
                value={newSale.store_name}
                onChange={(e) => setNewSale({ ...newSale, store_name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Store Code</label>
              <Input
                placeholder="e.g., BNG-001"
                value={newSale.store_code}
                onChange={(e) => setNewSale({ ...newSale, store_code: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Total Sales (₹)</label>
              <Input
                type="number"
                placeholder="e.g., 450000"
                value={newSale.total_sales}
                onChange={(e) => setNewSale({ ...newSale, total_sales: Number(e.target.value) })}
                className="mt-1"
              />
            </div>
            <Button onClick={handleAddSale} className="w-full">
              Add Sale
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
