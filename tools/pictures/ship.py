"""The container ship as a lit 3D model under the same light as the lighthouse. Bow to the right, turned a little toward us."""
import sys, numpy as np, lighthouse as P
F=np.float32; YAW=np.deg2rad(24); C,S=F(np.cos(YAW)),F(np.sin(YAW)); P.W,P.H=1000,440; P.REACH=6.5
rng=np.random.default_rng(5); N=11; X0=-2.95; PX=.575; T=.27; HT=[2,4,5,5,4,5,4,5,4,3,2]
SH=rng.uniform(size=(N,8,8)); mn,mx=np.minimum,np.maximum
def loc(x,z): return x*C+z*S,-x*S+z*C
def box(a,b,c,d): return mx(mx(np.abs(a)-b,np.abs(c)-d),-9)
def deck(X): return 1.0+.30*np.clip((X-3.1)/2,0,1)**2
def half(X,y): 
    e=np.clip((X-2.9)/(2.05+.22*np.clip(y,0,1.3)),0,1); return .86*(1-e**2.3)-.10*np.clip((-3.9-X)/1.2,0,1)
def sdf(x,y,z):
    X,Z=loc(x,z); hull=mx((np.abs(Z)-half(X,y))*.62,mx(y-deck(X),mx(-.5-y,mx(-4.95-X,(X-5.25)*.8))))
    hull=mx(hull,-mx(mx((np.abs(Z)-half(X,y)+.05)*.62,deck(X)-.07-y),y-3)); d=hull
    k=np.clip(np.round((X-X0)/PX),0,N-1).astype(int)
    for o in (-1,0,1):
        q=np.clip(k+o,0,N-1); top=1.0+T*np.take(HT,q); u=X-(X0+q*PX); w=.79-.12*(q==N-1)
        b=mx(mx(np.abs(u)-.262,np.abs(Z)-w),mx(y-top,.95-y)); gy=np.abs((y-1.0)/T-np.round((y-1.0)/T))*T; gz=np.abs(Z/.316-np.floor(Z/.316)-.5)*.316-.158
        b=mx(b,-mx(gy-.010,b*-1-.018)); b=mx(b,-mx(np.abs(gz)-.010,b*-1-.018)); d=mn(d,b*.9)
    B=lambda cx,hx,y0,y1,hz,cz=0.: mx(mx(np.abs(X-cx)-hx,np.abs(Z-cz)-hz),mx(y0-y,y-y1))
    d=mn(d,B(-3.72,.30,.95,2.95,.66)); d=mn(d,B(-3.70,.36,2.62,2.68,.98)); d=mn(d,B(-3.70,.33,2.68,2.94,.90)); d=mn(d,B(-3.72,.37,2.94,2.99,.95))
    for h in (1.42,1.82,2.22): d=mn(d,B(-3.72,.34,h,h+.04,.71))
    d=mn(d,B(-4.42,.20,.95,2.35,.24)); d=mn(d,B(-4.42,.22,2.22,2.30,.26)); d=mn(d,B(-3.75,.022,2.95,3.62,.022)); d=mn(d,B(-3.75,.02,3.34,3.38,.24)); d=mn(d,B(4.55,.024,1.1,1.95,.024))
    return d
def paint(X_,Y,Z_):
    X,Z=loc(X_,Z_); a=np.full(X.shape,.92); k=np.clip(np.round((X-X0)/PX),0,N-1).astype(int); t=np.clip(np.floor((Y-1.0)/T),0,7).astype(int); r=np.clip(np.floor(Z/.316+3),0,7).astype(int)
    box_=(np.abs(X-X0-PX*k)<.275)&(Y>1.0)&(np.abs(Z)<.80); a=np.where(box_,.30+.72*SH[k,t,r],a)
    hull=(Y<deck(X)-.0)&~box_&(np.abs(Z)>half(X,Y)-.03); a=np.where(hull,.44,a); a=np.where(hull&(Y<.36),.20,a); a=np.where(hull&(np.abs(Y-.38)<.022),1.15,a)
    br=np.abs(X+3.72)<.40; a=np.where(br&(Y>2.74)&(Y<2.88),.10,a)
    for h in (1.2,1.60,2.0,2.4): a=np.where(br&(np.abs(Y-h)<.045)&(np.abs(((X+Z)/.15)%1-.5)<.24),.14,a)
    return a+.10*(P.fbm(X*2,Y*2,Z*2)-.48)
def bump(X_,Y,Z_):
    X,Z=loc(X_,Z_); return .006*P.fbm(X*4,Y*4,Z*4)+.0035*np.sin((X+Z)*88)*(Y>1.02)*(X>-3.25)
P.sdf,P.stone,P.bump=sdf,paint,bump
P.screen=lambda x,y:((x+.5-500)/1000*11.0+.30,(372-(y+.5))/1000*11.0+.16)
if __name__=='__main__': P.printed(*P.render(22),sys.argv[1],.5,.4,[5,97],.72,.03)
