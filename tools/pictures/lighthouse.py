"""The Lighthouse of Alexandria as a lit 3D model (square, eight-sided, then round), for the two-ink print."""
import sys, numpy as np
from multiprocessing import Pool
from scipy import ndimage as N
from printing import two_inks
W,H=1000,1500; F=np.float32
ANG=np.deg2rad(33); CA,SA=F(np.cos(ANG)),F(np.sin(ANG))
L=np.array([-.62,.50,.60]); L/=np.linalg.norm(L)
mx,mn=np.maximum,np.minimum
def box2(x,z,w): return mx(np.abs(x),np.abs(z))-w
def octa(x,z,w): x,z=np.abs(x),np.abs(z); return mx(mx(x,z),(x+z)*F(.70710678))-w
def slab(d,y,a,b,r=.0): return mx(d,mx(a-y,y-b))-r
def caps(p,a,b,ra,rb):
    a,b=np.array(a,F),np.array(b,F);ab=b-a;t=np.clip(((p[0]-a[0])*ab[0]+(p[1]-a[1])*ab[1]+(p[2]-a[2])*ab[2])/(ab@ab),0,1)
    return np.sqrt((p[0]-a[0]-ab[0]*t)**2+(p[1]-a[1]-ab[1]*t)**2+(p[2]-a[2]-ab[2]*t)**2)-(ra+(rb-ra)*t)
def arch(u,y,cy,w,h):                                    # an arched opening
    dy=y-cy; return mx(np.abs(u)-w,mx(-h-dy, np.where(dy>0,np.sqrt(u*u+dy*dy)-w,-w)))
def sdf(x,y,z):
    X,Z=x*CA-z*SA,x*SA+z*CA
    d=slab(box2(X,Z,1.72),y,-2,.30,.02); d=mn(d,slab(box2(X,Z,1.52),y,.2,.56,.02)); d=mn(d,slab(box2(X,Z,1.36),y,.5,.78,.02))
    # square tower, leaning in as it rises
    w=1.2-(y-.7)*.052; low=slab(box2(X,Z,w),y,.7,5.35,.015)*.985
    ax,az=np.abs(X),np.abs(Z); face=np.where(ax>az,Z*np.sign(X),X*np.sign(Z)); out=mx(ax,az)
    for cy in (1.55,2.45,3.35,4.25): 
        for cu in (-.40,.40): low=mx(low,-mx(arch(face-cu,y,cy,.115,.17),w-.20-out))
    d=mn(d,low)
    c=slab(box2(X,Z,1.08),y,5.12,5.26,.015); c=mn(c,slab(box2(X,Z,1.24),y,5.36,5.56,.02)); c=mn(c,slab(box2(X,Z,1.32),y,5.53,5.64,.015))
    q=face-np.round(face/.17)*.17; c=mn(c,mx(mx(np.abs(q)-.05,mx(5.24-y,y-5.38)),out-1.18)); d=mn(d,c)
    # eight-sided tower
    w2=.80-(y-5.6)*.05; mid=slab(octa(X,Z,w2),y,5.6,7.62,.015); a=np.arctan2(Z,X); k=np.round(a/(np.pi/4))*(np.pi/4); r=np.sqrt(X*X+Z*Z); n=r*np.cos(a-k); u=r*np.sin(a-k)
    for cy in (6.2,7.0): mid=mx(mid,-mx(arch(u,y,cy,.095,.15),w2-.16-n))
    d=mn(d,mid); c=slab(octa(X,Z,.78),y,7.58,7.72,.015); c=mn(c,slab(octa(X,Z,.88),y,7.70,7.82,.015)); d=mn(d,c)
    # round lantern
    d=mn(d,slab(r-.60,y,7.8,7.95,.012)); d=mn(d,slab(r-.34,y,7.9,8.8)); aa=a-np.round(a/(np.pi/5))*(np.pi/5); px,pz=r*np.cos(aa)-.50,r*np.sin(aa)
    d=mn(d,slab(np.sqrt(px*px+pz*pz)-.068,y,7.9,8.72)); d=mn(d,slab(r-.60,y,8.68,8.82,.015)); d=mn(d,slab(r-.65,y,8.80,8.87,.012))
    dome=np.sqrt(r*r+((y-8.85)/1.05)**2)-.57; d=mn(d,mx(dome,8.85-y)); d=mn(d,slab(r-.10,y,9.38,9.52,.02))
    s=(x,y-9.5,z); f=caps(s,(0,0,0),(0.01,.34,0),.105,.075); f=mn(f,caps(s,(0.01,.34,0),(0,.62,0),.075,.085)); f=mn(f,caps(s,(0,.72,0),(0,.80,.01),.05,.058))
    f=mn(f,caps(s,(.07,.62,.02),(.21,.74,.05),.034,.026)); f=mn(f,caps(s,(-.08,.61,.02),(-.13,.36,.05),.034,.03)); f=mn(f,caps(s,(.21,0.05,.05),(.21,1.02,.05),.014,.012))
    return mn(d,f)
def hashn(ix,iy,iz): return np.modf(np.abs(np.sin(ix*127.1+iy*311.7+iz*74.7)*43758.5453))[0]
def noise(x,y,z):
    ix,iy,iz=np.floor(x),np.floor(y),np.floor(z);fx,fy,fz=x-ix,y-iy,z-iz;fx,fy,fz=[f*f*(3-2*f) for f in (fx,fy,fz)];o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): o=o+hashn(ix+a,iy+b,iz+c)*(fx if a else 1-fx)*(fy if b else 1-fy)*(fz if c else 1-fz)
    return o
def fbm(x,y,z): return sum(noise(x*2**k+k*7,y*2**k,z*2**k)*.5**(k+1) for k in range(5))
def screen(x,y): return (x+.5-502)/W*7.35,(1500-(y+.5))/W*7.35-.42
REACH=3.2
def stone(X,Y,Z): return .80+.36*(fbm(X*1.7+3,Y*.75,Z*1.7)-.48)+.22*(fbm(X*9,Y*2.2,Z*9)-.48)
def bump(X,Y,Z): return .020*fbm(X*3.2,Y*3.2,Z*3.2)+.010*fbm(X*13,Y*13,Z*13)-.0016*np.exp(-((((Y/.31)%1)-.5)/.05)**2)*(Y<7.8)
def band(rows):
    j0,j1=rows; y,x=np.mgrid[j0:j1,0:W]; D=46.; cy=2.4; tx,ty=screen(x,y)          # screen plane through the axis
    o=np.array([0,cy,D]); dx,dy,dz=tx,ty-cy,np.full(tx.shape,-D); n=np.sqrt(dx*dx+dy*dy+dz*dz); dx,dy,dz=[(a/n).ravel().astype(np.float64) for a in (dx,dy,dz)]
    t=np.full(dx.shape,D-REACH); live=np.arange(dx.size); hit=np.zeros(dx.size,bool)
    for _ in range(130):
        s=sdf(dx[live]*t[live],cy+dy[live]*t[live],D+dz[live]*t[live]); t[live]+=s*.85; ok=s<.0012; hit[live[ok]]=True; live=live[(~ok)&(t[live]<D+REACH)]
        if not live.size: break
    I=np.where(hit)[0]; tone=np.ones(dx.size); m=hit.astype(float)
    if I.size:
        X,Y,Z=dx[I]*t[I],cy+dy[I]*t[I],D+dz[I]*t[I]; e=.004
        g=[sdf(X+e*a,Y+e*b,Z+e*c)-sdf(X-e*a,Y-e*b,Z-e*c)+(bump(X+e*a,Y+e*b,Z+e*c)-bump(X-e*a,Y-e*b,Z-e*c)) for a,b,c in ((1,0,0),(0,1,0),(0,0,1))]
        q=np.sqrt(g[0]**2+g[1]**2+g[2]**2)+1e-9; nx,ny,nz=[a/q for a in g]
        dif=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1); sh=np.ones(I.size); s=np.full(I.size,.03)
        for _ in range(34):
            h=sdf(X+nx*.012+L[0]*s,Y+ny*.012+L[1]*s,Z+nz*.012+L[2]*s); sh=np.minimum(sh,np.clip(11*h/s,0,1)); s+=np.clip(h,.02,.22)
        ao=np.ones(I.size)
        for k,dd in enumerate((.04,.10,.22,.42)): ao-=np.clip(dd-sdf(X+nx*dd,Y+ny*dd,Z+nz*dd),0,1)*(1.5/(1+k*1.1))
        ao=np.clip(ao,.1,1); hv=np.array([L[0],L[1],L[2]+1]);hv/=np.linalg.norm(hv); sp=np.clip(nx*hv[0]+ny*hv[1]+nz*hv[2],0,1)**22
        alb=stone(X,Y,Z)
        v=alb*(1.02*dif*sh+(.075+.06*np.clip(ny,0,1)+.05*np.clip(nx,0,1))*ao)+.20*sp*sh; v*=.55+.45*ao
        tone[I]=v
    return tone.reshape(x.shape),m.reshape(x.shape)
def render(step=30):
    with Pool() as pool: R=pool.map(band,[(a,min(a+step,H)) for a in range(0,H,step)],chunksize=1)
    return np.vstack([r[0] for r in R]).astype(F),np.vstack([r[1] for r in R]).astype(F)
def printed(v,m,out,soft,wide,clip,gamma,floor):
    """Light becomes ink: sharpen, stretch, then the two-ink dots. The print is 1.4 times the model."""
    up=lambda a,o:N.zoom(a,1.4,order=o)
    fill=N.gaussian_filter(v*m,1.2)/np.maximum(N.gaussian_filter(m,1.2),1e-3); g=np.clip(up(np.where(m>0,v,fill),1),0,2)
    M=np.clip((up(N.gaussian_filter(m,soft),1)-.5)*2+.5,0,1); nb=lambda a,s:N.gaussian_filter(a*M,s)/np.maximum(N.gaussian_filter(M,s),1e-2)
    g=g+.7*(g-nb(g,3))+wide*(g-nb(g,11)); lo,hi=np.percentile(g[M>.5],clip); g=np.clip((g-lo)/(hi-lo),0,1)
    two_inks(np.clip(1.02-1.02*g**gamma,floor,1),M,np.ones_like(M),out)
if __name__=='__main__': printed(*render(),sys.argv[1],.6,.45,[6,96.5],.74,.015)
