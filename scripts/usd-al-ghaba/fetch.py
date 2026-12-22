import os, time, random, urllib.request, concurrent.futures as cf
OUT='html'; os.makedirs(OUT, exist_ok=True)
LAST=3699
def get(i):
    p=f'{OUT}/{i}.html'
    if os.path.exists(p) and os.path.getsize(p)>5000: return i,'skip'
    for attempt in range(5):
        try:
            req=urllib.request.Request(f'https://shamela.ws/book/1110/{i}', headers={'User-Agent':'Mozilla/5.0 (research; maarifa-platform)'})
            with urllib.request.urlopen(req, timeout=30) as r: data=r.read()
            if b'class="nass"' not in data: raise ValueError('no nass')
            open(p+'.tmp','wb').write(data); os.replace(p+'.tmp',p)
            time.sleep(0.35+random.random()*0.3)
            return i,'ok'
        except Exception as e:
            time.sleep(2*(attempt+1))
    return i,'FAIL'
with cf.ThreadPoolExecutor(4) as ex:
    done=0
    for i,st in ex.map(get, range(1,LAST+1)):
        done+=1
        if st=='FAIL': print('FAIL',i,flush=True)
        if done%200==0: print('progress',done,flush=True)
print('DONE',flush=True)
