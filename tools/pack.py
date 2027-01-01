import numpy as np, cv2, json, sys
from PIL import Image
import os
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/"
ZZ=sorted([(i,j) for i in range(8) for j in range(8)],key=lambda p:(p[0]+p[1],p[1] if (p[0]+p[1])%2==0 else p[0]))
C=np.array([[np.sqrt((1 if k==0 else 2)/8)*np.cos((2*n+1)*k*np.pi/16) for n in range(8)] for k in range(8)])
class Enc: # LZMA style binary range coder
    def __init__(s): s.low=0; s.rng=0xFFFFFFFF; s.cache=0; s.n=1; s.out=bytearray(); s.p={}
    def shift(s):
        if s.low<0xFF000000 or s.low>0xFFFFFFFF:
            c=s.cache; car=s.low>>32
            while s.n: s.out.append((c+car)&255); c=0xFF; s.n-=1
            s.cache=(s.low>>24)&255
        s.n+=1; s.low=(s.low&0x00FFFFFF)<<8
    def bit(s,c,b):
        p,k=s.p.get(c,(2048,0)); m=(s.rng>>12)*p
        r=5 if k>14 else 4 if k>4 else 2 if k<2 else 3
        if b: s.low+=m; s.rng-=m; p-=p>>r
        else: s.rng=m; p+=(4096-p)>>r
        p=max(40,min(4056,p)); s.p[c]=(p,k+1)
        while s.rng<0x1000000: s.rng=(s.rng<<8)&0xFFFFFFFF; s.shift()
    def num(s,c,v): # exp golomb, adaptive
        v+=1; n=v.bit_length()-1
        for i in range(n): s.bit(c+min(i,11),1)
        s.bit(c+min(n,11),0)
        for i in range(n-1,-1,-1): s.bit(c+(12+min(n,8) if i==n-1 else 30),(v>>i)&1)
    def sgn(s,c,v): s.num(c,v*2-1 if v>0 else -2*v)
    def done(s):
        for _ in range(5): s.shift()
        o=bytes(s.out[1:]); return o
def plane(e,P,M,q,c0,slope):
    h,w=P.shape; bh,bw=(h+7)//8,(w+7)//8
    P=np.pad(P,((0,bh*8-h),(0,bw*8-w)),mode="edge"); M=np.pad(M,((0,bh*8-h),(0,bw*8-w)))
    dc=np.zeros((bh+1,bw+1),int); nz=np.zeros((bh+1,bw+1),int); R=np.zeros_like(P)
    for y in range(bh):
        for x in range(bw):
            m=M[y*8:y*8+8,x*8:x*8+8]
            pred=(dc[y+1,x]+dc[y,x+1])/2 if x and y else dc[y+1,x] if x else dc[y,x+1]
            pred=int(np.floor(pred))
            e.bit(c0+0+(1 if x and nz[y+1,x]>=0 else 0),1 if m.any() else 0)
            if not m.any(): dc[y+1,x+1]=pred; nz[y+1,x+1]=-1; continue
            b=P[y*8:y*8+8,x*8:x*8+8].copy(); mm=m>0
            # fill what is outside so it costs little: iterate towards what the code can hold
            if not mm.all():
                f=b.copy(); f[~mm]=b[mm].mean()
                for _ in range(12):
                    k=C@f@C.T; k[np.add.outer(np.arange(8),np.arange(8))>4]=0; r=C.T@k@C; f[~mm]=r[~mm]
                b=f
            k=C@b@C.T; v=[]
            for i,(a,bb) in enumerate(ZZ):
                st=q*(1+slope*(a+bb)); u=k[a,bb]/st if i else k[0,0]/q
                v.append(int(np.sign(u)*np.floor(abs(u)+(.5 if i==0 else .36))))
            e.sgn(c0+10,v[0]-pred); dc[y+1,x+1]=v[0]
            last=max([i for i in range(1,64) if v[i]] or [0])
            ctx=min(2,(max(nz[y+1,x],0)+max(nz[y,x+1],0))//7); prev=0; i=1
            nz[y+1,x+1]=sum(1 for t in v[1:] if t)
            i=1; z=0
            while i<64:
                band=min(i,6) if i<7 else 7 if i<12 else 8 if i<20 else 9 if i<34 else 10
                if not z:
                    e.bit(c0+60+band*3+ctx,1 if i>last else 0)
                    if i>last: break
                t=v[i]; e.bit(c0+100+band*3+min(prev,2),1 if t else 0)
                if t:
                    A=abs(t)-1; e.bit(c0+140+min(band,5),1 if t<0 else 0) if 0 else None
                    e.num(c0+150+40*min(prev,1),A); e.bit(c0+240,1 if t<0 else 0) if 0 else e.bit(5000,1 if t<0 else 0)
                    prev=min(2,abs(t)); z=0
                else: prev=0; z=1
                i+=1
            rec=np.zeros((8,8))
            for i,(a,bb) in enumerate(ZZ): rec[a,bb]=v[i]*(q if i==0 else q*(1+slope*(a+bb)))
            R[y*8:y*8+8,x*8:x*8+8]=C.T@rec@C
    return R[:h,:w]
def contours(al,eps):
    a=cv2.GaussianBlur(al,(0,0),.8); m=(a>140).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); big=max(cv2.contourArea(c) for c in cs); out=[]
    for c in cs:
        if cv2.contourArea(c)>big*.004:
            p=cv2.approxPolyDP(c,eps,True)[:,0,:]
            if len(p)>2: out.append(p)
    return out
def load(name):
    return np.asarray(Image.open(D+name+".png").convert("RGBA")).astype(np.float32)
def encode(e,A,w,q,qc,eps=1.1,cs=None):
    al=A[...,3].astype(np.uint8); cs=cs or contours(al,eps); P=np.vstack(cs); x0,y0=P.min(0); x1,y1=P.max(0)
    W=x1-x0+1; H=y1-y0+1; h=round(w*H/W); G=600/max(W,H)
    e.num(300,int(w)); e.num(300,int(h)); e.num(320,len(cs))
    polys=[]
    for c in cs:
        s=np.round((c-[x0,y0])*G).astype(int); e.num(340,len(s)); px=py=0; pts=[]
        for X,Y in s: e.sgn(400,int(X-px)); e.sgn(440,int(Y-py)); px,py=X,Y; pts.append((X/G,Y/G))
        polys.append(pts)
    crop=A[y0:y1+1,x0:x1+1]; a=crop[...,3:]/255
    solid=(a[...,0]>.92).astype(np.uint8)
    rgb=crop[...,:3].copy()
    # colors at the soft rim come from inside
    bad=(1-solid).astype(np.uint8); w1=cv2.GaussianBlur(solid.astype(np.float32),(0,0),3)+1e-4
    f=np.stack([cv2.GaussianBlur(rgb[...,i]*solid,(0,0),3)/w1 for i in range(3)],-1); rgb[bad>0]=f[bad>0]
    mk=cv2.resize(cv2.dilate((w1>.02).astype(np.uint8),np.ones((3,3))),(w,h),interpolation=cv2.INTER_NEAREST)
    s=cv2.resize(rgb,(w,h),interpolation=cv2.INTER_AREA); bl=cv2.GaussianBlur(s,(0,0),1.0); s=np.clip(s+.45*(s-bl),0,255)
    r,g,b=s[...,0],s[...,1],s[...,2]; Y=.299*r+.587*g+.114*b
    mk2=np.zeros((h,w),np.uint8)
    for c in cs: cv2.fillPoly(mk2,[np.round((c-[x0,y0])*[w/W,h/H]).astype(np.int32)],1)
    mk2=cv2.dilate(mk2,np.ones((3,3),np.uint8))
    R=plane(e,Y-128,mk2,q,1000,.16)
    cw,ch=(w+3)//4,(h+3)//4; mc=cv2.resize(cv2.dilate(mk2,np.ones((5,5),np.uint8)),(cw,ch),interpolation=cv2.INTER_NEAREST)
    k=np.zeros((ch*4,cw*4)); 
    def small(p): p=np.pad(p,((0,ch*4-h),(0,cw*4-w)),mode="edge"); return cv2.resize(p.astype(np.float32),(cw,ch),interpolation=cv2.INTER_AREA)
    cb=small((b-Y)*.564); cr=small((r-Y)*.713)
    B=plane(e,cb,mc,qc,2000,.2); Rr=plane(e,cr,mc,qc,2000,.2)
    return dict(w=w,h=h,W=W,H=H,x0=int(x0),y0=int(y0),polys=polys,Y=R+128,B=B,R=Rr,cs=cs)
import json
W={"parka":(100,14),"puffer":(124,22),"overcoat":(104,12),"trench":(92,21),"aviator2":(116,23),"rainshell":(98,15),"sweater":(116,27),"hoodie":(106,25),"baselayer":(96,19),"tee":(112,16),"jeans":(46,19),"shorts":(66,16),"boots":(80,19),"leatherboots":(80,19),"rainboots":(76,19),"sneakers":(80,20),"umbrella":(76,16),"toque":(74,20),"beanie":(74,8),"gloves":(74,21),"scarf":(78,23),"sunglasses":(76,20),"cap":(76,15),"car":(256,17)}
LETTERS=[chr(c) for c in range(35,127) if c!=92] # 91 letters that need no escape: two of them hold 13 bits
def text(b):
    b=b.rstrip(b"\0"); pad=-len(b)*8%13; n=int.from_bytes(b,"big")<<pad
    return "".join(LETTERS[(n>>s&8191)//91]+LETTERS[(n>>s&8191)%91] for s in range(len(b)*8+pad-13,-1,-13))
out={}; meta={}; tot=0
car=load("car-day"); al=car[...,3]
# the body of the car without its floor
for k,(w,q) in W.items():
    A=load("car-day" if k=="car" else k)
    if k=="beanie": A[...,:3]=np.clip((A[...,:3]-50)*1.5+76,0,255) # charcoal on a near-black widget: lifted, so that the knit shows
    e=Enc(); m=encode(e,A,w,q,6,.9); b=e.done(); out[k]=[q,6,text(b)]; tot+=len(b)
    meta[k]=(m["w"],m["h"],m["x0"],m["y0"],int(m["W"]),int(m["H"]))
# the snow on the car: what the snowy photo has and the clear one has not
S=load("car-snow"); d=((S[...,3]>200)&((al<128)|(np.abs(S[...,:3]-car[...,:3]).sum(-1)>90))&(S[...,:3].mean(-1)>95)).astype(np.uint8); d[330:]=0
d=cv2.morphologyEx(d,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); d=cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); S[...,3]=d*255.
e=Enc(); cs=contours(S[...,3].astype(np.uint8),.9); cs=[max(cs,key=cv2.contourArea)]; m=encode(e,S,150,16,14,.9,cs); b=e.done(); out["snow"]=[16,14,text(b)]; tot+=len(b); meta["snow"]=(m["w"],m["h"],m["x0"],m["y0"],int(m["W"]),int(m["H"])); print("snow",len(b),meta["snow"],"car",meta["car"])
t,n=load("trench"),load("trenchnavy"); mm=t[...,3]>250; T=t[mm][:,:3]; N=n[mm][:,:3]; y=lambda a:a@[.299,.587,.114]
A_=np.polyfit(y(T),y(N),1); print("navy luma",A_,"U",np.polyfit(y(T),(N[:,2]-y(N))*.564,1),"V",np.polyfit(y(T),(N[:,0]-y(N))*.713,1))
s="const PACK = {\n"+"".join(f'  {k}: [{q}, {qc}, "{t}"],\n' for k,(q,qc,t) in out.items())+"};\n"
open(D+"src/pack.js","w").write(s); json.dump(meta,open(D+"tools/sizes.json","w")); print(tot,len(s),meta)
