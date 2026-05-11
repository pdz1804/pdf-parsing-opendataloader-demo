import json
import glob

f = sorted(glob.glob('results/*.json'))[-1]
print(f"Reading: {f}\n")

with open(f, 'r', encoding='utf-8', errors='ignore') as fp:
    d = json.load(fp)

pages = {}
for el in d.get('kids', []):
    p = el.get('page number', 0)
    pages[p] = pages.get(p, 0) + 1

print("Elements per page:")
for p in sorted(pages.keys()):
    print(f"  Page {p}: {pages[p]} elements")

print(f"\nTotal elements: {sum(pages.values())}")
