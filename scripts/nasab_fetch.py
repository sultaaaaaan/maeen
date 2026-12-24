import os,sys,time,urllib.request,re,html
OUT='/home/claude/site/sources/nasab/html'
def get(i):
    p=f'{OUT}/{i}.html'
    if os.path.exists(p): return open(p).read()
    r=urllib.request.urlopen(urllib.request.Request(f'https://shamela.ws/book/26484/{i}',headers={'User-Agent':'Mozilla/5.0 (research; maarifa-platform)'}),timeout=30).read().decode('utf-8')
    open(p,'w').write(r); time.sleep(0.4); return r
def text(i):
    t=get(i); m=re.search(r'<div class="nass" data-page-id="(\d+)" data-page-num="(\d+)">(.*?)(?=<div id="appended_pages"|<div class="text-center)',t,re.S)
    if not m: return None,None,''
    body=m.group(3).split('<hr>')[0]
    body=re.sub(r'<br\s*/?>|</p>','\n',body)
    return m.group(1),m.group(2),html.unescape(re.sub(r'<[^>]+>','',body)).strip()
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2])
    for i in range(a,b+1):
        pid,pn,tx=text(i)
        print(f'=== {i} (ص{pn})'); print(tx[:int(sys.argv[3]) if len(sys.argv)>3 else 99999])
