import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import {
  Folder,
  File,
  Download,
  RefreshCw,
  ChevronRight,
  Clock,
  FileJson,
  Archive,
  Lock,
} from "lucide-react";

interface FolderSummary {
  store_code: string;
  metadata: Record<string, any>;
  folder_info: {
    store_code: string;
    created_at: string;
    folder_path: string;
    status: string;
    size_bytes: number;
  };
  history_count: number;
  recent_history: HistoryRecord[];
  subfolder_stats: Record<
    string,
    {
      file_count: number;
      total_size: number;
    }
  >;
  root_contents: FolderContents;
}

interface HistoryRecord {
  type: string;
  timestamp: string;
  changes: Record<string, any>;
  filename: string;
}

interface FolderContents {
  store_code: string;
  path: string;
  relative_path: string;
  files: FileItem[];
  subdirs: DirItem[];
  total_size: number;
}

interface FileItem {
  name: string;
  size: number;
  path: string;
  modified: string | null;
  type: "file";
}

interface DirItem {
  name: string;
  path: string;
  type: "directory";
}

interface Props {
  storeCode: string;
  storeName?: string;
  isOpen: boolean;
  onClose: () => void;
}

const StoreFolderBrowser = ({
  storeCode,
  storeName,
  isOpen,
  onClose,
}: Props) => {
  const { toast } = useToast();
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<FolderSummary | null>(null);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<any>(null);
  const [currentPath, setCurrentPath] = useState("");
  const [currentContents, setCurrentContents] = useState<FolderContents | null>(
    null
  );
  const [allHistory, setAllHistory] = useState<HistoryRecord[]>([]);

  // Fetch folder summary
  const fetchFolderSummary = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `http://10.4.4.53:8000/api/stores/${storeCode}/folder_summary/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 403) {
        setError(
          "You do not have permission to view store folders. Only admins and managers can access this."
        );
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch folder summary: ${response.statusText}`);
      }

      const data = await response.json();
      setSummary(data.data);
      setCurrentPath("");
      setCurrentContents(data.data?.root_contents || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch folder data");
      toast({
        title: "Error",
        description: "Failed to load store folder",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch folder contents for a specific path
  const fetchFolderContents = async (subfolder: string) => {
    try {
      const response = await fetch(
        `http://10.4.4.53:8000/api/stores/${storeCode}/folder_contents/?subfolder=${subfolder}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch folder contents");
      }

      const data = await response.json();
      setCurrentContents(data.data);
      setCurrentPath(subfolder);
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load folder contents",
        variant: "destructive",
      });
    }
  };

  // Fetch file content
  const fetchFileContent = async (filePath: string) => {
    try {
      const response = await fetch(
        `http://10.4.4.53:8000/api/stores/${storeCode}/folder_file/?path=${encodeURIComponent(filePath)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch file content");
      }

      const data = await response.json();
      setFileContent(data.content);
      setSelectedFile(filePath);
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load file content",
        variant: "destructive",
      });
    }
  };

  // Fetch history records
  const fetchHistory = async () => {
    try {
      const response = await fetch(
        `http://10.4.4.53:8000/api/stores/${storeCode}/history_records/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch history");
      }

      const data = await response.json();
      setAllHistory(data.records || []);
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load history records",
        variant: "destructive",
      });
    }
  };

  // Download file
  const downloadFile = async (filePath: string, fileName: string) => {
    try {
      const response = await fetch(
        `http://10.4.4.53:8000/api/stores/${storeCode}/download_file/?path=${encodeURIComponent(filePath)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Success",
        description: `Downloaded ${fileName}`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to download file",
        variant: "destructive",
      });
    }
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  // Format date
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString();
  };

  useEffect(() => {
    if (isOpen) {
      fetchFolderSummary();
      fetchHistory();
    }
  }, [isOpen, storeCode]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-screen overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="h-5 w-5" />
            Store Folder: {storeName || storeCode}
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded p-4 flex items-start gap-3">
            <Lock className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-red-900">Access Denied</h4>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          </div>
        )}

        {loading && !summary ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-slate-400" />
            <span className="ml-2 text-slate-500">Loading folder data...</span>
          </div>
        ) : summary ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="files">Files</TabsTrigger>
              <TabsTrigger value="history">
                History ({summary.history_count})
              </TabsTrigger>
              <TabsTrigger value="metadata">Metadata</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Folder Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-500">Store Code</p>
                      <p className="font-semibold">{summary.store_code}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Created</p>
                      <p className="font-semibold">
                        {formatDate(summary.folder_info.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Total Size</p>
                      <p className="font-semibold">
                        {formatFileSize(summary.folder_info.size_bytes)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Status</p>
                      <Badge variant="outline">{summary.folder_info.status}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Subfolder Contents</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(summary.subfolder_stats).map(
                      ([subfolder, stats]) => (
                        <div
                          key={subfolder}
                          className="flex items-center justify-between p-2 bg-slate-50 rounded"
                        >
                          <div className="flex items-center gap-2">
                            <Folder className="h-4 w-4 text-blue-500" />
                            <span className="font-medium">{subfolder}</span>
                          </div>
                          <div className="text-sm text-slate-600">
                            {stats.file_count} file
                            {stats.file_count !== 1 ? "s" : ""} (
                            {formatFileSize(stats.total_size)})
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Files Tab */}
            <TabsContent value="files" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base">Folder: {currentPath || "Root"}</CardTitle>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fetchFolderContents(currentPath)}
                    >
                      <RefreshCw className="h-4 w-4 mr-1" />
                      Refresh
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Subdirectories */}
                  {currentContents && currentContents.subdirs.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-slate-700 mb-2">
                        Folders
                      </p>
                      <div className="space-y-1">
                        {currentContents.subdirs.map((dir) => (
                          <button
                            key={dir.path}
                            onClick={() => fetchFolderContents(dir.path)}
                            className="w-full flex items-center gap-2 p-2 hover:bg-slate-100 rounded text-left"
                          >
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                            <Folder className="h-4 w-4 text-blue-500" />
                            <span className="flex-1">{dir.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Files */}
                  {currentContents && currentContents.files.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-2">
                        Files
                      </p>
                      <div className="space-y-1">
                        {currentContents.files.map((file) => (
                          <div
                            key={file.path}
                            className="flex items-center gap-2 p-2 bg-slate-50 rounded"
                          >
                            <File className="h-4 w-4 text-slate-400" />
                            <button
                              onClick={() => fetchFileContent(file.path)}
                              className="flex-1 text-left hover:text-blue-600 cursor-pointer font-medium text-sm"
                            >
                              {file.name}
                            </button>
                            <span className="text-xs text-slate-500">
                              {formatFileSize(file.size)}
                            </span>
                            {file.path.endsWith(".json") && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  downloadFile(
                                    file.path,
                                    file.name
                                  )
                                }
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentContents &&
                    currentContents.files.length === 0 &&
                    currentContents.subdirs.length === 0 && (
                      <p className="text-sm text-slate-500 text-center py-4">
                        Empty folder
                      </p>
                    )}
                </CardContent>
              </Card>

              {/* File Viewer */}
              {selectedFile && fileContent && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileJson className="h-4 w-4" />
                      {selectedFile}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-slate-900 text-slate-100 p-4 rounded overflow-x-auto text-xs max-h-96">
                      {typeof fileContent === "string"
                        ? fileContent
                        : JSON.stringify(fileContent, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-4">
              {allHistory.length > 0 ? (
                allHistory.map((record, idx) => (
                  <Card key={idx}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-slate-400" />
                          <div>
                            <CardTitle className="text-base capitalize">
                              {record.type}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {formatDate(record.timestamp)}
                            </CardDescription>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {record.filename}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-slate-50 p-3 rounded text-sm">
                        <pre className="whitespace-pre-wrap break-words">
                          {JSON.stringify(record.changes, null, 2)}
                        </pre>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-8 text-slate-500">
                    No history records yet
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Metadata Tab */}
            <TabsContent value="metadata" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Store Metadata</CardTitle>
                </CardHeader>
                <CardContent>
                  {summary.metadata ? (
                    <div className="bg-slate-50 p-4 rounded">
                      <pre className="whitespace-pre-wrap break-words text-sm">
                        {JSON.stringify(summary.metadata, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm">
                      No metadata available
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : null}

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {summary && (
            <Button onClick={fetchFolderSummary} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh All
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StoreFolderBrowser;
