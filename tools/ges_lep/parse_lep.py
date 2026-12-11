import pdfplumber, csv, sys
rows=[]
with pdfplumber.open('/mnt/user-data/uploads/99077103-LEP_29_del_2025_versi_n_PDF.pdf') as pdf:
    for i,p in enumerate(pdf.pages):
        for t in p.extract_tables():
            for r in t:
                r=[(c or '').replace('\n',' ').strip() for c in r]
                rows.append([i+1]+r)
print(len(rows)); 
from collections import Counter
print(Counter(len(r) for r in rows))
for r in rows[:4]: print(r)
csv.writer(open('lep_raw.csv','w',newline='')).writerows(rows)
