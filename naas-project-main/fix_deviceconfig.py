import re

path = "src/pages/DeviceConfigurations.tsx"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Find the position right after the second </Sheet> (end of good content)
# Good content ends with:  "      </Sheet>\n\n      {/* Image Preview Modal */}\n"
# Then comes garbage. Find the position of the pattern:
# "      </Sheet>" followed eventually by "{previewImage && (" with a span or broken content

# We know the good SheetContent/Sheet block ends. Let's find where the real previewImage modal starts.
# The real modal has: className="fixed inset-0 z-50 bg-black/80
# We want to keep from start to the first </Sheet> (after SiteDetailPanel), then jump to the real modal.

# Strategy: find the LAST occurrence of "</Sheet>" before the Assign Engineer Dialog
# and keep up to that point, then append the correct Image Preview Modal + rest.

lines = content.split('\n')
total = len(lines)
print(f"Total lines: {total}")

# Find: the Sheet close that ends our new component (should be around line 555 originally)
# Find "Assign Engineer Dialog" comment
assign_dialog_line = None
for i, l in enumerate(lines):
    if "Assign Engineer Dialog" in l:
        assign_dialog_line = i
        print(f"Assign Engineer Dialog at line {i+1}: {l}")
        break

# Find the last </Sheet> before assign_dialog_line
sheet_close_line = None
for i in range(assign_dialog_line, -1, -1):
    if lines[i].strip() == "</Sheet>":
        sheet_close_line = i
        print(f"Last </Sheet> before dialog at line {i+1}")
        break

# Find "fixed inset-0 z-50" (real preview modal div className)
preview_modal_line = None
for i in range(sheet_close_line, total):
    if "fixed inset-0 z-50 bg-black/80" in lines[i]:
        preview_modal_line = i
        print(f"Preview modal div at line {i+1}: {lines[i]}")
        break

# The real Image Preview Modal block starts 3 lines before the className div:
# line i-2: {/* Image Preview Modal */}
# line i-1: {previewImage && (
# line i:   <div
# line i+1:   className=...
# So we want to keep lines[0..sheet_close_line] + lines[preview_modal_line-3..end]
cut_start = preview_modal_line - 3
print(f"Keeping lines 1-{sheet_close_line+1} and {cut_start+1}-{total}")

good_lines = lines[0:sheet_close_line+1] + [""] + lines[cut_start:]
with open(path, "w", encoding="utf-8") as f:
    f.write('\n'.join(good_lines))
print(f"Done. Written {len(good_lines)} lines.")

