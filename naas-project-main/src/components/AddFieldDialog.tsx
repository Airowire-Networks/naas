import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DynamicField } from "@/lib/dynamicFields";

interface AddFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddField: (field: DynamicField) => void;
}

export function AddFieldDialog({ open, onOpenChange, onAddField }: AddFieldDialogProps) {
  const [fieldName, setFieldName] = useState("");
  const [fieldType, setFieldType] = useState<DynamicField["type"]>("text");

  const handleAdd = () => {
    if (fieldName.trim()) {
      onAddField({
        id: `field_${Date.now()}`,
        name: fieldName,
        type: fieldType,
      });
      setFieldName("");
      setFieldType("text");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Custom Field</DialogTitle>
          <DialogDescription>
            Add a new custom field to your data table.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="field_name" className="text-right">
              Field Name
            </Label>
            <Input
              id="field_name"
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              className="col-span-3"
              placeholder="e.g. Department"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="field_type" className="text-right">
              Type
            </Label>
            <Select value={fieldType} onValueChange={(value) => setFieldType(value as DynamicField["type"])}>
              <SelectTrigger className="col-span-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="number">Number</SelectItem>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="select">Select</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleAdd}>
            Add Field
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
