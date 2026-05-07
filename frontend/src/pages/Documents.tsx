import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Upload,
  Download,
  Trash2,
  FolderOpen,
  Folder,
  ChevronRight,
  Lock,
  Eye,
  AlertCircle,
} from "lucide-react";

// ─── Auth helpers ─────────────────────────────────────────────────────────────

const API = "http://127.0.0.1:8000/api";

function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

function getAuthUser(): { user_type?: string; email?: string; username?: string } | null {
  try {
    const raw = localStorage.getItem("auth_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ─── RBAC helpers ─────────────────────────────────────────────────────────────

type UserRole = "admin" | "engineering" | "pmo" | "vendor" | "management" | "finance" | "operations" | string;

interface RolePerms {
  canUpload: boolean;
  canDelete: boolean;
  canSeeInternal: boolean;  // can access Internal folder
  viewOnly: boolean;
}

function getRolePerms(role: UserRole): RolePerms {
  switch (role) {
    case "admin":
      return { canUpload: true, canDelete: true, canSeeInternal: true, viewOnly: false };
    case "engineering":
    case "pmo":
      return { canUpload: true, canDelete: true, canSeeInternal: true, viewOnly: false };
    case "vendor":
    case "vendors":
    case "isp":
    case "network":
      // Vendors: can upload to their vendor folder, cannot see Internal
      return { canUpload: true, canDelete: false, canSeeInternal: false, viewOnly: false };
    case "management":
    case "finance":
    case "operations":
    default:
      return { canUpload: false, canDelete: false, canSeeInternal: true, viewOnly: true };
  }
}

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface StoreOption {
  id: number;
  store_code: string;
  store: string;
}

interface DocFolder {
  id: number;
  folder_name: string;
  folder_type: string; // 'internal' | 'vendors' | 'vendor_subfolder' | 'general'
  folder_path: string;
  store_code: string;
  parent_folder: number | null;
  vendor_type: string | null;
  documents: DocFile[];
}

interface DocFile {
  id: number;
  file_name: string;
  file_url: string;
  file_size: number;
  store_code: string;
  folder: number | null;
  uploaded_by: number | null;
  created_at: string;
  description?: string;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Documents() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const userRole: UserRole = authUser?.user_type || "operations";
  const perms = getRolePerms(userRole);

  const [stores, setStores] = useState<StoreOption[]>([]);
  const [selectedStoreCode, setSelectedStoreCode] = useState<string>("");
  const [folders, setFolders] = useState<DocFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<DocFolder | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [documents, setDocuments] = useState<DocFile[]>([]);

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Load stores ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch(`${API}/stores/`, { headers: authHeaders() })
      .then((r) => r.ok ? r.json() : [])
      .catch(() => [])
      .then((data: any) => {
        const list: any[] = Array.isArray(data) ? data : (data.results ?? []);
        setStores(
          list.map((s: any) => ({
            id: s.id,
            store_code: s.store_code || "",
            store: s.store || s.store_name || s.name || s.store_code || "",
          }))
        );
      });
  }, []);

  // ── Load folders when store changes ─────────────────────────────────────────

  useEffect(() => {
    if (!selectedStoreCode) {
      setFolders([]);
      setSelectedFolder(null);
      setDocuments([]);
      return;
    }
    setLoading(true);
    fetch(`${API}/document-folders/?store_code=${encodeURIComponent(selectedStoreCode)}`, {
      headers: authHeaders(),
    })
      .then((r) => r.ok ? r.json() : [])
      .catch(() => [])
      .then((data: any) => {
        const list: DocFolder[] = Array.isArray(data) ? data : (data.results ?? []);
        // Filter based on role — vendors cannot see Internal folder
        const filtered = perms.canSeeInternal
          ? list
          : list.filter((f) => f.folder_type !== "internal");
        setFolders(filtered);
        setSelectedFolder(null);
        setDocuments([]);
      })
      .finally(() => setLoading(false));
  }, [selectedStoreCode]);

  // ── Load documents when folder is selected ───────────────────────────────────

  const openFolder = (folder: DocFolder) => {
    setSelectedFolder(folder);
    setLoadingDocs(true);
    fetch(`${API}/documents/?folder_id=${folder.id}`, { headers: authHeaders() })
      .then((r) => r.ok ? r.json() : [])
      .catch(() => [])
      .then((data: any) => {
        setDocuments(Array.isArray(data) ? data : (data.results ?? []));
      })
      .finally(() => setLoadingDocs(false));
  };

  // ── Upload handler ────────────────────────────────────────────────────────────

  const handleUpload = async () => {
    if (!uploadFile || !selectedFolder) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", uploadFile);
    fd.append("store_code", selectedStoreCode);
    fd.append("folder_id", String(selectedFolder.id));
    if (uploadDescription) fd.append("description", uploadDescription);

    try {
      const res = await fetch(`${API}/documents/`, {
        method: "POST",
        headers: authHeaders(),
        body: fd,
      });
      if (res.ok) {
        toast({ title: "Success", description: "File uploaded successfully" });
        setUploadOpen(false);
        setUploadFile(null);
        setUploadDescription("");
        openFolder(selectedFolder);
      } else {
        const err = await res.json().catch(() => ({}));
        toast({
          title: "Upload failed",
          description: err.error || err.detail || "Unknown error",
          variant: "destructive",
        });
      }
    } catch (e) {
      toast({ title: "Network error", description: String(e), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  // ── Delete handler ────────────────────────────────────────────────────────────

  const handleDelete = async (doc: DocFile) => {
    if (!confirm(`Delete "${doc.file_name}"?`)) return;
    const res = await fetch(`${API}/documents/${doc.id}/`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (res.ok || res.status === 204) {
      toast({ title: "Deleted", description: `"${doc.file_name}" removed` });
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } else {
      const err = await res.json().catch(() => ({}));
      toast({
        title: "Delete failed",
        description: err.error || err.detail || "Unknown error",
        variant: "destructive",
      });
    }
  };

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const formatBytes = (n: number) => {
    if (!n) return "—";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (s: string) =>
    s ? new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

  // Can this user upload to the currently selected folder?
  const canUploadHere = (() => {
    if (!perms.canUpload || !selectedFolder) return false;
    // Vendors cannot upload to Internal folder
    if (!perms.canSeeInternal && selectedFolder.folder_type === "internal") return false;
    return true;
  })();

  // ── Folder icon helper ────────────────────────────────────────────────────────

  const FolderIcon = ({ type }: { type: string }) => {
    if (type === "internal") return <Lock className="h-5 w-5 text-amber-600" />;
    if (type === "vendors" || type === "vendor_subfolder") return <FolderOpen className="h-5 w-5 text-blue-600" />;
    return <Folder className="h-5 w-5 text-slate-500" />;
  };

  // ─── Root folder groups ─────────────────────────────────────────────────────

  const rootFolders = folders.filter((f) => f.parent_folder === null);
  const childFolders = (parentId: number) => folders.filter((f) => f.parent_folder === parentId);

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground mt-1">
            {perms.viewOnly
              ? "Browse project documents (view-only)"
              : "Manage project documents and files"}
          </p>
          {perms.viewOnly && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 mt-1">
              <Eye className="h-3 w-3" /> View-only access ({userRole})
            </span>
          )}
        </div>
      </div>

      {/* Store selector */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Select Store</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedStoreCode} onValueChange={setSelectedStoreCode}>
            <SelectTrigger className="w-72">
              <SelectValue placeholder="Choose a store..." />
            </SelectTrigger>
            <SelectContent>
              {stores.map((s) => (
                <SelectItem key={s.store_code} value={s.store_code}>
                  {s.store} ({s.store_code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Main content: folders + documents */}
      {selectedStoreCode && (
        <div className="grid grid-cols-3 gap-4">
          {/* Folder panel */}
          <Card className="col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Folder className="h-4 w-4" /> Folders
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              {loading ? (
                <p className="text-xs text-muted-foreground px-2 py-4 text-center">Loading folders...</p>
              ) : rootFolders.length === 0 ? (
                <div className="text-center px-2 py-6 space-y-1">
                  <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">No folders found</p>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {rootFolders.map((folder) => (
                    <li key={folder.id}>
                      {/* Root folder row */}
                      <button
                        onClick={() => openFolder(folder)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded text-sm text-left hover:bg-slate-100 transition-colors ${
                          selectedFolder?.id === folder.id ? "bg-slate-100 font-medium" : ""
                        }`}
                      >
                        <FolderIcon type={folder.folder_type} />
                        <span className="truncate">{folder.folder_name}</span>
                        {childFolders(folder.id).length > 0 && (
                          <ChevronRight className="h-3 w-3 ml-auto text-muted-foreground" />
                        )}
                      </button>
                      {/* Child folders */}
                      {childFolders(folder.id).map((child) => (
                        <button
                          key={child.id}
                          onClick={() => openFolder(child)}
                          className={`w-full flex items-center gap-2 px-3 py-2 pl-8 rounded text-sm text-left hover:bg-slate-100 transition-colors ${
                            selectedFolder?.id === child.id ? "bg-slate-100 font-medium" : ""
                          }`}
                        >
                          <FolderIcon type={child.folder_type} />
                          <span className="truncate">{child.folder_name}</span>
                        </button>
                      ))}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Documents panel */}
          <Card className="col-span-2">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  {selectedFolder ? (
                    <span>
                      {selectedFolder.folder_name}
                      {selectedFolder.folder_type === "internal" && (
                        <span className="ml-2 text-xs text-amber-600 font-normal">(Internal)</span>
                      )}
                    </span>
                  ) : (
                    "Select a folder"
                  )}
                </CardTitle>
                {canUploadHere && (
                  <Button
                    size="sm"
                    className="gap-2 bg-blue-600 hover:bg-blue-700 h-8"
                    onClick={() => setUploadOpen(true)}
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!selectedFolder ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FolderOpen className="h-10 w-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Click a folder to view its documents</p>
                </div>
              ) : loadingDocs ? (
                <p className="text-sm text-muted-foreground text-center py-8">Loading documents...</p>
              ) : documents.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No documents in this folder</p>
                  {canUploadHere && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => setUploadOpen(true)}
                    >
                      <Upload className="h-3.5 w-3.5 mr-2" /> Upload first document
                    </Button>
                  )}
                </div>
              ) : (
                <ul className="divide-y">
                  {documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-3 py-3">
                      <FileText className="h-5 w-5 text-blue-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{doc.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatBytes(doc.file_size)} · {formatDate(doc.created_at)}
                        </p>
                        {doc.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 italic truncate">{doc.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => window.open(doc.file_url.startsWith("http") ? doc.file_url : `http://127.0.0.1:8000${doc.file_url}`, "_blank")}
                          title="Download / Open"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        {perms.canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleDelete(doc)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-blue-600" /> Upload Document
            </DialogTitle>
            <DialogDescription>
              Upload to{" "}
              <span className="font-medium">
                {selectedFolder?.folder_name}
              </span>{" "}
              in store <span className="font-medium">{selectedStoreCode}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium block mb-1">File</label>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              />
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose File
                </Button>
                {uploadFile && (
                  <span className="text-sm text-muted-foreground truncate">{uploadFile.name}</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Description (optional)</label>
              <Input
                placeholder="Enter a brief description..."
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleUpload}
              disabled={!uploadFile || uploading}
            >
              {uploading ? "Uploading..." : "Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
