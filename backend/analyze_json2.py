import json

with open('results/2025-videorag-with-extreme-long-context-videos-2502-01549.json', 'r', encoding='utf-8') as f:
    d = json.load(f)

print("=== Detailed Element Count ===\n")

# Count elements at each level
top_level = len(d.get('kids', []))
nested_in_kids = 0
nested_in_rows = 0
nested_in_list_items = 0
double_nested = 0

def count_nested(kids, depth=1):
    global nested_in_kids, nested_in_rows, nested_in_list_items, double_nested
    
    for el in kids:
        if depth == 1:
            # Top level
            if 'kids' in el:
                nested_in_kids += len(el['kids'])
                # Check for deeper nesting
                if el['kids']:
                    for nested in el['kids']:
                        if 'kids' in nested:
                            double_nested += len(nested['kids'])
        
        if 'rows' in el:
            for row in el['rows']:
                if 'cells' in row:
                    nested_in_rows += len(row['cells'])
        
        if 'list items' in el:
            nested_in_list_items += len(el['list items'])
        
        # Recurse
        if 'kids' in el and depth < 3:
            count_nested(el['kids'], depth + 1)

count_nested(d.get('kids', []))

print(f"Top-level elements: {top_level}")
print(f"Elements nested in top-level 'kids': {nested_in_kids}")
print(f"Elements nested in table 'cells': {nested_in_rows}")
print(f"Elements in 'list items': {nested_in_list_items}")
print(f"Elements nested deeper (2+ levels): {double_nested}")
print(f"\nTotal if counting nested: {top_level + nested_in_kids + nested_in_rows + nested_in_list_items}")

# Now check: are any top-level elements BOTH in kids AND duplicated elsewhere?
print("\n=== Checking for structure issues ===")

# Find elements that have both 'page number' and 'kids'
containers = []
for i, el in enumerate(d.get('kids', [])):
    if 'kids' in el and el['kids']:
        containers.append({
            'idx': i,
            'type': el.get('type'),
            'page': el.get('page number'),
            'num_kids': len(el['kids'])
        })

print(f"Top-level elements with nested 'kids': {len(containers)}")
if containers:
    print("First 5 containers:")
    for c in containers[:5]:
        print(f"  {c['idx']}: type={c['type']}, page={c['page']}, has {c['num_kids']} nested kids")
