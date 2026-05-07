// Dynamic Fields Utility Module
// Provides helpers for managing custom dynamic fields

export interface DynamicField {
  id: string;
  name: string;
  type: "text" | "number" | "date" | "select";
  required?: boolean;
  options?: string[];
}

// Store dynamic fields in localStorage
export function getStoredFields(namespace: string): DynamicField[] {
  const stored = localStorage.getItem(`dynamic_fields_${namespace}`);
  return stored ? JSON.parse(stored) : [];
}

export function addField(namespace: string, field: DynamicField): DynamicField[] {
  const fields = getStoredFields(namespace);
  fields.push(field);
  localStorage.setItem(`dynamic_fields_${namespace}`, JSON.stringify(fields));
  return fields;
}

export function removeField(namespace: string, fieldId: string): void {
  const fields = getStoredFields(namespace);
  const updated = fields.filter((f) => f.id !== fieldId);
  localStorage.setItem(`dynamic_fields_${namespace}`, JSON.stringify(updated));
}

export function generateRowId(): string {
  return `row_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
