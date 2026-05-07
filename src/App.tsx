import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { MinimalLayout } from "./components/MinimalLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import SalesPage from "./pages/SalesPage";
import AddStore from "./pages/AddStore";
import Stores from "./pages/Stores";
import Delivery from "./pages/Delivery";
import InventoryPage from "./pages/InventoryPage";
import Labelling from "./pages/Labelling";
import Subscriptions from "./pages/Subscriptions";
import Invoices from "./pages/Invoices";
import Upload from "./pages/Upload";
import ProjectManager from "./pages/ProjectManager";
import LoadSite from "./pages/Heatmap";
import MyHeatmaps from "./pages/MyHeatmaps";
import DeviceConfigurations from "./pages/DeviceConfigurations";
import EngineerDeviceConfigurations from "./pages/EngineerDeviceConfigurations";
import ProjectManagementDashboard from "./pages/ProjectManagementDashboard";
import Users from "./pages/Users";
import Documents from "./pages/Documents";
import Vendors from "./pages/Vendors";
import VendorsOverview from "./pages/VendorsOverview.tsx";
import VendorBoard from "./pages/VendorBoard.tsx";
import ISPManagement from "./pages/ISPManagement";
import ProjectOperations from "./pages/ProjectOperations";
import AdditionalAssets from "./pages/AdditionalAssets.tsx";
import NetworkOperations from "./pages/NetworkOperations";
import Reports from "./pages/Reports";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import AccessDenied from "./pages/AccessDenied";
import UserProfile from "./pages/UserProfile";
import FortiManagerOverview from "./pages/FortiManagerOverview";
import FortiManagerSettings from "./pages/FortiManagerSettings";
import FortiManagerMonitoring from "./pages/FortiManagerMonitoring";
import RolesManagement from "./pages/RolesManagement";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          {/* Sales page - standalone, no auth required */}
          <Route path="/sales" element={<MinimalLayout><SalesPage /></MinimalLayout>} />
          
          {/* All other routes through Layout with auth */}
          <Route element={<Layout />}>
            <Route path="/auth" element={<Auth />} />
            <Route path="/access-denied" element={<AccessDenied />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/stores" element={<ProtectedRoute><Stores /></ProtectedRoute>} />
            <Route path="/stores/add" element={<ProtectedRoute><AddStore /></ProtectedRoute>} />
            <Route path="/add-store" element={<ProtectedRoute><AddStore /></ProtectedRoute>} />
            <Route path="/delivery" element={<ProtectedRoute><Delivery /></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
            <Route path="/labelling" element={<ProtectedRoute><Labelling /></ProtectedRoute>} />
            <Route path="/subscriptions" element={<ProtectedRoute><Subscriptions /></ProtectedRoute>} />
            <Route path="/invoices" element={<ProtectedRoute><Invoices /></ProtectedRoute>} />
            <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
            <Route path="/project-manager" element={<ProtectedRoute><ProjectManager /></ProtectedRoute>} />
            <Route path="/project-manager/dashboard" element={<ProtectedRoute><ProjectManagementDashboard /></ProtectedRoute>} />
            <Route path="/project-manager/load-site" element={<ProtectedRoute><LoadSite /></ProtectedRoute>} />
            <Route path="/project-manager/device-configurations" element={<ProtectedRoute><DeviceConfigurations /></ProtectedRoute>} />
            <Route path="/engineering/my-heatmaps" element={<ProtectedRoute><MyHeatmaps /></ProtectedRoute>} />
            <Route path="/engineering/device-configurations" element={<ProtectedRoute><EngineerDeviceConfigurations /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
            <Route path="/roles" element={<ProtectedRoute><RolesManagement /></ProtectedRoute>} />
            <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
            <Route path="/vendors/overview" element={<ProtectedRoute><VendorsOverview /></ProtectedRoute>} />
            <Route path="/vendors" element={<ProtectedRoute><Vendors /></ProtectedRoute>} />
            <Route path="/vendors/board" element={<ProtectedRoute><VendorBoard /></ProtectedRoute>} />
            <Route path="/isp-management" element={<ProtectedRoute><ISPManagement /></ProtectedRoute>} />
            <Route path="/project-operations" element={<ProtectedRoute><ProjectOperations /></ProtectedRoute>} />
            <Route path="/additional-assets" element={<ProtectedRoute><AdditionalAssets /></ProtectedRoute>} />
            <Route path="/network-operations" element={<ProtectedRoute><NetworkOperations /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
            <Route path="/fortimanager" element={<ProtectedRoute><FortiManagerOverview /></ProtectedRoute>} />
            <Route path="/fortimanager/settings" element={<ProtectedRoute><FortiManagerSettings /></ProtectedRoute>} />
            <Route path="/fortimanager/monitoring" element={<ProtectedRoute><FortiManagerMonitoring /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
