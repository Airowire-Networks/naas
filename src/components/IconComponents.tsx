import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getFieldIcon, getFieldTooltip, getEmojiIconByName } from '@/lib/icons';

interface HeaderCellProps {
  label: string;
  fieldName?: string;
  sortable?: boolean;
  onSort?: () => void;
  className?: string;
  iconOnly?: boolean;
}

/**
 * Table header cell with icon and tooltip (icon + text or icon-only)
 */
export function HeaderCell({ label, fieldName, onSort, className = '', iconOnly = false }: HeaderCellProps) {
  const Icon = getFieldIcon(fieldName || label);
  const tooltip = getFieldTooltip(fieldName || label);
  const emoji = getEmojiIconByName(fieldName || label);
  
  if (iconOnly) {
    // Icon-only design with emoji
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div 
              className={`flex items-center justify-center cursor-help text-lg ${className}`}
              onClick={onSort}
              role="columnheader"
            >
              {emoji}
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs bg-slate-900 text-white">
            {label}
            <br />
            <span className="text-xs opacity-75">{tooltip}</span>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Standard icon + text design
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div 
            className={`flex items-center gap-2 cursor-help ${className}`}
            onClick={onSort}
          >
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span>{label}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs bg-slate-900 text-white">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

interface ActionButtonProps {
  icon?: React.ReactNode;
  label?: string;
  tooltip: string;
  onClick?: () => void;
  variant?: 'default' | 'destructive' | 'outline' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  iconOnly?: boolean;
  emoji?: string;
}

/**
 * Action button with icon and tooltip (icon + text or icon-only)
 */
export function ActionButton({ 
  icon, 
  label = '', 
  tooltip, 
  onClick, 
  variant = 'ghost',
  size = 'sm',
  className = '',
  iconOnly = false,
  emoji = '⋯'
}: ActionButtonProps) {
  const buttonContent = iconOnly ? (
    <span className="text-lg">{emoji}</span>
  ) : (
    <>
      {icon}
      <span className="ml-1">{label}</span>
    </>
  );

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            className={`flex items-center justify-center gap-1 p-2 rounded hover:bg-muted transition-colors ${className}`}
            title={label}
          >
            {buttonContent}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs bg-slate-900 text-white">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Status badge with icon (icon-only or icon + text)
 */
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  icon: LucideIcon;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  tooltip?: string;
  iconOnly?: boolean;
  emoji?: string;
}

export function StatusBadge({ status, icon: Icon, variant = 'default', tooltip, iconOnly = false, emoji }: StatusBadgeProps) {
  const content = (
    <Badge variant={variant} className=" cursor-help inline-flex items-center gap-1">
      {iconOnly && emoji ? (
        <span>{emoji}</span>
      ) : (
        <>
          <Icon className="h-3 w-3" />
          <span>{status}</span>
        </>
      )}
    </Badge>
  );

  if (!tooltip) return content;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {content}
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs bg-slate-900 text-white">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
