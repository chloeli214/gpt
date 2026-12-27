"""Build the local learner dictionary. Takes only the exact licensed text archive.
Run python3 make-wordbook.py ../kr-learner.zip [public/wordbook]
Source archive: https://codeload.github.com/basickorean/basickorean-vocab/zip/01516acf2c5c9796e3ccfe2b89b1d75a7536b5a1
"""
import sys,hashlib,json,re,zipfile,html
from collections import defaultdict
from pathlib import Path
source=Path(sys.argv[1])
dest=Path(sys.argv[2]) if len(sys.argv)>2 else Path('public/wordbook')
dest.mkdir(parents=True,exist_ok=True)
sha='01516acf2c5c9796e3ccfe2b89b1d75a7536b5a1'
if hashlib.sha256(source.read_bytes()).hexdigest()!='bc5345dfec18842807fe8583ab31d68b92fd9769034f99c04ddc4b8af78c35ea':
    raise ValueError('Unverified source')
archive=zipfile.ZipFile(source)
prefix='basickorean-vocab-'+sha+'/shards/'
files=set(archive.namelist())
def data(path):
    return json.loads(archive.read(prefix+path)) if prefix+path in files else {}
def clean(s):
    return ' '.join(html.unescape(str(s or '')).split())
def get_sense(block,i,j):
    try:
        gloss,definition=block[i][j][:2]
        return clean(gloss or definition)[:200]
    except (TypeError,IndexError,ValueError,KeyError):return ''
def dump(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
entries={}
reverse=defaultdict(list)
forms=defaultdict(set)
for key in sorted(f.split('/')[-1] for f in files if f.startswith(prefix+'core/') and f.endswith('.json')):
    ko=data('core/'+key)
    en=data('tr/en/'+key)
    zh=data('tr/zh/'+key)
    for word,items in ko.items():
        if not re.fullmatch('[-가-힣ㄱ-ㅎㅏ-ㅣ ]{1,32}',word):continue
        meanings=[]
        for i,item in enumerate(items):
            for j,s in enumerate(item.get('s',[])[:3]):
                a=get_sense(en.get(word),i,j)
                b=get_sense(zh.get(word),i,j)
                if not a or not b: continue
                pair=[a,b]
                if pair in meanings: continue
                if not meanings:
                    ex=next((clean(x) for x in s.get('ex') or [] if isinstance(x,str) and 4<=len(x)<=72 and re.search('[가-힣]',x) and '○' not in x),'')
                    entry=[item['i'],clean(item.get('p')),clean(item.get('pr')),ex,meanings]
                meanings.append(pair)
                if len(meanings)>=10:break
            for f in item.get('fm') or []:
                if isinstance(f,str) and f!=word and re.fullmatch('[가-힣]{2,24}',f):forms[f].add(word)
            if len(meanings)>=10:break
        if meanings:entries[word]=entry
if len(entries)<40000:raise ValueError('Missing entries')
translations=sorted({b for row in entries.values() for a,b in row[4]})
# Freeze the Traditional Chinese conversion so release builds agree across platforms.
mapping,exceptions=json.loads(Path(__file__).with_name('wordbook-map.json').read_text(encoding='utf8'))
table=str.maketrans(mapping)
trad={w:exceptions.get(w,w.translate(table)) for w in translations}
for w,row in sorted(entries.items()):
    for n,sense in enumerate(row[4]):
        a,b=sense
        sense[1]=trad[b]
        for term in re.split('[;,，、；]',a+';'+b+';'+trad[b]):
            term=term.lower().strip()
            if not re.fullmatch("[a-z][a-z' -]{1,28}|[一-鿿]{1,13}",term):continue
            result=reverse[term]
            if all(item[0]!=w for item in result):
                result.append([w,n])
                result.sort(key=lambda item:(item[1],len(item[0]),item[0]))
                del result[4:]
for f,ws in forms.items():
    if f not in entries and len(ws)==1 and next(iter(ws)) in entries: reverse[f]=[[next(iter(ws)),0]]
def emit(name,obj,n):
    shards=[{} for _ in range(n)]
    for k,v in sorted(obj.items()):
        shards[sum(map(ord,k))%n][k]=v
    for i,group in enumerate(shards):
        (dest/(name+str(i)+'.json')).write_text(dump(group)+'\n',encoding='utf-8')
emit('ko',entries,32)
emit('find',reverse,16)
print('Headwords',len(entries),'lookup aliases',len(reverse),'senses',sum(len(r[4]) for r in entries.values()))
(dest/'NOTICE.txt').write_text('''Korean Learners’ Dictionary (한국어기초사전) · National Institute of Korean Language, Republic of Korea.
https://krdict.korean.go.kr/
Source text via https://github.com/basickorean/basickorean-vocab/tree/01516acf2c5c9796e3ccfe2b89b1d75a7536b5a1
The selected dictionary text and derived lookup data are licensed under Creative Commons Attribution-ShareAlike 2.0 Korea.
https://creativecommons.org/licenses/by-sa/2.0/kr/
RIIZING LAND selected and shortened entries, converted Chinese text to Traditional Chinese, assembled lookup indexes and divided the data for offline use. No original media is included.
''',encoding='utf8')
