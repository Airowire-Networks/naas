import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Calendar, IndianRupee, TrendingUp, Wifi, PlusCircle, Eye, CheckCircle, Building2, Hash, DollarSign, CreditCard, AlertCircle, Plus, CalendarDays } from "lucide-react";

// Per-AP monthly billing rate (â‚¹)
const PER_AP_MONTHLY_RATE = 500;
// Default billing start date applied automatically when an additional AP is added
const DEFAULT_ADDITIONAL_AP_BILLING_DATE = new Date().toISOString().split("T")[0];

interface SubscriptionRow {
  id: number;
  storeCode: string;
  storeName: string;
  plan: string;
  startDate: string;
  apCount: number;
  additionalAp: number;
  additionalApBillingStartDate: string | null;
  status: "Active" | "Pending" | "Inactive";
}

interface MaterialItem {
  description: string;
  qty: number;
  unitCost: number;
  total: number;
}

interface PassiveBillingEntry {
  storeCode: string;
  storeName: string;
  apCount: number;
  materialTotal: number;
  completedAt: string;
  materialItems: MaterialItem[];
}

const initialSubscriptions: SubscriptionRow[] = [
  { id: 1, storeCode: "NYC-01", storeName: "Downtown New York", plan: "Enterprise",  startDate: "2024-01-01", apCount: 12, additionalAp: 3,  additionalApBillingStartDate: "2024-03-01", status: "Active" },
  { id: 2, storeCode: "LA-02",  storeName: "Los Angeles West",  plan: "Professional", startDate: "2024-01-05", apCount: 8,  additionalAp: 0,  additionalApBillingStartDate: null,         status: "Active" },
  { id: 3, storeCode: "CHI-03", storeName: "Chicago Central",   plan: "Professional", startDate: "2024-01-10", apCount: 6,  additionalAp: 2,  additionalApBillingStartDate: "2024-04-01", status: "Pending" },
  { id: 4, storeCode: "SF-04",  storeName: "San Francisco Hub", plan: "Enterprise",   startDate: "2023-12-15", apCount: 15, additionalAp: 1,  additionalApBillingStartDate: "2024-02-15", status: "Active" },
  { id: 5, storeCode: "MIA-05", storeName: "Miami Beach Store", plan: "Standard",     startDate: "2024-01-08", apCount: 4,  additionalAp: 0,  additionalApBillingStartDate: null,         status: "Active" },
  { id: 6, storeCode: "BOS-06", storeName: "Boston Main St",    plan: "Professional", startDate: "2024-01-12", apCount: 9,  additionalAp: 0,  additionalApBillingStartDate: null,         status: "Active" },
  { id: 7, storeCode: "SEA-07", storeName: "Seattle Downtown",  plan: "Enterprise",   startDate: "2024-01-03", apCount: 11, additionalAp: 4,  additionalApBillingStartDate: "2024-05-01", status: "Active" },
  { id: 8, storeCode: "DEN-08", storeName: "Denver Eastside",   plan: "Standard",     startDate: "2024-01-15", apCount: 5,  additionalAp: 0,  additionalApBillingStartDate: null,         status: "Active" },
];

function calcMonthlyFee(apCount: number, additionalAp: number): number {
  return (apCount + additionalAp) * PER_AP_MONTHLY_RATE;
}

function IcoBox({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-md ${bg}`}>
      {children}
    </span>
  );
}

const Subscriptions = () => {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>(initialSubscriptions);
  const [passiveBillings, setPassiveBillings] = useState<PassiveBillingEntry[]>([]);
  const [detailEntry, setDetailEntry] = useState<PassiveBillingEntry | null>(null);

  // Load passive vendor billing data written by vendorsPassive.tsx on completion
  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem('passiveVendorBillings');
        if (raw) {
          const map: Record<string, PassiveBillingEntry> = JSON.parse(raw);
          setPassiveBillings(Object.values(map));
        }
      } catch (_) { /* ignore */ }
    };
    load();
    // Also re-load if storage changes in another tab
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  const handleAdditionalApChange = (id: number, value: string) => {
    const parsed = Math.max(0, parseInt(value) || 0);
    setSubscriptions(prev =>
      prev.map(sub =>
        sub.id === id
          ? {
              ...sub,
              additionalAp: parsed,
              // Auto-set billing start date when additional APs are added
              additionalApBillingStartDate:
                parsed > 0
                  ? sub.additionalApBillingStartDate || DEFAULT_ADDITIONAL_AP_BILLING_DATE
                  : null,
            }
          : sub
      )
    );
  };

  const totalMRR = subscriptions.reduce(
    (sum, sub) => sum + calcMonthlyFee(sub.apCount, sub.additionalAp),
    0
  );
  const activeSubscriptions = subscriptions.filter(s => s.status === "Active").length;
  const totalAPs = subscriptions.reduce((sum, sub) => sum + sub.apCount + sub.additionalAp, 0);
  const totalPassiveCost = passiveBillings.reduce((sum, e) => sum + e.materialTotal, 0);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">Subscriptions & Billing</h1>
          <p className="text-muted-foreground">
            Store-level AP billing and passive vendor cost reconciliation
          </p>
        </div>
        <Button className="bg-gradient-primary">
          <Calendar className="mr-2 h-4 w-4" />
          New Subscription
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">â‚¹{totalMRR.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total MRR (AP-based)</p>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Plans</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeSubscriptions}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total APs Billed</CardTitle>
            <Wifi className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAPs}</div>
            <p className="text-xs text-muted-foreground">Base + Additional APs</p>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Passive Vendor Cost</CardTitle>
            <PlusCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">â‚¹{totalPassiveCost.toLocaleString("en-IN")}</div>
            <p className="text-xs text-muted-foreground">{passiveBillings.length} store{passiveBillings.length !== 1 ? 's' : ''} completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Subscription Table */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Subscription & Billing Overview</CardTitle>
          <CardDescription>
            Store-level AP billing â€” additional APs auto-apply a billing start date.
            Monthly fee = (AP Count + Additional AP) Ã— â‚¹{PER_AP_MONTHLY_RATE}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Store Code">🆔</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Store Name">🏢</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Plan">⚙️</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Start Date">📅</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="AP Count">📊</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Additional AP">📐</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="AP Billing From">📅</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Monthly Fee">📊</TableHead>
                <TableHead className="whitespace-nowrap text-center text-2xl" title="Status">⚙️</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.map((sub) => {
                const monthlyFee = calcMonthlyFee(sub.apCount, sub.additionalAp);
                return (
                  <TableRow key={sub.id}>
                    <TableCell className="font-mono font-medium">{sub.storeCode}</TableCell>
                    <TableCell className="font-medium whitespace-nowrap">{sub.storeName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{sub.plan}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{sub.startDate}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="gap-1">
                        <Wifi className="h-3 w-3" />
                        {sub.apCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Input
                        type="number"
                        min={0}
                        value={sub.additionalAp}
                        onChange={e => handleAdditionalApChange(sub.id, e.target.value)}
                        className="w-20 h-7 text-center mx-auto"
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {sub.additionalAp > 0 && sub.additionalApBillingStartDate ? (
                        <span className="text-green-700 font-medium">
                          {sub.additionalApBillingStartDate}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">â€”</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold whitespace-nowrap">
                      â‚¹{monthlyFee.toLocaleString()}
                      {sub.additionalAp > 0 && (
                        <div className="text-xs font-normal text-muted-foreground">
                          +â‚¹{(sub.additionalAp * PER_AP_MONTHLY_RATE).toLocaleString()} add. AP
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          sub.status === "Active"
                            ? "default"
                            : sub.status === "Pending"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Passive Vendor Billing â€” only appears after completion records are submitted */}
      <Card className="shadow-md border-orange-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-orange-500" />
                Passive Vendor Billing
              </CardTitle>
              <CardDescription>
                Cost data flows here automatically when a passive vendor is marked as Completed.
                {passiveBillings.length === 0 && (
                  <span className="ml-1 italic text-muted-foreground">
                    No completed passive vendor records yet.
                  </span>
                )}
              </CardDescription>
            </div>
            {passiveBillings.length > 0 && (
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Total Passive Cost</div>
                <div className="text-xl font-bold text-orange-700">
                  â‚¹{totalPassiveCost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        {passiveBillings.length > 0 && (
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-orange-50">
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Store Code">🆔</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Store Name">🏢</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="AP Count">📊</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Completed At">📅</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Material Cost">📊</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Status">⚙️</TableHead>
                  <TableHead className="whitespace-nowrap text-center text-2xl" title="Details">✏️</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {passiveBillings.map((entry) => (
                  <TableRow key={entry.storeCode}>
                    <TableCell className="font-mono font-medium">{entry.storeCode}</TableCell>
                    <TableCell className="font-medium">{entry.storeName}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="gap-1">
                        <Wifi className="h-3 w-3" />
                        {entry.apCount || "â€”"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {new Date(entry.completedAt).toLocaleDateString("en-IN", {
                        day: "2-digit", month: "short", year: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-orange-800 whitespace-nowrap">
                      â‚¹{entry.materialTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-green-100 text-green-800 border border-green-300">
                        Completed
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 h-7"
                        onClick={() => setDetailEntry(entry)}
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      {/* Material Cost Detail Dialog */}
      <Dialog open={!!detailEntry} onOpenChange={() => setDetailEntry(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Material & Cost Breakdown â€” {detailEntry?.storeName} ({detailEntry?.storeCode})
            </DialogTitle>
            <DialogDescription>
              Completed on{" "}
              {detailEntry &&
                new Date(detailEntry.completedAt).toLocaleDateString("en-IN", {
                  day: "2-digit", month: "long", year: "numeric",
                })}
            </DialogDescription>
          </DialogHeader>
          {detailEntry && (
            <Table>
              <TableHeader>
                <TableRow className="bg-orange-50">
                  <TableHead className="w-8">#</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-center w-20">Qty</TableHead>
                  <TableHead className="text-right w-32">Unit Cost (â‚¹)</TableHead>
                  <TableHead className="text-right w-32">Total (â‚¹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detailEntry.materialItems
                  .filter(item => item.total > 0)
                  .map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-muted-foreground text-center">{idx + 1}</TableCell>
                      <TableCell className="text-sm">{item.description}</TableCell>
                      <TableCell className="text-center">{item.qty}</TableCell>
                      <TableCell className="text-right">
                        â‚¹{item.unitCost.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        â‚¹{item.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))}
                <TableRow className="bg-orange-50 border-t-2 border-orange-300">
                  <TableCell colSpan={4} className="text-right font-bold text-orange-900">
                    Grand Total
                  </TableCell>
                  <TableCell className="text-right font-bold text-orange-900">
                    â‚¹{detailEntry.materialTotal.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Subscriptions;
