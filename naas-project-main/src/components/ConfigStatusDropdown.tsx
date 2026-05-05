import React, { useState } from 'react';
import { ChevronDown, AlertCircle, Loader2 } from 'lucide-react';

interface ConfigStatusDropdownProps {
  siteId: number;
  currentStatus: 'Not Started' | 'In Progress' | 'Completed' | 'Live';
  onStatusChange?: (newStatus: string) => void;
  disabled?: boolean;
  showLabel?: boolean;
  compact?: boolean;
  canEdit?: boolean;
}

const CONFIG_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Completed', 'Live'] as const;

const STATUS_COLORS = {
  'Not Started': { bg: 'bg-gray-100', text: 'text-gray-700', badge: 'bg-gray-200' },
  'In Progress': { bg: 'bg-blue-100', text: 'text-blue-700', badge: 'bg-blue-200' },
  'Completed': { bg: 'bg-green-100', text: 'text-green-700', badge: 'bg-green-200' },
  'Live': { bg: 'bg-purple-100', text: 'text-purple-700', badge: 'bg-purple-200' },
};

export const ConfigStatusDropdown: React.FC<ConfigStatusDropdownProps> = ({
  siteId,
  currentStatus,
  onStatusChange,
  disabled = false,
  showLabel = true,
  compact = false,
  canEdit = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>(currentStatus);

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === status) {
      setIsOpen(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `/api/site-assignments/${siteId}/update_config_status/`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ config_status: newStatus }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      setStatus(newStatus);
      setIsOpen(false);
      onStatusChange?.(newStatus);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to update status';
      setError(errorMessage);
      console.error('Status update error:', err);
    } finally {
      setLoading(false);
    }
  };

  const colors = STATUS_COLORS[status as keyof typeof STATUS_COLORS] || STATUS_COLORS['Not Started'];

  if (compact) {
    return (
      <div className="relative inline-block">
        <div className={`px-2 py-1 rounded text-sm font-medium ${colors.badge}`}>
          {status}
        </div>
      </div>
    );
  }

  if (!canEdit || disabled) {
    return (
      <div className="flex items-center gap-2">
        {showLabel && <span className="text-sm text-gray-600">Status:</span>}
        <div className={`px-3 py-2 rounded-md ${colors.bg} ${colors.text} font-medium`}>
          {status}
        </div>
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      {showLabel && <label className="block text-sm font-medium text-gray-700 mb-2">Config Status</label>}
      
      <div className="relative">
        <button
          onClick={() => !loading && setIsOpen(!isOpen)}
          disabled={disabled || loading}
          className={`
            w-full px-2 py-1 rounded text-sm border border-gray-300 
            flex items-center justify-between gap-1
            font-medium transition-colors
            ${loading ? 'bg-gray-50 cursor-wait' : 'bg-white hover:bg-gray-50'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            ${colors.bg} ${colors.text}
          `}
        >
          <span className="flex items-center gap-1">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {status}
          </span>
          <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-md shadow-lg z-50">
            {CONFIG_STATUS_OPTIONS.map((option) => {
              const optionColors = STATUS_COLORS[option as keyof typeof STATUS_COLORS];
              const isSelected = option === status;
              
              return (
                <button
                  key={option}
                  onClick={() => handleStatusChange(option)}
                  disabled={loading}
                  className={`
                    w-full text-left px-3 py-1 text-sm border-b last:border-b-0
                    transition-colors font-medium
                    ${isSelected ? `${optionColors.bg} ${optionColors.text}` : 'hover:bg-gray-50'}
                    ${loading ? 'cursor-wait opacity-75' : 'cursor-pointer'}
                  `}
                >
                  <div className="flex items-center gap-2">
                    <span>{option}</span>
                    {isSelected && <span className="text-xs font-bold">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-2 flex items-center gap-2 text-red-600 text-sm bg-red-50 p-2 rounded">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default ConfigStatusDropdown;
