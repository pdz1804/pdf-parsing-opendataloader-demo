import json

with open('results/2025-videorag-with-extreme-long-context-videos-2502-01549.json', 'r', encoding='utf-8', errors='ignore') as f:
    d = json.load(f)

pages = {}
for el in d.get('kids', []):
    p = el.get('page number', 0)
    pages[p] = pages.get(p, 0) + 1

print("Elements per page:")
for p in sorted(pages.keys()):
    print(f"  Page {p}: {pages[p]} elements")

print(f"\nTotal elements: {sum(pages.values())}")
