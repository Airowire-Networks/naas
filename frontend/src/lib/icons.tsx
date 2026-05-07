/**
 * Icon System for Application UI
 * ICON-ONLY Design Mode with Tooltips
 * Provides standardized icons and tooltips for consistent visual design across all pages
 */

import {
  Store,
  Users,
  Calendar,
  Activity,
  Settings,
  CreditCard,
  Edit,
  CheckCircle,
  Trash2,
  Download,
  Upload,
  Eye,
  Lock,
  MapPin,
  Phone,
  Mail,
  DollarSign,
  TrendingUp,
  AlertCircle,
  MoreVertical,
  FileText,
  Zap,
  Network,
  Package,
  Truck,
  Clock,
  Flag,
  Tag,
  Box,
  Gauge,
  BarChart3,
  Folder,
  Search,
  Plus,
  X,
  ChevronDown,
  ArrowRight,
  Copy,
  Share2,
  Shield,
  GitBranch,
  Wifi,
  Component,
} from 'lucide-react';

/**
 * EMOJI ICON MAP - Icon-only design mode
 * Each field maps to a universally understandable emoji
 */
export const EMOJI_ICON_MAP: Record<string, string> = {
  // Entity Icons
  store: '🏬',
  stores: '🏬',
  store_code: '🆔',
  store_name: '🏬',
  location: '📍',
  city: '🏙️',
  area: '📍',
  
  // User/Team Icons
  user: '👤',
  users: '👥',
  engineer: '👨‍💼',
  engineers: '👥',
  assigned_to: '👤',
  poc_name: '👤',
  contact: '☎️',
  poc_contact: '☎️',
  email: '✉️',
  phone: '📱',
  
  // Time/Date Icons
  date: '📅',
  deadline: '📅',
  created_at: '🕐',
  updated_at: '🕐',
  start_date: '📅',
  end_date: '📅',
  live_date: '📅',
  commission_date: '📅',
  
  // Count/Quantity Icons
  count: '🔢',
  quantity: '🔢',
  ap_count: '📶',
  aps_needed: '📶',
  additional_ap: '➕',
  floors: '#️⃣',
  floor_size: '📐',
  
  // Status/Progress Icons
  status: '⚙️',
  state: '⚙️',
  progress: '📊',
  live_status: '✅',
  approval_status: '✅',
  config_status: '⚙️',
  delivery_status: '📦',
  billing_status: '💰',
  
  // Financial Icons
  billing: '💰',
  subscription: '💳',
  price: '💵',
  amount: '💵',
  cost: '💵',
  monthly_cost: '💰',
  one_time_cost: '💰',
  
  // Document/File Icons
  document: '📄',
  file: '📄',
  files: '📁',
  folder: '📁',
  attachment: '📎',
  pics: '📷',
  heatmap: '🗺️',
  
  // Network Icons
  network: '🌐',
  isp: '📡',
  isp1: '📡',
  isp2: '📡',
  provider: '📡',
  connection: '🔗',
  bandwidth: '⚡',
  speed: '⚡',
  latency: '🌍',
  
  // Device Icons
  device: '🖥️',
  devices: '🖥️',
  inventory: '📦',
  switch: '🔀',
  firewall: '🔥',
  access_point: '📶',
  router: '🔄',
  
  // Action Icons
  edit: '✏️',
  delete: '🗑️',
  add: '➕',
  save: '💾',
  cancel: '❌',
  download: '⬇️',
  upload: '⬆️',
  view: '👁️',
  more: '⋯',
  complete: '✔️',
  payment: '💳',
  approve: '✅',
  reject: '❌',
  
  // Status Badges
  pending: '⏳',
  in_progress: '⏳',
  done: '✅',
  completed: '✅',
  active: '🟢',
  inactive: '🔴',
  cancelled: '❌',
  
  // Misc Icons
  remarks: '📝',
  notes: '📝',
  description: '📝',
  priority: '🚩',
  category: '🏷️',
  type: '🏷️',
  vendor: '🏢',
};

/**
 * Icon mapping for all common fields
 */
export const ICON_MAP = {
  // Entity Icons
  store: Store,
  stores: Store,
  user: Users,
  users: Users,
  engineer: Users,
  engineers: Users,
  vendor: Package,
  vendors: Package,
  isp: Wifi,
  
  // Date/Time Icons
  date: Calendar,
  deadline: Calendar,
  createdAt: Calendar,
  updatedAt: Calendar,
  startDate: Calendar,
  endDate: Calendar,
  
  // Status Icons
  status: Activity,
  state: Activity,
  progress: TrendingUp,
  
  // Configuration Icons
  config: Settings,
  settings: Settings,
  configuration: Settings,
  device: Component,
  inventory: Box,
  
  // Financial Icons
  billing: CreditCard,
  billing_status: CreditCard,
  subscription: CreditCard,
  price: DollarSign,
  amount: DollarSign,
  cost: DollarSign,
  
  // Document Icons
  document: FileText,
  file: FileText,
  folder: Folder,
  
  // Action Icons (reserved - use separately)
  edit: Edit,
  save: CheckCircle,
  delete: Trash2,
  download: Download,
  upload: Upload,
  view: Eye,
  add: Plus,
  remove: X,
  more: MoreVertical,
  
  // Location Icons
  location: MapPin,
  address: MapPin,
  city: MapPin,
  
  // Contact Icons
  phone: Phone,
  email: Mail,
  contact: Users,
  
  // Technical Icons
  network: Network,
  api: Zap,
  database: GitBranch,
  
  // Other Icons
  info: AlertCircle,
  details: FileText,
  permissions: Shield,
  access: Lock,
  assigned: Users,
  assignee: Users,
  owner: Users,
  priority: Flag,
  category: Tag,
  type: Tag,
  delivery: Truck,
  tracking: TrendingUp,
  quantity: Box,
  signal: Gauge,
  speed: Zap,
};

/**
 * Tooltip text for each field
 */
export const TOOLTIP_TEXT = {
  // Entity Fields
  'store': 'Store name',
  'store_code': 'Store identifier code',
  'user': 'User or employee name',
  'assigned_to': 'Assigned engineer',
  'engineer': 'Engineering team member',
  'vendor': 'Vendor organization',
  'isp': 'Internet Service Provider',
  
  // Date/Time Fields
  'deadline': 'Task deadline date',
  'deadline_at': 'Deadline date and time',
  'date': 'Date',
  'created_at': 'Created date',
  'updated_at': 'Last updated',
  'start_date': 'Start date',
  'end_date': 'End date',
  'due_date': 'Due date',
  
  // Status Fields
  'status': 'Current status',
  'progress': 'Progress indicator',
  'config_status': 'Configuration status',
  'approval_status': 'Approval status',
  'delivery_status': 'Delivery tracking status',
  
  // Location Fields
  'location': 'Physical location',
  'address': 'Full address',
  'city': 'City location',
  'region': 'Geographic region',
  'site': 'Site name',
  
  // Contact Fields
  'phone': 'Phone number',
  'email': 'Email address',
  'contact': 'Contact information',
  'poc': 'Point of contact',
  'poc_name': 'Contact person name',
  'poc_contact': 'Contact person number',
  
  // Financial Fields
  'billing': 'Billing information',
  'billing_status': 'Billing status',
  'subscription': 'Subscription details',
  'price': 'Unit price',
  'amount': 'Total amount',
  'cost': 'Cost value',
  'monthly_cost': 'Monthly billing cost',
  
  // Document Fields
  'document': 'Document file',
  'file': 'File attachment',
  'folder': 'Folder container',
  'attachment': 'Attached file',
  'file_name': 'Document filename',
  
  // Assignment Fields
  'assigned': 'Assignment status',
  'assignee': 'Person assigned',
  'owner': 'Owner/creator',
  'assigned_to': 'Assigned to person',
  'assigned_date': 'Assignment date',
  
  // Technical Fields
  'network': 'Network information',
  'api': 'API endpoint',
  'database': 'Database reference',
  'type': 'Item type',
  'category': 'Item category',
  
  // Quantity/Count Fields
  'quantity': 'Number of items',
  'count': 'Total count',
  'total': 'Total amount',
  'aps_needed': 'Number of access points',
  'floor_size': 'Floor area size',
  
  // Technical Specs
  'speed': 'Connection speed',
  'signal': 'Signal strength',
  'bandwidth': 'Bandwidth capacity',
  'latency': 'Network latency',
  
  // Other Fields
  'priority': 'Priority level',
  'delivery': 'Delivery information',
  'tracking': 'Tracking status',
  'permissions': 'Access permissions',
  'access': 'Access level',
  'remarks': 'Additional remarks',
  'notes': 'Notes and comments',
  'description': 'Item description',
  'details': 'Additional details',
};

/**
 * Action buttons mapping
 */
export const ACTION_ICONS = {
  edit: { icon: Edit, label: 'Edit', tooltip: 'Edit this item' },
  save: { icon: CheckCircle, label: 'Save', tooltip: 'Save changes' },
  cancel: { icon: X, label: 'Cancel', tooltip: 'Cancel editing' },
  delete: { icon: Trash2, label: 'Delete', tooltip: 'Delete item' },
  download: { icon: Download, label: 'Download', tooltip: 'Download file' },
  upload: { icon: Upload, label: 'Upload', tooltip: 'Upload file' },
  view: { icon: Eye, label: 'View', tooltip: 'View details' },
  add: { icon: Plus, label: 'Add', tooltip: 'Add new item' },
  remove: { icon: X, label: 'Remove', tooltip: 'Remove item' },
  more: { icon: MoreVertical, label: 'More', tooltip: 'More options' },
  share: { icon: Share2, label: 'Share', tooltip: 'Share this item' },
  copy: { icon: Copy, label: 'Copy', tooltip: 'Copy to clipboard' },
  search: { icon: Search, label: 'Search', tooltip: 'Search items' },
  expand: { icon: ChevronDown, label: 'Expand', tooltip: 'Show more' },
  next: { icon: ArrowRight, label: 'Next', tooltip: 'Go to next' },
};

/**
 * Get icon component for a field name
 */
export function getFieldIcon(fieldName: string) {
  const normalized = fieldName.toLowerCase().replace(/_/g, '');
  return ICON_MAP[normalized as keyof typeof ICON_MAP] || FileText;
}

/**
 * Get tooltip text for a field
 */
export function getFieldTooltip(fieldName: string): string {
  const key = fieldName.toLowerCase();
  return TOOLTIP_TEXT[key as keyof typeof TOOLTIP_TEXT] || fieldName;
}

/**
 * Get action icon and details
 */
export function getActionIcon(action: string) {
  const key = action.toLowerCase();
  return ACTION_ICONS[key as keyof typeof ACTION_ICONS];
}

/**
 * Get emoji icon for a field (icon-only design)
 */
export function getEmojiIcon(fieldName: string): string {
  const normalized = fieldName.toLowerCase().replace(/_/g, '');
  const key = Object.keys(EMOJI_ICON_MAP).find(
    k => k.toLowerCase().replace(/_/g, '') === normalized
  );
  return key ? EMOJI_ICON_MAP[key as keyof typeof EMOJI_ICON_MAP] : '📋';
}

/**
 * Get emoji icon by exact field name
 */
export function getEmojiIconByName(fieldName: string): string {
  return EMOJI_ICON_MAP[fieldName.toLowerCase() as keyof typeof EMOJI_ICON_MAP] || '📋';
}
