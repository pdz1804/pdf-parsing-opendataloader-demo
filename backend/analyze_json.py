import json

with open('results/2025-videorag-with-extreme-long-context-videos-2502-01549.json', 'r', encoding='utf-8', errors='ignore') as f:
    d = json.load(f)

print("=== JSON Structure Analysis ===\n")

# Check first 10 top-level elements
print("First 10 top-level elements:")
for i, el in enumerate(d.get('kids', [])[:10]):
    has_page = 'page number' in el
    page = el.get('page number', 'MISSING')
    has_kids = 'kids' in el
    num_kids = len(el.get('kids', []))
    
    print(f"  {i}: type={el.get('type', '?')}, page={page}, has_kids={has_kids}, num_kids={num_kids}")
    
    # Check first nested kid
    if has_kids and num_kids > 0:
        nested = el['kids'][0]
        nested_has_page = 'page number' in nested
        nested_page = nested.get('page number', 'MISSING')
        print(f"      └─ First kid: type={nested.get('type', '?')}, page={nested_page} (has_page={nested_has_page})")

print("\n=== Counting elements with/without page numbers ===")
with_page = 0
without_page = 0
nested_without_page = 0

def count_page_fields(kids, depth=0):
    global with_page, without_page, nested_without_page
    for el in kids:
        if 'page number' in el:
            with_page += 1
        else:
            without_page += 1
            if depth > 0:
                nested_without_page += 1
        
        if 'kids' in el:
            count_page_fields(el['kids'], depth + 1)
        if 'list items' in el:
            count_page_fields(el['list items'], depth + 1)

count_page_fields(d.get('kids', []))
print(f"  Elements WITH 'page number' field: {with_page}")
print(f"  Elements WITHOUT 'page number' field: {without_page}")
print(f"  Nested elements WITHOUT 'page number': {nested_without_page}")
print(f"  Total: {with_page + without_page}")
