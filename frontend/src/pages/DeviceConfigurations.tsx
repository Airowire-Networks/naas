import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Settings, Eye, Pencil, Trash2, Upload, Download, Trash, Plus, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface StoreConfig {
  id: string;
  storeName: string;
  storeCode: string;
  city: string;
  numberOfAPs: number;
  configDetails: string;
  liveStatus: "Online" | "Offline";
  pictureUploadStatus: "Pending" | "In Progress" | "Completed";
  configStatus: "Not Started" | "In Progress" | "Completed";
  photos: {
    firewall: File[];
    aps: File[];
    ssidConfig: File[];
    rackSetup: File[];
    wiring: File[];
  };
  createdAt: string;
}

interface PhotoSection {
  name: string;
  label: string;
  key: "firewall" | "aps" | "ssidConfig" | "rackSetup" | "wiring";
  required: boolean;
}

const PHOTO_SECTIONS: PhotoSection[] = [
  { name: "Firewall", label: "Firewall Configuration Photos", key: "firewall", required: true },
  { name: "APs", label: "Access Point Photos", key: "aps", required: true },
  { name: "SSID Configuration", label: "SSID Configuration Photos", key: "ssidConfig", required: true },
  { name: "Rack Setup", label: "Rack Setup Photos", key: "rackSetup", required: true },
  { name: "Wiring", label: "Wiring Photos", key: "wiring", required: true },
];

const MOCK_STORES: StoreConfig[] = [
  {
    id: "1",
    storeName: "Bangalore Store",
    storeCode: "BAL-001",
    city: "Bangalore",
    numberOfAPs: 8,
    configDetails: "Router + 8 APs + Firewall",
    liveStatus: "Online",
    pictureUploadStatus: "Pending",
    configStatus: "Not Started",
    photos: { firewall: [], aps: [], ssidConfig: [], rackSetup: [], wiring: [] },
    createdAt: new Date().toISOString(),
  },
  {
    id: "2",
    storeName: "Mumbai Store",
    storeCode: "MUM-002",
    city: "Mumbai",
    numberOfAPs: 12,
    configDetails: "Router + 12 APs + Firewall",
    liveStatus: "Online",
    pictureUploadStatus: "In Progress",
    configStatus: "In Progress",
    photos: {
      firewall: [new File([], "fw1.jpg")],
      aps: [new File([], "ap1.jpg"), new File([], "ap2.jpg")],
      ssidConfig: [],
      rackSetup: [],
      wiring: [],
    },
    createdAt: new Date().toISOString(),
  },
  {
    id: "3",
    storeName: "Delhi Store",
    storeCode: "DEL-003",
    city: "Delhi",
    numberOfAPs: 10,
    configDetails: "Router + 10 APs + Firewall",
    liveStatus: "Offline",
    pictureUploadStatus: "Completed",
    configStatus: "Completed",
    photos: {
      firewall: [new File([], "fw.jpg")],
      aps: [new File([], "ap.jpg")],
      ssidConfig: [new File([], "ssid.jpg")],
      rackSetup: [new File([], "rack.jpg")],
      wiring: [new File([], "wire.jpg")],
    },
    createdAt: new Date().toISOString(),
  },
];

export default function DeviceConfigurations() {
  const { toast } = useToast();
  const [stores, setStores] = useState<StoreConfig[]>(MOCK_STORES);
  const [selectedStore, setSelectedStore] = useState<StoreConfig | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);

  const handleRowClick = (store: StoreConfig) => {
    setSelectedStore(store);
    setIsReadOnly(store.configStatus === "Completed");
    setPanelOpen(true);
  };

  const handlePhotoUpload = (
    sectionKey: "firewall" | "aps" | "ssidConfig" | "rackSetup" | "wiring",
    files: File[]
  ) => {
    if (!selectedStore) return;

    const updatedStores = stores.map((store) => {
      if (store.id === selectedStore.id) {
        return {
          ...store,
          photos: { ...store.photos, [sectionKey]: files },
        };
      }
      return store;
    });

    setStores(updatedStores);
    setSelectedStore({
      ...selectedStore,
      photos: { ...selectedStore.photos, [sectionKey]: files },
    });

    toast({
      title: "Success",
      description: `${files.length} photo(s) uploaded for ${sectionKey}`,
    });
  };

  const isAllPhotosUploaded = (store: StoreConfig) => {
    return PHOTO_SECTIONS.every(
      (section) => store.photos[section.key].length > 0
    );
  };

  const handleCompleteConfiguration = () => {
    if (!selectedStore) return;

    if (!isAllPhotosUploaded(selectedStore)) {
      toast({
        title: "Error",
        description: "Please upload all required photos before completing",
        variant: "destructive",
      });
      return;
    }

    const updatedStores = stores.map((store) => {
      if (store.id === selectedStore.id) {
        return {
          ...store,
          configStatus: "Completed",
          pictureUploadStatus: "Completed",
        };
      }
      return store;
    });

    setStores(updatedStores);
    setSelectedStore({
      ...selectedStore,
      configStatus: "Completed",
      pictureUploadStatus: "Completed",
    });
    setIsReadOnly(true);

    toast({
      title: "Success",
      description: "Configuration completed successfully",
    });
  };

  // Sort stores: pending/in-progress first, then completed
  const sortedStores = [...stores].sort((a, b) => {
    if (a.configStatus === "Completed" && b.configStatus !== "Completed") return 1;
    if (a.configStatus !== "Completed" && b.configStatus === "Completed") return -1;
    return 0;
  });

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Settings className="h-8 w-8" />
          Device Configurations
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure devices for each store with mandatory photo documentation
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Store Configuration Status</CardTitle>
          <CardDescription>
            Click on any store row or use the action buttons to start configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Store Name</TableHead>
                  <TableHead className="font-semibold">Store Code</TableHead>
                  <TableHead className="font-semibold">City</TableHead>
                  <TableHead className="font-semibold">APs</TableHead>
                  <TableHead className="font-semibold">Configuration</TableHead>
                  <TableHead className="font-semibold">Live Status</TableHead>
                  <TableHead className="font-semibold">Photos</TableHead>
                  <TableHead className="font-semibold">Config Status</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedStores.map((store) => (
                  <TableRow
                    key={store.id}
                    className={`hover:bg-muted/30 transition-colors cursor-pointer ${
                      store.configStatus === "Completed" ? "opacity-75" : ""
                    }`}
                    onClick={() => handleRowClick(store)}
                  >
                    <TableCell className="font-medium">{store.storeName}</TableCell>
                    <TableCell className="font-mono text-sm">{store.storeCode}</TableCell>
                    <TableCell>{store.city}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{store.numberOfAPs}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{store.configDetails}</TableCell>
                    <TableCell>
                      <Badge
                        variant={store.liveStatus === "Online" ? "default" : "destructive"}
                      >
                        {store.liveStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          store.pictureUploadStatus === "Completed"
                            ? "default"
                            : store.pictureUploadStatus === "In Progress"
                            ? "outline"
                            : "secondary"
                        }
                      >
                        {store.pictureUploadStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          store.configStatus === "Completed"
                            ? "bg-green-600"
                            : store.configStatus === "In Progress"
                            ? "bg-blue-600"
                            : "bg-gray-600"
                        }
                      >
                        {store.configStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(store);
                        }}
                      >
                        {store.configStatus === "Completed" ? (
                          <>
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </>
                        ) : (
                          <>
                            <Pencil className="h-4 w-4 mr-1" />
                            Start/Edit
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {stores.length === 0 && (
            <div className="text-center py-12">
              <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Stores Available</h3>
              <p className="text-sm text-muted-foreground">
                No stores available for configuration at this time.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Configuration Panel Dialog */}
      <Dialog open={panelOpen} onOpenChange={setPanelOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedStore && (
            <>
              <DialogHeader>
                <DialogTitle>Store Configuration - {selectedStore.storeCode}</DialogTitle>
                <DialogDescription>
                  Upload mandatory photos for device configuration
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Store Details */}
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Store Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground font-medium">Store Name</p>
                        <p className="font-semibold">{selectedStore.storeName}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium">Store Code</p>
                        <p className="font-semibold">{selectedStore.storeCode}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium">City</p>
                        <p className="font-semibold">{selectedStore.city}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium">Number of APs</p>
                        <p className="font-semibold">{selectedStore.numberOfAPs}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-muted-foreground font-medium">Configuration</p>
                        <p className="font-semibold">{selectedStore.configDetails}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium">Live Status</p>
                        <Badge
                          variant={selectedStore.liveStatus === "Online" ? "default" : "destructive"}
                        >
                          {selectedStore.liveStatus}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Photo Upload Sections */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Required Photo Documentation</h3>
                  {isReadOnly && (
                    <Alert className="mb-4">
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertDescription>
                        This configuration is complete and read-only. Click "View Photos" to see uploaded documentation.
                      </AlertDescription>
                    </Alert>
                  )}
                  <div className="space-y-4">
                    {PHOTO_SECTIONS.map((section) => (
                      <PhotoUploadSection
                        key={section.key}
                        section={section}
                        files={selectedStore.photos[section.key]}
                        onUpload={(files) => handlePhotoUpload(section.key, files)}
                        isReadOnly={isReadOnly}
                      />
                    ))}
                  </div>
                </div>

                {/* Completion Status */}
                {!isReadOnly && (
                  <Alert
                    className={
                      isAllPhotosUploaded(selectedStore)
                        ? "bg-green-50 border-green-200"
                        : "bg-amber-50 border-amber-200"
                    }
                  >
                    {isAllPhotosUploaded(selectedStore) ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                    )}
                    <AlertDescription
                      className={
                        isAllPhotosUploaded(selectedStore)
                          ? "text-green-800"
                          : "text-amber-800"
                      }
                    >
                      {isAllPhotosUploaded(selectedStore)
                        ? "All required photos uploaded. Ready to complete configuration."
                        : `Missing photos: ${PHOTO_SECTIONS.filter((s) => selectedStore.photos[s.key].length === 0)
                            .map((s) => s.name)
                            .join(", ")}`}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setPanelOpen(false)}>
                    Close
                  </Button>
                  {!isReadOnly && (
                    <Button
                      onClick={handleCompleteConfiguration}
                      disabled={!isAllPhotosUploaded(selectedStore)}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Complete Configuration
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface PhotoUploadSectionProps {
  section: PhotoSection;
  files: File[];
  onUpload: (files: File[]) => void;
  isReadOnly: boolean;
}

function PhotoUploadSection({ section, files, onUpload, isReadOnly }: PhotoUploadSectionProps) {
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      onUpload([...files, ...selectedFiles]);
    }
  };

  const handleRemovePhoto = (index: number) => {
    onUpload(files.filter((_, i) => i !== index));
  };

  return (
    <Card className={isReadOnly ? "opacity-75" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            {section.label}
            {section.required && <span className="text-red-600 ml-1">*</span>}
          </CardTitle>
          <Badge
            variant={files.length > 0 ? "default" : "outline"}
            className={files.length > 0 ? "bg-green-600" : ""}
          >
            {files.length} photo{files.length !== 1 ? "s" : ""}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload Area */}
        {!isReadOnly && (
          <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/30 transition-colors">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              disabled={isReadOnly || uploading}
              className="hidden"
              id={`upload-${section.key}`}
            />
            <label
              htmlFor={`upload-${section.key}`}
              className="flex flex-col items-center gap-2 cursor-pointer"
            >
              <Upload className="h-6 w-6 text-muted-foreground" />
              <span className="text-sm font-medium">Click to upload photos</span>
              <span className="text-xs text-muted-foreground">or drag and drop</span>
            </label>
          </div>
        )}

        {/* Photo Grid */}
        {files.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {files.map((file, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                  {file instanceof File && file.size > 0 ? (
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`${section.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-xs text-muted-foreground text-center p-2">
                      {file.name}
                    </div>
                  )}
                </div>
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-white hover:bg-white/20"
                    title="Download"
                  >
                    <Download className="h-3 w-3" />
                  </Button>
                  {!isReadOnly && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 text-red-400 hover:bg-red-500/20"
                      onClick={() => handleRemovePhoto(index)}
                      title="Remove"
                    >
                      <Trash className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-1 truncate">
                  Photo {index + 1}
                </div>
              </div>
            ))}
          </div>
        )}

        {files.length === 0 && isReadOnly && (
          <div className="text-center py-8 text-muted-foreground">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No photos uploaded for this section</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
