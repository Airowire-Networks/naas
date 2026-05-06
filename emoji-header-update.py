#!/usr/bin/env python3
"""
Batch update all dashboard pages to use emoji-only headers
"""
import re
import os

# Define emoji mappings for common header patterns
emoji_map = {
    'Store Code': '🆔', 'Store': '🏬', 'Store Name': '🏬', 'Code': '🆔',
    'City': '🏙️', 'Address': '📍', 'Location': '📍', 'POC': '👤', 'Contact': '☎️',
    'Email': '✉️', 'Phone': '📱', 'Deadline': '📅', 'Date': '📅', 'Status': '⚙️',
    'AP Count': '📶', 'APs': '📶', 'Devices': '📦', 'Pics': '📷', 'Pictures': '📷',
    'Files': '📁', 'Edit': '✏️', 'Delete': '🗑️', 'Actions': '✏️', 'Upload': '⬆️',
    'Download': '⬇️', 'Engineer': '👤', 'Vendor': '👷', 'Provider': '🏢', 'ISP': '📡',
    'Billing': '💰', 'Cost': '💵', 'Amount': '💵', 'Payment': '💳', 'Additional': '➕',
    'Live Date': '📅', 'Commission': '📅', 'Floor Plan': '📄', 'Area': '📐',
    'Config': '⚙️', 'Heatmap': '🗺️', 'Note': '💬', 'Attachments': '📎',
    'Provider ID': '🆔', 'Provider Name': '🏢', 'Contact Number': '☎️', 
    'Office Location': '📍', 'Operational Area': '🗺️', 'Service Type': '🔧',
    'OTC': '💰', 'SR. NO': '⏮️', 'PICKUP DATE': '📅', 'CONSIGNMENT NUMBER': '📦',
    'INVOICE': '📄', 'DELIVERY STATUS': '📫', 'COMMENTS': '💬', 'DELIVERED DATE': '✅'
}

files_to_update = [
    'src/pages/ISPManagement.tsx',
    'src/pages/Inventory.tsx',
    'src/pages/Delivery.tsx',
    'src/pages/EngineerDeviceConfigurations.tsx',
    'src/pages/ProjectOperations.tsx',
    'src/pages/SalesManagement.tsx',
    'src/pages/Labelling.tsx',
    'src/pages/Documents.tsx'
]

def update_headers(content):
    """Replace icon+text headers with emoji-only headers"""
    
    # Pattern 1: <TableHead>Text Label</TableHead> -> <TableHead text-center text-lg w-8>emoji</TableHead>
    for label, emoji in emoji_map.items():
        # Simple text-only header
        pattern = r'<TableHead>(' + re.escape(label) + r')</TableHead>'
        replacement = f'<TableHead className="text-center text-lg w-8" title="{label}">{emoji}</TableHead>'
        content = re.sub(pattern, replacement, content)
        
        # With className attribute
        pattern = r'<TableHead className="[^"]*">(' + re.escape(label) + r')</TableHead>'
        replacement = f'<TableHead className="text-center text-lg w-8" title="{label}">{emoji}</TableHead>'
        content = re.sub(pattern, replacement, content)
    
    return content

os.chdir('c:\\Users\\BharatiSakri\\Downloads\\naas-project-main\\naas-project-main')

for filepath in files_to_update:
    if os.path.exists(filepath):
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            updated = update_headers(content)
            
            if updated != content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(updated)
                print(f'✓ Updated {filepath}')
            else:
                print(f'⚠ No changes needed for {filepath}')
        except Exception as e:
            print(f'✗ Error updating {filepath}: {e}')
    else:
        print(f'⚠ File not found: {filepath}')

print('\n✅ All files processed!')
