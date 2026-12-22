import os,time,urllib.request,re
OUT='/home/claude/site/sources/mustalah/html'
i=1;miss=0
while miss<3 and i<120:
    p=f'{OUT}/{i}.html'
    if not os.path.exists(p):
        try:
            r=urllib.request.urlopen(urllib.request.Request(f'https://shamela.ws/book/21581/{i}',headers={'User-Agent':'Mozilla/5.0 (research; maarifa-platform)'}),timeout=30).read()
            if b'class="nass' not in r: miss+=1; print('nonass',i); i+=1; continue
            open(p,'wb').write(r); time.sleep(0.5)
        except Exception as e: print('err',i,e); miss+=1
    i+=1
print('last',i)
