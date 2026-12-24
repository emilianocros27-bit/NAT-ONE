import json,re,glob
V=1.06;best=None
for f in glob.glob('/root/.claude/projects/-home-user/*.jsonl'):
    for l in open(f):
        if '7pJfOUKVKUkVcJhFp6PN' in l and 'spoken_duration_secs' in l:
            u=l.replace('\\\\"','"').replace('\\"','"')
            w=re.findall(r'\{"text":"([^"]*)","type":"word","start":([\d.]+),"end":([\d.]+)\}',u)
            if len(w)>200: best=w[:249]
W=[[a,float(b)/V,float(c)/V] for a,b,c in best if not a.startswith('[')]
# Opus 5.6 en un solo rótulo
o=[];i=0
while i<len(W):
    if W[i][0]=='cinco' and W[i+1][0]=='punto': o.append(['5.6.',W[i][1],W[i+2][2]]);i+=3
    else: o.append(W[i]);i+=1
json.dump(o,open('words.json','w'),ensure_ascii=False)
print(len(o),o[:3],o[-1])
