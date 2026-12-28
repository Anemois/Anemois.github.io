/*! three.js, MIT License, copyright three.js authors: ../../lib/three.js */
import{aC as pr,ap as Xd,az as wn,ay as Kr,aD as dc,aE as jd,aF as $d,aG as Yd,aH as Kd,aI as Zd,aJ as Jd,aK as bn,aL as qs,T as Nr,aM as Qd,aN as ef,aO as tf,aP as rf,aQ as af,aR as nf,aS as sf,aT as Xs,aU as Tn,av as fc,aV as of,aW as lf,aX as cf,aY as uf,aZ as hf,a_ as df,a$ as ff,b0 as En,b1 as pc,b2 as pf,b3 as mf,b4 as gf,b5 as vf,b6 as _f,b7 as yf,b8 as xf,ak as mc,b9 as Da,ba as gc,bb as js,bc as Sf,bd as Mf,be as wf,bf,e as Na,bg as $s,bh as Tf,bi as Ef,bj as vc,bk as _c,bl as Af,bm as Rf,bn as Lf,bo as Cf,bp as yc,bq as xc,br as Pf,bs as Sc,bt as Df,bu as Nf,bv as If,bw as Uf,bx as Of,by as Mc,bz as Ff,bA as wc,bB as kf,bC as Bf,bD as zf,bE as Gf,bF as Hf,bG as Vf,af as Wf,ar as bc,at as qf,bH as Tc,bI as Ec,bJ as An,bK as Ac}from"./start.6f19d834.js";import{c as Xf,j as jf}from"./study.6909f91c.js";var $f=0,Rc=1,Yf=2,Rn=1,Lc=2,Ia=3,Ci=0,Qt=1,Wt=2,ea=0,Ua=1,Cc=2,Pc=3,Dc=4,Kf=5,ta=100,Zf=101,Jf=102,Qf=103,ep=104,tp=200,rp=201,ip=202,ap=203,Nc=204,Ic=205,np=206,sp=207,op=208,lp=209,cp=210,up=211,hp=212,dp=213,fp=214,Ys=0,Ks=1,Zs=2,Oa=3,Js=4,Qs=5,eo=6,to=7,Uc=0,pp=1,mp=2,Zr=0,Oc=1,Fc=2,kc=3,ro=4,Bc=5,zc=6,Gc=7,Hc=300,fi=301,Pi=302,Ln=303,Cn=304,Pn=1e3,Jr=1001,io=1002,Ct=1003,ao=1004,Vc=1005,ir=1006,gp=1007,ra=1008,hr=1009,Wc=1010,qc=1011,Fa=1012,no=1013,Ir=1014,mr=1015,Ur=1016,so=1017,oo=1018,ia=1020,Xc=35902,jc=35899,$c=1021,Yc=1022,Or=1023,Qr=1026,ei=1027,lo=1028,co=1029,Di=1030,uo=1031,ho=1033,Dn=33776,Nn=33777,In=33778,Un=33779,fo=35840,po=35841,mo=35842,go=35843,vo=36196,_o=37492,yo=37496,xo=37488,So=37489,On=37490,Mo=37491,wo=37808,bo=37809,To=37810,Eo=37811,Ao=37812,Ro=37813,Lo=37814,Co=37815,Po=37816,Do=37817,No=37818,Io=37819,Uo=37820,Oo=37821,Fo=36492,ko=36494,Bo=36495,zo=36283,Go=36284,Fn=36285,Ho=36286,vp=3200,Vo=0,_p=1,pi="",Nt="srgb",kn="srgb-linear",Bn="linear",mt="srgb",Wo=7680,yp=519,xp=512,Sp=513,Mp=514,Kc=515,wp=516,bp=517,Zc=518,Jc=519,Tp=35044,Qc="300 es",Mr=2e3,ka=2001;function Ep(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}typeof Float16Array<"u";function zn(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function Ap(){let e=zn("canvas");return e.style.display="block",e}var eu={};function tu(...e){let t="THREE."+e.shift();console.log(t,...e)}function ru(e){let t=e[0];if(typeof t=="string"&&t.startsWith("TSL:")){let r=e[1];r&&r.isStackTrace?e[0]+=" "+r.getLocation():e[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return e}function Ke(...e){e=ru(e);let t="THREE."+e.shift();{let r=e[0];r&&r.isStackTrace?console.warn(r.getError(t)):console.warn(t,...e)}}function dt(...e){e=ru(e);let t="THREE."+e.shift();{let r=e[0];r&&r.isStackTrace?console.error(r.getError(t)):console.error(t,...e)}}function ti(...e){let t=e.join(" ");t in eu||(eu[t]=!0,Ke(...e))}function Rp(e,t,r){return new Promise(function(i,a){function n(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:a();break;case e.TIMEOUT_EXPIRED:setTimeout(n,r);break;default:i()}}setTimeout(n,r)})}var Lp={[Ys]:Ys,[Zs]:eo,[Js]:Js,[Oa]:Qs,[Ks]:Ks,[eo]:Zs,[to]:to,[Qs]:Oa},Ni=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let r=this._listeners;r[e]===void 0&&(r[e]=[]),r[e].indexOf(t)===-1&&r[e].push(t)}hasEventListener(e,t){let r=this._listeners;return r===void 0?!1:r[e]!==void 0&&r[e].indexOf(t)!==-1}removeEventListener(e,t){let r=this._listeners;if(r===void 0)return;let i=r[e];if(i!==void 0){let a=i.indexOf(t);a!==-1&&i.splice(a,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let r=t[e.type];if(r!==void 0){e.target=this;let i=r.slice(0);for(let a=0,n=i.length;a<n;a++)i[a].call(this,e);e.target=null}}},$t=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],iu=1234567,Ba=Math.PI/180,aa=180/Math.PI;function Ii(){let e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,r=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return($t[e&255]+$t[e>>8&255]+$t[e>>16&255]+$t[e>>24&255]+"-"+$t[t&255]+$t[t>>8&255]+"-"+$t[t>>16&15|64]+$t[t>>24&255]+"-"+$t[r&63|128]+$t[r>>8&255]+"-"+$t[r>>16&255]+$t[r>>24&255]+$t[i&255]+$t[i>>8&255]+$t[i>>16&255]+$t[i>>24&255]).toLowerCase()}function tt(e,t,r){return Math.max(t,Math.min(r,e))}function qo(e,t){return(e%t+t)%t}function Cp(e,t,r,i,a){return i+(e-t)*(a-i)/(r-t)}function Pp(e,t,r){return e!==t?(r-e)/(t-e):0}function za(e,t,r){return(1-r)*e+r*t}function Dp(e,t,r,i){return za(e,t,1-Math.exp(-r*i))}function Np(e,t=1){return t-Math.abs(qo(e,t*2)-t)}function Ip(e,t,r){return e<=t?0:e>=r?1:(e=(e-t)/(r-t),e*e*(3-2*e))}function Up(e,t,r){return e<=t?0:e>=r?1:(e=(e-t)/(r-t),e*e*e*(e*(e*6-15)+10))}function Op(e,t){return e+Math.floor(Math.random()*(t-e+1))}function Fp(e,t){return e+Math.random()*(t-e)}function kp(e){return e*(.5-Math.random())}function Bp(e){e!==void 0&&(iu=e);let t=iu+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function zp(e){return e*Ba}function Gp(e){return e*aa}function Hp(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e}function Vp(e){return Math.pow(2,Math.ceil(Math.log2(e)))}function Gn(e){return Math.pow(2,Math.floor(Math.log2(e)))}function Wp(e,t,r,i,a){let n=Math.cos,s=Math.sin,o=n(r/2),c=s(r/2),l=n((t+i)/2),u=s((t+i)/2),d=n((t-i)/2),h=s((t-i)/2),v=n((i-t)/2),y=s((i-t)/2);switch(a){case"XYX":e.set(o*u,c*d,c*h,o*l);break;case"YZY":e.set(c*h,o*u,c*d,o*l);break;case"ZXZ":e.set(c*d,c*h,o*u,o*l);break;case"XZX":e.set(o*u,c*y,c*v,o*l);break;case"YXY":e.set(c*v,o*u,c*y,o*l);break;case"ZYZ":e.set(c*y,c*v,o*u,o*l);break;default:Ke("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+a)}}function Xo(e){switch(e.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function au(e,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return e;let r=Xo(t);if(r===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(e/r,-1)}function nu(e,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return e;let r=Xo(t);if(r===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(e*r)}var Ga={DEG2RAD:Ba,RAD2DEG:aa,generateUUID:Ii,clamp:tt,euclideanModulo:qo,mapLinear:Cp,inverseLerp:Pp,lerp:za,damp:Dp,pingpong:Np,smoothstep:Ip,smootherstep:Up,randInt:Op,randFloat:Fp,randFloatSpread:kp,seededRandom:Bp,degToRad:zp,radToDeg:Gp,isPowerOfTwo:Hp,ceilPowerOfTwo:Vp,floorPowerOfTwo:Gn,setQuaternionFromProperEuler:Wp,normalize:nu,denormalize:au},re=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,r=this.y,i=e.elements;return this.x=i[0]*t+i[3]*r+i[6],this.y=i[1]*t+i[4]*r+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this}clampLength(e,t){let r=this.length();return this.divideScalar(r||1).multiplyScalar(tt(r,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let r=this.dot(e)/t;return Math.acos(tt(r,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,r=this.y-e.y;return t*t+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,r){return this.x=e.x+(t.x-e.x)*r,this.y=e.y+(t.y-e.y)*r,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let r=Math.cos(t),i=Math.sin(t),a=this.x-e.x,n=this.y-e.y;return this.x=a*r-n*i+e.x,this.y=a*i+n*r+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},er=class{constructor(e=0,t=0,r=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=r,this._w=i}static slerpFlat(e,t,r,i,a,n,s){let o=r[i+0],c=r[i+1],l=r[i+2],u=r[i+3],d=a[n+0],h=a[n+1],v=a[n+2],y=a[n+3];if(u!==y||o!==d||c!==h||l!==v){let _=o*d+c*h+l*v+u*y;_<0&&(d=-d,h=-h,v=-v,y=-y,_=-_);let m=1-s;if(_<.9995){let p=Math.acos(_),M=Math.sin(p);m=Math.sin(m*p)/M,s=Math.sin(s*p)/M,o=o*m+d*s,c=c*m+h*s,l=l*m+v*s,u=u*m+y*s}else{o=o*m+d*s,c=c*m+h*s,l=l*m+v*s,u=u*m+y*s;let p=1/Math.sqrt(o*o+c*c+l*l+u*u);o*=p,c*=p,l*=p,u*=p}}e[t]=o,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,r,i,a,n){let s=r[i],o=r[i+1],c=r[i+2],l=r[i+3],u=a[n],d=a[n+1],h=a[n+2],v=a[n+3];return e[t]=s*v+l*u+o*h-c*d,e[t+1]=o*v+l*d+c*u-s*h,e[t+2]=c*v+l*h+s*d-o*u,e[t+3]=l*v-s*u-o*d-c*h,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,r,i){return this._x=e,this._y=t,this._z=r,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let r=e._x,i=e._y,a=e._z,n=e._order,s=Math.cos,o=Math.sin,c=s(r/2),l=s(i/2),u=s(a/2),d=o(r/2),h=o(i/2),v=o(a/2);switch(n){case"XYZ":this._x=d*l*u+c*h*v,this._y=c*h*u-d*l*v,this._z=c*l*v+d*h*u,this._w=c*l*u-d*h*v;break;case"YXZ":this._x=d*l*u+c*h*v,this._y=c*h*u-d*l*v,this._z=c*l*v-d*h*u,this._w=c*l*u+d*h*v;break;case"ZXY":this._x=d*l*u-c*h*v,this._y=c*h*u+d*l*v,this._z=c*l*v+d*h*u,this._w=c*l*u-d*h*v;break;case"ZYX":this._x=d*l*u-c*h*v,this._y=c*h*u+d*l*v,this._z=c*l*v-d*h*u,this._w=c*l*u+d*h*v;break;case"YZX":this._x=d*l*u+c*h*v,this._y=c*h*u+d*l*v,this._z=c*l*v-d*h*u,this._w=c*l*u-d*h*v;break;case"XZY":this._x=d*l*u-c*h*v,this._y=c*h*u-d*l*v,this._z=c*l*v+d*h*u,this._w=c*l*u+d*h*v;break;default:Ke("Quaternion: .setFromEuler() encountered an unknown order: "+n)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let r=t/2,i=Math.sin(r);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(r),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,r=t[0],i=t[4],a=t[8],n=t[1],s=t[5],o=t[9],c=t[2],l=t[6],u=t[10],d=r+s+u;if(d>0){let h=.5/Math.sqrt(d+1);this._w=.25/h,this._x=(l-o)*h,this._y=(a-c)*h,this._z=(n-i)*h}else if(r>s&&r>u){let h=2*Math.sqrt(1+r-s-u);this._w=(l-o)/h,this._x=.25*h,this._y=(i+n)/h,this._z=(a+c)/h}else if(s>u){let h=2*Math.sqrt(1+s-r-u);this._w=(a-c)/h,this._x=(i+n)/h,this._y=.25*h,this._z=(o+l)/h}else{let h=2*Math.sqrt(1+u-r-s);this._w=(n-i)/h,this._x=(a+c)/h,this._y=(o+l)/h,this._z=.25*h}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let r=e.dot(t)+1;return r<1e-8?(r=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=r):(this._x=0,this._y=-e.z,this._z=e.y,this._w=r)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=r),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(tt(this.dot(e),-1,1)))}rotateTowards(e,t){let r=this.angleTo(e);if(r===0)return this;let i=Math.min(1,t/r);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let r=e._x,i=e._y,a=e._z,n=e._w,s=t._x,o=t._y,c=t._z,l=t._w;return this._x=r*l+n*s+i*c-a*o,this._y=i*l+n*o+a*s-r*c,this._z=a*l+n*c+r*o-i*s,this._w=n*l-r*s-i*o-a*c,this._onChangeCallback(),this}slerp(e,t){let r=e._x,i=e._y,a=e._z,n=e._w,s=this.dot(e);s<0&&(r=-r,i=-i,a=-a,n=-n,s=-s);let o=1-t;if(s<.9995){let c=Math.acos(s),l=Math.sin(c);o=Math.sin(o*c)/l,t=Math.sin(t*c)/l,this._x=this._x*o+r*t,this._y=this._y*o+i*t,this._z=this._z*o+a*t,this._w=this._w*o+n*t,this._onChangeCallback()}else this._x=this._x*o+r*t,this._y=this._y*o+i*t,this._z=this._z*o+a*t,this._w=this._w*o+n*t,this.normalize();return this}slerpQuaternions(e,t,r){return this.copy(e).slerp(t,r)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),r=Math.random(),i=Math.sqrt(1-r),a=Math.sqrt(r);return this.set(i*Math.sin(e),i*Math.cos(e),a*Math.sin(t),a*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},D=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,r=0){this.x=e,this.y=t,this.z=r}set(e,t,r){return r===void 0&&(r=this.z),this.x=e,this.y=t,this.z=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(su.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(su.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,r=this.y,i=this.z,a=e.elements;return this.x=a[0]*t+a[3]*r+a[6]*i,this.y=a[1]*t+a[4]*r+a[7]*i,this.z=a[2]*t+a[5]*r+a[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,r=this.y,i=this.z,a=e.elements,n=1/(a[3]*t+a[7]*r+a[11]*i+a[15]);return this.x=(a[0]*t+a[4]*r+a[8]*i+a[12])*n,this.y=(a[1]*t+a[5]*r+a[9]*i+a[13])*n,this.z=(a[2]*t+a[6]*r+a[10]*i+a[14])*n,this}applyQuaternion(e){let t=this.x,r=this.y,i=this.z,a=e.x,n=e.y,s=e.z,o=e.w,c=2*(n*i-s*r),l=2*(s*t-a*i),u=2*(a*r-n*t);return this.x=t+o*c+n*u-s*l,this.y=r+o*l+s*c-a*u,this.z=i+o*u+a*l-n*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,r=this.y,i=this.z,a=e.elements;return this.x=a[0]*t+a[4]*r+a[8]*i,this.y=a[1]*t+a[5]*r+a[9]*i,this.z=a[2]*t+a[6]*r+a[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this.z=tt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this.z=tt(this.z,e,t),this}clampLength(e,t){let r=this.length();return this.divideScalar(r||1).multiplyScalar(tt(r,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,r){return this.x=e.x+(t.x-e.x)*r,this.y=e.y+(t.y-e.y)*r,this.z=e.z+(t.z-e.z)*r,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let r=e.x,i=e.y,a=e.z,n=t.x,s=t.y,o=t.z;return this.x=i*o-a*s,this.y=a*n-r*o,this.z=r*s-i*n,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let r=e.dot(this)/t;return this.copy(e).multiplyScalar(r)}projectOnPlane(e){return jo.copy(this).projectOnVector(e),this.sub(jo)}reflect(e){return this.sub(jo.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let r=this.dot(e)/t;return Math.acos(tt(r,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,r=this.y-e.y,i=this.z-e.z;return t*t+r*r+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,r){let i=Math.sin(t)*e;return this.x=i*Math.sin(r),this.y=Math.cos(t)*e,this.z=i*Math.cos(r),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,r){return this.x=e*Math.sin(t),this.y=r,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),r=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=r,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,r=Math.sqrt(1-t*t);return this.x=r*Math.cos(e),this.y=t,this.z=r*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},jo=new D,su=new er,Je=class{static{this.prototype.isMatrix3=!0}constructor(e,t,r,i,a,n,s,o,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,r,i,a,n,s,o,c)}set(e,t,r,i,a,n,s,o,c){let l=this.elements;return l[0]=e,l[1]=i,l[2]=s,l[3]=t,l[4]=a,l[5]=o,l[6]=r,l[7]=n,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,r=e.elements;return t[0]=r[0],t[1]=r[1],t[2]=r[2],t[3]=r[3],t[4]=r[4],t[5]=r[5],t[6]=r[6],t[7]=r[7],t[8]=r[8],this}extractBasis(e,t,r){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),r.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let r=e.elements,i=t.elements,a=this.elements,n=r[0],s=r[3],o=r[6],c=r[1],l=r[4],u=r[7],d=r[2],h=r[5],v=r[8],y=i[0],_=i[3],m=i[6],p=i[1],M=i[4],S=i[7],w=i[2],T=i[5],x=i[8];return a[0]=n*y+s*p+o*w,a[3]=n*_+s*M+o*T,a[6]=n*m+s*S+o*x,a[1]=c*y+l*p+u*w,a[4]=c*_+l*M+u*T,a[7]=c*m+l*S+u*x,a[2]=d*y+h*p+v*w,a[5]=d*_+h*M+v*T,a[8]=d*m+h*S+v*x,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],r=e[1],i=e[2],a=e[3],n=e[4],s=e[5],o=e[6],c=e[7],l=e[8];return t*n*l-t*s*c-r*a*l+r*s*o+i*a*c-i*n*o}invert(){let e=this.elements,t=e[0],r=e[1],i=e[2],a=e[3],n=e[4],s=e[5],o=e[6],c=e[7],l=e[8],u=l*n-s*c,d=s*o-l*a,h=c*a-n*o,v=t*u+r*d+i*h;if(v===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/v;return e[0]=u*y,e[1]=(i*c-l*r)*y,e[2]=(s*r-i*n)*y,e[3]=d*y,e[4]=(l*t-i*o)*y,e[5]=(i*a-s*t)*y,e[6]=h*y,e[7]=(r*o-c*t)*y,e[8]=(n*t-r*a)*y,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,r,i,a,n,s){let o=Math.cos(a),c=Math.sin(a);return this.set(r*o,r*c,-r*(o*n+c*s)+n+e,-i*c,i*o,-i*(-c*n+o*s)+s+t,0,0,1),this}scale(e,t){return ti("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply($o.makeScale(e,t)),this}rotate(e){return ti("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply($o.makeRotation(-e)),this}translate(e,t){return ti("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply($o.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),r=Math.sin(e);return this.set(t,-r,0,r,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,r=e.elements;for(let i=0;i<9;i++)if(t[i]!==r[i])return!1;return!0}fromArray(e,t=0){for(let r=0;r<9;r++)this.elements[r]=e[r+t];return this}toArray(e=[],t=0){let r=this.elements;return e[t]=r[0],e[t+1]=r[1],e[t+2]=r[2],e[t+3]=r[3],e[t+4]=r[4],e[t+5]=r[5],e[t+6]=r[6],e[t+7]=r[7],e[t+8]=r[8],e}clone(){return new this.constructor().fromArray(this.elements)}},$o=new Je,ou=new Je().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),lu=new Je().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function qp(){let e={enabled:!0,workingColorSpace:kn,spaces:{},convert:function(a,n,s){return this.enabled===!1||n===s||!n||!s||(this.spaces[n].transfer===mt&&(a.r=ri(a.r),a.g=ri(a.g),a.b=ri(a.b)),this.spaces[n].primaries!==this.spaces[s].primaries&&(a.applyMatrix3(this.spaces[n].toXYZ),a.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===mt&&(a.r=na(a.r),a.g=na(a.g),a.b=na(a.b))),a},workingToColorSpace:function(a,n){return this.convert(a,this.workingColorSpace,n)},colorSpaceToWorking:function(a,n){return this.convert(a,n,this.workingColorSpace)},getPrimaries:function(a){return this.spaces[a].primaries},getTransfer:function(a){return a===pi?Bn:this.spaces[a].transfer},getToneMappingMode:function(a){return this.spaces[a].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(a,n=this.workingColorSpace){return a.fromArray(this.spaces[n].luminanceCoefficients)},define:function(a){Object.assign(this.spaces,a)},_getMatrix:function(a,n,s){return a.copy(this.spaces[s].fromXYZ).multiply(this.spaces[n].toXYZ)},_getDrawingBufferColorSpace:function(a){return this.spaces[a].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(a=this.workingColorSpace){return this.spaces[a].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],r=[.2126,.7152,.0722],i=[.3127,.329];return e.define({[kn]:{primaries:t,whitePoint:i,transfer:Bn,toXYZ:ou,fromXYZ:lu,luminanceCoefficients:r,workingColorSpaceConfig:{unpackColorSpace:Nt},outputColorSpaceConfig:{drawingBufferColorSpace:Nt}},[Nt]:{primaries:t,whitePoint:i,transfer:mt,toXYZ:ou,fromXYZ:lu,luminanceCoefficients:r,outputColorSpaceConfig:{drawingBufferColorSpace:Nt}}}),e}var st=qp();function ri(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function na(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}var sa,Xp=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let r;if(e instanceof HTMLCanvasElement)r=e;else{sa===void 0&&(sa=zn("canvas")),sa.width=e.width,sa.height=e.height;let i=sa.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),r=sa}return r.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=zn("canvas");t.width=e.width,t.height=e.height;let r=t.getContext("2d");r.drawImage(e,0,0,e.width,e.height);let i=r.getImageData(0,0,e.width,e.height),a=i.data;for(let n=0;n<a.length;n++)a[n]=ri(a[n]/255)*255;return r.putImageData(i,0,0),t}else if(e.data){let t=e.data.slice(0);for(let r=0;r<t.length;r++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[r]=Math.floor(ri(t[r]/255)*255):t[r]=ri(t[r]);return{data:t,width:e.width,height:e.height}}else return Ke("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},jp=0,Yo=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:jp++}),this.uuid=Ii(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let r={uuid:this.uuid,url:""},i=this.data;if(i!==null){let a;if(Array.isArray(i)){a=[];for(let n=0,s=i.length;n<s;n++)i[n].isDataTexture?a.push(Ko(i[n].image)):a.push(Ko(i[n]))}else a=Ko(i);r.url=a}return t||(e.images[this.uuid]=r),r}};function Ko(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?Xp.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(Ke("Texture: Unable to serialize Texture."),{})}var $p=0,Zo=new D,gr=class Hs extends Ni{constructor(t=Hs.DEFAULT_IMAGE,r=Hs.DEFAULT_MAPPING,i=Jr,a=Jr,n=ir,s=ra,o=Or,c=hr,l=Hs.DEFAULT_ANISOTROPY,u=pi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:$p++}),this.uuid=Ii(),this.name="",this.source=new Yo(t),this.mipmaps=[],this.mapping=r,this.channel=0,this.wrapS=i,this.wrapT=a,this.magFilter=n,this.minFilter=s,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new re(0,0),this.repeat=new re(1,1),this.center=new re(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Je,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Zo).x}get height(){return this.source.getSize(Zo).y}get depth(){return this.source.getSize(Zo).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,r){this.updateRanges.push({start:t,count:r})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let r in t){let i=t[r];if(i===void 0){Ke(`Texture.setValues(): parameter '${r}' has value of undefined.`);continue}let a=this[r];if(a===void 0){Ke(`Texture.setValues(): property '${r}' does not exist.`);continue}a&&i&&a.isVector2&&i.isVector2||a&&i&&a.isVector3&&i.isVector3||a&&i&&a.isMatrix3&&i.isMatrix3?a.copy(i):this[r]=i}}toJSON(t){let r=t===void 0||typeof t=="string";if(!r&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),r||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Hc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Pn:t.x=t.x-Math.floor(t.x);break;case Jr:t.x=t.x<0?0:1;break;case io:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Pn:t.y=t.y-Math.floor(t.y);break;case Jr:t.y=t.y<0?0:1;break;case io:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};gr.DEFAULT_IMAGE=null,gr.DEFAULT_MAPPING=Hc,gr.DEFAULT_ANISOTROPY=1;var wt=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,r=0,i=1){this.x=e,this.y=t,this.z=r,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,r,i){return this.x=e,this.y=t,this.z=r,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,r=this.y,i=this.z,a=this.w,n=e.elements;return this.x=n[0]*t+n[4]*r+n[8]*i+n[12]*a,this.y=n[1]*t+n[5]*r+n[9]*i+n[13]*a,this.z=n[2]*t+n[6]*r+n[10]*i+n[14]*a,this.w=n[3]*t+n[7]*r+n[11]*i+n[15]*a,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=tt(e.w,-1,1);this.w=2*Math.acos(t);let r=Math.sqrt(1-t*t);return r<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/r,this.y=e.y/r,this.z=e.z/r),this}setAxisAngleFromRotationMatrix(e){let t,r,i,a,n=e.elements,s=n[0],o=n[4],c=n[8],l=n[1],u=n[5],d=n[9],h=n[2],v=n[6],y=n[10];if(Math.abs(o-l)<.01&&Math.abs(c-h)<.01&&Math.abs(d-v)<.01){if(Math.abs(o+l)<.1&&Math.abs(c+h)<.1&&Math.abs(d+v)<.1&&Math.abs(s+u+y-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let m=(s+1)/2,p=(u+1)/2,M=(y+1)/2,S=(o+l)/4,w=(c+h)/4,T=(d+v)/4;return m>p&&m>M?m<.01?(r=0,i=.707106781,a=.707106781):(r=Math.sqrt(m),i=S/r,a=w/r):p>M?p<.01?(r=.707106781,i=0,a=.707106781):(i=Math.sqrt(p),r=S/i,a=T/i):M<.01?(r=.707106781,i=.707106781,a=0):(a=Math.sqrt(M),r=w/a,i=T/a),this.set(r,i,a,t),this}let _=Math.sqrt((v-d)*(v-d)+(c-h)*(c-h)+(l-o)*(l-o));return Math.abs(_)<.001&&(_=1),this.x=(v-d)/_,this.y=(c-h)/_,this.z=(l-o)/_,this.w=Math.acos((s+u+y-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=tt(this.x,e.x,t.x),this.y=tt(this.y,e.y,t.y),this.z=tt(this.z,e.z,t.z),this.w=tt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=tt(this.x,e,t),this.y=tt(this.y,e,t),this.z=tt(this.z,e,t),this.w=tt(this.w,e,t),this}clampLength(e,t){let r=this.length();return this.divideScalar(r||1).multiplyScalar(tt(r,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,r){return this.x=e.x+(t.x-e.x)*r,this.y=e.y+(t.y-e.y)*r,this.z=e.z+(t.z-e.z)*r,this.w=e.w+(t.w-e.w)*r,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Yp=class extends Ni{constructor(e=1,t=1,r={}){super(),r=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ir,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},r),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=r.depth,this.scissor=new wt(0,0,e,t),this.scissorTest=!1,this.viewport=new wt(0,0,e,t),this.textures=[];let i=r.count;for(let a=0;a<i;a++)this.textures[a]=new gr({width:e,height:t,depth:r.depth}),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(r),this.depthBuffer=r.depthBuffer,this.stencilBuffer=r.stencilBuffer,this.resolveColorBuffer=r.resolveColorBuffer,this.resolveDepthBuffer=r.resolveDepthBuffer,this.resolveStencilBuffer=r.resolveStencilBuffer,this.storeMultisampledColorBuffer=r.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=r.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=r.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=r.depthTexture,this.samples=r.samples,this.multiview=r.multiview,this.useArrayDepthTexture=r.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:ir,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let r=0;r<this.textures.length;r++)this.textures[r].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,r=1){if(this.width!==e||this.height!==t||this.depth!==r){this.width=e,this.height=t,this.depth=r;for(let a=0,n=this.textures.length;a<n;a++){let s=this.textures[a],o=s.images?s.images[0]:s.image;o.width=e,o.height=t,o.depth=r,s.isData3DTexture!==!0&&(s.isArrayTexture=o.depth>1)}let i=this._depthTexture;this.textures.length===0&&i!==null&&i.renderTarget===this&&(i.image.width=e,i.image.height=t,i.image.depth=r),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,r=e.textures.length;t<r;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let i=Object.assign({},e.textures[t].image);this.textures[t].source=new Yo(i)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Fr=class extends Yp{constructor(e=1,t=1,r={}){super(e,t,r),this.isWebGLRenderTarget=!0}},cu=class extends gr{constructor(e=null,t=1,r=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:r,depth:i},this.magFilter=Ct,this.minFilter=Ct,this.wrapR=Jr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},Kp=class extends gr{constructor(e=null,t=1,r=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:r,depth:i},this.magFilter=Ct,this.minFilter=Ct,this.wrapR=Jr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},lt=class Td{static{this.prototype.isMatrix4=!0}constructor(t,r,i,a,n,s,o,c,l,u,d,h,v,y,_,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,r,i,a,n,s,o,c,l,u,d,h,v,y,_,m)}set(t,r,i,a,n,s,o,c,l,u,d,h,v,y,_,m){let p=this.elements;return p[0]=t,p[4]=r,p[8]=i,p[12]=a,p[1]=n,p[5]=s,p[9]=o,p[13]=c,p[2]=l,p[6]=u,p[10]=d,p[14]=h,p[3]=v,p[7]=y,p[11]=_,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Td().fromArray(this.elements)}copy(t){let r=this.elements,i=t.elements;return r[0]=i[0],r[1]=i[1],r[2]=i[2],r[3]=i[3],r[4]=i[4],r[5]=i[5],r[6]=i[6],r[7]=i[7],r[8]=i[8],r[9]=i[9],r[10]=i[10],r[11]=i[11],r[12]=i[12],r[13]=i[13],r[14]=i[14],r[15]=i[15],this}copyPosition(t){let r=this.elements,i=t.elements;return r[12]=i[12],r[13]=i[13],r[14]=i[14],this}setFromMatrix3(t){let r=t.elements;return this.set(r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,0,0,0,1),this}extractBasis(t,r,i){return this.determinantAffine()===0?(t.set(1,0,0),r.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),r.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,r,i){return this.set(t.x,r.x,i.x,0,t.y,r.y,i.y,0,t.z,r.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let r=this.elements,i=t.elements,a=1/oa.setFromMatrixColumn(t,0).length(),n=1/oa.setFromMatrixColumn(t,1).length(),s=1/oa.setFromMatrixColumn(t,2).length();return r[0]=i[0]*a,r[1]=i[1]*a,r[2]=i[2]*a,r[3]=0,r[4]=i[4]*n,r[5]=i[5]*n,r[6]=i[6]*n,r[7]=0,r[8]=i[8]*s,r[9]=i[9]*s,r[10]=i[10]*s,r[11]=0,r[12]=0,r[13]=0,r[14]=0,r[15]=1,this}makeRotationFromEuler(t){let r=this.elements,i=t.x,a=t.y,n=t.z,s=Math.cos(i),o=Math.sin(i),c=Math.cos(a),l=Math.sin(a),u=Math.cos(n),d=Math.sin(n);if(t.order==="XYZ"){let h=s*u,v=s*d,y=o*u,_=o*d;r[0]=c*u,r[4]=-c*d,r[8]=l,r[1]=v+y*l,r[5]=h-_*l,r[9]=-o*c,r[2]=_-h*l,r[6]=y+v*l,r[10]=s*c}else if(t.order==="YXZ"){let h=c*u,v=c*d,y=l*u,_=l*d;r[0]=h+_*o,r[4]=y*o-v,r[8]=s*l,r[1]=s*d,r[5]=s*u,r[9]=-o,r[2]=v*o-y,r[6]=_+h*o,r[10]=s*c}else if(t.order==="ZXY"){let h=c*u,v=c*d,y=l*u,_=l*d;r[0]=h-_*o,r[4]=-s*d,r[8]=y+v*o,r[1]=v+y*o,r[5]=s*u,r[9]=_-h*o,r[2]=-s*l,r[6]=o,r[10]=s*c}else if(t.order==="ZYX"){let h=s*u,v=s*d,y=o*u,_=o*d;r[0]=c*u,r[4]=y*l-v,r[8]=h*l+_,r[1]=c*d,r[5]=_*l+h,r[9]=v*l-y,r[2]=-l,r[6]=o*c,r[10]=s*c}else if(t.order==="YZX"){let h=s*c,v=s*l,y=o*c,_=o*l;r[0]=c*u,r[4]=_-h*d,r[8]=y*d+v,r[1]=d,r[5]=s*u,r[9]=-o*u,r[2]=-l*u,r[6]=v*d+y,r[10]=h-_*d}else if(t.order==="XZY"){let h=s*c,v=s*l,y=o*c,_=o*l;r[0]=c*u,r[4]=-d,r[8]=l*u,r[1]=h*d+_,r[5]=s*u,r[9]=v*d-y,r[2]=y*d-v,r[6]=o*u,r[10]=_*d+h}return r[3]=0,r[7]=0,r[11]=0,r[12]=0,r[13]=0,r[14]=0,r[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Zp,t,Jp)}lookAt(t,r,i){let a=this.elements;return dr.subVectors(t,r),dr.lengthSq()===0&&(dr.z=1),dr.normalize(),mi.crossVectors(i,dr),mi.lengthSq()===0&&(Math.abs(i.z)===1?dr.x+=1e-4:dr.z+=1e-4,dr.normalize(),mi.crossVectors(i,dr)),mi.normalize(),Hn.crossVectors(dr,mi),a[0]=mi.x,a[4]=Hn.x,a[8]=dr.x,a[1]=mi.y,a[5]=Hn.y,a[9]=dr.y,a[2]=mi.z,a[6]=Hn.z,a[10]=dr.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,r){let i=t.elements,a=r.elements,n=this.elements,s=i[0],o=i[4],c=i[8],l=i[12],u=i[1],d=i[5],h=i[9],v=i[13],y=i[2],_=i[6],m=i[10],p=i[14],M=i[3],S=i[7],w=i[11],T=i[15],x=a[0],f=a[4],g=a[8],b=a[12],L=a[1],C=a[5],A=a[9],P=a[13],I=a[2],O=a[6],G=a[10],B=a[14],X=a[3],V=a[7],j=a[11],ce=a[15];return n[0]=s*x+o*L+c*I+l*X,n[4]=s*f+o*C+c*O+l*V,n[8]=s*g+o*A+c*G+l*j,n[12]=s*b+o*P+c*B+l*ce,n[1]=u*x+d*L+h*I+v*X,n[5]=u*f+d*C+h*O+v*V,n[9]=u*g+d*A+h*G+v*j,n[13]=u*b+d*P+h*B+v*ce,n[2]=y*x+_*L+m*I+p*X,n[6]=y*f+_*C+m*O+p*V,n[10]=y*g+_*A+m*G+p*j,n[14]=y*b+_*P+m*B+p*ce,n[3]=M*x+S*L+w*I+T*X,n[7]=M*f+S*C+w*O+T*V,n[11]=M*g+S*A+w*G+T*j,n[15]=M*b+S*P+w*B+T*ce,this}multiplyScalar(t){let r=this.elements;return r[0]*=t,r[4]*=t,r[8]*=t,r[12]*=t,r[1]*=t,r[5]*=t,r[9]*=t,r[13]*=t,r[2]*=t,r[6]*=t,r[10]*=t,r[14]*=t,r[3]*=t,r[7]*=t,r[11]*=t,r[15]*=t,this}determinant(){let t=this.elements,r=t[0],i=t[4],a=t[8],n=t[12],s=t[1],o=t[5],c=t[9],l=t[13],u=t[2],d=t[6],h=t[10],v=t[14],y=t[3],_=t[7],m=t[11],p=t[15],M=c*v-l*h,S=o*v-l*d,w=o*h-c*d,T=s*v-l*u,x=s*h-c*u,f=s*d-o*u;return r*(_*M-m*S+p*w)-i*(y*M-m*T+p*x)+a*(y*S-_*T+p*f)-n*(y*w-_*x+m*f)}determinantAffine(){let t=this.elements,r=t[0],i=t[4],a=t[8],n=t[1],s=t[5],o=t[9],c=t[2],l=t[6],u=t[10];return r*(s*u-o*l)-i*(n*u-o*c)+a*(n*l-s*c)}transpose(){let t=this.elements,r;return r=t[1],t[1]=t[4],t[4]=r,r=t[2],t[2]=t[8],t[8]=r,r=t[6],t[6]=t[9],t[9]=r,r=t[3],t[3]=t[12],t[12]=r,r=t[7],t[7]=t[13],t[13]=r,r=t[11],t[11]=t[14],t[14]=r,this}setPosition(t,r,i){let a=this.elements;return t.isVector3?(a[12]=t.x,a[13]=t.y,a[14]=t.z):(a[12]=t,a[13]=r,a[14]=i),this}invert(){let t=this.elements,r=t[0],i=t[1],a=t[2],n=t[3],s=t[4],o=t[5],c=t[6],l=t[7],u=t[8],d=t[9],h=t[10],v=t[11],y=t[12],_=t[13],m=t[14],p=t[15],M=r*o-i*s,S=r*c-a*s,w=r*l-n*s,T=i*c-a*o,x=i*l-n*o,f=a*l-n*c,g=u*_-d*y,b=u*m-h*y,L=u*p-v*y,C=d*m-h*_,A=d*p-v*_,P=h*p-v*m,I=M*P-S*A+w*C+T*L-x*b+f*g;if(I===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let O=1/I;return t[0]=(o*P-c*A+l*C)*O,t[1]=(a*A-i*P-n*C)*O,t[2]=(_*f-m*x+p*T)*O,t[3]=(h*x-d*f-v*T)*O,t[4]=(c*L-s*P-l*b)*O,t[5]=(r*P-a*L+n*b)*O,t[6]=(m*w-y*f-p*S)*O,t[7]=(u*f-h*w+v*S)*O,t[8]=(s*A-o*L+l*g)*O,t[9]=(i*L-r*A-n*g)*O,t[10]=(y*x-_*w+p*M)*O,t[11]=(d*w-u*x-v*M)*O,t[12]=(o*b-s*C-c*g)*O,t[13]=(r*C-i*b+a*g)*O,t[14]=(_*S-y*T-m*M)*O,t[15]=(u*T-d*S+h*M)*O,this}scale(t){let r=this.elements,i=t.x,a=t.y,n=t.z;return r[0]*=i,r[4]*=a,r[8]*=n,r[1]*=i,r[5]*=a,r[9]*=n,r[2]*=i,r[6]*=a,r[10]*=n,r[3]*=i,r[7]*=a,r[11]*=n,this}getMaxScaleOnAxis(){let t=this.elements,r=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],a=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(r,i,a))}makeTranslation(t,r,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,r,0,0,1,i,0,0,0,1),this}makeRotationX(t){let r=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,r,-i,0,0,i,r,0,0,0,0,1),this}makeRotationY(t){let r=Math.cos(t),i=Math.sin(t);return this.set(r,0,i,0,0,1,0,0,-i,0,r,0,0,0,0,1),this}makeRotationZ(t){let r=Math.cos(t),i=Math.sin(t);return this.set(r,-i,0,0,i,r,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,r){let i=Math.cos(r),a=Math.sin(r),n=1-i,s=t.x,o=t.y,c=t.z,l=n*s,u=n*o;return this.set(l*s+i,l*o-a*c,l*c+a*o,0,l*o+a*c,u*o+i,u*c-a*s,0,l*c-a*o,u*c+a*s,n*c*c+i,0,0,0,0,1),this}makeScale(t,r,i){return this.set(t,0,0,0,0,r,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,r,i,a,n,s){return this.set(1,i,n,0,t,1,s,0,r,a,1,0,0,0,0,1),this}compose(t,r,i){let a=this.elements,n=r._x,s=r._y,o=r._z,c=r._w,l=n+n,u=s+s,d=o+o,h=n*l,v=n*u,y=n*d,_=s*u,m=s*d,p=o*d,M=c*l,S=c*u,w=c*d,T=i.x,x=i.y,f=i.z;return a[0]=(1-(_+p))*T,a[1]=(v+w)*T,a[2]=(y-S)*T,a[3]=0,a[4]=(v-w)*x,a[5]=(1-(h+p))*x,a[6]=(m+M)*x,a[7]=0,a[8]=(y+S)*f,a[9]=(m-M)*f,a[10]=(1-(h+_))*f,a[11]=0,a[12]=t.x,a[13]=t.y,a[14]=t.z,a[15]=1,this}decompose(t,r,i){let a=this.elements;t.x=a[12],t.y=a[13],t.z=a[14];let n=this.determinantAffine();if(n===0)return i.set(1,1,1),r.identity(),this;let s=oa.set(a[0],a[1],a[2]).length(),o=oa.set(a[4],a[5],a[6]).length(),c=oa.set(a[8],a[9],a[10]).length();n<0&&(s=-s),wr.copy(this);let l=1/s,u=1/o,d=1/c;return wr.elements[0]*=l,wr.elements[1]*=l,wr.elements[2]*=l,wr.elements[4]*=u,wr.elements[5]*=u,wr.elements[6]*=u,wr.elements[8]*=d,wr.elements[9]*=d,wr.elements[10]*=d,r.setFromRotationMatrix(wr),i.x=s,i.y=o,i.z=c,this}makePerspective(t,r,i,a,n,s,o=Mr,c=!1){let l=this.elements,u=2*n/(r-t),d=2*n/(i-a),h=(r+t)/(r-t),v=(i+a)/(i-a),y,_;if(c)y=n/(s-n),_=s*n/(s-n);else if(o===Mr)y=-(s+n)/(s-n),_=-2*s*n/(s-n);else if(o===ka)y=-s/(s-n),_=-s*n/(s-n);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=u,l[4]=0,l[8]=h,l[12]=0,l[1]=0,l[5]=d,l[9]=v,l[13]=0,l[2]=0,l[6]=0,l[10]=y,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,r,i,a,n,s,o=Mr,c=!1){let l=this.elements,u=2/(r-t),d=2/(i-a),h=-(r+t)/(r-t),v=-(i+a)/(i-a),y,_;if(c)y=1/(s-n),_=s/(s-n);else if(o===Mr)y=-2/(s-n),_=-(s+n)/(s-n);else if(o===ka)y=-1/(s-n),_=-n/(s-n);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=u,l[4]=0,l[8]=0,l[12]=h,l[1]=0,l[5]=d,l[9]=0,l[13]=v,l[2]=0,l[6]=0,l[10]=y,l[14]=_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let r=this.elements,i=t.elements;for(let a=0;a<16;a++)if(r[a]!==i[a])return!1;return!0}fromArray(t,r=0){for(let i=0;i<16;i++)this.elements[i]=t[i+r];return this}toArray(t=[],r=0){let i=this.elements;return t[r]=i[0],t[r+1]=i[1],t[r+2]=i[2],t[r+3]=i[3],t[r+4]=i[4],t[r+5]=i[5],t[r+6]=i[6],t[r+7]=i[7],t[r+8]=i[8],t[r+9]=i[9],t[r+10]=i[10],t[r+11]=i[11],t[r+12]=i[12],t[r+13]=i[13],t[r+14]=i[14],t[r+15]=i[15],t}},oa=new D,wr=new lt,Zp=new D(0,0,0),Jp=new D(1,1,1),mi=new D,Hn=new D,dr=new D,uu=new lt,hu=new er,gi=class Ed{constructor(t=0,r=0,i=0,a=Ed.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=r,this._z=i,this._order=a}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,r,i,a=this._order){return this._x=t,this._y=r,this._z=i,this._order=a,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,r=this._order,i=!0){let a=t.elements,n=a[0],s=a[4],o=a[8],c=a[1],l=a[5],u=a[9],d=a[2],h=a[6],v=a[10];switch(r){case"XYZ":this._y=Math.asin(tt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-u,v),this._z=Math.atan2(-s,n)):(this._x=Math.atan2(h,l),this._z=0);break;case"YXZ":this._x=Math.asin(-tt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(o,v),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-d,n),this._z=0);break;case"ZXY":this._x=Math.asin(tt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-d,v),this._z=Math.atan2(-s,l)):(this._y=0,this._z=Math.atan2(c,n));break;case"ZYX":this._y=Math.asin(-tt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(h,v),this._z=Math.atan2(c,n)):(this._x=0,this._z=Math.atan2(-s,l));break;case"YZX":this._z=Math.asin(tt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-d,n)):(this._x=0,this._y=Math.atan2(o,v));break;case"XZY":this._z=Math.asin(-tt(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(h,l),this._y=Math.atan2(o,n)):(this._x=Math.atan2(-u,v),this._y=0);break;default:Ke("Euler: .setFromRotationMatrix() encountered an unknown order: "+r)}return this._order=r,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,r,i){return uu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(uu,r,i)}setFromVector3(t,r=this._order){return this.set(t.x,t.y,t.z,r)}reorder(t){return hu.setFromEuler(this),this.setFromQuaternion(hu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],r=0){return t[r]=this._x,t[r+1]=this._y,t[r+2]=this._z,t[r+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};gi.DEFAULT_ORDER="XYZ";var Jo=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Qp=0,du=new D,la=new er,ii=new lt,Vn=new D,Ha=new D,e0=new D,t0=new er,fu=new D(1,0,0),pu=new D(0,1,0),mu=new D(0,0,1),gu={type:"added"},r0={type:"removed"},ca={type:"childadded",child:null},Qo={type:"childremoved",child:null},el=!0,tl=!0,br=class Ad extends Ni{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Qp++}),this.uuid=Ii(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ad.DEFAULT_UP.clone();let t=new D,r=new gi,i=new er,a=new D(1,1,1);function n(){i.setFromEuler(r,!1)}function s(){r.setFromQuaternion(i,void 0,!1)}r._onChange(n),i._onChange(s),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:r},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:a},modelViewMatrix:{value:new lt},normalMatrix:{value:new Je}}),this.matrix=new lt,this.matrixWorld=new lt,this.matrixAutoUpdate=el,this.matrixWorldAutoUpdate=tl,this.matrixWorldNeedsUpdate=!1,this.layers=new Jo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,r){this.quaternion.setFromAxisAngle(t,r)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,r){return la.setFromAxisAngle(t,r),this.quaternion.multiply(la),this}rotateOnWorldAxis(t,r){return la.setFromAxisAngle(t,r),this.quaternion.premultiply(la),this}rotateX(t){return this.rotateOnAxis(fu,t)}rotateY(t){return this.rotateOnAxis(pu,t)}rotateZ(t){return this.rotateOnAxis(mu,t)}translateOnAxis(t,r){return du.copy(t).applyQuaternion(this.quaternion),this.position.add(du.multiplyScalar(r)),this}translateX(t){return this.translateOnAxis(fu,t)}translateY(t){return this.translateOnAxis(pu,t)}translateZ(t){return this.translateOnAxis(mu,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(ii.copy(this.matrixWorld).invert())}lookAt(t,r,i){t.isVector3?Vn.copy(t):Vn.set(t,r,i);let a=this.parent;this.updateWorldMatrix(!0,!1),Ha.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ii.lookAt(Ha,Vn,this.up):ii.lookAt(Vn,Ha,this.up),this.quaternion.setFromRotationMatrix(ii),a&&(ii.extractRotation(a.matrixWorld),la.setFromRotationMatrix(ii),this.quaternion.premultiply(la.invert()))}add(t){if(arguments.length>1){for(let r=0;r<arguments.length;r++)this.add(arguments[r]);return this}return t===this?(dt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(gu),ca.child=t,this.dispatchEvent(ca),ca.child=null):dt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let r=this.children.indexOf(t);return r!==-1&&(t.parent=null,this.children.splice(r,1),t.dispatchEvent(r0),Qo.child=t,this.dispatchEvent(Qo),Qo.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),ii.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),ii.multiply(t.parent.matrixWorld)),t.applyMatrix4(ii),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(gu),ca.child=t,this.dispatchEvent(ca),ca.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,r){if(this[t]===r)return this;for(let i=0,a=this.children.length;i<a;i++){let n=this.children[i].getObjectByProperty(t,r);if(n!==void 0)return n}}getObjectsByProperty(t,r,i=[]){this[t]===r&&i.push(this);let a=this.children;for(let n=0,s=a.length;n<s;n++)a[n].getObjectsByProperty(t,r,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ha,t,e0),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ha,t0,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let r=this.matrixWorld.elements;return t.set(r[8],r[9],r[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].traverseVisible(t)}traverseAncestors(t){let r=this.parent;r!==null&&(t(r),r.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let r=t.x,i=t.y,a=t.z,n=this.matrix.elements;n[12]+=r-n[0]*r-n[4]*i-n[8]*a,n[13]+=i-n[1]*r-n[5]*i-n[9]*a,n[14]+=a-n[2]*r-n[6]*i-n[10]*a}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].updateMatrixWorld(t)}updateWorldMatrix(t,r,i=!1){let a=this.parent;if(t===!0&&a!==null&&a.updateWorldMatrix(!0,!1)===!0&&(i=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),r===!0){let n=this.children;for(let s=0,o=n.length;s<o;s++)n[s].updateWorldMatrix(!1,!0,i)}return i}toJSON(t){let r=t===void 0||typeof t=="string",i={};r&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let a={};a.uuid=this.uuid,a.type=this.type,a.name=this.name,a.castShadow=this.castShadow,a.receiveShadow=this.receiveShadow,a.visible=this.visible,a.frustumCulled=this.frustumCulled,a.renderOrder=this.renderOrder,a.static=this.static,a.matrixAutoUpdate=this.matrixAutoUpdate,a.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(a.userData=this.userData),a.layers=this.layers.mask,a.matrix=this.matrix.toArray(),a.up=this.up.toArray(),this.pivot!==null&&(a.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(a.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(a.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(a.count=this.count),this.isInstancedMesh&&(a.type="InstancedMesh",a.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(a.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(a.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(a.type="BatchedMesh",a.perObjectFrustumCulled=this.perObjectFrustumCulled,a.sortObjects=this.sortObjects,a.drawRanges=this._drawRanges,a.reservedRanges=this._reservedRanges,a.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),a.instanceInfo=this._instanceInfo.map(o=>({...o})),a.availableInstanceIds=this._availableInstanceIds.slice(),a.availableGeometryIds=this._availableGeometryIds.slice(),a.nextIndexStart=this._nextIndexStart,a.nextVertexStart=this._nextVertexStart,a.geometryCount=this._geometryCount,a.maxInstanceCount=this._maxInstanceCount,a.maxVertexCount=this._maxVertexCount,a.maxIndexCount=this._maxIndexCount,a.geometryInitialized=this._geometryInitialized,a.matricesTexture=this._matricesTexture.toJSON(t),a.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(a.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(a.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(a.boundingBox=this.boundingBox.toJSON()));function n(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?a.background=this.background.toJSON():this.background.isTexture&&(a.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(a.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){a.geometry=n(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){let d=c[l];n(t.shapes,d)}else n(t.shapes,c)}}if(this.isSkinnedMesh&&(a.bindMode=this.bindMode,a.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(n(t.skeletons,this.skeleton),a.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(n(t.materials,this.material[c]));a.material=o}else a.material=n(t.materials,this.material);if(this.children.length>0){a.children=[];for(let o=0;o<this.children.length;o++)a.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){a.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];a.animations.push(n(t.animations,c))}}if(r){let o=s(t.geometries),c=s(t.materials),l=s(t.textures),u=s(t.images),d=s(t.shapes),h=s(t.skeletons),v=s(t.animations),y=s(t.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),d.length>0&&(i.shapes=d),h.length>0&&(i.skeletons=h),v.length>0&&(i.animations=v),y.length>0&&(i.nodes=y)}return i.object=a,i;function s(o){let c=[];for(let l in o){let u=o[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,r=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),r===!0)for(let i=0;i<t.children.length;i++){let a=t.children[i];this.add(a.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return ti('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),el}static set DEFAULT_MATRIX_AUTO_UPDATE(t){ti('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),el=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return ti('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),tl}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){ti('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),tl=t}};br.DEFAULT_UP=new D(0,1,0);var Oe=class extends br{constructor(){super(),this.isGroup=!0,this.type="Group"}},i0={type:"move"},rl=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Oe,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Oe,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new D,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new D),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Oe,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new D,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new D,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let r of e.hand.values())this._getHandJoint(t,r)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,r){let i=null,a=null,n=null,s=this._targetRay,o=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){n=!0;for(let y of e.hand.values()){let _=t.getJointPose(y,r),m=this._getHandJoint(c,y);_!==null&&(m.matrix.fromArray(_.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=_.radius),m.visible=_!==null}let l=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=l.position.distanceTo(u.position),h=.02,v=.005;c.inputState.pinching&&d>h+v?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=h-v&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else o!==null&&e.gripSpace&&(a=t.getPose(e.gripSpace,r),a!==null&&(o.matrix.fromArray(a.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,a.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(a.linearVelocity)):o.hasLinearVelocity=!1,a.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(a.angularVelocity)):o.hasAngularVelocity=!1,o.eventsEnabled&&o.dispatchEvent({type:"gripUpdated",data:e,target:this})));s!==null&&(i=t.getPose(e.targetRaySpace,r),i===null&&a!==null&&(i=a),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,this.dispatchEvent(i0)))}return s!==null&&(s.visible=i!==null),o!==null&&(o.visible=a!==null),c!==null&&(c.visible=n!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let r=new Oe;r.matrixAutoUpdate=!1,r.visible=!1,e.joints[t.jointName]=r,e.add(r)}return e.joints[t.jointName]}},vu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Tr={h:0,s:0,l:0},Ui={h:0,s:0,l:0};function il(e,t,r){return r<0&&(r+=1),r>1&&(r-=1),r<1/6?e+(t-e)*6*r:r<1/2?t:r<2/3?e+(t-e)*6*(2/3-r):e}var Ze=class{constructor(e,t,r){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,r)}set(e,t,r){if(t===void 0&&r===void 0){let i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,r);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Nt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,st.colorSpaceToWorking(this,t),this}setRGB(e,t,r,i=st.workingColorSpace){return this.r=e,this.g=t,this.b=r,st.colorSpaceToWorking(this,i),this}setHSL(e,t,r,i=st.workingColorSpace){if(e=qo(e,1),t=tt(t,0,1),r=tt(r,0,1),t===0)this.r=this.g=this.b=r;else{let a=r<=.5?r*(1+t):r+t-r*t,n=2*r-a;this.r=il(n,a,e+1/3),this.g=il(n,a,e),this.b=il(n,a,e-1/3)}return st.colorSpaceToWorking(this,i),this}setStyle(e,t=Nt){function r(a){a!==void 0&&parseFloat(a)<1&&Ke("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let a,n=i[1],s=i[2];switch(n){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return r(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,t);if(a=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return r(a[4]),this.setRGB(Math.min(100,parseFloat(a[1]))/100,Math.min(100,parseFloat(a[2]))/100,Math.min(100,parseFloat(a[3]))/100,t);break;case"hsl":case"hsla":if(a=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return r(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,t);break;default:Ke("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){let a=i[1],n=a.length;if(n===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,t);if(n===6)return this.setHex(parseInt(a,16),t);Ke("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Nt){let r=vu[e.toLowerCase()];return r!==void 0?this.setHex(r,t):Ke("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ri(e.r),this.g=ri(e.g),this.b=ri(e.b),this}copyLinearToSRGB(e){return this.r=na(e.r),this.g=na(e.g),this.b=na(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Nt){return st.workingToColorSpace(Yt.copy(this),e),Math.round(tt(Yt.r*255,0,255))*65536+Math.round(tt(Yt.g*255,0,255))*256+Math.round(tt(Yt.b*255,0,255))}getHexString(e=Nt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=st.workingColorSpace){st.workingToColorSpace(Yt.copy(this),t);let r=Yt.r,i=Yt.g,a=Yt.b,n=Math.max(r,i,a),s=Math.min(r,i,a),o,c,l=(s+n)/2;if(s===n)o=0,c=0;else{let u=n-s;switch(c=l<=.5?u/(n+s):u/(2-n-s),n){case r:o=(i-a)/u+(i<a?6:0);break;case i:o=(a-r)/u+2;break;case a:o=(r-i)/u+4;break}o/=6}return e.h=o,e.s=c,e.l=l,e}getRGB(e,t=st.workingColorSpace){return st.workingToColorSpace(Yt.copy(this),t),e.r=Yt.r,e.g=Yt.g,e.b=Yt.b,e}getStyle(e=Nt){st.workingToColorSpace(Yt.copy(this),e);let t=Yt.r,r=Yt.g,i=Yt.b;return e!==Nt?`color(${e} ${t.toFixed(3)} ${r.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(r*255)},${Math.round(i*255)})`}offsetHSL(e,t,r){return this.getHSL(Tr),this.setHSL(Tr.h+e,Tr.s+t,Tr.l+r)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,r){return this.r=e.r+(t.r-e.r)*r,this.g=e.g+(t.g-e.g)*r,this.b=e.b+(t.b-e.b)*r,this}lerpHSL(e,t){this.getHSL(Tr),e.getHSL(Ui),Tr.s===0&&(Tr.h=Ui.h),Ui.s===0&&(Ui.h=Tr.h);let r=za(Tr.h,Ui.h,t),i=za(Tr.s,Ui.s,t),a=za(Tr.l,Ui.l,t);return this.setHSL(r,i,a),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,r=this.g,i=this.b,a=e.elements;return this.r=a[0]*t+a[3]*r+a[6]*i,this.g=a[1]*t+a[4]*r+a[7]*i,this.b=a[2]*t+a[5]*r+a[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Yt=new Ze;Ze.NAMES=vu;var a0=class Rd{constructor(t,r=1,i=1e3){this.isFog=!0,this.name="",this.color=new Ze(t),this.near=r,this.far=i}clone(){return new Rd(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},n0=class extends br{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new gi,this.environmentIntensity=1,this.environmentRotation=new gi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Er=new D,ai=new D,al=new D,ni=new D,ua=new D,ha=new D,_u=new D,nl=new D,sl=new D,ol=new D,ll=new wt,cl=new wt,ul=new wt,yu=class Ca{constructor(t=new D,r=new D,i=new D){this.a=t,this.b=r,this.c=i}static getNormal(t,r,i,a){a.subVectors(i,r),Er.subVectors(t,r),a.cross(Er);let n=a.lengthSq();return n>0?a.multiplyScalar(1/Math.sqrt(n)):a.set(0,0,0)}static getBarycoord(t,r,i,a,n){Er.subVectors(a,r),ai.subVectors(i,r),al.subVectors(t,r);let s=Er.dot(Er),o=Er.dot(ai),c=Er.dot(al),l=ai.dot(ai),u=ai.dot(al),d=s*l-o*o;if(d===0)return n.set(0,0,0),null;let h=1/d,v=(l*c-o*u)*h,y=(s*u-o*c)*h;return n.set(1-v-y,y,v)}static containsPoint(t,r,i,a){return this.getBarycoord(t,r,i,a,ni)===null?!1:ni.x>=0&&ni.y>=0&&ni.x+ni.y<=1}static getInterpolation(t,r,i,a,n,s,o,c){return this.getBarycoord(t,r,i,a,ni)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(n,ni.x),c.addScaledVector(s,ni.y),c.addScaledVector(o,ni.z),c)}static getInterpolatedAttribute(t,r,i,a,n,s){return ll.setScalar(0),cl.setScalar(0),ul.setScalar(0),ll.fromBufferAttribute(t,r),cl.fromBufferAttribute(t,i),ul.fromBufferAttribute(t,a),s.setScalar(0),s.addScaledVector(ll,n.x),s.addScaledVector(cl,n.y),s.addScaledVector(ul,n.z),s}static isFrontFacing(t,r,i,a){return Er.subVectors(i,r),ai.subVectors(t,r),Er.cross(ai).dot(a)<0}set(t,r,i){return this.a.copy(t),this.b.copy(r),this.c.copy(i),this}setFromPointsAndIndices(t,r,i,a){return this.a.copy(t[r]),this.b.copy(t[i]),this.c.copy(t[a]),this}setFromAttributeAndIndices(t,r,i,a){return this.a.fromBufferAttribute(t,r),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,a),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Er.subVectors(this.c,this.b),ai.subVectors(this.a,this.b),Er.cross(ai).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return Ca.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,r){return Ca.getBarycoord(t,this.a,this.b,this.c,r)}getInterpolation(t,r,i,a,n){return Ca.getInterpolation(t,this.a,this.b,this.c,r,i,a,n)}containsPoint(t){return Ca.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return Ca.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,r){let i=this.a,a=this.b,n=this.c,s,o;ua.subVectors(a,i),ha.subVectors(n,i),nl.subVectors(t,i);let c=ua.dot(nl),l=ha.dot(nl);if(c<=0&&l<=0)return r.copy(i);sl.subVectors(t,a);let u=ua.dot(sl),d=ha.dot(sl);if(u>=0&&d<=u)return r.copy(a);let h=c*d-u*l;if(h<=0&&c>=0&&u<=0&&c-u>0)return s=c/(c-u),r.copy(i).addScaledVector(ua,s);ol.subVectors(t,n);let v=ua.dot(ol),y=ha.dot(ol);if(y>=0&&v<=y)return r.copy(n);let _=v*l-c*y;if(_<=0&&l>=0&&y<=0)return o=l/(l-y),r.copy(i).addScaledVector(ha,o);let m=u*y-v*d;if(m<=0&&d-u>=0&&v-y>=0)return _u.subVectors(n,a),o=(d-u)/(d-u+(v-y)),r.copy(a).addScaledVector(_u,o);let p=1/(m+_+h);return s=_*p,o=h*p,r.copy(i).addScaledVector(ua,s).addScaledVector(ha,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Oi=class{constructor(e=new D(1/0,1/0,1/0),t=new D(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,r=e.length;t<r;t+=3)this.expandByPoint(Ar.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,r=e.count;t<r;t++)this.expandByPoint(Ar.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,r=e.length;t<r;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let r=Ar.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(r),this.max.copy(e).add(r),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let r=e.geometry;if(r!==void 0){let a=r.getAttribute("position");if(t===!0&&a!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let n=0,s=a.count;n<s;n++)e.isMesh===!0?e.getVertexPosition(n,Ar):Ar.fromBufferAttribute(a,n),Ar.applyMatrix4(e.matrixWorld),this.expandByPoint(Ar);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Wn.copy(e.boundingBox)):(r.boundingBox===null&&r.computeBoundingBox(),Wn.copy(r.boundingBox)),Wn.applyMatrix4(e.matrixWorld),this.union(Wn)}let i=e.children;for(let a=0,n=i.length;a<n;a++)this.expandByObject(i[a],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return e.isEmpty()?!1:(this.clampPoint(e.center,Ar),Ar.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,r;return e.normal.x>0?(t=e.normal.x*this.min.x,r=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,r=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,r+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,r+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,r+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,r+=e.normal.z*this.min.z),t<=-e.constant&&r>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(Va),qn.subVectors(this.max,Va),da.subVectors(e.a,Va),fa.subVectors(e.b,Va),pa.subVectors(e.c,Va),!hl(s0,da,fa,pa,qn)))return!1;vi.subVectors(fa,da),_i.subVectors(pa,fa),Fi.subVectors(da,pa);let t=[0,-vi.z,vi.y,0,-_i.z,_i.y,0,-Fi.z,Fi.y,vi.z,0,-vi.x,_i.z,0,-_i.x,Fi.z,0,-Fi.x,-vi.y,vi.x,0,-_i.y,_i.x,0,-Fi.y,Fi.x,0];return hl(t,da,fa,pa,qn)?(Xn.crossVectors(vi,_i),t=[Xn.x,Xn.y,Xn.z],hl(t,da,fa,pa,qn)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Ar).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Ar).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(si[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),si[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),si[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),si[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),si[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),si[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),si[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),si[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(si),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},si=[new D,new D,new D,new D,new D,new D,new D,new D],Ar=new D,Wn=new Oi,da=new D,fa=new D,pa=new D,vi=new D,_i=new D,Fi=new D,Va=new D,qn=new D,Xn=new D,ki=new D,s0=[1,0,0,0,1,0,0,0,1];function hl(e,t,r,i,a){for(let n=0,s=e.length-3;n<=s;n+=3){ki.fromArray(e,n);let o=a.x*Math.abs(ki.x)+a.y*Math.abs(ki.y)+a.z*Math.abs(ki.z),c=t.dot(ki),l=r.dot(ki),u=i.dot(ki);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>o)return!1}return!0}var It=new D,jn=new re,o0=0,Rr=class extends Ni{constructor(e,t,r=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:o0++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=r,this.usage=Tp,this.updateRanges=[],this.gpuType=mr,this.version=0,this._normalizationScale=e!==void 0?Xo(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,r){e*=this.itemSize,r*=t.itemSize;for(let i=0,a=this.itemSize;i<a;i++)this.array[e+i]=t.array[r+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,r=this.count;t<r;t++)jn.fromBufferAttribute(this,t),jn.applyMatrix3(e),this.setXY(t,jn.x,jn.y);else if(this.itemSize===3)for(let t=0,r=this.count;t<r;t++)It.fromBufferAttribute(this,t),It.applyMatrix3(e),this.setXYZ(t,It.x,It.y,It.z);return this}applyMatrix4(e){for(let t=0,r=this.count;t<r;t++)It.fromBufferAttribute(this,t),It.applyMatrix4(e),this.setXYZ(t,It.x,It.y,It.z);return this}applyNormalMatrix(e){for(let t=0,r=this.count;t<r;t++)It.fromBufferAttribute(this,t),It.applyNormalMatrix(e),this.setXYZ(t,It.x,It.y,It.z);return this}transformDirection(e){for(let t=0,r=this.count;t<r;t++)It.fromBufferAttribute(this,t),It.transformDirection(e),this.setXYZ(t,It.x,It.y,It.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let r=this.array[e*this.itemSize+t];return this.normalized&&(r=this._denormalize(r)),r}setComponent(e,t,r){return this.normalized&&(r=this._normalize(r)),this.array[e*this.itemSize+t]=r,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=r,this}setXYZ(e,t,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=r,this.array[e+2]=i,this}setXYZW(e,t,r,i,a){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),r=this._normalize(r),i=this._normalize(i),a=this._normalize(a)),this.array[e+0]=t,this.array[e+1]=r,this.array[e+2]=i,this.array[e+3]=a,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):au(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):nu(e,this.array)}},xu=class extends Rr{constructor(e,t,r){super(new Uint16Array(e),t,r)}},Su=class extends Rr{constructor(e,t,r){super(new Uint32Array(e),t,r)}},St=class extends Rr{constructor(e,t,r){super(new Float32Array(e),t,r)}},l0=new Oi,Wa=new D,dl=new D,qa=class{constructor(e=new D,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let r=this.center;t!==void 0?r.copy(t):l0.setFromPoints(e).getCenter(r);let i=0;for(let a=0,n=e.length;a<n;a++)i=Math.max(i,r.distanceToSquared(e[a]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let r=this.center.distanceToSquared(e);return t.copy(e),r>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Wa.subVectors(e,this.center);let t=Wa.lengthSq();if(t>this.radius*this.radius){let r=Math.sqrt(t),i=(r-this.radius)*.5;this.center.addScaledVector(Wa,i/r),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(dl.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Wa.copy(e.center).add(dl)),this.expandByPoint(Wa.copy(e.center).sub(dl))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},c0=0,vr=new lt,fl=new br,ma=new D,fr=new Oi,Xa=new Oi,kr=new D,$n=new D,Yn=new D,ar=class Ld extends Ni{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:c0++}),this.uuid=Ii(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Ep(t)?Su:xu)(t,1):this.index=t,this}setIndirect(t,r=0){return this.indirect=t,this.indirectOffset=r,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,r){return this.attributes[t]=r,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,r,i=0){this.groups.push({start:t,count:r,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,r){this.drawRange.start=t,this.drawRange.count=r}applyMatrix4(t){let r=this.attributes.position;r!==void 0&&(r.applyMatrix4(t),r.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let n=new Je().getNormalMatrix(t);i.applyNormalMatrix(n),i.needsUpdate=!0}let a=this.attributes.tangent;return a!==void 0&&(a.transformDirection(t),a.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return vr.makeRotationFromQuaternion(t),this.applyMatrix4(vr),this}rotateX(t){return vr.makeRotationX(t),this.applyMatrix4(vr),this}rotateY(t){return vr.makeRotationY(t),this.applyMatrix4(vr),this}rotateZ(t){return vr.makeRotationZ(t),this.applyMatrix4(vr),this}translate(t,r,i){return vr.makeTranslation(t,r,i),this.applyMatrix4(vr),this}scale(t,r,i){return vr.makeScale(t,r,i),this.applyMatrix4(vr),this}lookAt(t){return fl.lookAt(t),fl.updateMatrix(),this.applyMatrix4(fl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ma).negate(),this.translate(ma.x,ma.y,ma.z),this}setFromPoints(t){let r=this.getAttribute("position");if(r===void 0){let i=[];for(let a=0,n=t.length;a<n;a++){let s=t[a];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new St(i,3))}else{let i=Math.min(t.length,r.count);for(let a=0;a<i;a++){let n=t[a];r.setXYZ(a,n.x,n.y,n.z||0)}t.length>r.count&&Ke("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),r.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Oi);let t=this.attributes.position,r=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){dt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new D(-1/0,-1/0,-1/0),new D(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),r)for(let i=0,a=r.length;i<a;i++){let n=r[i];fr.setFromBufferAttribute(n),this.morphTargetsRelative?($n.addVectors(this.boundingBox.min,fr.min),Yn.addVectors(this.boundingBox.max,fr.max),this.boundingBox.expandByPoint($n),this.boundingBox.expandByPoint(Yn)):(this.boundingBox.expandByPoint(fr.min),this.boundingBox.expandByPoint(fr.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&dt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new qa);let t=this.attributes.position,r=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){dt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new D,1/0);return}if(t){let i=this.boundingSphere.center;if(fr.setFromBufferAttribute(t),r)for(let n=0,s=r.length;n<s;n++){let o=r[n];Xa.setFromBufferAttribute(o),this.morphTargetsRelative?($n.addVectors(fr.min,Xa.min),Yn.addVectors(fr.max,Xa.max),fr.expandByPoint($n),fr.expandByPoint(Yn)):(fr.expandByPoint(Xa.min),fr.expandByPoint(Xa.max))}fr.getCenter(i);let a=0;for(let n=0,s=t.count;n<s;n++)kr.fromBufferAttribute(t,n),a=Math.max(a,i.distanceToSquared(kr));if(r)for(let n=0,s=r.length;n<s;n++){let o=r[n],c=this.morphTargetsRelative;for(let l=0,u=o.count;l<u;l++)kr.fromBufferAttribute(o,l),c&&(ma.fromBufferAttribute(t,l),kr.add(ma)),a=Math.max(a,i.distanceToSquared(kr))}this.boundingSphere.radius=Math.sqrt(a),isNaN(this.boundingSphere.radius)&&dt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,r=this.attributes;if(t===null||r.position===void 0||r.normal===void 0||r.uv===void 0){dt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=r.position,a=r.normal,n=r.uv,s=this.getAttribute("tangent");(s===void 0||s.count!==i.count)&&(s=new Rr(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let o=[],c=[],l=new Uint8Array(i.count);for(let b=0;b<i.count;b++)o[b]=new D,c[b]=new D;let u=new D,d=new D,h=new D,v=new re,y=new re,_=new re,m=new D,p=new D;function M(b,L,C){l[b]=l[L]=l[C]=1,u.fromBufferAttribute(i,b),d.fromBufferAttribute(i,L),h.fromBufferAttribute(i,C),v.fromBufferAttribute(n,b),y.fromBufferAttribute(n,L),_.fromBufferAttribute(n,C),d.sub(u),h.sub(u),y.sub(v),_.sub(v);let A=1/(y.x*_.y-_.x*y.y);isFinite(A)&&(m.copy(d).multiplyScalar(_.y).addScaledVector(h,-y.y).multiplyScalar(A),p.copy(h).multiplyScalar(y.x).addScaledVector(d,-_.x).multiplyScalar(A),o[b].add(m),o[L].add(m),o[C].add(m),c[b].add(p),c[L].add(p),c[C].add(p))}let S=this.groups;S.length===0&&(S=[{start:0,count:t.count}]);for(let b=0,L=S.length;b<L;++b){let C=S[b],A=C.start,P=C.count;for(let I=A,O=Math.min(t.count,A+P);I<O;I+=3)M(t.getX(I+0),t.getX(I+1),t.getX(I+2))}let w=new D,T=new D,x=new D,f=new D;function g(b){x.fromBufferAttribute(a,b),f.copy(x);let L=o[b];w.copy(L),w.sub(x.multiplyScalar(x.dot(L))).normalize(),w.lengthSq()===0&&(Math.abs(f.x)<.9?w.set(1,0,0):w.set(0,1,0),w.crossVectors(f,w).normalize()),T.crossVectors(f,L);let C=T.dot(c[b])<0?-1:1;s.setXYZW(b,w.x,w.y,w.z,C)}for(let b=0,L=i.count;b<L;++b)l[b]&&g(b);this._transformed=!0}computeVertexNormals(){let t=this.index,r=this.getAttribute("position");if(r!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==r.count)i=new Rr(new Float32Array(r.count*3),3),this.setAttribute("normal",i);else for(let h=0,v=i.count;h<v;h++)i.setXYZ(h,0,0,0);let a=new D,n=new D,s=new D,o=new D,c=new D,l=new D,u=new D,d=new D;if(t)for(let h=0,v=t.count;h<v;h+=3){let y=t.getX(h+0),_=t.getX(h+1),m=t.getX(h+2);a.fromBufferAttribute(r,y),n.fromBufferAttribute(r,_),s.fromBufferAttribute(r,m),u.subVectors(s,n),d.subVectors(a,n),u.cross(d),o.fromBufferAttribute(i,y),c.fromBufferAttribute(i,_),l.fromBufferAttribute(i,m),o.add(u),c.add(u),l.add(u),i.setXYZ(y,o.x,o.y,o.z),i.setXYZ(_,c.x,c.y,c.z),i.setXYZ(m,l.x,l.y,l.z)}else for(let h=0,v=r.count;h<v;h+=3)a.fromBufferAttribute(r,h+0),n.fromBufferAttribute(r,h+1),s.fromBufferAttribute(r,h+2),u.subVectors(s,n),d.subVectors(a,n),u.cross(d),i.setXYZ(h+0,u.x,u.y,u.z),i.setXYZ(h+1,u.x,u.y,u.z),i.setXYZ(h+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let r=0,i=t.count;r<i;r++)kr.fromBufferAttribute(t,r),kr.normalize(),t.setXYZ(r,kr.x,kr.y,kr.z)}toNonIndexed(){function t(o,c){let l=o.array,u=o.itemSize,d=o.normalized,h=new l.constructor(c.length*u),v=0,y=0;for(let _=0,m=c.length;_<m;_++){o.isInterleavedBufferAttribute?v=c[_]*o.data.stride+o.offset:v=c[_]*u;for(let p=0;p<u;p++)h[y++]=l[v++]}return new Rr(h,u,d)}if(this.index===null)return Ke("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let r=new Ld,i=this.index.array,a=this.attributes;for(let o in a){let c=a[o],l=t(c,i);r.setAttribute(o,l)}let n=this.morphAttributes;for(let o in n){let c=[],l=n[o];for(let u=0,d=l.length;u<d;u++){let h=l[u],v=t(h,i);c.push(v)}r.morphAttributes[o]=c}r.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let o=0,c=s.length;o<c;o++){let l=s[o];r.addGroup(l.start,l.count,l.materialIndex)}return r}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let r=this.index;r!==null&&(t.data.index={type:r.array.constructor.name,array:Array.prototype.slice.call(r.array)});let i=this.attributes;for(let c in i){let l=i[c];t.data.attributes[c]=l.toJSON(t.data)}let a={},n=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],u=[];for(let d=0,h=l.length;d<h;d++){let v=l[d];u.push(v.toJSON(t.data))}u.length>0&&(a[c]=u,n=!0)}n&&(t.data.morphAttributes=a,t.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(t.data.groups=JSON.parse(JSON.stringify(s)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let r={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let a=t.attributes;for(let l in a){let u=a[l];this.setAttribute(l,u.clone(r))}let n=t.morphAttributes;for(let l in n){let u=[],d=n[l];for(let h=0,v=d.length;h<v;h++)u.push(d[h].clone(r));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;let s=t.groups;for(let l=0,u=s.length;l<u;l++){let d=s[l];this.addGroup(d.start,d.count,d.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},pl=new D,u0=new D,h0=new Je,yi=class{constructor(e=new D(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,r,i){return this.normal.set(e,t,r),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,r){let i=pl.subVectors(r,t).cross(u0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,r=!0){let i=e.delta(pl),a=this.normal.dot(i);if(a===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let n=-(e.start.dot(this.normal)+this.constant)/a;return r===!0&&(n<0||n>1)?null:t.copy(e.start).addScaledVector(i,n)}intersectsLine(e){let t=this.distanceToPoint(e.start),r=this.distanceToPoint(e.end);return t<0&&r>0||r<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let r=t||h0.getNormalMatrix(e),i=this.coplanarPoint(pl).applyMatrix4(e),a=this.normal.applyMatrix3(r).normalize();return this.constant=-i.dot(a),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},d0=0,ja=class extends Ni{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:d0++}),this.uuid=Ii(),this.name="",this.type="Material",this.blending=Ua,this.side=Ci,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Nc,this.blendDst=Ic,this.blendEquation=ta,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ze(0,0,0),this.blendAlpha=0,this.depthFunc=Oa,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=yp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Wo,this.stencilZFail=Wo,this.stencilZPass=Wo,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let r=e[t];if(r===void 0){Ke(`Material: parameter '${t}' has value of undefined.`);continue}let i=this[t];if(i===void 0){Ke(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(r):i&&i.isVector2&&r&&r.isVector2||i&&i.isEuler&&r&&r.isEuler||i&&i.isVector3&&r&&r.isVector3?i.copy(r):this[t]=r}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let r={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};r.uuid=this.uuid,r.type=this.type,r.blending=this.blending,r.side=this.side,r.shadowSide=this.shadowSide,r.vertexColors=this.vertexColors,r.opacity=this.opacity,r.transparent=this.transparent,r.blendSrc=this.blendSrc,r.blendDst=this.blendDst,r.blendEquation=this.blendEquation,r.blendSrcAlpha=this.blendSrcAlpha,r.blendDstAlpha=this.blendDstAlpha,r.blendEquationAlpha=this.blendEquationAlpha,r.blendColor=this.blendColor.getHex(),r.blendAlpha=this.blendAlpha,r.depthFunc=this.depthFunc,r.depthTest=this.depthTest,r.depthWrite=this.depthWrite,r.colorWrite=this.colorWrite,r.clipIntersection=this.clipIntersection,r.clipShadows=this.clipShadows,r.stencilWriteMask=this.stencilWriteMask,r.stencilFunc=this.stencilFunc,r.stencilRef=this.stencilRef,r.stencilFuncMask=this.stencilFuncMask,r.stencilFail=this.stencilFail,r.stencilZFail=this.stencilZFail,r.stencilZPass=this.stencilZPass,r.stencilWrite=this.stencilWrite,r.polygonOffset=this.polygonOffset,r.polygonOffsetFactor=this.polygonOffsetFactor,r.polygonOffsetUnits=this.polygonOffsetUnits,r.dithering=this.dithering,r.alphaTest=this.alphaTest,r.alphaHash=this.alphaHash,r.alphaToCoverage=this.alphaToCoverage,r.premultipliedAlpha=this.premultipliedAlpha,r.forceSinglePass=this.forceSinglePass,r.allowOverride=this.allowOverride,r.visible=this.visible,r.toneMapped=this.toneMapped,r.name=this.name,this.color&&this.color.isColor&&(r.color=this.color.getHex()),this.roughness!==void 0&&(r.roughness=this.roughness),this.metalness!==void 0&&(r.metalness=this.metalness),this.sheen!==void 0&&(r.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(r.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(r.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(r.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(r.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(r.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(r.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(r.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(r.shininess=this.shininess),this.clearcoat!==void 0&&(r.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(r.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(r.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(r.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(r.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(r.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(r.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,r.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(r.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(r.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(r.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(r.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(r.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(r.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(r.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(r.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(r.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(r.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(r.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(r.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(r.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(r.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(r.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(r.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(r.lightMap=this.lightMap.toJSON(e).uuid,r.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(r.aoMap=this.aoMap.toJSON(e).uuid,r.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(r.bumpMap=this.bumpMap.toJSON(e).uuid,r.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(r.normalMap=this.normalMap.toJSON(e).uuid,r.normalMapType=this.normalMapType,r.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(r.displacementMap=this.displacementMap.toJSON(e).uuid,r.displacementScale=this.displacementScale,r.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(r.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(r.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(r.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(r.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(r.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(r.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(r.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(r.combine=this.combine)),this.envMapRotation!==void 0&&(r.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(r.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(r.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(r.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(r.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(r.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(r.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(r.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(r.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(r.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(r.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(r.size=this.size),this.sizeAttenuation!==void 0&&(r.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(r.clippingPlanes=this.clippingPlanes.map(a=>a.toJSON())),this.rotation!==void 0&&(r.rotation=this.rotation),this.depthPacking!==void 0&&(r.depthPacking=this.depthPacking),this.linewidth!==void 0&&(r.linewidth=this.linewidth),this.linecap!==void 0&&(r.linecap=this.linecap),this.linejoin!==void 0&&(r.linejoin=this.linejoin),this.dashSize!==void 0&&(r.dashSize=this.dashSize),this.gapSize!==void 0&&(r.gapSize=this.gapSize),this.scale!==void 0&&(r.scale=this.scale),this.wireframe!==void 0&&(r.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(r.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(r.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(r.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(r.flatShading=this.flatShading),this.fog!==void 0&&(r.fog=this.fog),Object.keys(this.userData).length>0&&(r.userData=this.userData);function i(a){let n=[];for(let s in a){let o=a[s];delete o.metadata,n.push(o)}return n}if(t){let a=i(e.textures),n=i(e.images);a.length>0&&(r.textures=a),n.length>0&&(r.images=n)}return r}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Ze().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(r=>new yi().fromJSON(r))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let r=e.normalScale;Array.isArray(r)===!1&&(r=[r,r]),this.normalScale=new re().fromArray(r)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new re().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,r=null;if(t!==null){let i=t.length;r=new Array(i);for(let a=0;a!==i;++a)r[a]=t[a].clone()}return this.clippingPlanes=r,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},oi=new D,ml=new D,Kn=new D,Zn=new D,Mu=class{constructor(e=new D,t=new D(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,oi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let r=t.dot(this.direction);return r<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,r)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=oi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(oi.copy(this.origin).addScaledVector(this.direction,t),oi.distanceToSquared(e))}distanceSqToSegment(e,t,r,i){ml.copy(e).add(t).multiplyScalar(.5),Kn.copy(t).sub(e).normalize(),Zn.copy(this.origin).sub(ml);let a=e.distanceTo(t)*.5,n=-this.direction.dot(Kn),s=Zn.dot(this.direction),o=-Zn.dot(Kn),c=Zn.lengthSq(),l=Math.abs(1-n*n),u,d,h,v;if(l>0)if(u=n*o-s,d=n*s-o,v=a*l,u>=0)if(d>=-v)if(d<=v){let y=1/l;u*=y,d*=y,h=u*(u+n*d+2*s)+d*(n*u+d+2*o)+c}else d=a,u=Math.max(0,-(n*d+s)),h=-u*u+d*(d+2*o)+c;else d=-a,u=Math.max(0,-(n*d+s)),h=-u*u+d*(d+2*o)+c;else d<=-v?(u=Math.max(0,-(-n*a+s)),d=u>0?-a:Math.min(Math.max(-a,-o),a),h=-u*u+d*(d+2*o)+c):d<=v?(u=0,d=Math.min(Math.max(-a,-o),a),h=d*(d+2*o)+c):(u=Math.max(0,-(n*a+s)),d=u>0?a:Math.min(Math.max(-a,-o),a),h=-u*u+d*(d+2*o)+c);else d=n>0?-a:a,u=Math.max(0,-(n*d+s)),h=-u*u+d*(d+2*o)+c;return r&&r.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(ml).addScaledVector(Kn,d),h}intersectSphere(e,t){if(e.radius<0)return null;oi.subVectors(e.center,this.origin);let r=oi.dot(this.direction),i=oi.dot(oi)-r*r,a=e.radius*e.radius;if(i>a)return null;let n=Math.sqrt(a-i),s=r-n,o=r+n;return o<0?null:s<0?this.at(o,t):this.at(s,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let r=-(this.origin.dot(e.normal)+e.constant)/t;return r>=0?r:null}intersectPlane(e,t){let r=this.distanceToPlane(e);return r===null?null:this.at(r,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let r,i,a,n,s,o,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(r=(e.min.x-d.x)*c,i=(e.max.x-d.x)*c):(r=(e.max.x-d.x)*c,i=(e.min.x-d.x)*c),l>=0?(a=(e.min.y-d.y)*l,n=(e.max.y-d.y)*l):(a=(e.max.y-d.y)*l,n=(e.min.y-d.y)*l),r>n||a>i||((a>r||isNaN(r))&&(r=a),(n<i||isNaN(i))&&(i=n),u>=0?(s=(e.min.z-d.z)*u,o=(e.max.z-d.z)*u):(s=(e.max.z-d.z)*u,o=(e.min.z-d.z)*u),r>o||s>i)||((s>r||r!==r)&&(r=s),(o<i||i!==i)&&(i=o),i<0)?null:this.at(r>=0?r:i,t)}intersectsBox(e){return this.intersectBox(e,oi)!==null}intersectTriangle(e,t,r,i,a){let n=this.origin,s=this.direction,o=s.x,c=s.y,l=s.z,u=e.x-n.x,d=e.y-n.y,h=e.z-n.z,v=t.x-n.x,y=t.y-n.y,_=t.z-n.z,m=r.x-n.x,p=r.y-n.y,M=r.z-n.z,S=Math.abs(o),w=Math.abs(c),T=Math.abs(l),x,f,g,b,L,C,A,P,I,O,G,B;if(S>=w&&S>=T?(g=o,C=u,I=v,B=m,o>=0?(x=c,f=l,b=d,L=h,A=y,P=_,O=p,G=M):(x=l,f=c,b=h,L=d,A=_,P=y,O=M,G=p)):w>=T?(g=c,C=d,I=y,B=p,c>=0?(x=l,f=o,b=h,L=u,A=_,P=v,O=M,G=m):(x=o,f=l,b=u,L=h,A=v,P=_,O=m,G=M)):(g=l,C=h,I=_,B=M,l>=0?(x=o,f=c,b=u,L=d,A=v,P=y,O=m,G=p):(x=c,f=o,b=d,L=u,A=y,P=v,O=p,G=m)),g===0)return null;let X=x/g,V=f/g,j=1/g,ce=b-X*C,pe=L-V*C,Z=A-X*I,te=P-V*I,Ce=O-X*B,Ie=G-V*B,ke=Ce*te-Ie*Z,fe=ce*Ie-pe*Ce,$e=Z*pe-te*ce;if(i){if(ke<0||fe<0||$e<0)return null}else if((ke<0||fe<0||$e<0)&&(ke>0||fe>0||$e>0))return null;let it=ke+fe+$e;if(it===0)return null;let Fe=j*(ke*C+fe*I+$e*B);return(it>0?Fe<0:Fe>0)?null:this.at(Fe/it,a)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Kt=class extends ja{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ze(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gi,this.combine=Uc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},wu=new lt,Bi=new Mu,Jn=new qa,bu=new D,Qn=new D,es=new D,ts=new D,Tu=new D,Eu=new D,Au=new D,rs=new re,is=new re,as=new re,gl=new wt,ns=new wt,Ru=new D,ss=new D,zt=class extends br{constructor(e=new ar,t=new Kt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let r=e[t[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let i=0,a=r.length;i<a;i++){let n=r[i].name||String(i);this.morphTargetInfluences.push(0),this.morphTargetDictionary[n]=i}}}}getVertexPosition(e,t){return this.getVertexAttribute("position",e,t)}getVertexAttribute(e,t,r){let i=this.geometry,a=i.attributes[e],n=i.morphAttributes[e],s=i.morphTargetsRelative;r.fromBufferAttribute(a,t);let o=this.morphTargetInfluences;if(n&&o){ns.setScalar(0);for(let c=0,l=n.length;c<l;c++){let u=o[c];u!==0&&(gl.fromBufferAttribute(n[c],t),s?ns.addScaledVector(gl,u):ns.addScaledVector(gl.sub(r),u))}r.add(ns)}return r}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let r=this.geometry,i=this.material,a=this.matrixWorld;i!==void 0&&(r.boundingSphere===null&&r.computeBoundingSphere(),Jn.copy(r.boundingSphere),Jn.applyMatrix4(a),Bi.copy(e.ray).recast(e.near),!(Jn.containsPoint(Bi.origin)===!1&&(Bi.intersectSphere(Jn,bu)===null||Bi.origin.distanceToSquared(bu)>(e.far-e.near)**2))&&(wu.copy(a).invert(),Bi.copy(e.ray).applyMatrix4(wu),!(r.boundingBox!==null&&Bi.intersectsBox(r.boundingBox)===!1)&&this._computeIntersections(e,t,Bi)))}_computeIntersections(e,t,r){let i,a=this.geometry,n=this.material,s=a.index,o=a.attributes.position,c=a.attributes.uv,l=a.attributes.uv1,u=a.attributes.normal,d=a.groups,h=a.drawRange;if(s!==null)if(Array.isArray(n))for(let v=0,y=d.length;v<y;v++){let _=d[v],m=n[_.materialIndex],p=Math.max(_.start,h.start),M=Math.min(s.count,Math.min(_.start+_.count,h.start+h.count));for(let S=p,w=M;S<w;S+=3){let T=s.getX(S),x=s.getX(S+1),f=s.getX(S+2);i=os(this,m,e,r,c,l,u,T,x,f),i&&(i.faceIndex=Math.floor(S/3),i.face.materialIndex=_.materialIndex,t.push(i))}}else{let v=Math.max(0,h.start),y=Math.min(s.count,h.start+h.count);for(let _=v,m=y;_<m;_+=3){let p=s.getX(_),M=s.getX(_+1),S=s.getX(_+2);i=os(this,n,e,r,c,l,u,p,M,S),i&&(i.faceIndex=Math.floor(_/3),t.push(i))}}else if(o!==void 0)if(Array.isArray(n))for(let v=0,y=d.length;v<y;v++){let _=d[v],m=n[_.materialIndex],p=Math.max(_.start,h.start),M=Math.min(o.count,Math.min(_.start+_.count,h.start+h.count));for(let S=p,w=M;S<w;S+=3){let T=S,x=S+1,f=S+2;i=os(this,m,e,r,c,l,u,T,x,f),i&&(i.faceIndex=Math.floor(S/3),i.face.materialIndex=_.materialIndex,t.push(i))}}else{let v=Math.max(0,h.start),y=Math.min(o.count,h.start+h.count);for(let _=v,m=y;_<m;_+=3){let p=_,M=_+1,S=_+2;i=os(this,n,e,r,c,l,u,p,M,S),i&&(i.faceIndex=Math.floor(_/3),t.push(i))}}}};function f0(e,t,r,i,a,n,s,o){let c;if(t.side===Qt?c=i.intersectTriangle(s,n,a,!0,o):c=i.intersectTriangle(a,n,s,t.side===Ci,o),c===null)return null;ss.copy(o),ss.applyMatrix4(e.matrixWorld);let l=r.ray.origin.distanceTo(ss);return l<r.near||l>r.far?null:{distance:l,point:ss.clone(),object:e}}function os(e,t,r,i,a,n,s,o,c,l){e.getVertexAttribute("position",o,Qn),e.getVertexAttribute("position",c,es),e.getVertexAttribute("position",l,ts);let u=f0(e,t,r,i,Qn,es,ts,Ru);if(u){let d=new D;yu.getBarycoord(Ru,Qn,es,ts,d),a&&(e.getVertexAttribute("uv",o,rs),e.getVertexAttribute("uv",c,is),e.getVertexAttribute("uv",l,as),u.uv=new re().addScaledVector(rs,d.x).addScaledVector(is,d.y).addScaledVector(as,d.z)),n&&(e.getVertexAttribute("uv1",o,rs),e.getVertexAttribute("uv1",c,is),e.getVertexAttribute("uv1",l,as),u.uv1=new re().addScaledVector(rs,d.x).addScaledVector(is,d.y).addScaledVector(as,d.z)),s&&(e.getVertexAttribute("normal",o,Tu),e.getVertexAttribute("normal",c,Eu),e.getVertexAttribute("normal",l,Au),u.normal=new D().addScaledVector(Tu,d.x).addScaledVector(Eu,d.y).addScaledVector(Au,d.z),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));let h={a:o,b:c,c:l,normal:new D,materialIndex:0};yu.getNormal(Qn,es,ts,h.normal),u.face=h,u.barycoord=d}return u}var Lu=class extends gr{constructor(e=null,t=1,r=1,i,a,n,s,o,c=Ct,l=Ct,u,d){super(null,n,s,o,c,l,i,a,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:r},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Cu=class extends Rr{constructor(e,t,r,i=1){super(e,t,r),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},ga=new lt,Pu=new lt,ls=[],Du=new Oi,p0=new lt,$a=new zt,Ya=new qa,Ka=class extends zt{constructor(e,t,r){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Cu(new Float32Array(r*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=r,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<r;i++)this.setMatrixAt(i,p0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Oi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let r=0;r<t;r++)this.getMatrixAt(r,ga),Du.copy(e.boundingBox).applyMatrix4(ga),this.boundingBox.union(Du)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new qa),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let r=0;r<t;r++)this.getMatrixAt(r,ga),Ya.copy(e.boundingSphere).applyMatrix4(ga),this.boundingSphere.union(Ya)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let r=t.morphTargetInfluences,i=this.morphTexture.source.data.data,a=r.length+1,n=e*a+1;for(let s=0;s<r.length;s++)r[s]=i[n+s]}raycast(e,t){let r=this.matrixWorld,i=this.count;if($a.geometry=this.geometry,$a.material=this.material,$a.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ya.copy(this.boundingSphere),Ya.applyMatrix4(r),e.ray.intersectsSphere(Ya)!==!1))for(let a=0;a<i;a++){this.getMatrixAt(a,ga),Pu.multiplyMatrices(r,ga),$a.matrixWorld=Pu,$a.raycast(e,ls);for(let n=0,s=ls.length;n<s;n++){let o=ls[n];o.instanceId=a,o.object=this,t.push(o)}ls.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Cu(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let r=t.morphTargetInfluences,i=r.length+1;this.morphTexture===null&&(this.morphTexture=new Lu(new Float32Array(i*this.count),i,this.count,lo,mr));let a=this.morphTexture.source.data.data,n=0;for(let c=0;c<r.length;c++)n+=r[c];let s=this.geometry.morphTargetsRelative?1:1-n,o=i*e;return a[o]=s,a.set(r,o+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},zi=new qa,m0=new re(.5,.5),cs=new D,Za=class{constructor(e=new yi,t=new yi,r=new yi,i=new yi,a=new yi,n=new yi){this.planes=[e,t,r,i,a,n]}set(e,t,r,i,a,n){let s=this.planes;return s[0].copy(e),s[1].copy(t),s[2].copy(r),s[3].copy(i),s[4].copy(a),s[5].copy(n),this}copy(e){let t=this.planes;for(let r=0;r<6;r++)t[r].copy(e.planes[r]);return this}setFromProjectionMatrix(e,t=Mr,r=!1){let i=this.planes,a=e.elements,n=a[0],s=a[1],o=a[2],c=a[3],l=a[4],u=a[5],d=a[6],h=a[7],v=a[8],y=a[9],_=a[10],m=a[11],p=a[12],M=a[13],S=a[14],w=a[15];if(i[0].setComponents(c-n,h-l,m-v,w-p).normalize(),i[1].setComponents(c+n,h+l,m+v,w+p).normalize(),i[2].setComponents(c+s,h+u,m+y,w+M).normalize(),i[3].setComponents(c-s,h-u,m-y,w-M).normalize(),r)i[4].setComponents(o,d,_,S).normalize(),i[5].setComponents(c-o,h-d,m-_,w-S).normalize();else if(i[4].setComponents(c-o,h-d,m-_,w-S).normalize(),t===Mr)i[5].setComponents(c+o,h+d,m+_,w+S).normalize();else if(t===ka)i[5].setComponents(o,d,_,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),zi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),zi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(zi)}intersectsSprite(e){zi.center.set(0,0,0);let t=m0.distanceTo(e.center);return zi.radius=.7071067811865476+t,zi.applyMatrix4(e.matrixWorld),this.intersectsSphere(zi)}intersectsSphere(e){let t=this.planes,r=e.center,i=-e.radius;for(let a=0;a<6;a++)if(t[a].distanceToPoint(r)<i)return!1;return!0}intersectsBox(e){let t=this.planes;for(let r=0;r<6;r++){let i=t[r];if(cs.x=i.normal.x>0?e.max.x:e.min.x,cs.y=i.normal.y>0?e.max.y:e.min.y,cs.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(cs)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let r=0;r<6;r++)if(t[r].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Nu=new lt,g0=class Cd{constructor(){this.coordinateSystem=Mr,this._frustums=[],this._count=0}setFromArrayCamera(t){let r=t.cameras,i=this._frustums;for(let a=0;a<r.length;a++){let n=r[a];Nu.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),i[a]===void 0&&(i[a]=new Za),i[a].setFromProjectionMatrix(Nu,n.coordinateSystem,n.reversedDepth)}return this._count=r.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let r=this._frustums;for(let i=0;i<this._count;i++)if(r[i].intersectsObject(t))return!0;return!1}intersectsSprite(t){let r=this._frustums;for(let i=0;i<this._count;i++)if(r[i].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let r=this._frustums;for(let i=0;i<this._count;i++)if(r[i].intersectsSphere(t))return!0;return!1}intersectsBox(t){let r=this._frustums;for(let i=0;i<this._count;i++)if(r[i].intersectsBox(t))return!0;return!1}containsPoint(t){let r=this._frustums;for(let i=0;i<this._count;i++)if(r[i].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let r=this._frustums,i=t._frustums;for(let a=0;a<t._count;a++)r[a]===void 0&&(r[a]=new Za),r[a].copy(i[a]);return this._count=t._count,this}clone(){return new Cd().copy(this)}},Iu=class extends gr{constructor(e=[],t=fi,r,i,a,n,s,o,c,l){super(e,t,r,i,a,n,s,o,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},li=class extends gr{constructor(e,t,r,i,a,n,s,o,c){super(e,t,r,i,a,n,s,o,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},va=class extends gr{constructor(e,t,r=Ir,i,a,n,s=Ct,o=Ct,c,l=Qr,u=1){if(l!==Qr&&l!==ei)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,i,a,n,s,o,l,r,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Yo(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Uu=class extends va{constructor(e,t=Ir,r=fi,i,a,n=Ct,s=Ct,o,c=Qr){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,r,i,a,n,s,o,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Ou=class extends gr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Q=class Pd extends ar{constructor(t=1,r=1,i=1,a=1,n=1,s=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:r,depth:i,widthSegments:a,heightSegments:n,depthSegments:s};let o=this;a=Math.floor(a),n=Math.floor(n),s=Math.floor(s);let c=[],l=[],u=[],d=[],h=0,v=0;y("z","y","x",-1,-1,i,r,t,s,n,0),y("z","y","x",1,-1,i,r,-t,s,n,1),y("x","z","y",1,1,t,i,r,a,s,2),y("x","z","y",1,-1,t,i,-r,a,s,3),y("x","y","z",1,-1,t,r,i,a,n,4),y("x","y","z",-1,-1,t,r,-i,a,n,5),this.setIndex(c),this.setAttribute("position",new St(l,3)),this.setAttribute("normal",new St(u,3)),this.setAttribute("uv",new St(d,2));function y(_,m,p,M,S,w,T,x,f,g,b){let L=w/f,C=T/g,A=w/2,P=T/2,I=x/2,O=f+1,G=g+1,B=0,X=0,V=new D;for(let j=0;j<G;j++){let ce=j*C-P;for(let pe=0;pe<O;pe++){let Z=pe*L-A;V[_]=Z*M,V[m]=ce*S,V[p]=I,l.push(V.x,V.y,V.z),V[_]=0,V[m]=0,V[p]=x>0?1:-1,u.push(V.x,V.y,V.z),d.push(pe/f),d.push(1-j/g),B+=1}}for(let j=0;j<g;j++)for(let ce=0;ce<f;ce++){let pe=h+ce+O*j,Z=h+ce+O*(j+1),te=h+(ce+1)+O*(j+1),Ce=h+(ce+1)+O*j;c.push(pe,Z,Ce),c.push(Z,te,Ce),X+=6}o.addGroup(v,X,b),v+=X,h+=B}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Pd(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Me=class Dd extends ar{constructor(t=1,r=1,i=1,a=32,n=1,s=!1,o=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:r,height:i,radialSegments:a,heightSegments:n,openEnded:s,thetaStart:o,thetaLength:c};let l=this;a=Math.floor(a),n=Math.floor(n);let u=[],d=[],h=[],v=[],y=0,_=[],m=i/2,p=0;M(),s===!1&&(t>0&&S(!0),r>0&&S(!1)),this.setIndex(u),this.setAttribute("position",new St(d,3)),this.setAttribute("normal",new St(h,3)),this.setAttribute("uv",new St(v,2));function M(){let w=new D,T=new D,x=0,f=(r-t)/i;for(let g=0;g<=n;g++){let b=[],L=g/n,C=L*(r-t)+t;for(let A=0;A<=a;A++){let P=A/a,I=P*c+o,O=Math.sin(I),G=Math.cos(I);T.x=C*O,T.y=-L*i+m,T.z=C*G,d.push(T.x,T.y,T.z),w.set(O,f,G).normalize(),h.push(w.x,w.y,w.z),v.push(P,1-L),b.push(y++)}_.push(b)}for(let g=0;g<a;g++)for(let b=0;b<n;b++){let L=_[b][g],C=_[b+1][g],A=_[b+1][g+1],P=_[b][g+1];(t>0||b!==0)&&(u.push(L,C,P),x+=3),(r>0||b!==n-1)&&(u.push(C,A,P),x+=3)}l.addGroup(p,x,0),p+=x}function S(w){let T=y,x=new re,f=new D,g=0,b=w===!0?t:r,L=w===!0?1:-1;for(let A=1;A<=a;A++)d.push(0,m*L,0),h.push(0,L,0),v.push(.5,.5),y++;let C=y;for(let A=0;A<=a;A++){let P=A/a*c+o,I=Math.cos(P),O=Math.sin(P);f.x=b*O,f.y=m*L,f.z=b*I,d.push(f.x,f.y,f.z),h.push(0,L,0),x.x=I*.5+.5,x.y=O*.5*L+.5,v.push(x.x,x.y),y++}for(let A=0;A<a;A++){let P=T+A,I=C+A;w===!0?u.push(I,I+1,P):u.push(I+1,I,P),g+=3}l.addGroup(p,g,w===!0?1:2),p+=g}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Dd(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Br=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ke("Curve: .getPoint() not implemented.")}getPointAt(e,t){let r=this.getUtoTmapping(e);return this.getPoint(r,t)}getPoints(e=5){let t=[];for(let r=0;r<=e;r++)t.push(this.getPoint(r/e));return t}getSpacedPoints(e=5){let t=[];for(let r=0;r<=e;r++)t.push(this.getPointAt(r/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],r,i=this.getPoint(0),a=0;t.push(0);for(let n=1;n<=e;n++)r=this.getPoint(n/e),a+=r.distanceTo(i),t.push(a),i=r;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let r=this.getLengths(),i=0,a=r.length,n;t?n=t:n=e*r[a-1];let s=0,o=a-1,c;for(;s<=o;)if(i=Math.floor(s+(o-s)/2),c=r[i]-n,c<0)s=i+1;else if(c>0)o=i-1;else{o=i;break}if(i=o,r[i]===n)return i/(a-1);let l=r[i],u=r[i+1]-l,d=(n-l)/u;return(i+d)/(a-1)}getTangent(e,t){let r=e-1e-4,i=e+1e-4;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),n=this.getPoint(i),s=t||(a.isVector2?new re:new D);return s.copy(n).sub(a).normalize(),s}getTangentAt(e,t){let r=this.getUtoTmapping(e);return this.getTangent(r,t)}computeFrenetFrames(e,t=!1){let r=new D,i=[],a=[],n=[],s=new D,o=new lt;for(let h=0;h<=e;h++){let v=h/e;i[h]=this.getTangentAt(v,new D)}a[0]=new D,n[0]=new D;let c=Number.MAX_VALUE,l=Math.abs(i[0].x),u=Math.abs(i[0].y),d=Math.abs(i[0].z);l<=c&&(c=l,r.set(1,0,0)),u<=c&&(c=u,r.set(0,1,0)),d<=c&&r.set(0,0,1),s.crossVectors(i[0],r).normalize(),a[0].crossVectors(i[0],s),n[0].crossVectors(i[0],a[0]);for(let h=1;h<=e;h++){if(a[h]=a[h-1].clone(),n[h]=n[h-1].clone(),s.crossVectors(i[h-1],i[h]),s.length()>Number.EPSILON){s.normalize();let v=Math.acos(tt(i[h-1].dot(i[h]),-1,1));a[h].applyMatrix4(o.makeRotationAxis(s,v))}n[h].crossVectors(i[h],a[h])}if(t===!0){let h=Math.acos(tt(a[0].dot(a[e]),-1,1));h/=e,i[0].dot(s.crossVectors(a[0],a[e]))>0&&(h=-h);for(let v=1;v<=e;v++)a[v].applyMatrix4(o.makeRotationAxis(i[v],h*v)),n[v].crossVectors(i[v],a[v])}return{tangents:i,normals:a,binormals:n}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},vl=class extends Br{constructor(e=0,t=0,r=1,i=1,a=0,n=Math.PI*2,s=!1,o=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=r,this.yRadius=i,this.aStartAngle=a,this.aEndAngle=n,this.aClockwise=s,this.aRotation=o}getPoint(e,t=new re){let r=t,i=Math.PI*2,a=this.aEndAngle-this.aStartAngle,n=Math.abs(a)<Number.EPSILON;for(;a<0;)a+=i;for(;a>i;)a-=i;a<Number.EPSILON&&(n?a=0:a=i),this.aClockwise===!0&&!n&&(a===i?a=-i:a=a-i);let s=this.aStartAngle+e*a,o=this.aX+this.xRadius*Math.cos(s),c=this.aY+this.yRadius*Math.sin(s);if(this.aRotation!==0){let l=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=o-this.aX,h=c-this.aY;o=d*l-h*u+this.aX,c=d*u+h*l+this.aY}return r.set(o,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},v0=class extends vl{constructor(e,t,r,i,a,n){super(e,t,r,r,i,a,n),this.isArcCurve=!0,this.type="ArcCurve"}};function _l(){let e=0,t=0,r=0,i=0;function a(n,s,o,c){e=n,t=o,r=-3*n+3*s-2*o-c,i=2*n-2*s+o+c}return{initCatmullRom:function(n,s,o,c,l){a(s,o,l*(o-n),l*(c-s))},initNonuniformCatmullRom:function(n,s,o,c,l,u,d){let h=(s-n)/l-(o-n)/(l+u)+(o-s)/u,v=(o-s)/u-(c-s)/(u+d)+(c-o)/d;h*=u,v*=u,a(s,o,h,v)},calc:function(n){let s=n*n,o=s*n;return e+t*n+r*s+i*o}}}var Fu=new D,ku=new D,yl=new _l,xl=new _l,Sl=new _l,us=class extends Br{constructor(e=[],t=!1,r="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=r,this.tension=i}getPoint(e,t=new D){let r=t,i=this.points,a=i.length,n=(a-(this.closed?0:1))*e,s=Math.floor(n),o=n-s;this.closed?s+=s>0?0:(Math.floor(Math.abs(s)/a)+1)*a:o===0&&s===a-1&&(s=a-2,o=1);let c,l;this.closed||s>0?c=i[(s-1)%a]:(ku.subVectors(i[0],i[1]).add(i[0]),c=ku);let u=i[s%a],d=i[(s+1)%a];if(this.closed||s+2<a?l=i[(s+2)%a]:(Fu.subVectors(i[a-1],i[a-2]).add(i[a-1]),l=Fu),this.curveType==="centripetal"||this.curveType==="chordal"){let h=this.curveType==="chordal"?.5:.25,v=Math.pow(c.distanceToSquared(u),h),y=Math.pow(u.distanceToSquared(d),h),_=Math.pow(d.distanceToSquared(l),h);y<1e-4&&(y=1),v<1e-4&&(v=y),_<1e-4&&(_=y),yl.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,v,y,_),xl.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,v,y,_),Sl.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,v,y,_)}else this.curveType==="catmullrom"&&(yl.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),xl.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),Sl.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return r.set(yl.calc(o),xl.calc(o),Sl.calc(o)),r}copy(e){super.copy(e),this.points=[];for(let t=0,r=e.points.length;t<r;t++){let i=e.points[t];this.points.push(i.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,r=this.points.length;t<r;t++){let i=this.points[t];e.points.push(i.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,r=e.points.length;t<r;t++){let i=e.points[t];this.points.push(new D().fromArray(i))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Bu(e,t,r,i,a){let n=(i-t)*.5,s=(a-r)*.5,o=e*e,c=e*o;return(2*r-2*i+n+s)*c+(-3*r+3*i-2*n-s)*o+n*e+r}function _0(e,t){let r=1-e;return r*r*t}function y0(e,t){return 2*(1-e)*e*t}function x0(e,t){return e*e*t}function Ja(e,t,r,i){return _0(e,t)+y0(e,r)+x0(e,i)}function S0(e,t){let r=1-e;return r*r*r*t}function M0(e,t){let r=1-e;return 3*r*r*e*t}function w0(e,t){return 3*(1-e)*e*e*t}function b0(e,t){return e*e*e*t}function Qa(e,t,r,i,a){return S0(e,t)+M0(e,r)+w0(e,i)+b0(e,a)}var zu=class extends Br{constructor(e=new re,t=new re,r=new re,i=new re){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=r,this.v3=i}getPoint(e,t=new re){let r=t,i=this.v0,a=this.v1,n=this.v2,s=this.v3;return r.set(Qa(e,i.x,a.x,n.x,s.x),Qa(e,i.y,a.y,n.y,s.y)),r}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},T0=class extends Br{constructor(e=new D,t=new D,r=new D,i=new D){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=r,this.v3=i}getPoint(e,t=new D){let r=t,i=this.v0,a=this.v1,n=this.v2,s=this.v3;return r.set(Qa(e,i.x,a.x,n.x,s.x),Qa(e,i.y,a.y,n.y,s.y),Qa(e,i.z,a.z,n.z,s.z)),r}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Gu=class extends Br{constructor(e=new re,t=new re){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new re){let r=t;return e===1?r.copy(this.v2):(r.copy(this.v2).sub(this.v1),r.multiplyScalar(e).add(this.v1)),r}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new re){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},E0=class extends Br{constructor(e=new D,t=new D){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new D){let r=t;return e===1?r.copy(this.v2):(r.copy(this.v2).sub(this.v1),r.multiplyScalar(e).add(this.v1)),r}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new D){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Hu=class extends Br{constructor(e=new re,t=new re,r=new re){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=r}getPoint(e,t=new re){let r=t,i=this.v0,a=this.v1,n=this.v2;return r.set(Ja(e,i.x,a.x,n.x),Ja(e,i.y,a.y,n.y)),r}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Vu=class extends Br{constructor(e=new D,t=new D,r=new D){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=r}getPoint(e,t=new D){let r=t,i=this.v0,a=this.v1,n=this.v2;return r.set(Ja(e,i.x,a.x,n.x),Ja(e,i.y,a.y,n.y),Ja(e,i.z,a.z,n.z)),r}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Wu=class extends Br{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new re){let r=t,i=this.points,a=(i.length-1)*e,n=Math.floor(a),s=a-n,o=i[n===0?n:n-1],c=i[n],l=i[n>i.length-2?i.length-1:n+1],u=i[n>i.length-3?i.length-1:n+2];return r.set(Bu(s,o.x,c.x,l.x,u.x),Bu(s,o.y,c.y,l.y,u.y)),r}copy(e){super.copy(e),this.points=[];for(let t=0,r=e.points.length;t<r;t++){let i=e.points[t];this.points.push(i.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,r=this.points.length;t<r;t++){let i=this.points[t];e.points.push(i.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,r=e.points.length;t<r;t++){let i=e.points[t];this.points.push(new re().fromArray(i))}return this}},hs=Object.freeze({__proto__:null,ArcCurve:v0,CatmullRomCurve3:us,CubicBezierCurve:zu,CubicBezierCurve3:T0,EllipseCurve:vl,LineCurve:Gu,LineCurve3:E0,QuadraticBezierCurve:Hu,QuadraticBezierCurve3:Vu,SplineCurve:Wu}),A0=class extends Br{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let r=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new hs[r](t,e))}return this}getPoint(e,t){let r=e*this.getLength(),i=this.getCurveLengths(),a=0;for(;a<i.length;){if(i[a]>=r){let n=i[a]-r,s=this.curves[a],o=s.getLength(),c=o===0?0:1-n/o;return s.getPointAt(c,t)}a++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let r=0,i=this.curves.length;r<i;r++)t+=this.curves[r].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let r=0;r<=e;r++)t.push(this.getPoint(r/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],r;for(let i=0,a=this.curves;i<a.length;i++){let n=a[i],s=n.isEllipseCurve?e*2:n.isLineCurve||n.isLineCurve3?1:n.isSplineCurve?e*n.points.length:e,o=n.getPoints(s);for(let c=0;c<o.length;c++){let l=o[c];r&&r.equals(l)||(t.push(l),r=l)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,r=e.curves.length;t<r;t++){let i=e.curves[t];this.curves.push(i.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,r=this.curves.length;t<r;t++){let i=this.curves[t];e.curves.push(i.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,r=e.curves.length;t<r;t++){let i=e.curves[t];this.curves.push(new hs[i.type]().fromJSON(i))}return this.cacheLengths=null,this}},qu=class extends A0{constructor(e){super(),this.type="Path",this.currentPoint=new re,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,r=e.length;t<r;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let r=new Gu(this.currentPoint.clone(),new re(e,t));return this.curves.push(r),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,r,i){let a=new Hu(this.currentPoint.clone(),new re(e,t),new re(r,i));return this.curves.push(a),this.currentPoint.set(r,i),this}bezierCurveTo(e,t,r,i,a,n){let s=new zu(this.currentPoint.clone(),new re(e,t),new re(r,i),new re(a,n));return this.curves.push(s),this.currentPoint.set(a,n),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),r=new Wu(t);return this.curves.push(r),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,r,i,a,n){let s=this.currentPoint.x,o=this.currentPoint.y;return this.absarc(e+s,t+o,r,i,a,n),this}absarc(e,t,r,i,a,n){return this.absellipse(e,t,r,r,i,a,n),this}ellipse(e,t,r,i,a,n,s,o){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,r,i,a,n,s,o),this}absellipse(e,t,r,i,a,n,s,o){let c=new vl(e,t,r,i,a,n,s,o);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Gi=class extends qu{constructor(e){super(e),this.uuid=Ii(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let r=0,i=this.holes.length;r<i;r++)t[r]=this.holes[r].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,r=e.holes.length;t<r;t++){let i=e.holes[t];this.holes.push(i.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,r=this.holes.length;t<r;t++){let i=this.holes[t];e.holes.push(i.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,r=e.holes.length;t<r;t++){let i=e.holes[t];this.holes.push(new qu().fromJSON(i))}return this}};function R0(e,t,r=2){let i=t&&t.length,a=i?t[0]*r:e.length,n=Xu(e,0,a,r,!0),s=[];if(!n||n.next===n.prev)return s;let o,c,l;if(i&&(n=N0(e,t,n,r)),e.length>80*r){o=e[0],c=e[1];let u=o,d=c;for(let h=r;h<a;h+=r){let v=e[h],y=e[h+1];v<o&&(o=v),y<c&&(c=y),v>u&&(u=v),y>d&&(d=y)}l=Math.max(u-o,d-c),l=l!==0?32767/l:0}return en(n,s,r,o,c,l,0),s}function Xu(e,t,r,i,a){let n;if(a===W0(e,t,r,i)>0)for(let s=t;s<r;s+=i)n=Ku(s/i|0,e[s],e[s+1],n);else for(let s=r-i;s>=t;s-=i)n=Ku(s/i|0,e[s],e[s+1],n);return n&&_a(n,n.next)&&(an(n),n=n.next),n}function Hi(e,t){if(!e)return e;t||(t=e);let r=e,i;do if(i=!1,!r.steiner&&(_a(r,r.next)||bt(r.prev,r,r.next)===0)){if(an(r),r=t=r.prev,r===r.next)break;i=!0}else r=r.next;while(i||r!==t);return t}function en(e,t,r,i,a,n,s){if(!e)return;!s&&n&&k0(e,i,a,n);let o=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(n?C0(e,i,a,n):L0(e)){t.push(c.i,e.i,l.i),an(e),e=l.next,o=l.next;continue}if(e=l,e===o){s?s===1?(e=P0(Hi(e),t),en(e,t,r,i,a,n,2)):s===2&&D0(e,t,r,i,a,n):en(Hi(e),t,r,i,a,n,1);break}}}function L0(e){let t=e.prev,r=e,i=e.next;if(bt(t,r,i)>=0)return!1;let a=t.x,n=r.x,s=i.x,o=t.y,c=r.y,l=i.y,u=Math.min(a,n,s),d=Math.min(o,c,l),h=Math.max(a,n,s),v=Math.max(o,c,l),y=i.next;for(;y!==t;){if(y.x>=u&&y.x<=h&&y.y>=d&&y.y<=v&&tn(a,o,n,c,s,l,y.x,y.y)&&bt(y.prev,y,y.next)>=0)return!1;y=y.next}return!0}function C0(e,t,r,i){let a=e.prev,n=e,s=e.next;if(bt(a,n,s)>=0)return!1;let o=a.x,c=n.x,l=s.x,u=a.y,d=n.y,h=s.y,v=Math.min(o,c,l),y=Math.min(u,d,h),_=Math.max(o,c,l),m=Math.max(u,d,h),p=Ml(v,y,t,r,i),M=Ml(_,m,t,r,i),S=e.prevZ,w=e.nextZ;for(;S&&S.z>=p&&w&&w.z<=M;){if(S.x>=v&&S.x<=_&&S.y>=y&&S.y<=m&&S!==a&&S!==s&&tn(o,u,c,d,l,h,S.x,S.y)&&bt(S.prev,S,S.next)>=0||(S=S.prevZ,w.x>=v&&w.x<=_&&w.y>=y&&w.y<=m&&w!==a&&w!==s&&tn(o,u,c,d,l,h,w.x,w.y)&&bt(w.prev,w,w.next)>=0))return!1;w=w.nextZ}for(;S&&S.z>=p;){if(S.x>=v&&S.x<=_&&S.y>=y&&S.y<=m&&S!==a&&S!==s&&tn(o,u,c,d,l,h,S.x,S.y)&&bt(S.prev,S,S.next)>=0)return!1;S=S.prevZ}for(;w&&w.z<=M;){if(w.x>=v&&w.x<=_&&w.y>=y&&w.y<=m&&w!==a&&w!==s&&tn(o,u,c,d,l,h,w.x,w.y)&&bt(w.prev,w,w.next)>=0)return!1;w=w.nextZ}return!0}function P0(e,t){let r=e;do{let i=r.prev,a=r.next.next;!_a(i,a)&&$u(i,r,r.next,a)&&rn(i,a)&&rn(a,i)&&(t.push(i.i,r.i,a.i),an(r),an(r.next),r=e=a),r=r.next}while(r!==e);return Hi(r)}function D0(e,t,r,i,a,n){let s=e;do{let o=s.next.next;for(;o!==s.prev;){if(s.i!==o.i&&G0(s,o)){let c=Yu(s,o);s=Hi(s,s.next),c=Hi(c,c.next),en(s,t,r,i,a,n,0),en(c,t,r,i,a,n,0);return}o=o.next}s=s.next}while(s!==e)}function N0(e,t,r,i){let a=[];for(let n=0,s=t.length;n<s;n++){let o=t[n]*i,c=n<s-1?t[n+1]*i:e.length,l=Xu(e,o,c,i,!1);l===l.next&&(l.steiner=!0),a.push(z0(l))}a.sort(I0);for(let n=0;n<a.length;n++)r=U0(a[n],r);return r}function I0(e,t){let r=e.x-t.x;if(r===0&&(r=e.y-t.y,r===0)){let i=(e.next.y-e.y)/(e.next.x-e.x),a=(t.next.y-t.y)/(t.next.x-t.x);r=i-a}return r}function U0(e,t){let r=O0(e,t);if(!r)return t;let i=Yu(r,e);return Hi(i,i.next),Hi(r,r.next)}function O0(e,t){let r=t,i=e.x,a=e.y,n=-1/0,s;if(_a(e,r))return r;do{if(_a(e,r.next))return r.next;if(a<=r.y&&a>=r.next.y&&r.next.y!==r.y){let d=r.x+(a-r.y)*(r.next.x-r.x)/(r.next.y-r.y);if(d<=i&&d>n&&(n=d,s=r.x<r.next.x?r:r.next,d===i))return s}r=r.next}while(r!==t);if(!s)return null;let o=s,c=s.x,l=s.y,u=1/0;r=s;do{if(i>=r.x&&r.x>=c&&i!==r.x&&ju(a<l?i:n,a,c,l,a<l?n:i,a,r.x,r.y)){let d=Math.abs(a-r.y)/(i-r.x);rn(r,e)&&(d<u||d===u&&(r.x>s.x||r.x===s.x&&F0(s,r)))&&(s=r,u=d)}r=r.next}while(r!==o);return s}function F0(e,t){return bt(e.prev,e,t.prev)<0&&bt(t.next,e,e.next)<0}function k0(e,t,r,i){let a=e;do a.z===0&&(a.z=Ml(a.x,a.y,t,r,i)),a.prevZ=a.prev,a.nextZ=a.next,a=a.next;while(a!==e);a.prevZ.nextZ=null,a.prevZ=null,B0(a)}function B0(e){let t,r=1;do{let i=e,a;e=null;let n=null;for(t=0;i;){t++;let s=i,o=0;for(let l=0;l<r&&(o++,s=s.nextZ,!!s);l++);let c=r;for(;o>0||c>0&&s;)o!==0&&(c===0||!s||i.z<=s.z)?(a=i,i=i.nextZ,o--):(a=s,s=s.nextZ,c--),n?n.nextZ=a:e=a,a.prevZ=n,n=a;i=s}n.nextZ=null,r*=2}while(t>1);return e}function Ml(e,t,r,i,a){return e=(e-r)*a|0,t=(t-i)*a|0,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,e|t<<1}function z0(e){let t=e,r=e;do(t.x<r.x||t.x===r.x&&t.y<r.y)&&(r=t),t=t.next;while(t!==e);return r}function ju(e,t,r,i,a,n,s,o){return(a-s)*(t-o)>=(e-s)*(n-o)&&(e-s)*(i-o)>=(r-s)*(t-o)&&(r-s)*(n-o)>=(a-s)*(i-o)}function tn(e,t,r,i,a,n,s,o){return!(e===s&&t===o)&&ju(e,t,r,i,a,n,s,o)}function G0(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!H0(e,t)&&(rn(e,t)&&rn(t,e)&&V0(e,t)&&(bt(e.prev,e,t.prev)||bt(e,t.prev,t))||_a(e,t)&&bt(e.prev,e,e.next)>0&&bt(t.prev,t,t.next)>0)}function bt(e,t,r){return(t.y-e.y)*(r.x-t.x)-(t.x-e.x)*(r.y-t.y)}function _a(e,t){return e.x===t.x&&e.y===t.y}function $u(e,t,r,i){let a=fs(bt(e,t,r)),n=fs(bt(e,t,i)),s=fs(bt(r,i,e)),o=fs(bt(r,i,t));return!!(a!==n&&s!==o||a===0&&ds(e,r,t)||n===0&&ds(e,i,t)||s===0&&ds(r,e,i)||o===0&&ds(r,t,i))}function ds(e,t,r){return t.x<=Math.max(e.x,r.x)&&t.x>=Math.min(e.x,r.x)&&t.y<=Math.max(e.y,r.y)&&t.y>=Math.min(e.y,r.y)}function fs(e){return e>0?1:e<0?-1:0}function H0(e,t){let r=e;do{if(r.i!==e.i&&r.next.i!==e.i&&r.i!==t.i&&r.next.i!==t.i&&$u(r,r.next,e,t))return!0;r=r.next}while(r!==e);return!1}function rn(e,t){return bt(e.prev,e,e.next)<0?bt(e,t,e.next)>=0&&bt(e,e.prev,t)>=0:bt(e,t,e.prev)<0||bt(e,e.next,t)<0}function V0(e,t){let r=e,i=!1,a=(e.x+t.x)/2,n=(e.y+t.y)/2;do r.y>n!=r.next.y>n&&r.next.y!==r.y&&a<(r.next.x-r.x)*(n-r.y)/(r.next.y-r.y)+r.x&&(i=!i),r=r.next;while(r!==e);return i}function Yu(e,t){let r=wl(e.i,e.x,e.y),i=wl(t.i,t.x,t.y),a=e.next,n=t.prev;return e.next=t,t.prev=e,r.next=a,a.prev=r,i.next=r,r.prev=i,n.next=i,i.prev=n,i}function Ku(e,t,r,i){let a=wl(e,t,r);return i?(a.next=i.next,a.prev=i,i.next.prev=a,i.next=a):(a.prev=a,a.next=a),a}function an(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function wl(e,t,r){return{i:e,x:t,y:r,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function W0(e,t,r,i){let a=0;for(let n=t,s=r-i;n<r;n+=i)a+=(e[s]-e[n])*(e[n+1]+e[s+1]),s=n;return a}var q0=class{static triangulate(e,t,r=2){return R0(e,t,r)}},ps=class Nd{static area(t){let r=t.length,i=0;for(let a=r-1,n=0;n<r;a=n++)i+=t[a].x*t[n].y-t[n].x*t[a].y;return i*.5}static isClockWise(t){return Nd.area(t)<0}static triangulateShape(t,r){let i=[],a=[],n=[];Zu(t),Ju(i,t);let s=t.length;r.forEach(Zu);for(let c=0;c<r.length;c++)a.push(s),s+=r[c].length,Ju(i,r[c]);let o=q0.triangulate(i,a);for(let c=0;c<o.length;c+=3)n.push(o.slice(c,c+3));return n}};function Zu(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function Ju(e,t){for(let r=0;r<t.length;r++)e.push(t[r].x),e.push(t[r].y)}var nn=class Id extends ar{constructor(t=new Gi([new re(.5,.5),new re(-.5,.5),new re(-.5,-.5),new re(.5,-.5)]),r={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:r},t=Array.isArray(t)?t:[t];let i=this,a=[],n=[];for(let o=0,c=t.length;o<c;o++){let l=t[o];s(l)}this.setAttribute("position",new St(a,3)),this.setAttribute("uv",new St(n,2)),this.computeVertexNormals();function s(o){let c=[],l=r.curveSegments!==void 0?r.curveSegments:12,u=r.steps!==void 0?r.steps:1,d=r.depth!==void 0?r.depth:1,h=r.bevelEnabled!==void 0?r.bevelEnabled:!0,v=r.bevelThickness!==void 0?r.bevelThickness:.2,y=r.bevelSize!==void 0?r.bevelSize:v-.1,_=r.bevelOffset!==void 0?r.bevelOffset:0,m=r.bevelSegments!==void 0?r.bevelSegments:3,p=r.extrudePath,M=r.UVGenerator!==void 0?r.UVGenerator:X0,S,w=!1,T,x,f,g;if(p){S=p.getSpacedPoints(u),w=!0,h=!1;let ue=p.isCatmullRomCurve3?p.closed:!1;T=p.computeFrenetFrames(u,ue),x=new D,f=new D,g=new D}h||(m=0,v=0,y=0,_=0);let b=o.extractPoints(l),L=b.shape,C=b.holes;!ps.isClockWise(L)&&(L=L.reverse());for(let ue=0,me=C.length;ue<me;ue++){let he=C[ue];ps.isClockWise(he)&&(C[ue]=he.reverse())}function A(ue){let me=10000000000000001e-36,he=ue[0];for(let Ee=1;Ee<=ue.length;Ee++){let Pe=Ee%ue.length,xe=ue[Pe],Ue=xe.x-he.x,Y=xe.y-he.y,ie=Ue*Ue+Y*Y,Ae=Math.max(Math.abs(xe.x),Math.abs(xe.y),Math.abs(he.x),Math.abs(he.y)),k=me*Ae*Ae;if(ie<=k){ue.splice(Pe,1),Ee--;continue}he=xe}}A(L),C.forEach(A);let P=C.length,I=L;for(let ue=0;ue<P;ue++){let me=C[ue];L=L.concat(me)}function O(ue,me,he){return me||dt("ExtrudeGeometry: vec does not exist"),ue.clone().addScaledVector(me,he)}let G=L.length;function B(ue,me,he){let Ee,Pe,xe,Ue=ue.x-me.x,Y=ue.y-me.y,ie=he.x-ue.x,Ae=he.y-ue.y,k=Ue*Ue+Y*Y,pt=Ue*Ae-Y*ie;if(Math.abs(pt)>Number.EPSILON){let Ve=Math.sqrt(k),et=Math.sqrt(ie*ie+Ae*Ae),de=me.x-Y/Ve,nt=me.y+Ue/Ve,We=he.x-Ae/et,je=he.y+ie/et,At=((We-de)*Ae-(je-nt)*ie)/(Ue*Ae-Y*ie);Ee=de+Ue*At-ue.x,Pe=nt+Y*At-ue.y;let N=Ee*Ee+Pe*Pe;if(N<=2)return new re(Ee,Pe);xe=Math.sqrt(N/2)}else{let Ve=!1;Ue>Number.EPSILON?ie>Number.EPSILON&&(Ve=!0):Ue<-Number.EPSILON?ie<-Number.EPSILON&&(Ve=!0):Math.sign(Y)===Math.sign(Ae)&&(Ve=!0),Ve?(Ee=-Y,Pe=Ue,xe=Math.sqrt(k)):(Ee=Ue,Pe=Y,xe=Math.sqrt(k/2))}return new re(Ee/xe,Pe/xe)}let X=[];for(let ue=0,me=I.length,he=me-1,Ee=ue+1;ue<me;ue++,he++,Ee++)he===me&&(he=0),Ee===me&&(Ee=0),X[ue]=B(I[ue],I[he],I[Ee]);let V=[],j,ce=X.concat();for(let ue=0,me=P;ue<me;ue++){let he=C[ue];j=[];for(let Ee=0,Pe=he.length,xe=Pe-1,Ue=Ee+1;Ee<Pe;Ee++,xe++,Ue++)xe===Pe&&(xe=0),Ue===Pe&&(Ue=0),j[Ee]=B(he[Ee],he[xe],he[Ue]);V.push(j),ce=ce.concat(j)}let pe;if(m===0)pe=ps.triangulateShape(I,C);else{let ue=[],me=[];for(let he=0;he<m;he++){let Ee=he/m,Pe=v*Math.cos(Ee*Math.PI/2),xe=y*Math.sin(Ee*Math.PI/2)+_;for(let Ue=0,Y=I.length;Ue<Y;Ue++){let ie=O(I[Ue],X[Ue],xe);fe(ie.x,ie.y,-Pe),Ee===0&&ue.push(ie)}for(let Ue=0,Y=P;Ue<Y;Ue++){let ie=C[Ue];j=V[Ue];let Ae=[];for(let k=0,pt=ie.length;k<pt;k++){let Ve=O(ie[k],j[k],xe);fe(Ve.x,Ve.y,-Pe),Ee===0&&Ae.push(Ve)}Ee===0&&me.push(Ae)}}pe=ps.triangulateShape(ue,me)}let Z=pe.length,te=y+_;for(let ue=0;ue<G;ue++){let me=h?O(L[ue],ce[ue],te):L[ue];w?(f.copy(T.normals[0]).multiplyScalar(me.x),x.copy(T.binormals[0]).multiplyScalar(me.y),g.copy(S[0]).add(f).add(x),fe(g.x,g.y,g.z)):fe(me.x,me.y,0)}for(let ue=1;ue<=u;ue++)for(let me=0;me<G;me++){let he=h?O(L[me],ce[me],te):L[me];w?(f.copy(T.normals[ue]).multiplyScalar(he.x),x.copy(T.binormals[ue]).multiplyScalar(he.y),g.copy(S[ue]).add(f).add(x),fe(g.x,g.y,g.z)):fe(he.x,he.y,d/u*ue)}for(let ue=m-1;ue>=0;ue--){let me=ue/m,he=v*Math.cos(me*Math.PI/2),Ee=y*Math.sin(me*Math.PI/2)+_;for(let Pe=0,xe=I.length;Pe<xe;Pe++){let Ue=O(I[Pe],X[Pe],Ee);fe(Ue.x,Ue.y,d+he)}for(let Pe=0,xe=C.length;Pe<xe;Pe++){let Ue=C[Pe];j=V[Pe];for(let Y=0,ie=Ue.length;Y<ie;Y++){let Ae=O(Ue[Y],j[Y],Ee);w?fe(Ae.x,Ae.y+S[u-1].y,S[u-1].x+he):fe(Ae.x,Ae.y,d+he)}}}Ce(),Ie();function Ce(){let ue=a.length/3;if(h){let me=0,he=G*me;for(let Ee=0;Ee<Z;Ee++){let Pe=pe[Ee];$e(Pe[2]+he,Pe[1]+he,Pe[0]+he)}me=u+m*2,he=G*me;for(let Ee=0;Ee<Z;Ee++){let Pe=pe[Ee];$e(Pe[0]+he,Pe[1]+he,Pe[2]+he)}}else{for(let me=0;me<Z;me++){let he=pe[me];$e(he[2],he[1],he[0])}for(let me=0;me<Z;me++){let he=pe[me];$e(he[0]+G*u,he[1]+G*u,he[2]+G*u)}}i.addGroup(ue,a.length/3-ue,0)}function Ie(){let ue=a.length/3,me=0;ke(I,me),me+=I.length;for(let he=0,Ee=C.length;he<Ee;he++){let Pe=C[he];ke(Pe,me),me+=Pe.length}i.addGroup(ue,a.length/3-ue,1)}function ke(ue,me){let he=ue.length;for(;--he>=0;){let Ee=he,Pe=he-1;Pe<0&&(Pe=ue.length-1);for(let xe=0,Ue=u+m*2;xe<Ue;xe++){let Y=G*xe,ie=G*(xe+1),Ae=me+Ee+Y,k=me+Pe+Y,pt=me+Pe+ie,Ve=me+Ee+ie;it(Ae,k,pt,Ve)}}}function fe(ue,me,he){c.push(ue),c.push(me),c.push(he)}function $e(ue,me,he){Fe(ue),Fe(me),Fe(he);let Ee=a.length/3,Pe=M.generateTopUV(i,a,Ee-3,Ee-2,Ee-1);ze(Pe[0]),ze(Pe[1]),ze(Pe[2])}function it(ue,me,he,Ee){Fe(ue),Fe(me),Fe(Ee),Fe(me),Fe(he),Fe(Ee);let Pe=a.length/3,xe=M.generateSideWallUV(i,a,Pe-6,Pe-3,Pe-2,Pe-1);ze(xe[0]),ze(xe[1]),ze(xe[3]),ze(xe[1]),ze(xe[2]),ze(xe[3])}function Fe(ue){a.push(c[ue*3+0]),a.push(c[ue*3+1]),a.push(c[ue*3+2])}function ze(ue){n.push(ue.x),n.push(ue.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),r=this.parameters.shapes,i=this.parameters.options;return j0(r,i,t)}static fromJSON(t,r){let i=[];for(let n=0,s=t.shapes.length;n<s;n++){let o=r[t.shapes[n]];i.push(o)}let a=t.options.extrudePath;return a!==void 0&&(t.options.extrudePath=new hs[a.type]().fromJSON(a)),new Id(i,t.options)}},X0={generateTopUV:function(e,t,r,i,a){let n=t[r*3],s=t[r*3+1],o=t[i*3],c=t[i*3+1],l=t[a*3],u=t[a*3+1];return[new re(n,s),new re(o,c),new re(l,u)]},generateSideWallUV:function(e,t,r,i,a,n){let s=t[r*3],o=t[r*3+1],c=t[r*3+2],l=t[i*3],u=t[i*3+1],d=t[i*3+2],h=t[a*3],v=t[a*3+1],y=t[a*3+2],_=t[n*3],m=t[n*3+1],p=t[n*3+2];return Math.abs(o-u)<Math.abs(s-l)?[new re(s,1-c),new re(l,1-d),new re(h,1-y),new re(_,1-p)]:[new re(o,1-c),new re(u,1-d),new re(v,1-y),new re(m,1-p)]}};function j0(e,t,r){if(r.shapes=[],Array.isArray(e))for(let i=0,a=e.length;i<a;i++){let n=e[i];r.shapes.push(n.uuid)}else r.shapes.push(e.uuid);return r.options=Object.assign({},t),t.extrudePath!==void 0&&(r.options.extrudePath=t.extrudePath.toJSON()),r}var sn=class Ud extends ar{constructor(t=[new re(0,-.5),new re(.5,0),new re(0,.5)],r=12,i=0,a=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:r,phiStart:i,phiLength:a},r=Math.floor(r),a=tt(a,0,Math.PI*2);let n=[],s=[],o=[],c=[],l=[],u=1/r,d=new D,h=new re,v=new D,y=new D,_=new D,m=0,p=0;for(let M=0;M<=t.length-1;M++)switch(M){case 0:m=t[M+1].x-t[M].x,p=t[M+1].y-t[M].y,v.x=p*1,v.y=-m,v.z=p*0,_.copy(v),v.normalize(),c.push(v.x,v.y,v.z);break;case t.length-1:_.normalize(),c.push(_.x,_.y,_.z);break;default:m=t[M+1].x-t[M].x,p=t[M+1].y-t[M].y,v.x=p*1,v.y=-m,v.z=p*0,y.copy(v),v.x+=_.x,v.y+=_.y,v.z+=_.z,v.normalize(),c.push(v.x,v.y,v.z),_.copy(y)}for(let M=0;M<=r;M++){let S=i+M*u*a,w=Math.sin(S),T=Math.cos(S);for(let x=0;x<=t.length-1;x++){d.x=t[x].x*w,d.y=t[x].y,d.z=t[x].x*T,s.push(d.x,d.y,d.z),h.x=M/r,h.y=x/(t.length-1),o.push(h.x,h.y);let f=c[3*x+0]*w,g=c[3*x+1],b=c[3*x+0]*T;l.push(f,g,b)}}for(let M=0;M<r;M++)for(let S=0;S<t.length-1;S++){let w=S+M*t.length,T=w,x=w+t.length,f=w+t.length+1,g=w+1;n.push(T,x,g),n.push(f,g,x)}this.setIndex(n),this.setAttribute("position",new St(s,3)),this.setAttribute("uv",new St(o,2)),this.setAttribute("normal",new St(l,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ud(t.points,t.segments,t.phiStart,t.phiLength)}},ct=class Od extends ar{constructor(t=1,r=1,i=1,a=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:r,widthSegments:i,heightSegments:a};let n=t/2,s=r/2,o=Math.floor(i),c=Math.floor(a),l=o+1,u=c+1,d=t/o,h=r/c,v=[],y=[],_=[],m=[];for(let p=0;p<u;p++){let M=p*h-s;for(let S=0;S<l;S++){let w=S*d-n;y.push(w,-M,0),_.push(0,0,1),m.push(S/o),m.push(1-p/c)}}for(let p=0;p<c;p++)for(let M=0;M<o;M++){let S=M+l*p,w=M+l*(p+1),T=M+1+l*(p+1),x=M+1+l*p;v.push(S,w,x),v.push(w,T,x)}this.setIndex(v),this.setAttribute("position",new St(y,3)),this.setAttribute("normal",new St(_,3)),this.setAttribute("uv",new St(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Od(t.width,t.height,t.widthSegments,t.heightSegments)}},zr=class Fd extends ar{constructor(t=1,r=32,i=16,a=0,n=Math.PI*2,s=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:r,heightSegments:i,phiStart:a,phiLength:n,thetaStart:s,thetaLength:o},r=Math.max(3,Math.floor(r)),i=Math.max(2,Math.floor(i));let c=Math.min(s+o,Math.PI),l=0,u=[],d=new D,h=new D,v=[],y=[],_=[],m=[];for(let p=0;p<=i;p++){let M=[],S=p/i,w=s+S*o,T=t*Math.cos(w),x=Math.sqrt(t*t-T*T),f=0;p===0&&s===0?f=.5/r:p===i&&c===Math.PI&&(f=-.5/r);for(let g=0;g<=r;g++){let b=g/r,L=a+b*n;d.x=-x*Math.cos(L),d.y=T,d.z=x*Math.sin(L),y.push(d.x,d.y,d.z),h.copy(d).normalize(),_.push(h.x,h.y,h.z),m.push(b+f,1-S),M.push(l++)}u.push(M)}for(let p=0;p<i;p++)for(let M=0;M<r;M++){let S=u[p][M+1],w=u[p][M],T=u[p+1][M],x=u[p+1][M+1];(p!==0||s>0)&&v.push(S,w,x),(p!==i-1||c<Math.PI)&&v.push(w,T,x)}this.setIndex(v),this.setAttribute("position",new St(y,3)),this.setAttribute("normal",new St(_,3)),this.setAttribute("uv",new St(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Fd(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},ms=class kd extends ar{constructor(t=1,r=.4,i=12,a=48,n=Math.PI*2,s=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:r,radialSegments:i,tubularSegments:a,arc:n,thetaStart:s,thetaLength:o},i=Math.floor(i),a=Math.floor(a);let c=[],l=[],u=[],d=[],h=new D,v=new D,y=new D;for(let _=0;_<=i;_++){let m=s+_/i*o;for(let p=0;p<=a;p++){let M=p/a*n;v.x=(t+r*Math.cos(m))*Math.cos(M),v.y=(t+r*Math.cos(m))*Math.sin(M),v.z=r*Math.sin(m),l.push(v.x,v.y,v.z),h.x=t*Math.cos(M),h.y=t*Math.sin(M),y.subVectors(v,h).normalize(),u.push(y.x,y.y,y.z),d.push(p/a),d.push(_/i)}}for(let _=1;_<=i;_++)for(let m=1;m<=a;m++){let p=(a+1)*_+m-1,M=(a+1)*(_-1)+m-1,S=(a+1)*(_-1)+m,w=(a+1)*_+m;c.push(p,M,w),c.push(M,S,w)}this.setIndex(c),this.setAttribute("position",new St(l,3)),this.setAttribute("normal",new St(u,3)),this.setAttribute("uv",new St(d,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new kd(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}},Qu=class Bd extends ar{constructor(t=new Vu(new D(-1,-1,0),new D(-1,1,0),new D(1,1,0)),r=64,i=1,a=8,n=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:r,radius:i,radialSegments:a,closed:n};let s=t.computeFrenetFrames(r,n);this.tangents=s.tangents,this.normals=s.normals,this.binormals=s.binormals;let o=new D,c=new D,l=new re,u=new D,d=[],h=[],v=[],y=[];_(),this.setIndex(y),this.setAttribute("position",new St(d,3)),this.setAttribute("normal",new St(h,3)),this.setAttribute("uv",new St(v,2));function _(){for(let S=0;S<r;S++)m(S);m(n===!1?r:0),M(),p()}function m(S){u=t.getPointAt(S/r,u);let w=s.normals[S],T=s.binormals[S];for(let x=0;x<=a;x++){let f=x/a*Math.PI*2,g=Math.sin(f),b=-Math.cos(f);c.x=b*w.x+g*T.x,c.y=b*w.y+g*T.y,c.z=b*w.z+g*T.z,c.normalize(),h.push(c.x,c.y,c.z),o.x=u.x+i*c.x,o.y=u.y+i*c.y,o.z=u.z+i*c.z,d.push(o.x,o.y,o.z)}}function p(){for(let S=1;S<=r;S++)for(let w=1;w<=a;w++){let T=(a+1)*(S-1)+(w-1),x=(a+1)*S+(w-1),f=(a+1)*S+w,g=(a+1)*(S-1)+w;y.push(T,x,g),y.push(x,f,g)}}function M(){for(let S=0;S<=r;S++)for(let w=0;w<=a;w++)l.x=S/r,l.y=w/a,v.push(l.x,l.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this.tangents=t.tangents,this.normals=t.normals,this.binormals=t.binormals,this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new Bd(new hs[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function ya(e){let t={};for(let r in e){t[r]={};for(let i in e[r]){let a=e[r][i];if(eh(a))a.isRenderTargetTexture?(Ke("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[r][i]=null):t[r][i]=a.clone();else if(Array.isArray(a))if(eh(a[0])){let n=[];for(let s=0,o=a.length;s<o;s++)n[s]=a[s].clone();t[r][i]=n}else t[r][i]=a.slice();else t[r][i]=a}}return t}function tr(e){let t={};for(let r=0;r<e.length;r++){let i=ya(e[r]);for(let a in i)t[a]=i[a]}return t}function eh(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function $0(e){let t=[];for(let r=0;r<e.length;r++)t.push(e[r].clone());return t}function th(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:st.workingColorSpace}var Y0={clone:ya,merge:tr},K0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Z0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Vi=class extends ja{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=K0,this.fragmentShader=Z0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ya(e.uniforms),this.uniformsGroups=$0(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let i in this.uniforms){let a=this.uniforms[i].value;a&&a.isTexture?t.uniforms[i]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[i]={type:"m4",value:a.toArray()}:t.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let r={};for(let i in this.extensions)this.extensions[i]===!0&&(r[i]=!0);return Object.keys(r).length>0&&(t.extensions=r),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let r in e.uniforms){let i=e.uniforms[r];switch(this.uniforms[r]={},i.type){case"t":this.uniforms[r].value=t[i.value]||null;break;case"c":this.uniforms[r].value=new Ze().setHex(i.value);break;case"v2":this.uniforms[r].value=new re().fromArray(i.value);break;case"v3":this.uniforms[r].value=new D().fromArray(i.value);break;case"v4":this.uniforms[r].value=new wt().fromArray(i.value);break;case"m3":this.uniforms[r].value=new Je().fromArray(i.value);break;case"m4":this.uniforms[r].value=new lt().fromArray(i.value);break;default:this.uniforms[r].value=i.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let r in e.extensions)this.extensions[r]=e.extensions[r];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},J0=class extends Vi{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Pt=class extends ja{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ze(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ze(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Vo,this.normalScale=new re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},Q0=class extends ja{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=vp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},em=class extends ja{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}},bl=class extends br{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ze(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},tm=class extends bl{constructor(e,t,r){super(e,r),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(br.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ze(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Tl=new lt,rh=new D,ih=new D,ah=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new re(512,512),this.mapType=hr,this.map=null,this.mapPass=null,this.matrix=new lt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Za,this._frameExtents=new re(1,1),this._viewportCount=1,this._viewports=[new wt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;rh.setFromMatrixPosition(e.matrixWorld),t.position.copy(rh),ih.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(ih),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,r,i){Tl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),r.setFromProjectionMatrix(Tl,e.coordinateSystem,e.reversedDepth);let a=this._frameExtents,n=i?i.z/a.x:1,s=i?i.w/a.y:1,o=i?i.x/a.x:0,c=i?i.y/a.y:0;e.coordinateSystem===ka||e.reversedDepth?t.set(.5*n,0,0,.5*n+o,0,.5*s,0,.5*s+c,0,0,1,0,0,0,0,1):t.set(.5*n,0,0,.5*n+o,0,.5*s,0,.5*s+c,0,0,.5,.5,0,0,0,1),t.multiply(Tl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},gs=new D,vs=new er,Gr=new D,nh=class extends br{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new lt,this.projectionMatrix=new lt,this.projectionMatrixInverse=new lt,this.coordinateSystem=Mr,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(gs,vs,Gr),Gr.x===1&&Gr.y===1&&Gr.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(gs,vs,Gr.set(1,1,1)).invert()}updateWorldMatrix(e,t,r=!1){let i=super.updateWorldMatrix(e,t,r);return this.matrixWorld.decompose(gs,vs,Gr),Gr.x===1&&Gr.y===1&&Gr.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(gs,vs,Gr.set(1,1,1)).invert(),i}clone(){return new this.constructor().copy(this)}},xi=new D,sh=new re,oh=new re,nr=class extends nh{constructor(e=50,t=1,r=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=r,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=aa*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Ba*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return aa*2*Math.atan(Math.tan(Ba*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,r){xi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(xi.x,xi.y).multiplyScalar(-e/xi.z),xi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),r.set(xi.x,xi.y).multiplyScalar(-e/xi.z)}getViewSize(e,t){return this.getViewBounds(e,sh,oh),t.subVectors(oh,sh)}setViewOffset(e,t,r,i,a,n){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=r,this.view.offsetY=i,this.view.width=a,this.view.height=n,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Ba*.5*this.fov)/this.zoom,r=2*t,i=this.aspect*r,a=-.5*i,n=this.view;if(this.view!==null&&this.view.enabled){let o=n.fullWidth,c=n.fullHeight;a+=n.offsetX*i/o,t-=n.offsetY*r/c,i*=n.width/o,r*=n.height/c}let s=this.filmOffset;s!==0&&(a+=e*s/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+i,t,t-r,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},rm=class extends ah{constructor(){super(new nr(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,r=aa*2*e.angle*this.focus,i=this.mapSize.width/this.mapSize.height*this.aspect,a=e.distance||t.far;(r!==t.fov||i!==t.aspect||a!==t.far)&&(t.fov=r,t.aspect=i,t.far=a,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Lr=class extends bl{constructor(e,t,r=0,i=Math.PI/3,a=0,n=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(br.DEFAULT_UP),this.updateMatrix(),this.target=new br,this.distance=r,this.angle=i,this.penumbra=a,this.decay=n,this.map=null,this.shadow=new rm}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},im=class extends ah{constructor(){super(new nr(90,1,.5,500)),this.isPointLightShadow=!0}},El=class extends bl{constructor(e,t,r=0,i=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=r,this.decay=i,this.shadow=new im}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},am=class extends nh{constructor(e=-1,t=1,r=1,i=-1,a=.1,n=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=r,this.bottom=i,this.near=a,this.far=n,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,r,i,a,n){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=r,this.view.offsetY=i,this.view.width=a,this.view.height=n,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),r=(this.right+this.left)/2,i=(this.top+this.bottom)/2,a=r-e,n=r+e,s=i+t,o=i-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,l=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=c*this.view.offsetX,n=a+c*this.view.width,s-=l*this.view.offsetY,o=s-l*this.view.height}this.projectionMatrix.makeOrthographic(a,n,s,o,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},xa=-90,Sa=1,Al=class extends br{constructor(e,t,r){super(),this.type="CubeCamera",this.renderTarget=r,this.coordinateSystem=null,this.activeMipmapLevel=0;let i=new nr(xa,Sa,e,t);i.layers=this.layers,this.add(i);let a=new nr(xa,Sa,e,t);a.layers=this.layers,this.add(a);let n=new nr(xa,Sa,e,t);n.layers=this.layers,this.add(n);let s=new nr(xa,Sa,e,t);s.layers=this.layers,this.add(s);let o=new nr(xa,Sa,e,t);o.layers=this.layers,this.add(o);let c=new nr(xa,Sa,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[r,i,a,n,s,o]=t;for(let c of t)this.remove(c);if(e===Mr)r.up.set(0,1,0),r.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),n.up.set(0,0,1),n.lookAt(0,-1,0),s.up.set(0,1,0),s.lookAt(0,0,1),o.up.set(0,1,0),o.lookAt(0,0,-1);else if(e===ka)r.up.set(0,-1,0),r.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),n.up.set(0,0,-1),n.lookAt(0,-1,0),s.up.set(0,-1,0),s.lookAt(0,0,1),o.up.set(0,-1,0),o.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:r,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[a,n,s,o,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),h=e.getActiveMipmapLevel(),v=e.xr.enabled;e.xr.enabled=!1;let y=r.texture.mipmapsAutoUpdate;r.texture.mipmapsAutoUpdate=!1;let _=!1;e.isWebGLRenderer===!0?_=e.state.buffers.depth.getReversed():_=e.reversedDepthBuffer,e.setRenderTarget(r,0,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(r,1,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,n),e.setRenderTarget(r,2,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(r,3,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(r,4,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),r.texture.mipmapsAutoUpdate=y,e.setRenderTarget(r,5,i),_&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,h),e.xr.enabled=v,r.texture.needsPMREMUpdate=!0}},nm=class extends nr{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},lh="\\[\\]\\.:\\/",Rl="[^"+lh+"]",sm="[^"+lh.replace("\\.","")+"]";/((?:WC+[\/:])*)/.source.replace("WC",Rl),/(WCOD+)?/.source.replace("WCOD",sm),/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Rl),/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Rl);var ch=new lt,om=class{constructor(e,t,r=0,i=1/0){this.ray=new Mu(e,t),this.near=r,this.far=i,this.camera=null,this.layers=new Jo,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):dt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return ch.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(ch),this}intersectObject(e,t=!0,r=[]){return Ll(e,this,r,t),r.sort(uh),r}intersectObjects(e,t=!0,r=[]){for(let i=0,a=e.length;i<a;i++)Ll(e[i],this,r,t);return r.sort(uh),r}};function uh(e,t){return e.distance-t.distance}function Ll(e,t,r,i){let a=!0;if(e.layers.test(t.layers)&&e.raycast(t,r)===!1&&(a=!1),a===!0&&i===!0){let n=e.children;for(let s=0,o=n.length;s<o;s++)Ll(n[s],t,r,!0)}}function hh(e,t,r,i){let a=lm(i);switch(r){case $c:return e*t;case lo:return e*t/a.components*a.byteLength;case co:return e*t/a.components*a.byteLength;case Di:return e*t*2/a.components*a.byteLength;case uo:return e*t*2/a.components*a.byteLength;case Yc:return e*t*3/a.components*a.byteLength;case Or:return e*t*4/a.components*a.byteLength;case ho:return e*t*4/a.components*a.byteLength;case Dn:case Nn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case In:case Un:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case po:case go:return Math.max(e,16)*Math.max(t,8)/4;case fo:case mo:return Math.max(e,8)*Math.max(t,8)/2;case vo:case _o:case xo:case So:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case yo:case On:case Mo:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case wo:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case bo:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case To:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Eo:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Ao:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Ro:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Lo:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Co:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Po:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Do:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case No:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Io:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Uo:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Oo:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Fo:case ko:case Bo:return Math.ceil(e/4)*Math.ceil(t/4)*16;case zo:case Go:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Fn:case Ho:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${r} format.`)}function lm(e){switch(e){case hr:case Wc:return{byteLength:1,components:1};case Fa:case qc:case Ur:return{byteLength:2,components:1};case so:case oo:return{byteLength:2,components:4};case Ir:case no:case mr:return{byteLength:4,components:1};case Xc:case jc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}})),typeof window<"u"&&(window.__THREE__?Ke("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188");function dh(){let e=null,t=!1,r=null,i=null;function a(n,s){i=e.requestAnimationFrame(a),r(n,s)}return{start:function(){t!==!0&&r!==null&&e!==null&&(i=e.requestAnimationFrame(a),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(n){r=n},setContext:function(n){e=n}}}function cm(e){let t=new WeakMap;function r(c,l){let u=c.array,d=c.usage,h=u.byteLength,v=e.createBuffer();e.bindBuffer(l,v),e.bufferData(l,u,d),c.onUploadCallback();let y;if(u instanceof Float32Array)y=e.FLOAT;else if(typeof Float16Array<"u"&&u instanceof Float16Array)y=e.HALF_FLOAT;else if(u instanceof Uint16Array)y=e.UNSIGNED_SHORT;else if(u instanceof Int16Array)y=e.SHORT;else if(u instanceof Uint32Array)y=e.UNSIGNED_INT;else if(u instanceof Int32Array)y=e.INT;else if(u instanceof Int8Array)y=e.BYTE;else if(u instanceof Uint8Array)y=e.UNSIGNED_BYTE;else if(u instanceof Uint8ClampedArray)y=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+u);return{buffer:v,type:y,bytesPerElement:u.BYTES_PER_ELEMENT,version:c.version,size:h}}function i(c,l,u){let d=l.array,h=l.updateRanges;if(e.bindBuffer(u,c),h.length===0)e.bufferSubData(u,0,d);else{h.sort(a);let v=0;for(let y=1;y<h.length;y++){let _=h[v],m=h[y];m.start<=_.start+_.count+1?_.count=Math.max(_.count,m.start+m.count-_.start):(++v,h[v]=m)}h.length=v+1;for(let y=0,_=h.length;y<_;y++){let m=h[y];e.bufferSubData(u,m.start*d.BYTES_PER_ELEMENT,d,m.start,m.count)}l.clearUpdateRanges()}l.onUploadCallback()}function a(c,l){return c.start-l.start}function n(c){return c.isInterleavedBufferAttribute&&(c=c.data),t.get(c)}function s(c){c.isInterleavedBufferAttribute&&(c=c.data);let l=t.get(c);l&&(e.deleteBuffer(l.buffer),t.delete(c))}function o(c,l){if(c.isInterleavedBufferAttribute&&(c=c.data),c.isGLBufferAttribute){let d=t.get(c);(!d||d.version<c.version)&&t.set(c,{buffer:c.buffer,type:c.type,bytesPerElement:c.elementSize,version:c.version});return}let u=t.get(c);if(u===void 0)t.set(c,r(c,l));else if(u.version<c.version){if(u.size!==c.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(u.buffer,c,l),u.version=c.version}}return{get:n,remove:s,update:o}}var um=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,hm=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,dm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,fm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,pm=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,mm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,gm=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,vm=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,_m=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,ym=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,xm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Sm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Mm=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,wm=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bm=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Tm=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Em=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Am=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Rm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Lm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Cm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Pm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Dm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Nm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Im=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Um=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Om=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Fm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,km=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Bm="gl_FragColor = linearToOutputTexel( gl_FragColor );",zm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Gm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Hm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Vm=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Wm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,qm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Xm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,jm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,$m=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Ym=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Km=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Zm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Jm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Qm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,eg=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,tg=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,rg=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ig=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,ag=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ng=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,sg=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,og=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lg=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,cg=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,ug=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,hg=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,dg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,fg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,pg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,mg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,gg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,_g=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,yg=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,xg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Sg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Mg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,wg=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,bg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Tg=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Eg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ag=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Rg=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Lg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Cg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Pg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Dg=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Ng=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Ig=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Ug=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Og=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Fg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,kg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Bg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,zg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Gg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Hg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Vg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Wg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,qg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Xg=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,jg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,$g=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Yg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Kg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Zg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Jg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Qg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,ev=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,rv=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,iv=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,av=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,nv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,sv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ov=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,lv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,cv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,uv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,dv=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,fv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,pv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,mv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,gv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,vv=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,_v=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,yv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,xv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sv=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Mv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,wv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,bv=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Tv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ev=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Av=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Rv=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Lv=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Cv=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Pv=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Dv=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Nv=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Iv=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Uv=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ov=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Fv=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,kv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Bv=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,zv=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Gv=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Hv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,rt={alphahash_fragment:um,alphahash_pars_fragment:hm,alphamap_fragment:dm,alphamap_pars_fragment:fm,alphatest_fragment:pm,alphatest_pars_fragment:mm,aomap_fragment:gm,aomap_pars_fragment:vm,batching_pars_vertex:_m,batching_vertex:ym,begin_vertex:xm,beginnormal_vertex:Sm,bsdfs:Mm,iridescence_fragment:wm,bumpmap_pars_fragment:bm,clipping_planes_fragment:Tm,clipping_planes_pars_fragment:Em,clipping_planes_pars_vertex:Am,clipping_planes_vertex:Rm,color_fragment:Lm,color_pars_fragment:Cm,color_pars_vertex:Pm,color_vertex:Dm,common:Nm,defaultnormal_vertex:Im,displacementmap_pars_vertex:Um,displacementmap_vertex:Om,emissivemap_fragment:Fm,emissivemap_pars_fragment:km,colorspace_fragment:Bm,colorspace_pars_fragment:zm,envmap_fragment:Gm,envmap_common_pars_fragment:Hm,envmap_pars_fragment:Vm,envmap_pars_vertex:Wm,envmap_physical_pars_fragment:tg,envmap_vertex:qm,fog_vertex:Xm,fog_pars_vertex:jm,fog_fragment:$m,fog_pars_fragment:Ym,gradientmap_pars_fragment:Km,lightmap_pars_fragment:Zm,lights_lambert_fragment:Jm,lights_lambert_pars_fragment:Qm,lights_pars_begin:eg,lights_toon_fragment:rg,lights_toon_pars_fragment:ig,lights_phong_fragment:ag,lights_phong_pars_fragment:ng,lights_physical_fragment:sg,lights_physical_pars_fragment:og,lights_fragment_begin:lg,lights_fragment_maps:cg,lights_fragment_end:ug,lightprobes_pars_fragment:hg,logdepthbuf_fragment:dg,logdepthbuf_pars_fragment:fg,logdepthbuf_pars_vertex:pg,logdepthbuf_vertex:mg,map_fragment:gg,map_pars_fragment:vg,map_particle_fragment:_g,map_particle_pars_fragment:yg,metalnessmap_fragment:xg,metalnessmap_pars_fragment:Sg,morphinstance_vertex:Mg,morphcolor_vertex:wg,morphnormal_vertex:bg,morphtarget_pars_vertex:Tg,morphtarget_vertex:Eg,normal_fragment_begin:Ag,normal_fragment_maps:Rg,normal_pars_fragment:Lg,normal_pars_vertex:Cg,normal_vertex:Pg,normalmap_pars_fragment:Dg,clearcoat_normal_fragment_begin:Ng,clearcoat_normal_fragment_maps:Ig,clearcoat_pars_fragment:Ug,iridescence_pars_fragment:Og,opaque_fragment:Fg,packing:kg,premultiplied_alpha_fragment:Bg,project_vertex:zg,dithering_fragment:Gg,dithering_pars_fragment:Hg,roughnessmap_fragment:Vg,roughnessmap_pars_fragment:Wg,shadowmap_pars_fragment:qg,shadowmap_pars_vertex:Xg,shadowmap_vertex:jg,shadowmask_pars_fragment:$g,skinbase_vertex:Yg,skinning_pars_vertex:Kg,skinning_vertex:Zg,skinnormal_vertex:Jg,specularmap_fragment:Qg,specularmap_pars_fragment:ev,tonemapping_fragment:tv,tonemapping_pars_fragment:rv,transmission_fragment:iv,transmission_pars_fragment:av,uv_pars_fragment:nv,uv_pars_vertex:sv,uv_vertex:ov,worldpos_vertex:lv,background_vert:cv,background_frag:uv,backgroundCube_vert:hv,backgroundCube_frag:dv,cube_vert:fv,cube_frag:pv,depth_vert:mv,depth_frag:gv,distance_vert:vv,distance_frag:_v,equirect_vert:yv,equirect_frag:xv,linedashed_vert:Sv,linedashed_frag:Mv,meshbasic_vert:wv,meshbasic_frag:bv,meshlambert_vert:Tv,meshlambert_frag:Ev,meshmatcap_vert:Av,meshmatcap_frag:Rv,meshnormal_vert:Lv,meshnormal_frag:Cv,meshphong_vert:Pv,meshphong_frag:Dv,meshphysical_vert:Nv,meshphysical_frag:Iv,meshtoon_vert:Uv,meshtoon_frag:Ov,points_vert:Fv,points_frag:kv,shadow_vert:Bv,shadow_frag:zv,sprite_vert:Gv,sprite_frag:Hv},Cl=class extends Fr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let r={width:e,height:e,depth:1},i=[r,r,r,r,r,r];this.texture=new Iu(i),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let r={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Q(5,5,5),a=new Vi({name:"CubemapFromEquirect",uniforms:ya(r.uniforms),vertexShader:r.vertexShader,fragmentShader:r.fragmentShader,side:Qt,blending:ea});a.uniforms.tEquirect.value=t;let n=new zt(i,a),s=t.minFilter;return t.minFilter===ra&&(t.minFilter=ir),new Al(1,10,this).update(e,n),t.minFilter=s,n.geometry.dispose(),n.material.dispose(),this}clear(e,t=!0,r=!0,i=!0){let a=e.getRenderTarget();for(let n=0;n<6;n++)e.setRenderTarget(this,n),e.clear(t,r,i);e.setRenderTarget(a)}},fh=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new Al(1,10,null),this._boxMesh=new zt(new Q(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let r;return e.mapping===fi||e.mapping===Pi?(this._cubemapMaterial===null&&(this._cubemapMaterial=mh(this._name)),r=this._cubemapMaterial,r.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ph(this._name)),r=this._equirectMaterial),r.uniforms.envMap.value=e,this.render(t,0,r),t}render(e,t,r){let i=this._boxMesh,a=this._cubeCamera;i.material=r,a.renderTarget=e,a.activeMipmapLevel=t;let n=e.width>>t;e.viewport.set(0,0,n,n),a.update(this._renderer,i),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=mh(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ph(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function _s(e,t,r){return new Cl(e,{minFilter:ra,generateMipmaps:t,type:Ur,colorSpace:kn,depthBuffer:r})}function Ma(e,t,r){return new Vi({name:e,uniforms:t,vertexShader:rt.cube_vert,fragmentShader:r,side:Qt,blending:ea,depthTest:!1,depthWrite:!1})}function ph(e){return Ma(e+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function mh(e){return Ma(e+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var Vv=256,gh=256,Wv=512,qv=class{constructor(e){this._cubeMapGenerator=new fh(e,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,r=null){let i=t*9-1,a=(i<0?Math.max(i+1,0):Math.pow(2,i))/64,n=Math.min(Math.max(Gn(6/a),16),Vv),s=Math.min(2*n,gh),o=2/s,c=2/n,l=Math.max(Math.sqrt(Math.max(a*a-c*c/3-o*o/6,0)),.25*c);r!==null&&r.width!==n&&(r.dispose(),r=null),r===null&&(r=_s(n,!1,!1),r.texture.minFilter=ir);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=Xv());let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/s),d.sourceSize.value=s,d.radius.value=n>16?Math.ceil(4*l/o):0,this._cubeMapGenerator.render(r,0,this._blurMaterial),r}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,r=e.mapping===fi||e.mapping===Pi?t[0].width||t[0].image.width:t.width/8,i=Math.min(Math.max(Gn(r),gh),Wv);return this._sourceTarget!==null&&this._sourceTarget.width!==i&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=_s(i,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function Xv(){return Ma("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var be={common:{diffuse:{value:new Ze(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Je},alphaMap:{value:null},alphaMapTransform:{value:new Je},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Je}},envmap:{envMap:{value:null},envMapRotation:{value:new Je},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Je}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Je}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Je},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Je},normalScale:{value:new re(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Je},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Je}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Je}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Je}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ze(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new Ze(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Je},alphaTest:{value:0},uvTransform:{value:new Je}},sprite:{diffuse:{value:new Ze(16777215)},opacity:{value:1},center:{value:new re(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Je},alphaMap:{value:null},alphaMapTransform:{value:new Je},alphaTest:{value:0}}},Hr={basic:{uniforms:tr([be.common,be.specularmap,be.envmap,be.aomap,be.lightmap,be.fog]),vertexShader:rt.meshbasic_vert,fragmentShader:rt.meshbasic_frag},lambert:{uniforms:tr([be.common,be.specularmap,be.envmap,be.aomap,be.lightmap,be.emissivemap,be.bumpmap,be.normalmap,be.displacementmap,be.fog,be.lights,{emissive:{value:new Ze(0)},envMapIntensity:{value:1}}]),vertexShader:rt.meshlambert_vert,fragmentShader:rt.meshlambert_frag},phong:{uniforms:tr([be.common,be.specularmap,be.envmap,be.aomap,be.lightmap,be.emissivemap,be.bumpmap,be.normalmap,be.displacementmap,be.fog,be.lights,{emissive:{value:new Ze(0)},specular:{value:new Ze(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:rt.meshphong_vert,fragmentShader:rt.meshphong_frag},standard:{uniforms:tr([be.common,be.envmap,be.aomap,be.lightmap,be.emissivemap,be.bumpmap,be.normalmap,be.displacementmap,be.roughnessmap,be.metalnessmap,be.fog,be.lights,{emissive:{value:new Ze(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:rt.meshphysical_vert,fragmentShader:rt.meshphysical_frag},toon:{uniforms:tr([be.common,be.aomap,be.lightmap,be.emissivemap,be.bumpmap,be.normalmap,be.displacementmap,be.gradientmap,be.fog,be.lights,{emissive:{value:new Ze(0)}}]),vertexShader:rt.meshtoon_vert,fragmentShader:rt.meshtoon_frag},matcap:{uniforms:tr([be.common,be.bumpmap,be.normalmap,be.displacementmap,be.fog,{matcap:{value:null}}]),vertexShader:rt.meshmatcap_vert,fragmentShader:rt.meshmatcap_frag},points:{uniforms:tr([be.points,be.fog]),vertexShader:rt.points_vert,fragmentShader:rt.points_frag},dashed:{uniforms:tr([be.common,be.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:rt.linedashed_vert,fragmentShader:rt.linedashed_frag},depth:{uniforms:tr([be.common,be.displacementmap]),vertexShader:rt.depth_vert,fragmentShader:rt.depth_frag},normal:{uniforms:tr([be.common,be.bumpmap,be.normalmap,be.displacementmap,{opacity:{value:1}}]),vertexShader:rt.meshnormal_vert,fragmentShader:rt.meshnormal_frag},sprite:{uniforms:tr([be.sprite,be.fog]),vertexShader:rt.sprite_vert,fragmentShader:rt.sprite_frag},background:{uniforms:{uvTransform:{value:new Je},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:rt.background_vert,fragmentShader:rt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Je}},vertexShader:rt.backgroundCube_vert,fragmentShader:rt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:rt.cube_vert,fragmentShader:rt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:rt.equirect_vert,fragmentShader:rt.equirect_frag},distance:{uniforms:tr([be.common,be.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:rt.distance_vert,fragmentShader:rt.distance_frag},shadow:{uniforms:tr([be.lights,be.fog,{color:{value:new Ze(0)},opacity:{value:1}}]),vertexShader:rt.shadow_vert,fragmentShader:rt.shadow_frag}};Hr.physical={uniforms:tr([Hr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Je},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Je},clearcoatNormalScale:{value:new re(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Je},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Je},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Je},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Je},sheen:{value:0},sheenColor:{value:new Ze(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Je},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Je},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Je},transmissionSamplerSize:{value:new re},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Je},attenuationDistance:{value:0},attenuationColor:{value:new Ze(0)},specularColor:{value:new Ze(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Je},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Je},anisotropyVector:{value:new re},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Je}}]),vertexShader:rt.meshphysical_vert,fragmentShader:rt.meshphysical_frag};var ys={r:0,b:0,g:0},jv=new lt,vh=new Je;vh.set(-1,0,0,0,1,0,0,0,1);function $v(e,t,r,i,a,n){let s=new Ze(0),o=a===!0?0:1,c,l,u=null,d=0,h=null,v=new WeakMap,y=null;function _(T){let x=T.isScene===!0?T.background:null;if(x&&x.isTexture){let f=x.mapping;(f===fi||f===Pi||f===Ln||f===Cn)&&T.backgroundBlurriness>0&&x.isPMREMTexture===!1?x=m(T):x=t.get(x)}return x}function m(T){let x=T.background,f=v.get(T);f===void 0&&(f={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){f.texture.removeEventListener("dispose",f.onTextureDispose),f.texture=null,f.renderTarget.dispose(),f.renderTarget=null}},v.set(T,f));let g=T.backgroundBlurriness;if(f.texture!==x||f.version!==x.pmremVersion||f.blurriness!==g){let b=x.image;if(!(b&&(x.isCubeTexture===!0?b.length===6&&b.includes(void 0)===!1:b.height>0)))return null;y===null&&(y=new qv(e)),f.renderTarget=y.fromTexture(x,g,f.renderTarget),f.texture!==x&&(f.texture!==null&&f.texture.removeEventListener("dispose",f.onTextureDispose),x.addEventListener("dispose",f.onTextureDispose),f.texture=x),f.version=x.pmremVersion,f.blurriness=g}return f.renderTarget.texture}function p(T){let x=!1,f=_(T);f===null?S(s,o):f&&f.isColor&&(S(f,1),x=!0);let g=e.xr.getEnvironmentBlendMode();g==="additive"?r.buffers.color.setClear(0,0,0,1,n):g==="alpha-blend"&&r.buffers.color.setClear(0,0,0,0,n),(e.autoClear||x)&&(r.buffers.depth.setTest(!0),r.buffers.depth.setMask(!0),r.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function M(T,x){let f=_(x);f&&f.isCubeTexture?(l===void 0&&(l=new zt(new Q(1,1,1),new Vi({name:"BackgroundCubeMaterial",uniforms:ya(Hr.backgroundCube.uniforms),vertexShader:Hr.backgroundCube.vertexShader,fragmentShader:Hr.backgroundCube.fragmentShader,side:Qt,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),l.geometry.deleteAttribute("uv"),l.onBeforeRender=function(g,b,L){this.matrixWorld.copyPosition(L.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(l)),l.material.uniforms.envMap.value=f,l.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(jv.makeRotationFromEuler(x.backgroundRotation)).transpose(),f.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(vh),l.material.toneMapped=st.getTransfer(f.colorSpace)!==mt,(u!==f||d!==f.version||h!==e.toneMapping)&&(l.material.needsUpdate=!0,u=f,d=f.version,h=e.toneMapping),l.layers.enableAll(),T.unshift(l,l.geometry,l.material,0,0,null)):f&&f.isTexture&&(c===void 0&&(c=new zt(new ct(2,2),new Vi({name:"BackgroundMaterial",uniforms:ya(Hr.background.uniforms),vertexShader:Hr.background.vertexShader,fragmentShader:Hr.background.fragmentShader,side:Ci,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=f,c.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,c.material.toneMapped=st.getTransfer(f.colorSpace)!==mt,f.matrixAutoUpdate===!0&&f.updateMatrix(),c.material.uniforms.uvTransform.value.copy(f.matrix),(u!==f||d!==f.version||h!==e.toneMapping)&&(c.material.needsUpdate=!0,u=f,d=f.version,h=e.toneMapping),c.layers.enableAll(),T.unshift(c,c.geometry,c.material,0,0,null))}function S(T,x){T.getRGB(ys,th(e)),r.buffers.color.setClear(ys.r,ys.g,ys.b,x,n)}function w(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),v=new WeakMap,y!==null&&(y.dispose(),y=null)}return{getClearColor:function(){return s},setClearColor:function(T,x=1){s.set(T),o=x,S(s,o)},getClearAlpha:function(){return o},setClearAlpha:function(T){o=T,S(s,o)},render:p,addToRenderList:M,dispose:w}}function Yv(e,t){let r=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},a=h(null),n=a,s=!1;function o(C,A,P,I,O){let G=!1,B=d(C,I,P,A);n!==B&&(n=B,l(n.object)),G=v(C,I,P,O),G&&y(C,I,P,O),O!==null&&t.update(O,e.ELEMENT_ARRAY_BUFFER),(G||s)&&(s=!1,w(C,A,P,I),O!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(O).buffer))}function c(){return e.createVertexArray()}function l(C){return e.bindVertexArray(C)}function u(C){return e.deleteVertexArray(C)}function d(C,A,P,I){let O=I.wireframe===!0,G=i[A.id];G===void 0&&(G={},i[A.id]=G);let B=C.isInstancedMesh===!0?C.id:0,X=G[B];X===void 0&&(X={},G[B]=X);let V=X[P.id];V===void 0&&(V={},X[P.id]=V);let j=V[O];return j===void 0&&(j=h(c()),V[O]=j),j}function h(C){let A=[],P=[],I=[];for(let O=0;O<r;O++)A[O]=0,P[O]=0,I[O]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:A,enabledAttributes:P,attributeDivisors:I,object:C,attributes:{},index:null}}function v(C,A,P,I){let O=n.attributes,G=A.attributes,B=0,X=P.getAttributes();for(let V in X)if(X[V].location>=0){let j=O[V],ce=G[V];if(ce===void 0&&(V==="instanceMatrix"&&C.instanceMatrix&&(ce=C.instanceMatrix),V==="instanceColor"&&C.instanceColor&&(ce=C.instanceColor)),j===void 0||j.attribute!==ce||ce&&j.data!==ce.data)return!0;B++}return n.attributesNum!==B||n.index!==I}function y(C,A,P,I){let O={},G=A.attributes,B=0,X=P.getAttributes();for(let V in X)if(X[V].location>=0){let j=G[V];j===void 0&&(V==="instanceMatrix"&&C.instanceMatrix&&(j=C.instanceMatrix),V==="instanceColor"&&C.instanceColor&&(j=C.instanceColor));let ce={};ce.attribute=j,j&&j.data&&(ce.data=j.data),O[V]=ce,B++}n.attributes=O,n.attributesNum=B,n.index=I}function _(){let C=n.newAttributes;for(let A=0,P=C.length;A<P;A++)C[A]=0}function m(C){p(C,0)}function p(C,A){let P=n.newAttributes,I=n.enabledAttributes,O=n.attributeDivisors;P[C]=1,I[C]===0&&(e.enableVertexAttribArray(C),I[C]=1),O[C]!==A&&(e.vertexAttribDivisor(C,A),O[C]=A)}function M(){let C=n.newAttributes,A=n.enabledAttributes;for(let P=0,I=A.length;P<I;P++)A[P]!==C[P]&&(e.disableVertexAttribArray(P),A[P]=0)}function S(C,A,P,I,O,G,B){B===!0?e.vertexAttribIPointer(C,A,P,O,G):e.vertexAttribPointer(C,A,P,I,O,G)}function w(C,A,P,I){_();let O=I.attributes,G=P.getAttributes(),B=A.defaultAttributeValues;for(let X in G){let V=G[X];if(V.location>=0){let j=O[X];if(j===void 0&&(X==="instanceMatrix"&&C.instanceMatrix&&(j=C.instanceMatrix),X==="instanceColor"&&C.instanceColor&&(j=C.instanceColor)),j!==void 0){let ce=j.normalized,pe=j.itemSize,Z=t.get(j);if(Z===void 0)continue;let te=Z.buffer,Ce=Z.type,Ie=Z.bytesPerElement,ke=Ce===e.INT||Ce===e.UNSIGNED_INT||j.gpuType===no;if(j.isInterleavedBufferAttribute){let fe=j.data,$e=fe.isInterleavedBuffer===!0?fe.stride:fe.itemSize,it=j.offset;if(fe.isInstancedInterleavedBuffer||fe.isInstancedBufferAttribute){for(let Fe=0;Fe<V.locationSize;Fe++)p(V.location+Fe,fe.meshPerAttribute);C.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=fe.meshPerAttribute*fe.count)}else for(let Fe=0;Fe<V.locationSize;Fe++)m(V.location+Fe);e.bindBuffer(e.ARRAY_BUFFER,te);for(let Fe=0;Fe<V.locationSize;Fe++)S(V.location+Fe,pe/V.locationSize,Ce,ce,$e*Ie,(it+pe/V.locationSize*Fe)*Ie,ke)}else{if(j.isInstancedBufferAttribute){for(let fe=0;fe<V.locationSize;fe++)p(V.location+fe,j.meshPerAttribute);C.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let fe=0;fe<V.locationSize;fe++)m(V.location+fe);e.bindBuffer(e.ARRAY_BUFFER,te);for(let fe=0;fe<V.locationSize;fe++)S(V.location+fe,pe/V.locationSize,Ce,ce,pe*Ie,pe/V.locationSize*fe*Ie,ke)}}else if(B!==void 0){let ce=B[X];if(ce!==void 0)switch(ce.length){case 2:e.vertexAttrib2fv(V.location,ce);break;case 3:e.vertexAttrib3fv(V.location,ce);break;case 4:e.vertexAttrib4fv(V.location,ce);break;default:e.vertexAttrib1fv(V.location,ce)}}}}M()}function T(){b();for(let C in i){let A=i[C];for(let P in A){let I=A[P];for(let O in I){let G=I[O];for(let B in G)u(G[B].object),delete G[B];delete I[O]}}delete i[C]}}function x(C){if(i[C.id]===void 0)return;let A=i[C.id];for(let P in A){let I=A[P];for(let O in I){let G=I[O];for(let B in G)u(G[B].object),delete G[B];delete I[O]}}delete i[C.id]}function f(C){for(let A in i){let P=i[A];for(let I in P){let O=P[I];if(O[C.id]===void 0)continue;let G=O[C.id];for(let B in G)u(G[B].object),delete G[B];delete O[C.id]}}}function g(C){for(let A in i){let P=i[A],I=C.isInstancedMesh===!0?C.id:0,O=P[I];if(O!==void 0){for(let G in O){let B=O[G];for(let X in B)u(B[X].object),delete B[X];delete O[G]}delete P[I],Object.keys(P).length===0&&delete i[A]}}}function b(){L(),s=!0,n!==a&&(n=a,l(n.object))}function L(){a.geometry=null,a.program=null,a.wireframe=!1}return{setup:o,reset:b,resetDefaultState:L,dispose:T,releaseStatesOfGeometry:x,releaseStatesOfObject:g,releaseStatesOfProgram:f,initAttributes:_,enableAttribute:m,disableUnusedAttributes:M}}function Kv(e,t,r){let i;function a(c){i=c}function n(c,l){e.drawArrays(i,c,l),r.update(l,i,1)}function s(c,l,u){u!==0&&(e.drawArraysInstanced(i,c,l,u),r.update(l,i,u))}function o(c,l,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,l,0,u);let d=0;for(let h=0;h<u;h++)d+=l[h];r.update(d,i,1)}this.setMode=a,this.render=n,this.renderInstances=s,this.renderMultiDraw=o}function Zv(e,t,r,i){let a;function n(){if(a!==void 0)return a;if(t.has("EXT_texture_filter_anisotropic")===!0){let f=t.get("EXT_texture_filter_anisotropic");a=e.getParameter(f.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else a=0;return a}function s(f){return!(f!==Or&&i.convert(f)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(f){let g=f===Ur&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(f!==hr&&f!==mr&&!g&&i.convert(f)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(f){if(f==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";f="mediump"}return f==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=r.precision!==void 0?r.precision:"highp",u=c(l);u!==l&&(Ke("WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);let d=r.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),h=r.logarithmicDepthBuffer===!0&&d===!1;r.reversedDepthBuffer===!0&&d===!1&&Ke("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),r.logarithmicDepthBuffer===!0&&d===!0&&Ke("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let v=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),y=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=e.getParameter(e.MAX_TEXTURE_SIZE),m=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),p=e.getParameter(e.MAX_VERTEX_ATTRIBS),M=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),S=e.getParameter(e.MAX_VARYING_VECTORS),w=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),T=e.getParameter(e.MAX_SAMPLES),x=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:n,getMaxPrecision:c,textureFormatReadable:s,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:h,reversedDepthBuffer:d,maxTextures:v,maxVertexTextures:y,maxTextureSize:_,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:M,maxVaryings:S,maxFragmentUniforms:w,maxSamples:T,samples:x}}function Jv(e){let t=this,r=null,i=0,a=!1,n=!1,s=new yi,o=new Je,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(d,h){let v=d.length!==0||h||i!==0||a;return a=h,i=d.length,v},this.beginShadows=function(){n=!0,u(null)},this.endShadows=function(){n=!1},this.setGlobalState=function(d,h){r=u(d,h,0)},this.setState=function(d,h,v){let y=d.clippingPlanes,_=d.clipIntersection,m=d.clipShadows,p=e.get(d);if(!a||y===null||y.length===0||n&&!m)n?u(null):l();else{let M=n?0:i,S=M*4,w=p.clippingState||null;c.value=w,w=u(y,h,S,v);for(let T=0;T!==S;++T)w[T]=r[T];p.clippingState=w,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=M}};function l(){c.value!==r&&(c.value=r,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(d,h,v,y){let _=d!==null?d.length:0,m=null;if(_!==0){if(m=c.value,y!==!0||m===null){let p=v+_*4,M=h.matrixWorldInverse;o.getNormalMatrix(M),(m===null||m.length<p)&&(m=new Float32Array(p));for(let S=0,w=v;S!==_;++S,w+=4)s.copy(d[S]).applyMatrix4(M,o),s.normal.toArray(m,w),m[w+3]=s.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,m}}var _h=256,Qv=3,e_=20,yh=256,xh=16,t_=3,r_=new D,i_=new Ze,Sh=class zd{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new fh(t,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,r=0,i=.1,a=100,n={}){let{size:s=256,position:o=r_}=n,c=this._renderer;this._setSize(s);let l=this._allocateTarget(),u=this._getSourceTarget(!0);r>0&&(u.texture.mipmapsAutoUpdate=!1);let d=c.autoClear,h=c.autoClearColor,v=c.autoClearDepth,y=c.autoClearStencil,_=t.background;c.autoClear=!0,c.autoClearColor=!0,c.autoClearDepth=!0,c.autoClearStencil=!0,_===null&&(t.background=c.getClearColor(i_));let m=new Al(i,a,u);return m.position.copy(o),m.update(c,t),c.autoClear=d,c.autoClearColor=h,c.autoClearDepth=v,c.autoClearStencil=y,t.background=_,r>0&&(u.texture.mipmapsAutoUpdate=!0,this._blur(l,r)),this._applyPMREM(l),l}fromEquirectangular(t,r=null){return this._fromTexture(t,r)}fromCubemap(t,r=null){return this._fromTexture(t,r)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(t,r){return r>0?1-Math.sqrt(1-t/r):0}_setSize(t){this._cubeSize=Math.max(_h,Gn(t))}_fromTexture(t,r){t.mapping===fi||t.mapping===Pi?this._setSize(t.image.length===0?_h:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let i=r||this._allocateTarget();return this._cubeMapGenerator.fromTexture(t,this._getSourceTarget()),this._applyPMREM(i),i}_allocateTarget(){let t=this._cubeSize,r=_s(t,!1,!1),i=Math.log2(t)-Qv;for(let a=0;a<=i;a++)r.texture.mipmaps.push({width:t>>a,height:t>>a});return r.texture.name="PMREM",r.texture.isPMREMTexture=!0,r}_getSourceTarget(t=!1){let r=this._cubeSize,i=this._sourceTarget;return(i===null||i.width!==r||t&&i.depthBuffer===!1)&&(i!==null&&i.dispose(),this._sourceTarget=_s(r,!0,t)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=a_(),this._integrationMaterial=n_());let r=this._cubeSize,i=t.texture.mipmaps.length-1,a=this._ggxMaterial.uniforms;a.envMap.value=this._sourceTarget.texture;let n=this._integrationMaterial.uniforms;n.envMap.value=this._sourceTarget.texture,n.sourceLod.value=Math.log2(r/xh);for(let s=0;s<=i;s++){let o=zd.lodToRoughness(s,i);if(s>i-t_)n.roughness.value=o,this._cubeMapGenerator.render(t,s,this._integrationMaterial);else{let c=o>0?Math.log2(r)+.5*Math.log2(6/(yh*Math.pow(o,4)))+.5:0;a.roughness.value=o,a.lodBias.value=c,this._cubeMapGenerator.render(t,s,this._ggxMaterial)}}}_blur(t,r){this._blurMaterial===null&&(this._blurMaterial=s_());let i=this._blurMaterial,a=i.uniforms,n=this._sourceTarget;a.sigma.value=Math.min(r,Math.PI)/Math.SQRT2,a.envMap.value=n.texture,this._cubeMapGenerator.render(t,0,i),a.envMap.value=t.texture,this._cubeMapGenerator.render(n,0,i)}};function a_(){return Ma("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${yh}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function n_(){return Ma("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:xh}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function s_(){return Ma("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${e_}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function o_(e){let t=new WeakMap,r=new WeakMap,i=null;function a(h,v=!1){return h==null?null:v?s(h):n(h)}function n(h){if(h&&h.isTexture){let v=h.mapping;if(v===Ln||v===Cn)if(t.has(h)){let y=t.get(h).texture;return o(y,h.mapping)}else{let y=h.image;if(y&&y.height>0){let _=new Cl(y.height);return _.fromEquirectangularTexture(e,h),t.set(h,_),h.addEventListener("dispose",l),o(_.texture,h.mapping)}else return null}}return h}function s(h){if(h&&h.isTexture&&h.isPMREMTexture!==!0){let v=h.mapping,y=v===Ln||v===Cn,_=v===fi||v===Pi;if(y||_){let m=r.get(h),p=m!==void 0?m.texture.pmremVersion:0;if(h.isRenderTargetTexture&&h.pmremVersion!==p)return i===null&&(i=new Sh(e)),m=y?i.fromEquirectangular(h,m):i.fromCubemap(h,m),m.texture.pmremVersion=h.pmremVersion,r.set(h,m),m.texture;if(m!==void 0)return m.texture;{let M=h.image;return y&&M&&M.height>0||_&&M&&c(M)?(i===null&&(i=new Sh(e)),m=y?i.fromEquirectangular(h):i.fromCubemap(h),m.texture.pmremVersion=h.pmremVersion,r.set(h,m),h.addEventListener("dispose",u),m.texture):null}}}return h}function o(h,v){return v===Ln?h.mapping=fi:v===Cn&&(h.mapping=Pi),h}function c(h){let v=0,y=6;for(let _=0;_<y;_++)h[_]!==void 0&&v++;return v===y}function l(h){let v=h.target;v.removeEventListener("dispose",l);let y=t.get(v);y!==void 0&&(t.delete(v),y.dispose())}function u(h){let v=h.target;v.removeEventListener("dispose",u);let y=r.get(v);y!==void 0&&(r.delete(v),y.dispose())}function d(){t=new WeakMap,r=new WeakMap,i!==null&&(i.dispose(),i=null)}return{get:a,dispose:d}}function l_(e){let t={};function r(i){if(t[i]!==void 0)return t[i];let a=e.getExtension(i);return t[i]=a,a}return{has:function(i){return r(i)!==null},init:function(){r("EXT_color_buffer_float"),r("WEBGL_clip_cull_distance"),r("OES_texture_float_linear"),r("EXT_color_buffer_half_float"),r("WEBGL_multisampled_render_to_texture"),r("WEBGL_render_shared_exponent")},get:function(i){let a=r(i);return a===null&&ti("WebGLRenderer: "+i+" extension not supported."),a}}}function c_(e,t,r,i){let a={},n=new WeakMap,s=new FinalizationRegistry(y=>delete a[y]);function o(y){c(y.target)}function c(y){y.index!==null&&t.remove(y.index);for(let m in y.attributes)t.remove(y.attributes[m]);y.removeEventListener("dispose",o),delete a[y.id],s.unregister(y);let _=n.get(y);_&&(t.remove(_),n.delete(y)),i.releaseStatesOfGeometry(y),y.isInstancedBufferGeometry===!0&&delete y._maxInstanceCount,r.memory.geometries--}function l(y,_){return a[_.id]!==void 0||(_.addEventListener("dispose",o),a[_.id]=new WeakRef(_),s.register(_,_.id,_),r.memory.geometries++),_}function u(y){let _=y.attributes;for(let m in _)t.update(_[m],e.ARRAY_BUFFER)}function d(y){let _=y.index,m=y.attributes.position,p=0;if(m===void 0)return;let M=_!==null?_.count:m.count-1,S=m.count>=65535?Su:xu,w=new S(Math.ceil(M/3)*6,1),T=w.array;if(_!==null){let f=_.array;p=_.version;for(let g=0,b=0;g<M;g+=3){let L=f[g+0],C=f[g+1],A=f[g+2];T[b++]=L,T[b++]=C,T[b++]=C,T[b++]=A,T[b++]=A,T[b++]=L}}else{p=m.version;for(let f=0,g=0;f<M;f+=3){let b=f+0,L=f+1,C=f+2;T[g++]=b,T[g++]=L,T[g++]=L,T[g++]=C,T[g++]=C,T[g++]=b}}w.version=p;let x=n.get(y);x&&t.remove(x),n.set(y,w)}function h(y){let _=n.get(y);if(_){let m=y.index;m!==null&&_.version<m.version&&d(y)}else d(y);return n.get(y)}function v(){for(let y in a){let _=a[y].deref();_!==void 0&&c(_)}}return{get:l,update:u,getWireframeAttribute:h,dispose:v}}function u_(e,t,r){let i;function a(d){i=d}let n,s;function o(d){n=d.type,s=d.bytesPerElement}function c(d,h){e.drawElements(i,h,n,d*s),r.update(h,i,1)}function l(d,h,v){v!==0&&(e.drawElementsInstanced(i,h,n,d*s,v),r.update(h,i,v))}function u(d,h,v){if(v===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,h,0,n,d,0,v);let y=0;for(let _=0;_<v;_++)y+=h[_];r.update(y,i,1)}this.setMode=a,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function h_(e){let t={geometries:0,textures:0},r={frame:0,calls:0,triangles:0,points:0,lines:0};function i(n,s,o){switch(r.calls++,s){case e.TRIANGLES:r.triangles+=o*(n/3);break;case e.LINES:r.lines+=o*(n/2);break;case e.LINE_STRIP:r.lines+=o*(n-1);break;case e.LINE_LOOP:r.lines+=o*n;break;case e.POINTS:r.points+=o*n;break;default:dt("WebGLInfo: Unknown draw mode:",s);break}}function a(){r.calls=0,r.triangles=0,r.points=0,r.lines=0}return{memory:t,render:r,programs:null,autoReset:!0,reset:a,update:i}}function d_(e,t,r){let i=new WeakMap,a=new wt;function n(s,o,c){let l=s.morphTargetInfluences,u=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=u!==void 0?u.length:0,h=i.get(o);if(h===void 0||h.count!==d){let v=function(){g.dispose(),i.delete(o),o.removeEventListener("dispose",v)};h!==void 0&&h.texture.dispose();let y=o.morphAttributes.position!==void 0,_=o.morphAttributes.normal!==void 0,m=o.morphAttributes.color!==void 0,p=o.morphAttributes.position||[],M=o.morphAttributes.normal||[],S=o.morphAttributes.color||[],w=0;y===!0&&(w=1),_===!0&&(w=2),m===!0&&(w=3);let T=o.attributes.position.count*w,x=1;T>t.maxTextureSize&&(x=Math.ceil(T/t.maxTextureSize),T=t.maxTextureSize);let f=new Float32Array(T*x*4*d),g=new cu(f,T,x,d);g.type=mr,g.needsUpdate=!0;let b=w*4;for(let L=0;L<d;L++){let C=p[L],A=M[L],P=S[L],I=T*x*4*L;for(let O=0;O<C.count;O++){let G=O*b;y===!0&&(a.fromBufferAttribute(C,O),f[I+G+0]=a.x,f[I+G+1]=a.y,f[I+G+2]=a.z,f[I+G+3]=0),_===!0&&(a.fromBufferAttribute(A,O),f[I+G+4]=a.x,f[I+G+5]=a.y,f[I+G+6]=a.z,f[I+G+7]=0),m===!0&&(a.fromBufferAttribute(P,O),f[I+G+8]=a.x,f[I+G+9]=a.y,f[I+G+10]=a.z,f[I+G+11]=P.itemSize===4?a.w:1)}}h={count:d,texture:g,size:new re(T,x)},i.set(o,h),o.addEventListener("dispose",v)}if(s.isInstancedMesh===!0&&s.morphTexture!==null)c.getUniforms().setValue(e,"morphTexture",s.morphTexture,r);else{let v=0;for(let _=0;_<l.length;_++)v+=l[_];let y=o.morphTargetsRelative?1:1-v;c.getUniforms().setValue(e,"morphTargetBaseInfluence",y),c.getUniforms().setValue(e,"morphTargetInfluences",l)}c.getUniforms().setValue(e,"morphTargetsTexture",h.texture,r),c.getUniforms().setValue(e,"morphTargetsTextureSize",h.size)}return{update:n}}function f_(e,t,r,i,a){let n=new WeakMap;function s(l){let u=a.render.frame,d=l.geometry,h=t.get(l,d);if(n.get(h)!==u&&(t.update(h),n.set(h,u)),l.isInstancedMesh&&(l.hasEventListener("dispose",c)===!1&&l.addEventListener("dispose",c),n.get(l)!==u&&(r.update(l.instanceMatrix,e.ARRAY_BUFFER),l.instanceColor!==null&&r.update(l.instanceColor,e.ARRAY_BUFFER),n.set(l,u))),l.isSkinnedMesh){let v=l.skeleton;n.get(v)!==u&&(v.update(),n.set(v,u))}return h}function o(){n=new WeakMap}function c(l){let u=l.target;u.removeEventListener("dispose",c),i.releaseStatesOfObject(u),r.remove(u.instanceMatrix),u.instanceColor!==null&&r.remove(u.instanceColor)}return{update:s,dispose:o}}var p_={[Oc]:"LINEAR_TONE_MAPPING",[Fc]:"REINHARD_TONE_MAPPING",[kc]:"CINEON_TONE_MAPPING",[ro]:"ACES_FILMIC_TONE_MAPPING",[zc]:"AGX_TONE_MAPPING",[Gc]:"NEUTRAL_TONE_MAPPING",[Bc]:"CUSTOM_TONE_MAPPING"};function m_(e,t,r,i,a,n){let s=new Fr(t,r,{type:e,depthBuffer:a,stencilBuffer:n,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,c=null,l=null,u=new ar;u.setAttribute("position",new St([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute("uv",new St([0,2,0,0,2,0],2));let d=new J0({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),h=new zt(u,d),v=new am(-1,1,1,-1,0,1),y=null,_=null,m=!1,p,M=null,S=[],w=!1,T=performance.now();this.setSize=function(x,f){s.setSize(x,f),o!==null&&o.setSize(x,f),c!==null&&c.setSize(x,f);for(let g=0;g<S.length;g++){let b=S[g];b.setSize&&b.setSize(x,f)}},this.setEffects=function(x){S=x,w=S.length>0&&S[0].isRenderPass===!0;let f=s.width,g=s.height;S.length>0&&o===null&&(o=new Fr(f,g,{type:Ur,depthBuffer:!1,stencilBuffer:!1}),c=new Fr(f,g,{type:Ur,depthBuffer:!1,stencilBuffer:!1}));let b=a===!0&&S.some(L=>L.needsDepthTexture===!0);b!==(s.depthTexture!==null)&&(b===!0&&l===null&&(l=new va(f,g),n===!0&&(l.format=ei,l.type=ia)),s.dispose(),s.depthTexture=b?l:null,s.resolveDepthBuffer=b,s.storeMultisampledDepthBuffer=b);for(let L=0;L<S.length;L++){let C=S[L];C.setSize&&C.setSize(f,g),b&&C.needsDepthTexture===!0&&C.setDepthTexture&&C.setDepthTexture(l)}},this.begin=function(x,f){if(m||x.toneMapping===Zr&&S.length===0)return!1;if(M=f,f!==null){let g=f.width,b=f.height;(s.width!==g||s.height!==b)&&this.setSize(g,b)}return w===!1&&x.setRenderTarget(s),p=x.toneMapping,x.toneMapping=Zr,!0},this.hasRenderPass=function(){return w},this.end=function(x){x.toneMapping=p,m=!0;let f=performance.now(),g=(f-T)/1e3;T=f;let b=s,L=o;for(let C=0;C<S.length;C++){let A=S[C];A.enabled!==!1&&(A.render(x,L,b,g),A.needsSwap!==!1&&(b=L,L=L===o?c:o))}if(y!==x.outputColorSpace||_!==x.toneMapping){y=x.outputColorSpace,_=x.toneMapping,d.defines={},st.getTransfer(y)===mt&&(d.defines.SRGB_TRANSFER="");let C=p_[_];C&&(d.defines[C]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=b.texture,x.setRenderTarget(M),x.render(h,v),M=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){s.dispose(),o!==null&&o.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var Mh=new gr,wh=new va(1,1),bh=new Uu(1),Th=new cu,Eh=new Kp,Ah=new Iu,Rh=[],Lh=[],Ch=new Float32Array(16),Ph=new Float32Array(9),Dh=new Float32Array(4);function wa(e,t,r){let i=e[0];if(i<=0||i>0)return e;let a=t*r,n=Rh[a];if(n===void 0&&(n=new Float32Array(a),Rh[a]=n),t!==0){i.toArray(n,0);for(let s=1,o=0;s!==t;++s)o+=r,e[s].toArray(n,o)}return n}function Ot(e,t){if(e.length!==t.length)return!1;for(let r=0,i=e.length;r<i;r++)if(e[r]!==t[r])return!1;return!0}function Ft(e,t){for(let r=0,i=t.length;r<i;r++)e[r]=t[r]}function xs(e,t){let r=Lh[t];r===void 0&&(r=new Int32Array(t),Lh[t]=r);for(let i=0;i!==t;++i)r[i]=e.allocateTextureUnit();return r}function g_(e,t){let r=this.cache;r[0]!==t&&(e.uniform1f(this.addr,t),r[0]=t)}function v_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),r[0]=t.x,r[1]=t.y);else{if(Ot(r,t))return;e.uniform2fv(this.addr,t),Ft(r,t)}}function __(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),r[0]=t.x,r[1]=t.y,r[2]=t.z);else if(t.r!==void 0)(r[0]!==t.r||r[1]!==t.g||r[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),r[0]=t.r,r[1]=t.g,r[2]=t.b);else{if(Ot(r,t))return;e.uniform3fv(this.addr,t),Ft(r,t)}}function y_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z||r[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),r[0]=t.x,r[1]=t.y,r[2]=t.z,r[3]=t.w);else{if(Ot(r,t))return;e.uniform4fv(this.addr,t),Ft(r,t)}}function x_(e,t){let r=this.cache,i=t.elements;if(i===void 0){if(Ot(r,t))return;e.uniformMatrix2fv(this.addr,!1,t),Ft(r,t)}else{if(Ot(r,i))return;Dh.set(i),e.uniformMatrix2fv(this.addr,!1,Dh),Ft(r,i)}}function S_(e,t){let r=this.cache,i=t.elements;if(i===void 0){if(Ot(r,t))return;e.uniformMatrix3fv(this.addr,!1,t),Ft(r,t)}else{if(Ot(r,i))return;Ph.set(i),e.uniformMatrix3fv(this.addr,!1,Ph),Ft(r,i)}}function M_(e,t){let r=this.cache,i=t.elements;if(i===void 0){if(Ot(r,t))return;e.uniformMatrix4fv(this.addr,!1,t),Ft(r,t)}else{if(Ot(r,i))return;Ch.set(i),e.uniformMatrix4fv(this.addr,!1,Ch),Ft(r,i)}}function w_(e,t){let r=this.cache;t=Number(t),r[0]!==t&&(e.uniform1i(this.addr,t),r[0]=t)}function b_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),r[0]=t.x,r[1]=t.y);else{if(Ot(r,t))return;e.uniform2iv(this.addr,t),Ft(r,t)}}function T_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),r[0]=t.x,r[1]=t.y,r[2]=t.z);else{if(Ot(r,t))return;e.uniform3iv(this.addr,t),Ft(r,t)}}function E_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z||r[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),r[0]=t.x,r[1]=t.y,r[2]=t.z,r[3]=t.w);else{if(Ot(r,t))return;e.uniform4iv(this.addr,t),Ft(r,t)}}function A_(e,t){let r=this.cache;r[0]!==t&&(e.uniform1ui(this.addr,t),r[0]=t)}function R_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),r[0]=t.x,r[1]=t.y);else{if(Ot(r,t))return;e.uniform2uiv(this.addr,t),Ft(r,t)}}function L_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),r[0]=t.x,r[1]=t.y,r[2]=t.z);else{if(Ot(r,t))return;e.uniform3uiv(this.addr,t),Ft(r,t)}}function C_(e,t){let r=this.cache;if(t.x!==void 0)(r[0]!==t.x||r[1]!==t.y||r[2]!==t.z||r[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),r[0]=t.x,r[1]=t.y,r[2]=t.z,r[3]=t.w);else{if(Ot(r,t))return;e.uniform4uiv(this.addr,t),Ft(r,t)}}function Ss(e){return e.version===0&&(e.compareFunction=Jc,e.needsUpdate=!0),e}function P_(e,t,r){let i=this.cache,a=r.allocateTextureUnit();i[0]!==a&&(e.uniform1i(this.addr,a),i[0]=a);let n;this.type===e.SAMPLER_2D_SHADOW?n=Ss(wh):n=Mh,r.setTexture2D(t||n,a)}function D_(e,t,r){let i=this.cache,a=r.allocateTextureUnit();i[0]!==a&&(e.uniform1i(this.addr,a),i[0]=a),r.setTexture3D(t||Eh,a)}function N_(e,t,r){let i=this.cache,a=r.allocateTextureUnit();i[0]!==a&&(e.uniform1i(this.addr,a),i[0]=a);let n;this.type===e.SAMPLER_CUBE_SHADOW?n=Ss(bh):n=Ah,r.setTextureCube(t||n,a)}function I_(e,t,r){let i=this.cache,a=r.allocateTextureUnit();i[0]!==a&&(e.uniform1i(this.addr,a),i[0]=a),r.setTexture2DArray(t||Th,a)}function U_(e){switch(e){case 5126:return g_;case 35664:return v_;case 35665:return __;case 35666:return y_;case 35674:return x_;case 35675:return S_;case 35676:return M_;case 5124:case 35670:return w_;case 35667:case 35671:return b_;case 35668:case 35672:return T_;case 35669:case 35673:return E_;case 5125:return A_;case 36294:return R_;case 36295:return L_;case 36296:return C_;case 35678:case 36198:case 36298:case 36306:case 35682:return P_;case 35679:case 36299:case 36307:return D_;case 35680:case 36300:case 36308:case 36293:return N_;case 36289:case 36303:case 36311:case 36292:return I_}}function O_(e,t){e.uniform1fv(this.addr,t)}function F_(e,t){let r=wa(t,this.size,2);e.uniform2fv(this.addr,r)}function k_(e,t){let r=wa(t,this.size,3);e.uniform3fv(this.addr,r)}function B_(e,t){let r=wa(t,this.size,4);e.uniform4fv(this.addr,r)}function z_(e,t){let r=wa(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,r)}function G_(e,t){let r=wa(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,r)}function H_(e,t){let r=wa(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,r)}function V_(e,t){e.uniform1iv(this.addr,t)}function W_(e,t){e.uniform2iv(this.addr,t)}function q_(e,t){e.uniform3iv(this.addr,t)}function X_(e,t){e.uniform4iv(this.addr,t)}function j_(e,t){e.uniform1uiv(this.addr,t)}function $_(e,t){e.uniform2uiv(this.addr,t)}function Y_(e,t){e.uniform3uiv(this.addr,t)}function K_(e,t){e.uniform4uiv(this.addr,t)}function Z_(e,t,r){let i=this.cache,a=t.length,n=xs(r,a);Ot(i,n)||(e.uniform1iv(this.addr,n),Ft(i,n));let s;this.type===e.SAMPLER_2D_SHADOW?s=Ss(wh):s=Mh;for(let o=0;o!==a;++o)r.setTexture2D(t[o]||s,n[o])}function J_(e,t,r){let i=this.cache,a=t.length,n=xs(r,a);Ot(i,n)||(e.uniform1iv(this.addr,n),Ft(i,n));for(let s=0;s!==a;++s)r.setTexture3D(t[s]||Eh,n[s])}function Q_(e,t,r){let i=this.cache,a=t.length,n=xs(r,a);Ot(i,n)||(e.uniform1iv(this.addr,n),Ft(i,n));let s;this.type===e.SAMPLER_CUBE_SHADOW?s=Ss(bh):s=Ah;for(let o=0;o!==a;++o)r.setTextureCube(t[o]||s,n[o])}function ey(e,t,r){let i=this.cache,a=t.length,n=xs(r,a);Ot(i,n)||(e.uniform1iv(this.addr,n),Ft(i,n));for(let s=0;s!==a;++s)r.setTexture2DArray(t[s]||Th,n[s])}function ty(e){switch(e){case 5126:return O_;case 35664:return F_;case 35665:return k_;case 35666:return B_;case 35674:return z_;case 35675:return G_;case 35676:return H_;case 5124:case 35670:return V_;case 35667:case 35671:return W_;case 35668:case 35672:return q_;case 35669:case 35673:return X_;case 5125:return j_;case 36294:return $_;case 36295:return Y_;case 36296:return K_;case 35678:case 36198:case 36298:case 36306:case 35682:return Z_;case 35679:case 36299:case 36307:return J_;case 35680:case 36300:case 36308:case 36293:return Q_;case 36289:case 36303:case 36311:case 36292:return ey}}var ry=class{constructor(e,t,r){this.id=e,this.addr=r,this.cache=[],this.type=t.type,this.setValue=U_(t.type)}},iy=class{constructor(e,t,r){this.id=e,this.addr=r,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ty(t.type)}},ay=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,r){let i=this.seq;for(let a=0,n=i.length;a!==n;++a){let s=i[a];s.setValue(e,t[s.id],r)}}},Pl=/(\w+)(\])?(\[|\.)?/g;function Nh(e,t){e.seq.push(t),e.map[t.id]=t}function ny(e,t,r){let i=e.name,a=i.length;for(Pl.lastIndex=0;;){let n=Pl.exec(i),s=Pl.lastIndex,o=n[1],c=n[2]==="]",l=n[3];if(c&&(o=o|0),l===void 0||l==="["&&s+2===a){Nh(r,l===void 0?new ry(o,e,t):new iy(o,e,t));break}else{let u=r.map[o];u===void 0&&(u=new ay(o),Nh(r,u)),r=u}}}var Ms=class{constructor(e,t){this.seq=[],this.map={};let r=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let n=0;n<r;++n){let s=e.getActiveUniform(t,n),o=e.getUniformLocation(t,s.name);ny(s,o,this)}let i=[],a=[];for(let n of this.seq)n.type===e.SAMPLER_2D_SHADOW||n.type===e.SAMPLER_CUBE_SHADOW||n.type===e.SAMPLER_2D_ARRAY_SHADOW?i.push(n):a.push(n);i.length>0&&(this.seq=i.concat(a))}setValue(e,t,r,i){let a=this.map[t];a!==void 0&&a.setValue(e,r,i)}setOptional(e,t,r){let i=t[r];i!==void 0&&this.setValue(e,r,i)}static upload(e,t,r,i){for(let a=0,n=t.length;a!==n;++a){let s=t[a],o=r[s.id];o.needsUpdate!==!1&&s.setValue(e,o.value,i)}}static seqWithValue(e,t){let r=[];for(let i=0,a=e.length;i!==a;++i){let n=e[i];n.id in t&&r.push(n)}return r}};function Ih(e,t,r){let i=e.createShader(t);return e.shaderSource(i,r),e.compileShader(i),i}var sy=37297,oy=0;function ly(e,t){let r=e.split(`
`),i=[],a=Math.max(t-6,0),n=Math.min(t+6,r.length);for(let s=a;s<n;s++){let o=s+1;i.push(`${o===t?">":" "} ${o}: ${r[s]}`)}return i.join(`
`)}var Uh=new Je;function cy(e){st._getMatrix(Uh,st.workingColorSpace,e);let t=`mat3( ${Uh.elements.map(r=>r.toFixed(4))} )`;switch(st.getTransfer(e)){case Bn:return[t,"LinearTransferOETF"];case mt:return[t,"sRGBTransferOETF"];default:return Ke("WebGLProgram: Unsupported color space: ",e),[t,"LinearTransferOETF"]}}function Oh(e,t,r){let i=e.getShaderParameter(t,e.COMPILE_STATUS),a=(e.getShaderInfoLog(t)||"").trim();if(i&&a==="")return"";let n=/ERROR: 0:(\d+)/.exec(a);if(n){let s=parseInt(n[1]);return r.toUpperCase()+`

`+a+`

`+ly(e.getShaderSource(t),s)}else return a}function uy(e,t){let r=cy(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${r[1]}( vec4( ${r[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var hy={[Oc]:"Linear",[Fc]:"Reinhard",[kc]:"Cineon",[ro]:"ACESFilmic",[zc]:"AgX",[Gc]:"Neutral",[Bc]:"Custom"};function dy(e,t){let r=hy[t];return r===void 0?(Ke("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+e+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+e+"( vec3 color ) { return "+r+"ToneMapping( color ); }"}var ws=new D;function fy(){st.getLuminanceCoefficients(ws);let e=ws.x.toFixed(4),t=ws.y.toFixed(4),r=ws.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${t}, ${r} );`,"	return dot( weights, rgb );","}"].join(`
`)}function py(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(on).join(`
`)}function my(e){let t=[];for(let r in e){let i=e[r];i!==!1&&t.push("#define "+r+" "+i)}return t.join(`
`)}function gy(e,t){let r={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let a=0;a<i;a++){let n=e.getActiveAttrib(t,a),s=n.name,o=1;n.type===e.FLOAT_MAT2&&(o=2),n.type===e.FLOAT_MAT3&&(o=3),n.type===e.FLOAT_MAT4&&(o=4),r[s]={type:n.type,location:e.getAttribLocation(t,s),locationSize:o}}return r}function on(e){return e!==""}function Fh(e,t){let r=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,r).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function kh(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var vy=/^[ \t]*#include +<([\w\d./]+)>/gm;function Dl(e){return e.replace(vy,_y)}function _y(e,t){let r=rt[t];if(r===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return Dl(r)}var yy=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Bh(e){return e.replace(yy,xy)}function xy(e,t,r,i){let a="";for(let n=parseInt(t);n<parseInt(r);n++)a+=i.replace(/\[\s*i\s*\]/g,"[ "+n+" ]").replace(/UNROLLED_LOOP_INDEX/g,n);return a}function zh(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision==="highp"?t+=`
#define HIGH_PRECISION`:e.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:e.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var Sy={[Rn]:"SHADOWMAP_TYPE_PCF",[Ia]:"SHADOWMAP_TYPE_VSM"};function My(e){return Sy[e.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var wy={[Pi]:"ENVMAP_MODE_REFRACTION"};function by(e){return e.envMap===!1?"ENVMAP_MODE_REFLECTION":wy[e.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Ty={[Uc]:"ENVMAP_BLENDING_MULTIPLY",[pp]:"ENVMAP_BLENDING_MIX",[mp]:"ENVMAP_BLENDING_ADD"};function Ey(e){return e.envMap===!1?"ENVMAP_BLENDING_NONE":Ty[e.combine]||"ENVMAP_BLENDING_NONE"}function Ay(e,t,r,i){let a=e.getContext(),n=r.defines,s=r.vertexShader,o=r.fragmentShader,c=My(r),l=r.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",u=by(r),d=Ey(r),h=py(r),v=my(n),y=a.createProgram(),_,m,p=r.glslVersion?"#version "+r.glslVersion+`
`:"";r.isRawShaderMaterial?(_=["#define SHADER_TYPE "+r.shaderType,"#define SHADER_NAME "+r.shaderName,v].filter(on).join(`
`),_.length>0&&(_+=`
`),m=["#define SHADER_TYPE "+r.shaderType,"#define SHADER_NAME "+r.shaderName,v].filter(on).join(`
`),m.length>0&&(m+=`
`)):(_=[zh(r),"#define SHADER_TYPE "+r.shaderType,"#define SHADER_NAME "+r.shaderName,v,r.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",r.batching?"#define USE_BATCHING":"",r.batchingColor?"#define USE_BATCHING_COLOR":"",r.instancing?"#define USE_INSTANCING":"",r.instancingColor?"#define USE_INSTANCING_COLOR":"",r.instancingMorph?"#define USE_INSTANCING_MORPH":"",r.useFog&&r.fog?"#define USE_FOG":"",r.useFog&&r.fogExp2?"#define FOG_EXP2":"",r.map?"#define USE_MAP":"",r.envMap?"#define USE_ENVMAP":"",r.envMap?"#define "+u:"",r.lightMap?"#define USE_LIGHTMAP":"",r.aoMap?"#define USE_AOMAP":"",r.bumpMap?"#define USE_BUMPMAP":"",r.normalMap?"#define USE_NORMALMAP":"",r.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",r.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",r.displacementMap?"#define USE_DISPLACEMENTMAP":"",r.emissiveMap?"#define USE_EMISSIVEMAP":"",r.anisotropy?"#define USE_ANISOTROPY":"",r.anisotropyMap?"#define USE_ANISOTROPYMAP":"",r.clearcoatMap?"#define USE_CLEARCOATMAP":"",r.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",r.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",r.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",r.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",r.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",r.specularMap?"#define USE_SPECULARMAP":"",r.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",r.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",r.roughnessMap?"#define USE_ROUGHNESSMAP":"",r.metalnessMap?"#define USE_METALNESSMAP":"",r.alphaMap?"#define USE_ALPHAMAP":"",r.alphaHash?"#define USE_ALPHAHASH":"",r.transmission?"#define USE_TRANSMISSION":"",r.transmissionMap?"#define USE_TRANSMISSIONMAP":"",r.thicknessMap?"#define USE_THICKNESSMAP":"",r.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",r.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",r.mapUv?"#define MAP_UV "+r.mapUv:"",r.alphaMapUv?"#define ALPHAMAP_UV "+r.alphaMapUv:"",r.lightMapUv?"#define LIGHTMAP_UV "+r.lightMapUv:"",r.aoMapUv?"#define AOMAP_UV "+r.aoMapUv:"",r.emissiveMapUv?"#define EMISSIVEMAP_UV "+r.emissiveMapUv:"",r.bumpMapUv?"#define BUMPMAP_UV "+r.bumpMapUv:"",r.normalMapUv?"#define NORMALMAP_UV "+r.normalMapUv:"",r.displacementMapUv?"#define DISPLACEMENTMAP_UV "+r.displacementMapUv:"",r.metalnessMapUv?"#define METALNESSMAP_UV "+r.metalnessMapUv:"",r.roughnessMapUv?"#define ROUGHNESSMAP_UV "+r.roughnessMapUv:"",r.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+r.anisotropyMapUv:"",r.clearcoatMapUv?"#define CLEARCOATMAP_UV "+r.clearcoatMapUv:"",r.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+r.clearcoatNormalMapUv:"",r.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+r.clearcoatRoughnessMapUv:"",r.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+r.diffuseRoughnessMapUv:"",r.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+r.iridescenceMapUv:"",r.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+r.iridescenceThicknessMapUv:"",r.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+r.sheenColorMapUv:"",r.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+r.sheenRoughnessMapUv:"",r.specularMapUv?"#define SPECULARMAP_UV "+r.specularMapUv:"",r.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+r.specularColorMapUv:"",r.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+r.specularIntensityMapUv:"",r.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+r.transmissionMapUv:"",r.thicknessMapUv?"#define THICKNESSMAP_UV "+r.thicknessMapUv:"",r.vertexTangents&&r.flatShading===!1?"#define USE_TANGENT":"",r.vertexNormals?"#define HAS_NORMAL":"",r.vertexColors?"#define USE_COLOR":"",r.vertexAlphas?"#define USE_COLOR_ALPHA":"",r.vertexUv1s?"#define USE_UV1":"",r.vertexUv2s?"#define USE_UV2":"",r.vertexUv3s?"#define USE_UV3":"",r.pointsUvs?"#define USE_POINTS_UV":"",r.flatShading?"#define FLAT_SHADED":"",r.skinning?"#define USE_SKINNING":"",r.morphTargets?"#define USE_MORPHTARGETS":"",r.morphNormals&&r.flatShading===!1?"#define USE_MORPHNORMALS":"",r.morphColors?"#define USE_MORPHCOLORS":"",r.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+r.morphTextureStride:"",r.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+r.morphTargetsCount:"",r.doubleSided?"#define DOUBLE_SIDED":"",r.flipSided?"#define FLIP_SIDED":"",r.shadowMapEnabled?"#define USE_SHADOWMAP":"",r.shadowMapEnabled?"#define "+c:"",r.sizeAttenuation?"#define USE_SIZEATTENUATION":"",r.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",r.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(on).join(`
`),m=[zh(r),"#define SHADER_TYPE "+r.shaderType,"#define SHADER_NAME "+r.shaderName,v,r.useFog&&r.fog?"#define USE_FOG":"",r.useFog&&r.fogExp2?"#define FOG_EXP2":"",r.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",r.map?"#define USE_MAP":"",r.matcap?"#define USE_MATCAP":"",r.envMap?"#define USE_ENVMAP":"",r.envMap?"#define "+l:"",r.envMap?"#define "+u:"",r.envMap?"#define "+d:"",r.envMapPMREM?"#define ENVMAP_MAX_LOD "+r.envMapMaxLod+".0":"",r.envMapPMREM?"#define ENVMAP_SIZE "+r.envMapSize+".0":"",r.lightMap?"#define USE_LIGHTMAP":"",r.aoMap?"#define USE_AOMAP":"",r.bumpMap?"#define USE_BUMPMAP":"",r.normalMap?"#define USE_NORMALMAP":"",r.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",r.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",r.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",r.emissiveMap?"#define USE_EMISSIVEMAP":"",r.anisotropy?"#define USE_ANISOTROPY":"",r.anisotropyMap?"#define USE_ANISOTROPYMAP":"",r.clearcoat?"#define USE_CLEARCOAT":"",r.clearcoatMap?"#define USE_CLEARCOATMAP":"",r.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",r.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",r.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",r.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",r.dispersion?"#define USE_DISPERSION":"",r.retroreflection?"#define USE_RETROREFLECTION":"",r.iridescence?"#define USE_IRIDESCENCE":"",r.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",r.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",r.specularMap?"#define USE_SPECULARMAP":"",r.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",r.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",r.roughnessMap?"#define USE_ROUGHNESSMAP":"",r.metalnessMap?"#define USE_METALNESSMAP":"",r.alphaMap?"#define USE_ALPHAMAP":"",r.alphaTest?"#define USE_ALPHATEST":"",r.alphaHash?"#define USE_ALPHAHASH":"",r.sheen?"#define USE_SHEEN":"",r.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",r.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",r.transmission?"#define USE_TRANSMISSION":"",r.transmissionMap?"#define USE_TRANSMISSIONMAP":"",r.thicknessMap?"#define USE_THICKNESSMAP":"",r.vertexTangents&&r.flatShading===!1?"#define USE_TANGENT":"",r.vertexColors||r.instancingColor?"#define USE_COLOR":"",r.vertexAlphas||r.batchingColor?"#define USE_COLOR_ALPHA":"",r.vertexUv1s?"#define USE_UV1":"",r.vertexUv2s?"#define USE_UV2":"",r.vertexUv3s?"#define USE_UV3":"",r.pointsUvs?"#define USE_POINTS_UV":"",r.gradientMap?"#define USE_GRADIENTMAP":"",r.flatShading?"#define FLAT_SHADED":"",r.doubleSided?"#define DOUBLE_SIDED":"",r.flipSided?"#define FLIP_SIDED":"",r.shadowMapEnabled?"#define USE_SHADOWMAP":"",r.shadowMapEnabled?"#define "+c:"",r.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",r.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",r.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",r.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",r.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",r.toneMapping!==Zr?"#define TONE_MAPPING":"",r.toneMapping!==Zr?rt.tonemapping_pars_fragment:"",r.toneMapping!==Zr?dy("toneMapping",r.toneMapping):"",r.dithering?"#define DITHERING":"",r.opaque?"#define OPAQUE":"",rt.colorspace_pars_fragment,uy("linearToOutputTexel",r.outputColorSpace),fy(),r.useDepthPacking?"#define DEPTH_PACKING "+r.depthPacking:"",`
`].filter(on).join(`
`)),s=Dl(s),s=Fh(s,r),s=kh(s,r),o=Dl(o),o=Fh(o,r),o=kh(o,r),s=Bh(s),o=Bh(o),r.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,_=[h,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,m=["#define varying in",r.glslVersion===Qc?"":"layout(location = 0) out highp vec4 pc_fragColor;",r.glslVersion===Qc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let M=p+_+s,S=p+m+o,w=Ih(a,a.VERTEX_SHADER,M),T=Ih(a,a.FRAGMENT_SHADER,S);a.attachShader(y,w),a.attachShader(y,T),r.index0AttributeName!==void 0?a.bindAttribLocation(y,0,r.index0AttributeName):r.hasPositionAttribute===!0&&a.bindAttribLocation(y,0,"position"),a.linkProgram(y);function x(L){if(e.debug.checkShaderErrors){let C=a.getProgramInfoLog(y)||"",A=a.getShaderInfoLog(w)||"",P=a.getShaderInfoLog(T)||"",I=C.trim(),O=A.trim(),G=P.trim(),B=!0,X=!0;if(a.getProgramParameter(y,a.LINK_STATUS)===!1)if(B=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(a,y,w,T);else{let V=Oh(a,w,"vertex"),j=Oh(a,T,"fragment");dt("WebGLProgram: Shader Error "+a.getError()+" - VALIDATE_STATUS "+a.getProgramParameter(y,a.VALIDATE_STATUS)+`

Material Name: `+L.name+`
Material Type: `+L.type+`

Program Info Log: `+I+`
`+V+`
`+j)}else I!==""?Ke("WebGLProgram: Program Info Log:",I):(O===""||G==="")&&(X=!1);X&&(L.diagnostics={runnable:B,programLog:I,vertexShader:{log:O,prefix:_},fragmentShader:{log:G,prefix:m}})}a.deleteShader(w),a.deleteShader(T),f=new Ms(a,y),g=gy(a,y)}let f;this.getUniforms=function(){return f===void 0&&x(this),f};let g;this.getAttributes=function(){return g===void 0&&x(this),g};let b=r.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return b===!1&&(b=a.getProgramParameter(y,sy)),b},this.destroy=function(){i.releaseStatesOfProgram(this),a.deleteProgram(y),this.program=void 0},this.type=r.shaderType,this.name=r.shaderName,this.id=oy++,this.cacheKey=t,this.usedTimes=1,this.program=y,this.vertexShader=w,this.fragmentShader=T,this}var Ry=0,Ly=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,r){let i=this._getShaderCacheForMaterial(e);return i.has(t)===!1&&(i.add(t),t.usedTimes++),i.has(r)===!1&&(i.add(r),r.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let r of t)r.usedTimes--,r.usedTimes===0&&this.shaderCache.delete(r.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,r=t.get(e);return r===void 0&&(r=new Set,t.set(e,r)),r}_getShaderStage(e){let t=this.shaderCache,r=t.get(e);return r===void 0&&(r=new Cy(e),t.set(e,r)),r}},Cy=class{constructor(e){this.id=Ry++,this.code=e,this.usedTimes=0}};function Py(e){return e===Di||e===On||e===Fn}function Dy(e,t,r,i,a,n){let s=new Jo,o=new Ly,c=new Set,l=[],u=new Map,d=i.logarithmicDepthBuffer,h={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function v(f){return c.add(f),f===0?"uv":`uv${f}`}function y(f,g,b,L,C,A){let P=L.fog,I=C.geometry,O=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?L.environment:null,G=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,B=t.get(f.envMap||O,G),X=h[f.type],V=i.precision;f.precision!==null&&(V=i.getMaxPrecision(f.precision),V!==f.precision&&Ke("WebGLProgram.getParameters:",f.precision,"not supported, using",V,"instead."));let j=I.morphAttributes.position||I.morphAttributes.normal||I.morphAttributes.color,ce=j!==void 0?j.length:0,pe=0;I.morphAttributes.position!==void 0&&(pe=1),I.morphAttributes.normal!==void 0&&(pe=2),I.morphAttributes.color!==void 0&&(pe=3);let Z,te,Ce,Ie;if(X){let Le=Hr[X];Z=Le.vertexShader,te=Le.fragmentShader}else{Z=f.vertexShader,te=f.fragmentShader;let Le=o.getVertexShaderStage(f),ot=o.getFragmentShaderStage(f);o.update(f,Le,ot),Ce=Le.id,Ie=ot.id}let ke=e.getRenderTarget(),fe=e.state.buffers.depth.getReversed(),$e=C.isInstancedMesh===!0,it=C.isBatchedMesh===!0,Fe=!!f.map,ze=!!f.matcap,ue=!!B,me=ue&&B.isPMREMTexture===!0,he=!!f.aoMap,Ee=!!f.lightMap,Pe=!!f.bumpMap&&f.wireframe===!1,xe=!!f.normalMap,Ue=!!f.displacementMap,Y=!!f.emissiveMap,ie=!!f.metalnessMap,Ae=!!f.roughnessMap,k=f.anisotropy>0,pt=f.clearcoat>0,Ve=f.diffuseRoughness>0,et=f.dispersion>0,de=f.retroreflectivity>0,nt=f.iridescence>0,We=f.sheen>0,je=f.transmission>0,At=k&&!!f.anisotropyMap,N=pt&&!!f.clearcoatMap,E=pt&&!!f.clearcoatNormalMap,W=pt&&!!f.clearcoatRoughnessMap,ae=Ve&&!!f.diffuseRoughnessMap,J=nt&&!!f.iridescenceMap,ye=nt&&!!f.iridescenceThicknessMap,_e=We&&!!f.sheenColorMap,H=We&&!!f.sheenRoughnessMap,se=!!f.specularMap,Te=!!f.specularColorMap,He=!!f.specularIntensityMap,U=je&&!!f.transmissionMap,le=je&&!!f.thicknessMap,ne=!!f.gradientMap,ve=!!f.alphaMap,De=f.alphaTest>0,Re=!!f.alphaHash,oe=!!f.extensions,qe=Zr;f.toneMapped&&(ke===null||ke.isXRRenderTarget===!0)&&(qe=e.toneMapping);let at=me?B.isCompressedCubeTexture?B.image[0].mipmaps:B.mipmaps:null,Xe={shaderID:X,shaderType:f.type,shaderName:f.name,vertexShader:Z,fragmentShader:te,defines:f.defines,customVertexShaderID:Ce,customFragmentShaderID:Ie,isRawShaderMaterial:f.isRawShaderMaterial===!0,glslVersion:f.glslVersion,precision:V,batching:it,batchingColor:it&&C._colorsTexture!==null,instancing:$e,instancingColor:$e&&C.instanceColor!==null,instancingMorph:$e&&C.morphTexture!==null,outputColorSpace:ke===null?e.outputColorSpace:ke.isXRRenderTarget===!0?ke.texture.colorSpace:st.workingColorSpace,alphaToCoverage:!!f.alphaToCoverage,map:Fe,matcap:ze,envMap:ue,envMapMode:ue&&B.mapping,envMapPMREM:me,envMapMaxLod:me?at.length-1:null,envMapSize:me?at[0].width:null,aoMap:he,lightMap:Ee,bumpMap:Pe,normalMap:xe,displacementMap:Ue,emissiveMap:Y,normalMapObjectSpace:xe&&f.normalMapType===_p,normalMapTangentSpace:xe&&f.normalMapType===Vo,packedNormalMap:xe&&f.normalMapType===Vo&&Py(f.normalMap.format),metalnessMap:ie,roughnessMap:Ae,anisotropy:k,anisotropyMap:At,clearcoat:pt,clearcoatMap:N,clearcoatNormalMap:E,clearcoatRoughnessMap:W,diffuseRoughness:Ve,diffuseRoughnessMap:ae,dispersion:et,retroreflection:de,iridescence:nt,iridescenceMap:J,iridescenceThicknessMap:ye,sheen:We,sheenColorMap:_e,sheenRoughnessMap:H,specularMap:se,specularColorMap:Te,specularIntensityMap:He,transmission:je,transmissionMap:U,thicknessMap:le,gradientMap:ne,opaque:f.transparent===!1&&f.blending===Ua&&f.alphaToCoverage===!1,alphaMap:ve,alphaTest:De,alphaHash:Re,combine:f.combine,mapUv:Fe&&v(f.map.channel),aoMapUv:he&&v(f.aoMap.channel),lightMapUv:Ee&&v(f.lightMap.channel),bumpMapUv:Pe&&v(f.bumpMap.channel),normalMapUv:xe&&v(f.normalMap.channel),displacementMapUv:Ue&&v(f.displacementMap.channel),emissiveMapUv:Y&&v(f.emissiveMap.channel),metalnessMapUv:ie&&v(f.metalnessMap.channel),roughnessMapUv:Ae&&v(f.roughnessMap.channel),anisotropyMapUv:At&&v(f.anisotropyMap.channel),clearcoatMapUv:N&&v(f.clearcoatMap.channel),clearcoatNormalMapUv:E&&v(f.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:W&&v(f.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:ae&&v(f.diffuseRoughnessMap.channel),iridescenceMapUv:J&&v(f.iridescenceMap.channel),iridescenceThicknessMapUv:ye&&v(f.iridescenceThicknessMap.channel),sheenColorMapUv:_e&&v(f.sheenColorMap.channel),sheenRoughnessMapUv:H&&v(f.sheenRoughnessMap.channel),specularMapUv:se&&v(f.specularMap.channel),specularColorMapUv:Te&&v(f.specularColorMap.channel),specularIntensityMapUv:He&&v(f.specularIntensityMap.channel),transmissionMapUv:U&&v(f.transmissionMap.channel),thicknessMapUv:le&&v(f.thicknessMap.channel),alphaMapUv:ve&&v(f.alphaMap.channel),vertexTangents:!!I.attributes.tangent&&(xe||k),vertexNormals:!!I.attributes.normal,vertexColors:f.vertexColors,vertexAlphas:f.vertexColors===!0&&!!I.attributes.color&&I.attributes.color.itemSize===4,pointsUvs:C.isPoints===!0&&!!I.attributes.uv&&(Fe||ve),fog:!!P,useFog:f.fog===!0,fogExp2:!!P&&P.isFogExp2,flatShading:f.wireframe===!1&&(f.flatShading===!0||I.attributes.normal===void 0&&xe===!1&&(f.isMeshLambertMaterial||f.isMeshPhongMaterial||f.isMeshStandardMaterial||f.isMeshPhysicalMaterial)),sizeAttenuation:f.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:fe,skinning:C.isSkinnedMesh===!0,hasPositionAttribute:I.attributes.position!==void 0,morphTargets:I.morphAttributes.position!==void 0,morphNormals:I.morphAttributes.normal!==void 0,morphColors:I.morphAttributes.color!==void 0,morphTargetsCount:ce,morphTextureStride:pe,numSunLights:g.sun.length,numDirLights:g.directional.length,numPointLights:g.point.length,numSpotLights:g.spot.length,numSpotLightMaps:g.spotLightMap.length,numRectAreaLights:g.rectArea.length,numHemiLights:g.hemi.length,numSunLightShadows:g.sunShadowMap.length,numDirLightShadows:g.directionalShadowMap.length,numPointLightShadows:g.pointShadowMap.length,numSpotLightShadows:g.spotShadowMap.length,numSpotLightShadowsWithMaps:g.numSpotLightShadowsWithMaps,numLightProbeGrids:A.filter(Le=>Le.texture!==null).length,numClippingPlanes:n.numPlanes,numClipIntersection:n.numIntersection,dithering:f.dithering,shadowMapEnabled:e.shadowMap.enabled&&b.length>0,shadowMapType:e.shadowMap.type,toneMapping:qe,decodeVideoTexture:Fe&&f.map.isVideoTexture===!0&&st.getTransfer(f.map.colorSpace)===mt,decodeVideoTextureEmissive:Y&&f.emissiveMap.isVideoTexture===!0&&st.getTransfer(f.emissiveMap.colorSpace)===mt,premultipliedAlpha:f.premultipliedAlpha,doubleSided:f.side===Wt,flipSided:f.side===Qt,useDepthPacking:f.depthPacking>=0,depthPacking:f.depthPacking||0,index0AttributeName:f.index0AttributeName,extensionClipCullDistance:oe&&f.extensions.clipCullDistance===!0&&r.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(oe&&f.extensions.multiDraw===!0||it)&&r.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:r.has("KHR_parallel_shader_compile"),customProgramCacheKey:f.customProgramCacheKey()};return Xe.vertexUv1s=c.has(1),Xe.vertexUv2s=c.has(2),Xe.vertexUv3s=c.has(3),c.clear(),Xe}function _(f){let g=[];if(f.shaderID?g.push(f.shaderID):(g.push(f.customVertexShaderID),g.push(f.customFragmentShaderID)),f.defines!==void 0)for(let b in f.defines)g.push(b),g.push(f.defines[b]);return f.isRawShaderMaterial===!1&&(m(g,f),p(g,f)),g.push(f.customProgramCacheKey),g.join()}function m(f,g){f.push(g.precision),f.push(g.outputColorSpace),f.push(g.envMapMode),f.push(g.envMapPMREM),f.push(g.envMapMaxLod),f.push(g.envMapSize),f.push(g.mapUv),f.push(g.alphaMapUv),f.push(g.lightMapUv),f.push(g.aoMapUv),f.push(g.bumpMapUv),f.push(g.normalMapUv),f.push(g.displacementMapUv),f.push(g.emissiveMapUv),f.push(g.metalnessMapUv),f.push(g.roughnessMapUv),f.push(g.anisotropyMapUv),f.push(g.clearcoatMapUv),f.push(g.clearcoatNormalMapUv),f.push(g.clearcoatRoughnessMapUv),f.push(g.diffuseRoughnessMapUv),f.push(g.iridescenceMapUv),f.push(g.iridescenceThicknessMapUv),f.push(g.sheenColorMapUv),f.push(g.sheenRoughnessMapUv),f.push(g.specularMapUv),f.push(g.specularColorMapUv),f.push(g.specularIntensityMapUv),f.push(g.transmissionMapUv),f.push(g.thicknessMapUv),f.push(g.combine),f.push(g.fogExp2),f.push(g.sizeAttenuation),f.push(g.morphTargetsCount),f.push(g.numSunLights),f.push(g.numDirLights),f.push(g.numPointLights),f.push(g.numSpotLights),f.push(g.numSpotLightMaps),f.push(g.numHemiLights),f.push(g.numRectAreaLights),f.push(g.numSunLightShadows),f.push(g.numDirLightShadows),f.push(g.numPointLightShadows),f.push(g.numSpotLightShadows),f.push(g.numSpotLightShadowsWithMaps),f.push(g.numLightProbeGrids),f.push(g.shadowMapType),f.push(g.toneMapping),f.push(g.numClippingPlanes),f.push(g.numClipIntersection),f.push(g.depthPacking)}function p(f,g){s.disableAll(),g.instancing&&s.enable(0),g.instancingColor&&s.enable(1),g.instancingMorph&&s.enable(2),g.matcap&&s.enable(3),g.envMap&&s.enable(4),g.normalMapObjectSpace&&s.enable(5),g.normalMapTangentSpace&&s.enable(6),g.clearcoat&&s.enable(7),g.iridescence&&s.enable(8),g.alphaTest&&s.enable(9),g.vertexColors&&s.enable(10),g.vertexAlphas&&s.enable(11),g.vertexUv1s&&s.enable(12),g.vertexUv2s&&s.enable(13),g.vertexUv3s&&s.enable(14),g.vertexTangents&&s.enable(15),g.anisotropy&&s.enable(16),g.alphaHash&&s.enable(17),g.batching&&s.enable(18),g.dispersion&&s.enable(19),g.retroreflection&&s.enable(24),g.diffuseRoughness&&s.enable(25),g.batchingColor&&s.enable(20),g.gradientMap&&s.enable(21),g.packedNormalMap&&s.enable(22),g.vertexNormals&&s.enable(23),f.push(s.mask),s.disableAll(),g.fog&&s.enable(0),g.useFog&&s.enable(1),g.flatShading&&s.enable(2),g.logarithmicDepthBuffer&&s.enable(3),g.reversedDepthBuffer&&s.enable(4),g.skinning&&s.enable(5),g.morphTargets&&s.enable(6),g.morphNormals&&s.enable(7),g.morphColors&&s.enable(8),g.premultipliedAlpha&&s.enable(9),g.shadowMapEnabled&&s.enable(10),g.doubleSided&&s.enable(11),g.flipSided&&s.enable(12),g.useDepthPacking&&s.enable(13),g.dithering&&s.enable(14),g.transmission&&s.enable(15),g.sheen&&s.enable(16),g.opaque&&s.enable(17),g.pointsUvs&&s.enable(18),g.decodeVideoTexture&&s.enable(19),g.decodeVideoTextureEmissive&&s.enable(20),g.alphaToCoverage&&s.enable(21),g.numLightProbeGrids>0&&s.enable(22),g.hasPositionAttribute&&s.enable(23),f.push(s.mask)}function M(f){let g=h[f.type],b;if(g){let L=Hr[g];b=Y0.clone(L.uniforms)}else b=f.uniforms;return b}function S(f,g){let b=u.get(g);return b!==void 0?++b.usedTimes:(b=new Ay(e,g,f,a),l.push(b),u.set(g,b)),b}function w(f){if(--f.usedTimes===0){let g=l.indexOf(f);l[g]=l[l.length-1],l.pop(),u.delete(f.cacheKey),f.destroy()}}function T(f){o.remove(f)}function x(){o.dispose()}return{getParameters:y,getProgramCacheKey:_,getUniforms:M,acquireProgram:S,releaseProgram:w,releaseShaderCache:T,programs:l,dispose:x}}function Ny(){let e=new WeakMap;function t(s){return e.has(s)}function r(s){let o=e.get(s);return o===void 0&&(o={},e.set(s,o)),o}function i(s){e.delete(s)}function a(s,o,c){e.get(s)[o]=c}function n(){e=new WeakMap}return{has:t,get:r,remove:i,update:a,dispose:n}}function Iy(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.materialVariant!==t.materialVariant?e.materialVariant-t.materialVariant:e.z!==t.z?e.z-t.z:e.id-t.id}function Gh(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function Hh(){let e=[],t=0,r=[],i=[],a=[];function n(){t=0,r.length=0,i.length=0,a.length=0}function s(h){let v=0;return h.isInstancedMesh&&(v+=2),h.isSkinnedMesh&&(v+=1),v}function o(h,v,y,_,m,p){let M=e[t];return M===void 0?(M={id:h.id,object:h,geometry:v,material:y,materialVariant:s(h),groupOrder:_,renderOrder:h.renderOrder,z:m,group:p},e[t]=M):(M.id=h.id,M.object=h,M.geometry=v,M.material=y,M.materialVariant=s(h),M.groupOrder=_,M.renderOrder=h.renderOrder,M.z=m,M.group=p),t++,M}function c(h,v,y,_,m,p,M){M.reversedDepth===!0&&(m=-m);let S=o(h,v,y,_,m,p);y.transmission>0?i.push(S):y.transparent===!0?a.push(S):r.push(S)}function l(h,v,y,_,m,p){let M=o(h,v,y,_,m,p);y.transmission>0?i.unshift(M):y.transparent===!0?a.unshift(M):r.unshift(M)}function u(h,v){r.length>1&&r.sort(h||Iy),i.length>1&&i.sort(v||Gh),a.length>1&&a.sort(v||Gh)}function d(){for(let h=t,v=e.length;h<v;h++){let y=e[h];if(y.id===null)break;y.id=null,y.object=null,y.geometry=null,y.material=null,y.group=null}}return{opaque:r,transmissive:i,transparent:a,init:n,push:c,unshift:l,finish:d,sort:u}}function Uy(){let e=new WeakMap;function t(i,a){let n=e.get(i),s;return n===void 0?(s=new Hh,e.set(i,[s])):a>=n.length?(s=new Hh,n.push(s)):s=n[a],s}function r(){e=new WeakMap}return{get:t,dispose:r}}function Oy(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let r;switch(t.type){case"SunLight":case"DirectionalLight":r={direction:new D,color:new Ze};break;case"SpotLight":r={position:new D,direction:new D,color:new Ze,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":r={position:new D,color:new Ze,distance:0,decay:0};break;case"HemisphereLight":r={direction:new D,skyColor:new Ze,groundColor:new Ze};break;case"RectAreaLight":r={color:new Ze,position:new D,halfWidth:new D,halfHeight:new D};break}return e[t.id]=r,r}}}function Fy(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let r;switch(t.type){case"SunLight":case"DirectionalLight":r={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new re};break;case"SpotLight":r={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new re};break;case"PointLight":r={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new re,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=r,r}}}var ky=0;function By(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function zy(e){let t=new Oy,r=Fy(),i={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},a=new D,n=new lt,s=new lt;function o(l){let u=0,d=0,h=0,v=0,y=0,_=0,m=0,p=0,M=0,S=0,w=0,T=0,x=0,f=0,g=0,b=0;l.sort(By);for(let C=0,A=l.length;C<A;C++){let P=l[C],I=P.color,O=P.intensity,G=P.distance,B=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===Di?B=P.shadow.map.texture:B=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)u+=I.r*O,d+=I.g*O,h+=I.b*O;else if(P.isSunLight){let X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let V=P.shadow,j=r.get(P);j.shadowIntensity=V.intensity,j.shadowBias=V.bias,j.shadowNormalBias=V.normalBias,j.shadowRadius=V.radius,j.shadowMapSize.copy(V.mapSize).multiply(V.getFrameExtents()),i.sunShadow[y]=j,i.sunShadowMap[y]=B;let ce=V.getViewportCount();for(let pe=0;pe<ce;pe++)i.sunShadowMatrix[_+pe]=V.getMatrix(pe),i.sunShadowCascade[_+pe]=V._cascadeData[pe];_+=ce,y++}i.sun[v]=X,v++}else if(P.isDirectionalLight){let X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let V=P.shadow,j=r.get(P);j.shadowIntensity=V.intensity,j.shadowBias=V.bias,j.shadowNormalBias=V.normalBias,j.shadowRadius=V.radius,j.shadowMapSize=V.mapSize,i.directionalShadow[m]=j,i.directionalShadowMap[m]=B,i.directionalShadowMatrix[m]=P.shadow.matrix,T++}i.directional[m]=X,m++}else if(P.isSpotLight){let X=t.get(P);X.position.setFromMatrixPosition(P.matrixWorld),X.color.copy(I).multiplyScalar(O),X.distance=G,X.coneCos=Math.cos(P.angle),X.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),X.decay=P.decay,i.spot[M]=X;let V=P.shadow;if(P.map&&(i.spotLightMap[g]=P.map,g++,V.updateMatrices(P),P.castShadow&&b++),i.spotLightMatrix[M]=V.matrix,P.castShadow){let j=r.get(P);j.shadowIntensity=V.intensity,j.shadowBias=V.bias,j.shadowNormalBias=V.normalBias,j.shadowRadius=V.radius,j.shadowMapSize=V.mapSize,i.spotShadow[M]=j,i.spotShadowMap[M]=B,f++}M++}else if(P.isRectAreaLight){let X=t.get(P);X.color.copy(I).multiplyScalar(O),X.halfWidth.set(P.width*.5,0,0),X.halfHeight.set(0,P.height*.5,0),i.rectArea[S]=X,S++}else if(P.isPointLight){let X=t.get(P);if(X.color.copy(P.color).multiplyScalar(P.intensity),X.distance=P.distance,X.decay=P.decay,P.castShadow){let V=P.shadow,j=r.get(P);j.shadowIntensity=V.intensity,j.shadowBias=V.bias,j.shadowNormalBias=V.normalBias,j.shadowRadius=V.radius,j.shadowMapSize=V.mapSize,j.shadowCameraNear=V.camera.near,j.shadowCameraFar=V.camera.far,i.pointShadow[p]=j,i.pointShadowMap[p]=B,i.pointShadowMatrix[p]=P.shadow.matrix,x++}i.point[p]=X,p++}else if(P.isHemisphereLight){let X=t.get(P);X.skyColor.copy(P.color).multiplyScalar(O),X.groundColor.copy(P.groundColor).multiplyScalar(O),i.hemi[w]=X,w++}}S>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=be.LTC_FLOAT_1,i.rectAreaLTC2=be.LTC_FLOAT_2):(i.rectAreaLTC1=be.LTC_HALF_1,i.rectAreaLTC2=be.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=d,i.ambient[2]=h;let L=i.hash;(L.sunLength!==v||L.directionalLength!==m||L.pointLength!==p||L.spotLength!==M||L.rectAreaLength!==S||L.hemiLength!==w||L.numSunShadows!==y||L.numDirectionalShadows!==T||L.numPointShadows!==x||L.numSpotShadows!==f||L.numSpotMaps!==g)&&(i.sun.length=v,i.directional.length=m,i.spot.length=M,i.rectArea.length=S,i.point.length=p,i.hemi.length=w,i.sunShadow.length=y,i.sunShadowMap.length=y,i.sunShadowMatrix.length=_,i.sunShadowCascade.length=_,i.directionalShadow.length=T,i.directionalShadowMap.length=T,i.directionalShadowMatrix.length=T,i.pointShadow.length=x,i.pointShadowMap.length=x,i.pointShadowMatrix.length=x,i.spotShadow.length=f,i.spotShadowMap.length=f,i.spotLightMatrix.length=f+g-b,i.spotLightMap.length=g,i.numSpotLightShadowsWithMaps=b,L.sunLength=v,L.directionalLength=m,L.pointLength=p,L.spotLength=M,L.rectAreaLength=S,L.hemiLength=w,L.numSunShadows=y,L.numDirectionalShadows=T,L.numPointShadows=x,L.numSpotShadows=f,L.numSpotMaps=g,i.version=ky++)}function c(l,u){let d=0,h=0,v=0,y=0,_=0,m=0,p=u.matrixWorldInverse;for(let M=0,S=l.length;M<S;M++){let w=l[M];if(w.isSunLight){let T=i.sun[d];T.direction.setFromMatrixPosition(w.matrixWorld),T.direction.transformDirection(p),d++}else if(w.isDirectionalLight){let T=i.directional[h];T.direction.setFromMatrixPosition(w.matrixWorld),a.setFromMatrixPosition(w.target.matrixWorld),T.direction.sub(a),T.direction.transformDirection(p),h++}else if(w.isSpotLight){let T=i.spot[y];T.position.setFromMatrixPosition(w.matrixWorld),T.position.applyMatrix4(p),T.direction.setFromMatrixPosition(w.matrixWorld),a.setFromMatrixPosition(w.target.matrixWorld),T.direction.sub(a),T.direction.transformDirection(p),y++}else if(w.isRectAreaLight){let T=i.rectArea[_];T.position.setFromMatrixPosition(w.matrixWorld),T.position.applyMatrix4(p),s.identity(),n.copy(w.matrixWorld),n.premultiply(p),s.extractRotation(n),T.halfWidth.set(w.width*.5,0,0),T.halfHeight.set(0,w.height*.5,0),T.halfWidth.applyMatrix4(s),T.halfHeight.applyMatrix4(s),_++}else if(w.isPointLight){let T=i.point[v];T.position.setFromMatrixPosition(w.matrixWorld),T.position.applyMatrix4(p),v++}else if(w.isHemisphereLight){let T=i.hemi[m];T.direction.setFromMatrixPosition(w.matrixWorld),T.direction.transformDirection(p),m++}}}return{setup:o,setupView:c,state:i}}function Vh(e){let t=new zy(e),r=[],i=[],a=[];function n(d){u.camera=d,r.length=0,i.length=0,a.length=0}function s(d){d.isLightProbeGrid?a.push(d):r.push(d)}function o(d){i.push(d)}function c(){t.setup(r),a.sort((d,h)=>d.priority-h.priority||d.id-h.id)}function l(d){t.setupView(r,d)}let u={lightsArray:r,shadowsArray:i,lightProbeGridArray:a,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:n,state:u,setupLights:c,setupLightsView:l,pushLight:s,pushShadow:o}}function Gy(e){let t=new WeakMap;function r(a,n=0){let s=t.get(a),o;return s===void 0?(o=new Vh(e),t.set(a,[o])):n>=s.length?(o=new Vh(e),s.push(o)):o=s[n],o}function i(){t=new WeakMap}return{get:r,dispose:i}}var Hy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Vy=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Wy=[new D(1,0,0),new D(-1,0,0),new D(0,1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1)],qy=[new D(0,-1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1),new D(0,-1,0),new D(0,-1,0)],Wh=new lt,ln=new D,Nl=new D;function Xy(e,t,r){let i=new Za,a=new re,n=new re,s=new wt,o=new Q0,c=new em,l={},u=r.maxTextureSize,d={[Ci]:Qt,[Qt]:Ci,[Wt]:Wt},h=new Vi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new re},radius:{value:4}},vertexShader:Hy,fragmentShader:Vy}),v=h.clone();v.defines.HORIZONTAL_PASS=1;let y=new ar;y.setAttribute("position",new Rr(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new zt(y,h),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Rn;let p=this.type;this.render=function(x,f,g){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||x.length===0)return;this.type===Lc&&(Ke("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Rn);let b=e.getRenderTarget(),L=e.getActiveCubeFace(),C=e.getActiveMipmapLevel(),A=e.state;A.setBlending(ea),A.buffers.depth.getReversed()===!0?A.buffers.color.setClear(0,0,0,0):A.buffers.color.setClear(1,1,1,1),A.buffers.depth.setTest(!0),A.setScissorTest(!1);let P=p!==this.type;P&&f.traverse(function(I){I.material&&(Array.isArray(I.material)?I.material.forEach(O=>O.needsUpdate=!0):I.material.needsUpdate=!0)});for(let I=0,O=x.length;I<O;I++){let G=x[I],B=G.shadow;if(B===void 0){Ke("WebGLShadowMap:",G,"has no shadow.");continue}if(B.autoUpdate===!1&&B.needsUpdate===!1)continue;a.copy(B.mapSize);let X=B.getFrameExtents();a.multiply(X),n.copy(B.mapSize),(a.x>u||a.y>u)&&(a.x>u&&(n.x=Math.floor(u/X.x),a.x=n.x*X.x,B.mapSize.x=n.x),a.y>u&&(n.y=Math.floor(u/X.y),a.y=n.y*X.y,B.mapSize.y=n.y));let V=e.state.buffers.depth.getReversed();if(B.camera._reversedDepth=V,B.map===null||P===!0){if(B.map!==null&&(B.map.depthTexture!==null&&(B.map.depthTexture.dispose(),B.map.depthTexture=null),B.map.dispose()),this.type===Ia){if(G.isPointLight){Ke("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}B.map=new Fr(a.x,a.y,{format:Di,type:Ur,minFilter:ir,magFilter:ir,generateMipmaps:!1}),B.map.texture.name=G.name+".shadowMap",B.map.depthTexture=new va(a.x,a.y,mr),B.map.depthTexture.name=G.name+".shadowMapDepth",B.map.depthTexture.format=Qr,B.map.depthTexture.compareFunction=null,B.map.depthTexture.minFilter=Ct,B.map.depthTexture.magFilter=Ct}else G.isPointLight?(B.map=new Cl(a.x),B.map.depthTexture=new Uu(a.x,Ir)):(B.map=new Fr(a.x,a.y),B.map.depthTexture=new va(a.x,a.y,Ir)),B.map.depthTexture.name=G.name+".shadowMap",B.map.depthTexture.format=Qr,this.type===Rn?(B.map.depthTexture.compareFunction=V?Zc:Kc,B.map.depthTexture.minFilter=ir,B.map.depthTexture.magFilter=ir):(B.map.depthTexture.compareFunction=null,B.map.depthTexture.minFilter=Ct,B.map.depthTexture.magFilter=Ct);B.camera.updateProjectionMatrix()}B.map.isWebGLCubeRenderTarget!==!0&&(B.map.width!==a.x||B.map.height!==a.y)&&B.map.setSize(a.x,a.y);let j=B.map.isWebGLCubeRenderTarget?6:B.getViewportCount();G.isPointLight!==!0&&B.updateMatrices(G,g);let ce=(B.camera.layers.mask&4294967294)!==0?B.camera.layers:g.layers;for(let pe=0;pe<j;pe++){let Z=B.getCamera(pe);if(G.isPointLight){let te=B.camera,Ce=B.matrix,Ie=G.distance||te.far;Ie!==te.far&&(te.far=Ie,te.updateProjectionMatrix()),ln.setFromMatrixPosition(G.matrixWorld),te.position.copy(ln),Nl.copy(te.position),Nl.add(Wy[pe]),te.up.copy(qy[pe]),te.lookAt(Nl),te.updateMatrixWorld(),Ce.makeTranslation(-ln.x,-ln.y,-ln.z),Wh.multiplyMatrices(te.projectionMatrix,te.matrixWorldInverse),B._frustum.setFromProjectionMatrix(Wh,te.coordinateSystem,te.reversedDepth)}if(B.map.isWebGLCubeRenderTarget)e.setRenderTarget(B.map,pe),e.clear();else{pe===0&&(e.setRenderTarget(B.map),e.clear());let te=B.getViewport(pe);s.set(n.x*te.x,n.y*te.y,n.x*te.z,n.y*te.w),A.viewport(s)}i=B.getFrustum(pe),w(f,g,Z,G,ce,this.type)}B.isPointLightShadow!==!0&&this.type===Ia&&M(B,g),B.needsUpdate=!1}p=this.type,m.needsUpdate=!1,e.setRenderTarget(b,L,C)};function M(x,f){let g=t.update(_);h.defines.VSM_SAMPLES!==x.blurSamples&&(h.defines.VSM_SAMPLES=x.blurSamples,v.defines.VSM_SAMPLES=x.blurSamples,h.needsUpdate=!0,v.needsUpdate=!0),x.mapPass===null?x.mapPass=new Fr(a.x,a.y,{format:Di,type:Ur}):(x.mapPass.width!==x.map.width||x.mapPass.height!==x.map.height)&&x.mapPass.setSize(x.map.width,x.map.height),h.uniforms.shadow_pass.value=x.map.depthTexture,h.uniforms.resolution.value.set(x.map.width,x.map.height),h.uniforms.radius.value=x.radius,e.setRenderTarget(x.mapPass),e.clear(),e.renderBufferDirect(f,null,g,h,_,null),v.uniforms.shadow_pass.value=x.mapPass.texture,v.uniforms.resolution.value.set(x.map.width,x.map.height),v.uniforms.radius.value=x.radius,e.setRenderTarget(x.map),e.clear(),e.renderBufferDirect(f,null,g,v,_,null)}function S(x,f,g,b){let L=null,C=g.isPointLight===!0?x.customDistanceMaterial:x.customDepthMaterial;if(C!==void 0)L=C;else if(L=g.isPointLight===!0?c:o,e.localClippingEnabled&&f.clipShadows===!0&&Array.isArray(f.clippingPlanes)&&f.clippingPlanes.length!==0||f.displacementMap&&f.displacementScale!==0||f.alphaMap&&f.alphaTest>0||f.map&&f.alphaTest>0||f.alphaToCoverage===!0){let A=L.uuid,P=f.uuid,I=l[A];I===void 0&&(I={},l[A]=I);let O=I[P];O===void 0&&(O=L.clone(),I[P]=O,f.addEventListener("dispose",T)),L=O}if(L.visible=f.visible,L.wireframe=f.wireframe,b===Ia?L.side=f.shadowSide!==null?f.shadowSide:f.side:L.side=f.shadowSide!==null?f.shadowSide:d[f.side],L.alphaMap=f.alphaMap,L.alphaTest=f.alphaToCoverage===!0?.5:f.alphaTest,L.map=f.map,L.clipShadows=f.clipShadows,L.clippingPlanes=f.clippingPlanes,L.clipIntersection=f.clipIntersection,L.displacementMap=f.displacementMap,L.displacementScale=f.displacementScale,L.displacementBias=f.displacementBias,L.wireframeLinewidth=f.wireframeLinewidth,L.linewidth=f.linewidth,g.isPointLight===!0&&L.isMeshDistanceMaterial===!0){let A=e.properties.get(L);A.light=g}return L}function w(x,f,g,b,L,C){if(x.visible===!1)return;if(x.layers.test(L)&&(x.isMesh||x.isLine||x.isPoints)&&(x.castShadow||x.receiveShadow&&C===Ia)&&(!x.frustumCulled||x.intersectsFrustum(i))){x.modelViewMatrix.multiplyMatrices(g.matrixWorldInverse,x.matrixWorld);let P=t.update(x),I=x.material;if(Array.isArray(I)){let O=P.groups;for(let G=0,B=O.length;G<B;G++){let X=O[G],V=I[X.materialIndex];if(V&&V.visible){let j=S(x,V,b,C);x.onBeforeShadow(e,x,f,g,P,j,X),e.renderBufferDirect(g,null,P,j,x,X),x.onAfterShadow(e,x,f,g,P,j,X)}}}else if(I.visible){let O=S(x,I,b,C);x.onBeforeShadow(e,x,f,g,P,O,null),e.renderBufferDirect(g,null,P,O,x,null),x.onAfterShadow(e,x,f,g,P,O,null)}}let A=x.children;for(let P=0,I=A.length;P<I;P++)w(A[P],f,g,b,L,C)}function T(x){x.target.removeEventListener("dispose",T);for(let f in l){let g=l[f],b=x.target.uuid;b in g&&(g[b].dispose(),delete g[b])}}}function jy(e,t){function r(){let U=!1,le=new wt,ne=null,ve=new wt(0,0,0,0);return{setMask:function(De){ne!==De&&!U&&(e.colorMask(De,De,De,De),ne=De)},setLocked:function(De){U=De},setClear:function(De,Re,oe,qe,at){at===!0&&(De*=qe,Re*=qe,oe*=qe),le.set(De,Re,oe,qe),ve.equals(le)===!1&&(e.clearColor(De,Re,oe,qe),ve.copy(le))},reset:function(){U=!1,ne=null,ve.set(-1,0,0,0)}}}function i(){let U=!1,le=!1,ne=null,ve=null,De=null;return{setReversed:function(Re){if(le!==Re){let oe=t.get("EXT_clip_control");Re?oe.clipControlEXT(oe.LOWER_LEFT_EXT,oe.ZERO_TO_ONE_EXT):oe.clipControlEXT(oe.LOWER_LEFT_EXT,oe.NEGATIVE_ONE_TO_ONE_EXT),le=Re;let qe=De;De=null,this.setClear(qe)}},getReversed:function(){return le},setTest:function(Re){Re?fe(e.DEPTH_TEST):$e(e.DEPTH_TEST)},setMask:function(Re){ne!==Re&&!U&&(e.depthMask(Re),ne=Re)},setFunc:function(Re){if(le&&(Re=Lp[Re]),ve!==Re){switch(Re){case Ys:e.depthFunc(e.NEVER);break;case Ks:e.depthFunc(e.ALWAYS);break;case Zs:e.depthFunc(e.LESS);break;case Oa:e.depthFunc(e.LEQUAL);break;case Js:e.depthFunc(e.EQUAL);break;case Qs:e.depthFunc(e.GEQUAL);break;case eo:e.depthFunc(e.GREATER);break;case to:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}ve=Re}},setLocked:function(Re){U=Re},setClear:function(Re){De!==Re&&(De=Re,le&&(Re=1-Re),e.clearDepth(Re))},reset:function(){U=!1,ne=null,ve=null,De=null,le=!1}}}function a(){let U=!1,le=null,ne=null,ve=null,De=null,Re=null,oe=null,qe=null,at=null;return{setTest:function(Xe){U||(Xe?fe(e.STENCIL_TEST):$e(e.STENCIL_TEST))},setMask:function(Xe){le!==Xe&&!U&&(e.stencilMask(Xe),le=Xe)},setFunc:function(Xe,Le,ot){(ne!==Xe||ve!==Le||De!==ot)&&(e.stencilFunc(Xe,Le,ot),ne=Xe,ve=Le,De=ot)},setOp:function(Xe,Le,ot){(Re!==Xe||oe!==Le||qe!==ot)&&(e.stencilOp(Xe,Le,ot),Re=Xe,oe=Le,qe=ot)},setLocked:function(Xe){U=Xe},setClear:function(Xe){at!==Xe&&(e.clearStencil(Xe),at=Xe)},reset:function(){U=!1,le=null,ne=null,ve=null,De=null,Re=null,oe=null,qe=null,at=null}}}let n=new r,s=new i,o=new a,c={},l=new WeakMap,u={},d={},h={},v=new WeakMap,y=[],_=null,m=!1,p=null,M=null,S=null,w=null,T=null,x=null,f=null,g=new Ze(0,0,0),b=0,L=!1,C=null,A=null,P=null,I=null,O=null,G=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),B=!1,X=0,V=e.getParameter(e.VERSION);V.indexOf("WebGL")!==-1?(X=parseFloat(/^WebGL (\d)/.exec(V)[1]),B=X>=1):V.indexOf("OpenGL ES")!==-1&&(X=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),B=X>=2);let j=null,ce={},pe=e.getParameter(e.SCISSOR_BOX),Z=e.getParameter(e.VIEWPORT),te=new wt().fromArray(pe),Ce=new wt().fromArray(Z);function Ie(U,le,ne,ve){let De=new Uint8Array(4),Re=e.createTexture();e.bindTexture(U,Re),e.texParameteri(U,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(U,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let oe=0;oe<ne;oe++)U===e.TEXTURE_3D||U===e.TEXTURE_2D_ARRAY?e.texImage3D(le,0,e.RGBA,1,1,ve,0,e.RGBA,e.UNSIGNED_BYTE,De):e.texImage2D(le+oe,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,De);return Re}let ke={};ke[e.TEXTURE_2D]=Ie(e.TEXTURE_2D,e.TEXTURE_2D,1),ke[e.TEXTURE_CUBE_MAP]=Ie(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ke[e.TEXTURE_2D_ARRAY]=Ie(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ke[e.TEXTURE_3D]=Ie(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),s.setClear(1),o.setClear(0),fe(e.DEPTH_TEST),s.setFunc(Oa),xe(!1),Ue(Rc),fe(e.CULL_FACE),Ee(ea);function fe(U){u[U]!==!0&&(e.enable(U),u[U]=!0)}function $e(U){u[U]!==!1&&(e.disable(U),u[U]=!1)}function it(U,le){return U===e.FRAMEBUFFER?h[e.DRAW_FRAMEBUFFER]===le&&h[e.READ_FRAMEBUFFER]===le?!1:(e.bindFramebuffer(e.FRAMEBUFFER,le),h[e.DRAW_FRAMEBUFFER]=le,h[e.READ_FRAMEBUFFER]=le,!0):h[U]===le?!1:(e.bindFramebuffer(U,le),h[U]=le,!0)}function Fe(U){return U===e.FRAMEBUFFER&&(U=e.DRAW_FRAMEBUFFER),h[U]||null}function ze(U,le){let ne=y,ve=!1;if(U){ne=v.get(le),ne===void 0&&(ne=[],v.set(le,ne));let De=U.textures;if(ne.length!==De.length||ne[0]!==e.COLOR_ATTACHMENT0){for(let Re=0,oe=De.length;Re<oe;Re++)ne[Re]=e.COLOR_ATTACHMENT0+Re;ne.length=De.length,ve=!0}}else ne[0]!==e.BACK&&(ne[0]=e.BACK,ve=!0);ve&&e.drawBuffers(ne)}function ue(U){return _!==U?(e.useProgram(U),_=U,!0):!1}let me={[ta]:e.FUNC_ADD,[Zf]:e.FUNC_SUBTRACT,[Jf]:e.FUNC_REVERSE_SUBTRACT};me[Qf]=e.MIN,me[ep]=e.MAX;let he={[tp]:e.ZERO,[rp]:e.ONE,[ip]:e.SRC_COLOR,[Nc]:e.SRC_ALPHA,[cp]:e.SRC_ALPHA_SATURATE,[op]:e.DST_COLOR,[np]:e.DST_ALPHA,[ap]:e.ONE_MINUS_SRC_COLOR,[Ic]:e.ONE_MINUS_SRC_ALPHA,[lp]:e.ONE_MINUS_DST_COLOR,[sp]:e.ONE_MINUS_DST_ALPHA,[up]:e.CONSTANT_COLOR,[hp]:e.ONE_MINUS_CONSTANT_COLOR,[dp]:e.CONSTANT_ALPHA,[fp]:e.ONE_MINUS_CONSTANT_ALPHA};function Ee(U,le,ne,ve,De,Re,oe,qe,at,Xe){if(U===ea){m===!0&&($e(e.BLEND),m=!1);return}if(m===!1&&(fe(e.BLEND),m=!0),U!==Kf){if(U!==p||Xe!==L){if((M!==ta||T!==ta)&&(e.blendEquation(e.FUNC_ADD),M=ta,T=ta),Xe)switch(U){case Ua:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Cc:e.blendFunc(e.ONE,e.ONE);break;case Pc:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Dc:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:dt("WebGLState: Invalid blending: ",U);break}else switch(U){case Ua:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Cc:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case Pc:dt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Dc:dt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:dt("WebGLState: Invalid blending: ",U);break}S=null,w=null,x=null,f=null,g.set(0,0,0),b=0,p=U,L=Xe}return}De=De||le,Re=Re||ne,oe=oe||ve,(le!==M||De!==T)&&(e.blendEquationSeparate(me[le],me[De]),M=le,T=De),(ne!==S||ve!==w||Re!==x||oe!==f)&&(e.blendFuncSeparate(he[ne],he[ve],he[Re],he[oe]),S=ne,w=ve,x=Re,f=oe),(qe.equals(g)===!1||at!==b)&&(e.blendColor(qe.r,qe.g,qe.b,at),g.copy(qe),b=at),p=U,L=!1}function Pe(U,le){U.side===Wt?$e(e.CULL_FACE):fe(e.CULL_FACE);let ne=U.side===Qt;le&&(ne=!ne),xe(ne),U.blending===Ua&&U.transparent===!1?Ee(ea):Ee(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),s.setFunc(U.depthFunc),s.setTest(U.depthTest),s.setMask(U.depthWrite),n.setMask(U.colorWrite);let ve=U.stencilWrite;o.setTest(ve),ve&&(o.setMask(U.stencilWriteMask),o.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),o.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),ie(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?fe(e.SAMPLE_ALPHA_TO_COVERAGE):$e(e.SAMPLE_ALPHA_TO_COVERAGE)}function xe(U){C!==U&&(U?e.frontFace(e.CW):e.frontFace(e.CCW),C=U)}function Ue(U){U!==$f?(fe(e.CULL_FACE),U!==A&&(U===Rc?e.cullFace(e.BACK):U===Yf?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):$e(e.CULL_FACE),A=U}function Y(U){U!==P&&(B&&e.lineWidth(U),P=U)}function ie(U,le,ne){U?(fe(e.POLYGON_OFFSET_FILL),(I!==le||O!==ne)&&(I=le,O=ne,s.getReversed()&&(le=-le,ne=-ne),e.polygonOffset(le,ne))):$e(e.POLYGON_OFFSET_FILL)}function Ae(U){U?fe(e.SCISSOR_TEST):$e(e.SCISSOR_TEST)}function k(U){U===void 0&&(U=e.TEXTURE0+G-1),j!==U&&(e.activeTexture(U),j=U)}function pt(U,le,ne){ne===void 0&&(j===null?ne=e.TEXTURE0+G-1:ne=j);let ve=ce[ne];ve===void 0&&(ve={type:void 0,texture:void 0},ce[ne]=ve),(ve.type!==U||ve.texture!==le)&&(j!==ne&&(e.activeTexture(ne),j=ne),e.bindTexture(U,le||ke[U]),ve.type=U,ve.texture=le)}function Ve(){let U=ce[j];U!==void 0&&U.type!==void 0&&(e.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function et(){try{e.compressedTexImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function de(){try{e.compressedTexImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function nt(){try{e.texSubImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function We(){try{e.texSubImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function je(){try{e.compressedTexSubImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function At(){try{e.compressedTexSubImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function N(){try{e.texStorage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function E(){try{e.texStorage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function W(){try{e.texImage2D(...arguments)}catch(U){dt("WebGLState:",U)}}function ae(){try{e.texImage3D(...arguments)}catch(U){dt("WebGLState:",U)}}function J(U){return d[U]!==void 0?d[U]:e.getParameter(U)}function ye(U,le){d[U]!==le&&(e.pixelStorei(U,le),d[U]=le)}function _e(U){te.equals(U)===!1&&(e.scissor(U.x,U.y,U.z,U.w),te.copy(U))}function H(U){Ce.equals(U)===!1&&(e.viewport(U.x,U.y,U.z,U.w),Ce.copy(U))}function se(U,le){let ne=l.get(le);ne===void 0&&(ne=new WeakMap,l.set(le,ne));let ve=ne.get(U);ve===void 0&&(ve=e.getUniformBlockIndex(le,U.name),e.uniformBlockBinding(le,ve,ve),ne.set(U,ve))}function Te(U,le,ne){let ve=l.get(le).get(U);c[ve]!==ne&&(e.bindBufferBase(e.UNIFORM_BUFFER,ve,ne),c[ve]=ne)}function He(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),s.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},j=null,ce={},h={},c={},v=new WeakMap,y=[],_=null,m=!1,p=null,M=null,S=null,w=null,T=null,x=null,f=null,g=new Ze(0,0,0),b=0,L=!1,C=null,A=null,P=null,I=null,O=null,te.set(0,0,e.canvas.width,e.canvas.height),Ce.set(0,0,e.canvas.width,e.canvas.height),n.reset(),s.reset(),o.reset()}return{buffers:{color:n,depth:s,stencil:o},enable:fe,disable:$e,bindFramebuffer:it,getBoundFramebuffer:Fe,drawBuffers:ze,useProgram:ue,setBlending:Ee,setMaterial:Pe,setFlipSided:xe,setCullFace:Ue,setLineWidth:Y,setPolygonOffset:ie,setScissorTest:Ae,activeTexture:k,bindTexture:pt,unbindTexture:Ve,compressedTexImage2D:et,compressedTexImage3D:de,texImage2D:W,texImage3D:ae,pixelStorei:ye,getParameter:J,updateUBOMapping:se,uniformBlockBinding:Te,texStorage2D:N,texStorage3D:E,texSubImage2D:nt,texSubImage3D:We,compressedTexSubImage2D:je,compressedTexSubImage3D:At,scissor:_e,viewport:H,reset:He}}function $y(e,t,r,i,a,n,s){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new re,u=new WeakMap,d=new Set,h,v=new WeakMap,y=new Set,_=new FinalizationRegistry(N=>y.delete(N)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(N,E){return m?new OffscreenCanvas(N,E):zn("canvas")}function M(N,E,W){let ae=1,J=At(N);if((J.width>W||J.height>W)&&(ae=W/Math.max(J.width,J.height)),ae<1)if(typeof HTMLImageElement<"u"&&N instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&N instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&N instanceof ImageBitmap||typeof VideoFrame<"u"&&N instanceof VideoFrame){let ye=Math.floor(ae*J.width),_e=Math.floor(ae*J.height);h===void 0&&(h=p(ye,_e));let H=E?p(ye,_e):h;return H.width=ye,H.height=_e,H.getContext("2d").drawImage(N,0,0,ye,_e),Ke("WebGLRenderer: Texture has been resized from ("+J.width+"x"+J.height+") to ("+ye+"x"+_e+")."),H}else return"data"in N&&Ke("WebGLRenderer: Image in DataTexture is too big ("+J.width+"x"+J.height+")."),N;return N}function S(N){return N.type===mr&&(t.has("OES_texture_float_linear")===!1||t.has("EXT_color_buffer_float")===!1)?!1:N.generateMipmaps}function w(N){e.generateMipmap(N)}function T(N){return N.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:N.isWebGL3DRenderTarget?e.TEXTURE_3D:N.isWebGLArrayRenderTarget||N.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function x(N,E,W,ae,J,ye=!1){if(N!==null){if(e[N]!==void 0)return e[N];Ke("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+N+"'")}let _e;ae&&(_e=t.get("EXT_texture_norm16"),_e||Ke("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let H=E;if(E===e.RED&&(W===e.FLOAT&&(H=e.R32F),W===e.HALF_FLOAT&&(H=e.R16F),W===e.UNSIGNED_BYTE&&(H=e.R8),W===e.UNSIGNED_SHORT&&_e&&(H=_e.R16_EXT),W===e.SHORT&&_e&&(H=_e.R16_SNORM_EXT)),E===e.RED_INTEGER&&(W===e.UNSIGNED_BYTE&&(H=e.R8UI),W===e.UNSIGNED_SHORT&&(H=e.R16UI),W===e.UNSIGNED_INT&&(H=e.R32UI),W===e.BYTE&&(H=e.R8I),W===e.SHORT&&(H=e.R16I),W===e.INT&&(H=e.R32I)),E===e.RG&&(W===e.FLOAT&&(H=e.RG32F),W===e.HALF_FLOAT&&(H=e.RG16F),W===e.UNSIGNED_BYTE&&(H=e.RG8),W===e.UNSIGNED_SHORT&&_e&&(H=_e.RG16_EXT),W===e.SHORT&&_e&&(H=_e.RG16_SNORM_EXT)),E===e.RG_INTEGER&&(W===e.UNSIGNED_BYTE&&(H=e.RG8UI),W===e.UNSIGNED_SHORT&&(H=e.RG16UI),W===e.UNSIGNED_INT&&(H=e.RG32UI),W===e.BYTE&&(H=e.RG8I),W===e.SHORT&&(H=e.RG16I),W===e.INT&&(H=e.RG32I)),E===e.RGB_INTEGER&&(W===e.UNSIGNED_BYTE&&(H=e.RGB8UI),W===e.UNSIGNED_SHORT&&(H=e.RGB16UI),W===e.UNSIGNED_INT&&(H=e.RGB32UI),W===e.BYTE&&(H=e.RGB8I),W===e.SHORT&&(H=e.RGB16I),W===e.INT&&(H=e.RGB32I)),E===e.RGBA_INTEGER&&(W===e.UNSIGNED_BYTE&&(H=e.RGBA8UI),W===e.UNSIGNED_SHORT&&(H=e.RGBA16UI),W===e.UNSIGNED_INT&&(H=e.RGBA32UI),W===e.BYTE&&(H=e.RGBA8I),W===e.SHORT&&(H=e.RGBA16I),W===e.INT&&(H=e.RGBA32I)),E===e.RGB&&(W===e.UNSIGNED_SHORT&&_e&&(H=_e.RGB16_EXT),W===e.SHORT&&_e&&(H=_e.RGB16_SNORM_EXT),W===e.UNSIGNED_INT_5_9_9_9_REV&&(H=e.RGB9_E5),W===e.UNSIGNED_INT_10F_11F_11F_REV&&(H=e.R11F_G11F_B10F)),E===e.RGBA){let se=ye?Bn:st.getTransfer(J);W===e.FLOAT&&(H=e.RGBA32F),W===e.HALF_FLOAT&&(H=e.RGBA16F),W===e.UNSIGNED_BYTE&&(H=se===mt?e.SRGB8_ALPHA8:e.RGBA8),W===e.UNSIGNED_SHORT&&_e&&(H=_e.RGBA16_EXT),W===e.SHORT&&_e&&(H=_e.RGBA16_SNORM_EXT),W===e.UNSIGNED_SHORT_4_4_4_4&&(H=e.RGBA4),W===e.UNSIGNED_SHORT_5_5_5_1&&(H=e.RGB5_A1)}return(H===e.R16F||H===e.R32F||H===e.RG16F||H===e.RG32F||H===e.RGBA16F||H===e.RGBA32F)&&t.get("EXT_color_buffer_float"),H}function f(N,E){let W;return N?E===null||E===Ir||E===ia?W=e.DEPTH24_STENCIL8:E===mr?W=e.DEPTH32F_STENCIL8:E===Fa&&(W=e.DEPTH24_STENCIL8,Ke("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===Ir||E===ia?W=e.DEPTH_COMPONENT24:E===mr?W=e.DEPTH_COMPONENT32F:E===Fa&&(W=e.DEPTH_COMPONENT16),W}function g(N,E){return S(N)===!0||N.isFramebufferTexture&&N.minFilter!==Ct&&N.minFilter!==ir?Math.log2(Math.max(E.width,E.height))+1:N.mipmaps.length>0?N.mipmaps.length:N.isCompressedTexture&&Array.isArray(N.image)?E.mipmaps.length:1}function b(N){let E=new WeakRef(N);i.get(N).__ref=E,y.add(E),_.register(N,E,E)}function L(N){let E=i.get(N).__ref;E!==void 0&&(y.delete(E),_.unregister(E))}function C(N){P(N.target)}function A(N){I(N.target)}function P(N){N.removeEventListener("dispose",C),L(N),G(N),N.isVideoTexture&&u.delete(N),N.isHTMLTexture&&d.delete(N)}function I(N){N.removeEventListener("dispose",A),L(N),X(N)}function O(){for(let N of y){let E=N.deref();E!==void 0&&(E.isRenderTarget===!0?I(E):P(E))}y.clear(),d.clear()}function G(N){let E=i.get(N);if(E.__webglInit===void 0)return;let W=N.source,ae=v.get(W);if(ae){let J=ae[E.__cacheKey];J.usedTimes--,J.usedTimes===0&&B(N),Object.keys(ae).length===0&&v.delete(W)}i.remove(N)}function B(N){let E=i.get(N);e.deleteTexture(E.__webglTexture);let W=N.source,ae=v.get(W);delete ae[E.__cacheKey],s.memory.textures--}function X(N){let E=i.get(N);E.__depthDisposeCallback&&E.__depthDisposeCallback();let W=N.depthTexture;if(W&&W.renderTarget===N&&P(W),N.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(E.__webglFramebuffer[J]))for(let ye=0;ye<E.__webglFramebuffer[J].length;ye++)e.deleteFramebuffer(E.__webglFramebuffer[J][ye]);else e.deleteFramebuffer(E.__webglFramebuffer[J]);E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer[J])}else{if(Array.isArray(E.__webglFramebuffer))for(let J=0;J<E.__webglFramebuffer.length;J++)e.deleteFramebuffer(E.__webglFramebuffer[J]);else e.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&e.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let J=0;J<E.__webglColorRenderbuffer.length;J++)E.__webglColorRenderbuffer[J]&&e.deleteRenderbuffer(E.__webglColorRenderbuffer[J]);E.__webglDepthRenderbuffer&&e.deleteRenderbuffer(E.__webglDepthRenderbuffer)}let ae=N.textures;for(let J=0,ye=ae.length;J<ye;J++){let _e=i.get(ae[J]);_e.__webglTexture&&(e.deleteTexture(_e.__webglTexture),s.memory.textures--),i.remove(ae[J])}i.remove(N)}let V=0;function j(){V=0}function ce(){return V}function pe(N){V=N}function Z(){let N=V;return N>=a.maxTextures&&Ke("WebGLTextures: Trying to use "+(N+1)+" texture units while this GPU supports only "+a.maxTextures),V+=1,N}function te(N){let E=[];return E.push(N.wrapS),E.push(N.wrapT),E.push(N.wrapR||0),E.push(N.magFilter),E.push(N.minFilter),E.push(N.anisotropy),E.push(N.internalFormat),E.push(N.format),E.push(N.type),E.push(N.generateMipmaps),E.push(N.mipmapsAutoUpdate),E.push(N.premultiplyAlpha),E.push(N.flipY),E.push(N.unpackAlignment),E.push(N.colorSpace),E.join()}function Ce(N,E){let W=i.get(N);if(N.isVideoTexture&&We(N),N.isRenderTargetTexture===!1&&N.isExternalTexture!==!0&&N.version>0&&W.__version!==N.version){let ae=N.image;if(ae===null)Ke("WebGLRenderer: Texture marked for update but no image data found.");else if(ae.complete===!1)Ke("WebGLRenderer: Texture marked for update but image is incomplete");else{Ee(W,N,E);return}}else N.isExternalTexture&&(W.__webglTexture=N.sourceTexture?N.sourceTexture:null);r.bindTexture(e.TEXTURE_2D,W.__webglTexture,e.TEXTURE0+E)}function Ie(N,E){let W=i.get(N);if(N.isRenderTargetTexture===!1&&N.version>0&&W.__version!==N.version){Ee(W,N,E);return}else N.isExternalTexture&&(W.__webglTexture=N.sourceTexture?N.sourceTexture:null);r.bindTexture(e.TEXTURE_2D_ARRAY,W.__webglTexture,e.TEXTURE0+E)}function ke(N,E){let W=i.get(N);if(N.isRenderTargetTexture===!1&&N.version>0&&W.__version!==N.version){Ee(W,N,E);return}r.bindTexture(e.TEXTURE_3D,W.__webglTexture,e.TEXTURE0+E)}function fe(N,E){let W=i.get(N);if(N.version>0&&W.__version!==N.version){Pe(W,N,E);return}r.bindTexture(e.TEXTURE_CUBE_MAP,W.__webglTexture,e.TEXTURE0+E)}let $e={[Pn]:e.REPEAT,[Jr]:e.CLAMP_TO_EDGE,[io]:e.MIRRORED_REPEAT},it={[Ct]:e.NEAREST,[ao]:e.NEAREST_MIPMAP_NEAREST,[Vc]:e.NEAREST_MIPMAP_LINEAR,[ir]:e.LINEAR,[gp]:e.LINEAR_MIPMAP_NEAREST,[ra]:e.LINEAR_MIPMAP_LINEAR},Fe={[xp]:e.NEVER,[Jc]:e.ALWAYS,[Sp]:e.LESS,[Kc]:e.LEQUAL,[Mp]:e.EQUAL,[Zc]:e.GEQUAL,[wp]:e.GREATER,[bp]:e.NOTEQUAL};function ze(N,E){let W=E.magFilter,ae=E.minFilter;if(E.type===mr&&E.format!==Qr&&E.format!==ei&&t.has("OES_texture_float_linear")===!1&&((W!==Ct||ae!==Ct&&ae!==ao)&&ti("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),W=Ct,ae=ae!==Ct&&ae!==ir&&E.mipmaps.length>0?ao:Ct),e.texParameteri(N,e.TEXTURE_WRAP_S,$e[E.wrapS]),e.texParameteri(N,e.TEXTURE_WRAP_T,$e[E.wrapT]),(N===e.TEXTURE_3D||N===e.TEXTURE_2D_ARRAY)&&e.texParameteri(N,e.TEXTURE_WRAP_R,$e[E.wrapR]),e.texParameteri(N,e.TEXTURE_MAG_FILTER,it[W]),e.texParameteri(N,e.TEXTURE_MIN_FILTER,it[ae]),E.compareFunction&&(e.texParameteri(N,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(N,e.TEXTURE_COMPARE_FUNC,Fe[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===Ct||E.minFilter!==Vc&&E.minFilter!==ra||E.type===mr&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){let J=t.get("EXT_texture_filter_anisotropic");e.texParameterf(N,J.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,a.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function ue(N,E){let W=!1;N.__webglInit===void 0&&(N.__webglInit=!0,E.addEventListener("dispose",C),b(E));let ae=E.source,J=v.get(ae);J===void 0&&(J={},v.set(ae,J));let ye=te(E);if(ye!==N.__cacheKey){J[ye]===void 0&&(J[ye]={texture:e.createTexture(),usedTimes:0},s.memory.textures++,W=!0),J[ye].usedTimes++;let _e=J[N.__cacheKey];_e!==void 0&&(J[N.__cacheKey].usedTimes--,_e.usedTimes===0&&B(E)),N.__cacheKey=ye,N.__webglTexture=J[ye].texture}return W}function me(N,E,W){return Math.floor(Math.floor(N/W)/E)}function he(N,E,W,ae){let J=N.updateRanges;if(J.length===0)r.texSubImage2D(e.TEXTURE_2D,0,0,0,E.width,E.height,W,ae,E.data);else{J.sort((Te,He)=>Te.start-He.start);let ye=0;for(let Te=1;Te<J.length;Te++){let He=J[ye],U=J[Te],le=He.start+He.count,ne=me(U.start,E.width,4),ve=me(He.start,E.width,4);U.start<=le+1&&ne===ve&&me(U.start+U.count-1,E.width,4)===ne?He.count=Math.max(He.count,U.start+U.count-He.start):(++ye,J[ye]=U)}J.length=ye+1;let _e=r.getParameter(e.UNPACK_ROW_LENGTH),H=r.getParameter(e.UNPACK_SKIP_PIXELS),se=r.getParameter(e.UNPACK_SKIP_ROWS);r.pixelStorei(e.UNPACK_ROW_LENGTH,E.width);for(let Te=0,He=J.length;Te<He;Te++){let U=J[Te],le=Math.floor(U.start/4),ne=Math.ceil(U.count/4),ve=le%E.width,De=Math.floor(le/E.width),Re=ne;r.pixelStorei(e.UNPACK_SKIP_PIXELS,ve),r.pixelStorei(e.UNPACK_SKIP_ROWS,De),r.texSubImage2D(e.TEXTURE_2D,0,ve,De,Re,1,W,ae,E.data)}N.clearUpdateRanges(),r.pixelStorei(e.UNPACK_ROW_LENGTH,_e),r.pixelStorei(e.UNPACK_SKIP_PIXELS,H),r.pixelStorei(e.UNPACK_SKIP_ROWS,se)}}function Ee(N,E,W){let ae=e.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(ae=e.TEXTURE_2D_ARRAY),E.isData3DTexture&&(ae=e.TEXTURE_3D);let J=ue(N,E),ye=E.source;r.bindTexture(ae,N.__webglTexture,e.TEXTURE0+W);let _e=i.get(ye);if(ye.version!==_e.__version||J===!0){if(r.activeTexture(e.TEXTURE0+W),!(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)){let oe=st.getPrimaries(st.workingColorSpace),qe=E.colorSpace===pi?null:st.getPrimaries(E.colorSpace),at=E.colorSpace===pi||oe===qe?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,at)}r.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment);let H=M(E.image,!1,a.maxTextureSize);H=je(E,H);let se=n.convert(E.format,E.colorSpace),Te=n.convert(E.type),He=x(E.internalFormat,se,Te,E.normalized,E.colorSpace,E.isVideoTexture);ze(ae,E);let U,le=E.mipmaps,ne=E.isVideoTexture!==!0,ve=_e.__version===void 0||J===!0,De=ye.dataReady,Re=g(E,H);if(E.isDepthTexture)He=f(E.format===ei,E.type),ve&&(ne?r.texStorage2D(e.TEXTURE_2D,1,He,H.width,H.height):r.texImage2D(e.TEXTURE_2D,0,He,H.width,H.height,0,se,Te,null));else if(E.isDataTexture)if(le.length>0){ne&&ve&&r.texStorage2D(e.TEXTURE_2D,Re,He,le[0].width,le[0].height);for(let oe=0,qe=le.length;oe<qe;oe++)U=le[oe],ne?De&&r.texSubImage2D(e.TEXTURE_2D,oe,0,0,U.width,U.height,se,Te,U.data):r.texImage2D(e.TEXTURE_2D,oe,He,U.width,U.height,0,se,Te,U.data);E.generateMipmaps=!1}else ne?(ve&&r.texStorage2D(e.TEXTURE_2D,Re,He,H.width,H.height),De&&he(E,H,se,Te)):r.texImage2D(e.TEXTURE_2D,0,He,H.width,H.height,0,se,Te,H.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){ne&&ve&&r.texStorage3D(e.TEXTURE_2D_ARRAY,Re,He,le[0].width,le[0].height,H.depth);for(let oe=0,qe=le.length;oe<qe;oe++)if(U=le[oe],E.format!==Or)if(se!==null)if(ne){if(De)if(E.layerUpdates.size>0){let at=hh(U.width,U.height,E.format,E.type);for(let Xe of E.layerUpdates){let Le=U.data.subarray(Xe*at/U.data.BYTES_PER_ELEMENT,(Xe+1)*at/U.data.BYTES_PER_ELEMENT);r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,oe,0,0,Xe,U.width,U.height,1,se,Le)}}else r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,oe,0,0,0,U.width,U.height,H.depth,se,U.data)}else r.compressedTexImage3D(e.TEXTURE_2D_ARRAY,oe,He,U.width,U.height,H.depth,0,U.data,0,0);else Ke("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ne?De&&r.texSubImage3D(e.TEXTURE_2D_ARRAY,oe,0,0,0,U.width,U.height,H.depth,se,Te,U.data):r.texImage3D(e.TEXTURE_2D_ARRAY,oe,He,U.width,U.height,H.depth,0,se,Te,U.data);E.layerUpdates.size>0&&E.clearLayerUpdates()}else{ne&&ve&&r.texStorage2D(e.TEXTURE_2D,Re,He,le[0].width,le[0].height);for(let oe=0,qe=le.length;oe<qe;oe++)U=le[oe],E.format!==Or?se!==null?ne?De&&r.compressedTexSubImage2D(e.TEXTURE_2D,oe,0,0,U.width,U.height,se,U.data):r.compressedTexImage2D(e.TEXTURE_2D,oe,He,U.width,U.height,0,U.data):Ke("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ne?De&&r.texSubImage2D(e.TEXTURE_2D,oe,0,0,U.width,U.height,se,Te,U.data):r.texImage2D(e.TEXTURE_2D,oe,He,U.width,U.height,0,se,Te,U.data)}else if(E.isDataArrayTexture)if(ne){if(ve&&r.texStorage3D(e.TEXTURE_2D_ARRAY,Re,He,H.width,H.height,H.depth),De)if(E.layerUpdates.size>0){let oe=hh(H.width,H.height,E.format,E.type);for(let qe of E.layerUpdates){let at=H.data.subarray(qe*oe/H.data.BYTES_PER_ELEMENT,(qe+1)*oe/H.data.BYTES_PER_ELEMENT);r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,qe,H.width,H.height,1,se,Te,at)}E.clearLayerUpdates()}else r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,H.width,H.height,H.depth,se,Te,H.data)}else r.texImage3D(e.TEXTURE_2D_ARRAY,0,He,H.width,H.height,H.depth,0,se,Te,H.data);else if(E.isData3DTexture)ne?(ve&&r.texStorage3D(e.TEXTURE_3D,Re,He,H.width,H.height,H.depth),De&&r.texSubImage3D(e.TEXTURE_3D,0,0,0,0,H.width,H.height,H.depth,se,Te,H.data)):r.texImage3D(e.TEXTURE_3D,0,He,H.width,H.height,H.depth,0,se,Te,H.data);else if(E.isFramebufferTexture){if(ve)if(ne)r.texStorage2D(e.TEXTURE_2D,Re,He,H.width,H.height);else{let oe=H.width,qe=H.height;for(let at=0;at<Re;at++)r.texImage2D(e.TEXTURE_2D,at,He,oe,qe,0,se,Te,null),oe>>=1,qe>>=1}}else if(E.isHTMLTexture){if(typeof e.texElementSubImage2D=="function"){let oe=e.canvas;if(oe.getAttribute("content")!=="drawable"&&oe.setAttribute("content","drawable"),H.hasAttribute("drawable")||H.setAttribute("drawable",""),H.parentNode!==oe){oe.appendChild(H),d.add(E),oe.onpaint=Le=>{let ot=Le.changedElements;for(let vt of d)ot.includes(vt.image)&&(vt.needsUpdate=!0)},oe.requestPaint();return}let qe;try{qe=oe.getElementImageDefaultSize(H)}catch(Le){if(Le.name!=="InvalidStateError")throw Le;oe.requestPaint();return}let at=Math.ceil(qe.width),Xe=Math.ceil(qe.height);if(at===0||Xe===0)return;(ve||N.__width!==at||N.__height!==Xe)&&(r.texImage2D(e.TEXTURE_2D,0,e.RGBA8,at,Xe,0,e.RGBA,e.UNSIGNED_BYTE,null),N.__width=at,N.__height=Xe),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,H,{width:at,height:Xe}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(le.length>0){if(ne&&ve){let oe=At(le[0]);r.texStorage2D(e.TEXTURE_2D,Re,He,oe.width,oe.height)}for(let oe=0,qe=le.length;oe<qe;oe++)U=le[oe],ne?De&&r.texSubImage2D(e.TEXTURE_2D,oe,0,0,se,Te,U):r.texImage2D(e.TEXTURE_2D,oe,He,se,Te,U);E.generateMipmaps=!1}else if(ne){if(ve){let oe=At(H);r.texStorage2D(e.TEXTURE_2D,Re,He,oe.width,oe.height)}De&&r.texSubImage2D(e.TEXTURE_2D,0,0,0,se,Te,H)}else r.texImage2D(e.TEXTURE_2D,0,He,se,Te,H);S(E)&&E.mipmapsAutoUpdate===!0&&w(ae),_e.__version=ye.version,E.onUpdate&&E.onUpdate(E)}N.__version=E.version}function Pe(N,E,W){if(E.image.length!==6)return;let ae=ue(N,E),J=E.source;r.bindTexture(e.TEXTURE_CUBE_MAP,N.__webglTexture,e.TEXTURE0+W);let ye=i.get(J);if(J.version!==ye.__version||ae===!0){r.activeTexture(e.TEXTURE0+W);let _e=st.getPrimaries(st.workingColorSpace),H=E.colorSpace===pi?null:st.getPrimaries(E.colorSpace),se=E.colorSpace===pi||_e===H?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),r.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,se);let Te=E.isCompressedTexture||E.image[0].isCompressedTexture,He=E.image[0]&&E.image[0].isDataTexture,U=[];for(let Le=0;Le<6;Le++)!Te&&!He?U[Le]=M(E.image[Le],!0,a.maxCubemapSize):U[Le]=He?E.image[Le].image:E.image[Le],U[Le]=je(E,U[Le]);let le=U[0],ne=n.convert(E.format,E.colorSpace),ve=n.convert(E.type),De=x(E.internalFormat,ne,ve,E.normalized,E.colorSpace),Re=E.isVideoTexture!==!0,oe=ye.__version===void 0||ae===!0,qe=J.dataReady,at=g(E,le);ze(e.TEXTURE_CUBE_MAP,E);let Xe;if(E.isDepthTexture){if(De=f(E.format===ei,E.type),oe)if(Re)r.texStorage2D(e.TEXTURE_CUBE_MAP,1,De,le.width,le.height);else for(let Le=0;Le<6;Le++)r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,0,De,le.width,le.height,0,ne,ve,null)}else if(Te){Re&&oe&&r.texStorage2D(e.TEXTURE_CUBE_MAP,at,De,le.width,le.height);for(let Le=0;Le<6;Le++){Xe=U[Le].mipmaps;for(let ot=0;ot<Xe.length;ot++){let vt=Xe[ot];E.format!==Or?ne!==null?Re?qe&&r.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot,0,0,vt.width,vt.height,ne,vt.data):r.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot,De,vt.width,vt.height,0,vt.data):Ke("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Re?qe&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot,0,0,vt.width,vt.height,ne,ve,vt.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot,De,vt.width,vt.height,0,ne,ve,vt.data)}}}else{if(Xe=E.mipmaps,Re&&oe){Xe.length>0&&at++;let Le=At(U[0]);r.texStorage2D(e.TEXTURE_CUBE_MAP,at,De,Le.width,Le.height)}for(let Le=0;Le<6;Le++)if(He){Re?qe&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,0,0,0,U[Le].width,U[Le].height,ne,ve,U[Le].data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,0,De,U[Le].width,U[Le].height,0,ne,ve,U[Le].data);for(let ot=0;ot<Xe.length;ot++){let vt=Xe[ot].image[Le].image;Re?qe&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot+1,0,0,vt.width,vt.height,ne,ve,vt.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot+1,De,vt.width,vt.height,0,ne,ve,vt.data)}}else{Re?qe&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,0,0,0,ne,ve,U[Le]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,0,De,ne,ve,U[Le]);for(let ot=0;ot<Xe.length;ot++){let vt=Xe[ot];Re?qe&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot+1,0,0,ne,ve,vt.image[Le]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Le,ot+1,De,ne,ve,vt.image[Le])}}}S(E)&&E.mipmapsAutoUpdate===!0&&w(e.TEXTURE_CUBE_MAP),ye.__version=J.version,E.onUpdate&&E.onUpdate(E)}N.__version=E.version}function xe(N,E,W,ae,J,ye){let _e=n.convert(W.format,W.colorSpace),H=n.convert(W.type),se=x(W.internalFormat,_e,H,W.normalized,W.colorSpace),Te=i.get(E),He=i.get(W);if(He.__renderTarget=E,!Te.__hasExternalTextures){let U=Math.max(1,E.width>>ye),le=Math.max(1,E.height>>ye);J===e.TEXTURE_3D||J===e.TEXTURE_2D_ARRAY?r.texImage3D(J,ye,se,U,le,E.depth,0,_e,H,null):r.texImage2D(J,ye,se,U,le,0,_e,H,null)}r.bindFramebuffer(e.FRAMEBUFFER,N),nt(E)?o.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,ae,J,He.__webglTexture,0,de(E)):(J===e.TEXTURE_2D||J>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&J<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,ae,J,He.__webglTexture,ye),r.bindFramebuffer(e.FRAMEBUFFER,null)}function Ue(N,E,W){if(e.bindRenderbuffer(e.RENDERBUFFER,N),E.depthBuffer){let ae=E.depthTexture,J=ae&&ae.isDepthTexture?ae.type:null,ye=f(E.stencilBuffer,J),_e=E.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;nt(E)?o.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,de(E),ye,E.width,E.height):W?e.renderbufferStorageMultisample(e.RENDERBUFFER,de(E),ye,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,ye,E.width,E.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,_e,e.RENDERBUFFER,N)}else{let ae=E.textures;for(let J=0;J<ae.length;J++){let ye=ae[J],_e=n.convert(ye.format,ye.colorSpace),H=n.convert(ye.type),se=x(ye.internalFormat,_e,H,ye.normalized,ye.colorSpace);nt(E)?o.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,de(E),se,E.width,E.height):W?e.renderbufferStorageMultisample(e.RENDERBUFFER,de(E),se,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,se,E.width,E.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Y(N,E,W){let ae=E.isWebGLCubeRenderTarget===!0;if(r.bindFramebuffer(e.FRAMEBUFFER,N),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let J=i.get(E.depthTexture);J.__renderTarget=E;let ye=ae?E.depthTexture.image[0]:E.depthTexture.image;(!J.__webglTexture||ye.width!==E.width||ye.height!==E.height)&&(ye.width=E.width,ye.height=E.height,E.depthTexture.needsUpdate=!0),ae?fe(E.depthTexture,0):Ce(E.depthTexture,0);let _e=J.__webglTexture,H=de(E),se=ae?e.TEXTURE_CUBE_MAP_POSITIVE_X+W:e.TEXTURE_2D,Te=E.depthTexture.format===ei?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(E.depthTexture.format===Qr)nt(E)?o.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,Te,se,_e,0,H):e.framebufferTexture2D(e.FRAMEBUFFER,Te,se,_e,0);else if(E.depthTexture.format===ei)nt(E)?o.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,Te,se,_e,0,H):e.framebufferTexture2D(e.FRAMEBUFFER,Te,se,_e,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ie(N){let E=i.get(N),W=N.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==N.depthTexture){let ae=N.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),ae){let J=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,ae.removeEventListener("dispose",J)};ae.addEventListener("dispose",J),E.__depthDisposeCallback=J}E.__boundDepthTexture=ae}if(N.depthTexture&&!E.__autoAllocateDepthBuffer)if(W)for(let ae=0;ae<6;ae++)Y(E.__webglFramebuffer[ae],N,ae);else N.texture.mipmaps.length>0?Y(E.__webglFramebuffer[0],N,0):Y(E.__webglFramebuffer,N,0);else if(W){E.__webglDepthbuffer=[];for(let ae=0;ae<6;ae++)if(r.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer[ae]),E.__webglDepthbuffer[ae]===void 0)E.__webglDepthbuffer[ae]=e.createRenderbuffer(),Ue(E.__webglDepthbuffer[ae],N,!1);else{let J=N.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,ye=E.__webglDepthbuffer[ae];e.bindRenderbuffer(e.RENDERBUFFER,ye),e.framebufferRenderbuffer(e.FRAMEBUFFER,J,e.RENDERBUFFER,ye)}}else if(N.texture.mipmaps.length>0?r.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer[0]):r.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=e.createRenderbuffer(),Ue(E.__webglDepthbuffer,N,!1);else{let ae=N.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,J=E.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,J),e.framebufferRenderbuffer(e.FRAMEBUFFER,ae,e.RENDERBUFFER,J)}r.bindFramebuffer(e.FRAMEBUFFER,null)}function Ae(N,E,W){let ae=i.get(N);E!==void 0&&xe(ae.__webglFramebuffer,N,N.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),W!==void 0&&ie(N)}function k(N){let E=N.texture,W=i.get(N),ae=i.get(E);N.addEventListener("dispose",A),b(N);let J=N.textures,ye=N.isWebGLCubeRenderTarget===!0,_e=J.length>1;if(_e||(ae.__webglTexture===void 0&&(ae.__webglTexture=e.createTexture()),ae.__version=E.version,s.memory.textures++),ye){W.__webglFramebuffer=[];for(let H=0;H<6;H++)if(E.mipmaps.length>0){W.__webglFramebuffer[H]=[];for(let se=0;se<E.mipmaps.length;se++)W.__webglFramebuffer[H][se]=e.createFramebuffer()}else W.__webglFramebuffer[H]=e.createFramebuffer()}else{if(E.mipmaps.length>0){W.__webglFramebuffer=[];for(let H=0;H<E.mipmaps.length;H++)W.__webglFramebuffer[H]=e.createFramebuffer()}else W.__webglFramebuffer=e.createFramebuffer();if(_e)for(let H=0,se=J.length;H<se;H++){let Te=i.get(J[H]);Te.__webglTexture===void 0&&(Te.__webglTexture=e.createTexture(),s.memory.textures++)}if(N.samples>0&&nt(N)===!1){W.__webglMultisampledFramebuffer=e.createFramebuffer(),W.__webglColorRenderbuffer=[],r.bindFramebuffer(e.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let H=0;H<J.length;H++){let se=J[H];W.__webglColorRenderbuffer[H]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,W.__webglColorRenderbuffer[H]);let Te=n.convert(se.format,se.colorSpace),He=n.convert(se.type),U=x(se.internalFormat,Te,He,se.normalized,se.colorSpace,N.isXRRenderTarget===!0),le=de(N);e.renderbufferStorageMultisample(e.RENDERBUFFER,le,U,N.width,N.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+H,e.RENDERBUFFER,W.__webglColorRenderbuffer[H])}e.bindRenderbuffer(e.RENDERBUFFER,null),N.depthBuffer&&(W.__webglDepthRenderbuffer=e.createRenderbuffer(),Ue(W.__webglDepthRenderbuffer,N,!0)),r.bindFramebuffer(e.FRAMEBUFFER,null)}}if(ye){r.bindTexture(e.TEXTURE_CUBE_MAP,ae.__webglTexture),ze(e.TEXTURE_CUBE_MAP,E);for(let H=0;H<6;H++)if(E.mipmaps.length>0)for(let se=0;se<E.mipmaps.length;se++)xe(W.__webglFramebuffer[H][se],N,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+H,se);else xe(W.__webglFramebuffer[H],N,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+H,0);S(E)?w(e.TEXTURE_CUBE_MAP):E.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),r.unbindTexture()}else if(_e){for(let H=0,se=J.length;H<se;H++){let Te=J[H],He=i.get(Te),U=e.TEXTURE_2D;(N.isWebGL3DRenderTarget||N.isWebGLArrayRenderTarget)&&(U=N.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(U,He.__webglTexture),ze(U,Te),xe(W.__webglFramebuffer,N,Te,e.COLOR_ATTACHMENT0+H,U,0),S(Te)&&w(U)}r.unbindTexture()}else{let H=e.TEXTURE_2D;if((N.isWebGL3DRenderTarget||N.isWebGLArrayRenderTarget)&&(H=N.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(H,ae.__webglTexture),ze(H,E),E.mipmaps.length>0)for(let se=0;se<E.mipmaps.length;se++)xe(W.__webglFramebuffer[se],N,E,e.COLOR_ATTACHMENT0,H,se);else xe(W.__webglFramebuffer,N,E,e.COLOR_ATTACHMENT0,H,0);S(E)?w(H):E.mipmaps.length>0&&e.texParameteri(H,e.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),r.unbindTexture()}N.depthBuffer&&ie(N)}function pt(N){let E=N.textures;for(let W=0,ae=E.length;W<ae;W++){let J=E[W];if(S(J)&&J.mipmapsAutoUpdate===!0){let ye=T(N),_e=i.get(J).__webglTexture;r.bindTexture(ye,_e),w(ye),r.unbindTexture()}}}let Ve=[];function et(N){if(N.samples>0){if(nt(N)===!1){let E=N.textures,W=N.width,ae=N.height,J=e.COLOR_BUFFER_BIT,ye=N.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,_e=i.get(N),H=E.length>1;if(H)for(let se=0;se<E.length;se++)r.bindFramebuffer(e.FRAMEBUFFER,_e.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+se,e.RENDERBUFFER,null),r.bindFramebuffer(e.FRAMEBUFFER,_e.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+se,e.TEXTURE_2D,null,0);r.bindFramebuffer(e.READ_FRAMEBUFFER,_e.__webglMultisampledFramebuffer),N.texture.mipmaps.length>0?r.bindFramebuffer(e.DRAW_FRAMEBUFFER,_e.__webglFramebuffer[0]):r.bindFramebuffer(e.DRAW_FRAMEBUFFER,_e.__webglFramebuffer);for(let se=0;se<E.length;se++){if(N.resolveDepthBuffer&&(N.depthBuffer&&(J|=e.DEPTH_BUFFER_BIT),N.stencilBuffer&&N.resolveStencilBuffer&&(J|=e.STENCIL_BUFFER_BIT)),H){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,_e.__webglColorRenderbuffer[se]);let Te=i.get(E[se]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,Te,0)}e.blitFramebuffer(0,0,W,ae,0,0,W,ae,J,e.NEAREST),c===!0&&(Ve.length=0,Ve.push(e.COLOR_ATTACHMENT0+se),N.depthBuffer&&N.storeMultisampledDepthBuffer===!1&&Ve.push(ye),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ve))}if(r.bindFramebuffer(e.READ_FRAMEBUFFER,null),r.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),H)for(let se=0;se<E.length;se++){r.bindFramebuffer(e.FRAMEBUFFER,_e.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+se,e.RENDERBUFFER,_e.__webglColorRenderbuffer[se]);let Te=i.get(E[se]).__webglTexture;r.bindFramebuffer(e.FRAMEBUFFER,_e.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+se,e.TEXTURE_2D,Te,0)}r.bindFramebuffer(e.DRAW_FRAMEBUFFER,_e.__webglMultisampledFramebuffer)}else if(N.depthBuffer&&N.storeMultisampledDepthBuffer===!1&&c){let E=N.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[E])}}}function de(N){return Math.min(a.maxSamples,N.samples)}function nt(N){let E=i.get(N);return N.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function We(N){let E=s.render.frame;u.get(N)!==E&&(u.set(N,E),N.update())}function je(N,E){let W=N.colorSpace,ae=N.format,J=N.type;return N.isCompressedTexture===!0||N.isVideoTexture===!0||W!==kn&&W!==pi&&(st.getTransfer(W)===mt?(ae!==Or||J!==hr)&&Ke("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):dt("WebGLTextures: Unsupported texture color space:",W)),E}function At(N){return typeof HTMLImageElement<"u"&&N instanceof HTMLImageElement?(l.width=N.naturalWidth||N.width,l.height=N.naturalHeight||N.height):typeof VideoFrame<"u"&&N instanceof VideoFrame?(l.width=N.displayWidth,l.height=N.displayHeight):(l.width=N.width,l.height=N.height),l}this.allocateTextureUnit=Z,this.resetTextureUnits=j,this.getTextureUnits=ce,this.setTextureUnits=pe,this.setTexture2D=Ce,this.setTexture2DArray=Ie,this.setTexture3D=ke,this.setTextureCube=fe,this.rebindTextures=Ae,this.setupRenderTarget=k,this.updateRenderTargetMipmap=pt,this.updateMultisampleRenderTarget=et,this.setupDepthRenderbuffer=ie,this.setupFrameBufferTexture=xe,this.useMultisampledRTT=nt,this.dispose=O}function Yy(e,t){function r(i,a=pi){let n,s=st.getTransfer(a);if(i===hr)return e.UNSIGNED_BYTE;if(i===so)return e.UNSIGNED_SHORT_4_4_4_4;if(i===oo)return e.UNSIGNED_SHORT_5_5_5_1;if(i===Xc)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===jc)return e.UNSIGNED_INT_10F_11F_11F_REV;if(i===Wc)return e.BYTE;if(i===qc)return e.SHORT;if(i===Fa)return e.UNSIGNED_SHORT;if(i===no)return e.INT;if(i===Ir)return e.UNSIGNED_INT;if(i===mr)return e.FLOAT;if(i===Ur)return e.HALF_FLOAT;if(i===$c)return e.ALPHA;if(i===Yc)return e.RGB;if(i===Or)return e.RGBA;if(i===Qr)return e.DEPTH_COMPONENT;if(i===ei)return e.DEPTH_STENCIL;if(i===lo)return e.RED;if(i===co)return e.RED_INTEGER;if(i===Di)return e.RG;if(i===uo)return e.RG_INTEGER;if(i===ho)return e.RGBA_INTEGER;if(i===Dn||i===Nn||i===In||i===Un)if(s===mt)if(n=t.get("WEBGL_compressed_texture_s3tc_srgb"),n!==null){if(i===Dn)return n.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Nn)return n.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===In)return n.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Un)return n.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(n=t.get("WEBGL_compressed_texture_s3tc"),n!==null){if(i===Dn)return n.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Nn)return n.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===In)return n.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Un)return n.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===fo||i===po||i===mo||i===go)if(n=t.get("WEBGL_compressed_texture_pvrtc"),n!==null){if(i===fo)return n.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===po)return n.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===mo)return n.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===go)return n.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===vo||i===_o||i===yo||i===xo||i===So||i===On||i===Mo)if(n=t.get("WEBGL_compressed_texture_etc"),n!==null){if(i===vo||i===_o)return s===mt?n.COMPRESSED_SRGB8_ETC2:n.COMPRESSED_RGB8_ETC2;if(i===yo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:n.COMPRESSED_RGBA8_ETC2_EAC;if(i===xo)return n.COMPRESSED_R11_EAC;if(i===So)return n.COMPRESSED_SIGNED_R11_EAC;if(i===On)return n.COMPRESSED_RG11_EAC;if(i===Mo)return n.COMPRESSED_SIGNED_RG11_EAC}else return null;if(i===wo||i===bo||i===To||i===Eo||i===Ao||i===Ro||i===Lo||i===Co||i===Po||i===Do||i===No||i===Io||i===Uo||i===Oo)if(n=t.get("WEBGL_compressed_texture_astc"),n!==null){if(i===wo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:n.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===bo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:n.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===To)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:n.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===Eo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:n.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Ao)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:n.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===Ro)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:n.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Lo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:n.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Co)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:n.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Po)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:n.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Do)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:n.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===No)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:n.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Io)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:n.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Uo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:n.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===Oo)return s===mt?n.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:n.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Fo||i===ko||i===Bo)if(n=t.get("EXT_texture_compression_bptc"),n!==null){if(i===Fo)return s===mt?n.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:n.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===ko)return n.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Bo)return n.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===zo||i===Go||i===Fn||i===Ho)if(n=t.get("EXT_texture_compression_rgtc"),n!==null){if(i===zo)return n.COMPRESSED_RED_RGTC1_EXT;if(i===Go)return n.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Fn)return n.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ho)return n.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===ia?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:r}}var Ky=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Zy=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Jy=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let r=new Ou(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=r}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,r=new Vi({vertexShader:Ky,fragmentShader:Zy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new zt(new ct(20,20),r)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Qy=class extends Ni{constructor(e,t){super();let r=this,i=null,a=1,n=null,s="local-floor",o=1,c=null,l=null,u=null,d=null,h=null,v=null,y=typeof XRWebGLBinding<"u",_=new Jy,m={},p=t.getContextAttributes(),M=null,S=null,w=[],T=[],x=new re,f=null,g=null,b=new nr;b.viewport=new wt;let L=new nr;L.viewport=new wt;let C=[b,L],A=new nm,P=null,I=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Z){let te=w[Z];return te===void 0&&(te=new rl,w[Z]=te),te.getTargetRaySpace()},this.getControllerGrip=function(Z){let te=w[Z];return te===void 0&&(te=new rl,w[Z]=te),te.getGripSpace()},this.getHand=function(Z){let te=w[Z];return te===void 0&&(te=new rl,w[Z]=te),te.getHandSpace()};function O(Z){let te=T.indexOf(Z.inputSource);if(te===-1)return;let Ce=w[te];Ce!==void 0&&(Ce.update(Z.inputSource,Z.frame,c||n),Ce.dispatchEvent({type:Z.type,data:Z.inputSource}))}function G(){i.removeEventListener("select",O),i.removeEventListener("selectstart",O),i.removeEventListener("selectend",O),i.removeEventListener("squeeze",O),i.removeEventListener("squeezestart",O),i.removeEventListener("squeezeend",O),i.removeEventListener("end",G),i.removeEventListener("inputsourceschange",B);for(let Z=0;Z<w.length;Z++){let te=T[Z];te!==null&&(T[Z]=null,w[Z].disconnect(te))}P=null,I=null,_.reset();for(let Z in m)delete m[Z];if(e.setRenderTarget(M),h=null,d=null,u=null,i=null,S=null,pe.stop(),r.isPresenting=!1,e.setPixelRatio(f),e.setSize(x.width,x.height,!1),g!==null){let Z=g.camera;Z.fov=g.fov,Z.zoom=g.zoom,Z.updateProjectionMatrix(),g=null}r.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Z){a=Z,r.isPresenting===!0&&Ke("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Z){s=Z,r.isPresenting===!0&&Ke("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||n},this.setReferenceSpace=function(Z){c=Z},this.getBaseLayer=function(){return d!==null?d:h},this.getBinding=function(){return u===null&&y&&(u=new XRWebGLBinding(i,t)),u},this.getFrame=function(){return v},this.getSession=function(){return i},this.setSession=async function(Z){if(i=Z,i!==null){if(M=e.getRenderTarget(),i.addEventListener("select",O),i.addEventListener("selectstart",O),i.addEventListener("selectend",O),i.addEventListener("squeeze",O),i.addEventListener("squeezestart",O),i.addEventListener("squeezeend",O),i.addEventListener("end",G),i.addEventListener("inputsourceschange",B),p.xrCompatible!==!0&&await t.makeXRCompatible(),f=e.getPixelRatio(),e.getSize(x),y&&"createProjectionLayer"in XRWebGLBinding.prototype){let te=null,Ce=null,Ie=null;p.depth&&(Ie=p.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,te=p.stencil?ei:Qr,Ce=p.stencil?ia:Ir);let ke={colorFormat:t.RGBA8,depthFormat:Ie,scaleFactor:a};u=this.getBinding(),d=u.createProjectionLayer(ke),i.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),S=new Fr(d.textureWidth,d.textureHeight,{format:Or,type:hr,depthTexture:new va(d.textureWidth,d.textureHeight,Ce,void 0,void 0,void 0,void 0,void 0,void 0,te),stencilBuffer:p.stencil,colorSpace:e.outputColorSpace,samples:p.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let te={antialias:p.antialias,alpha:!0,depth:p.depth,stencil:p.stencil,framebufferScaleFactor:a};h=new XRWebGLLayer(i,t,te),i.updateRenderState({baseLayer:h}),e.setPixelRatio(1),e.setSize(h.framebufferWidth,h.framebufferHeight,!1),S=new Fr(h.framebufferWidth,h.framebufferHeight,{format:Or,type:hr,colorSpace:e.outputColorSpace,stencilBuffer:p.stencil,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(o),c=null,n=await i.requestReferenceSpace(s),pe.setContext(i),pe.start(),r.isPresenting=!0,r.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function B(Z){for(let te=0;te<Z.removed.length;te++){let Ce=Z.removed[te],Ie=T.indexOf(Ce);Ie>=0&&(T[Ie]=null,w[Ie].disconnect(Ce))}for(let te=0;te<Z.added.length;te++){let Ce=Z.added[te],Ie=T.indexOf(Ce);if(Ie===-1){for(let fe=0;fe<w.length;fe++)if(fe>=T.length){T.push(Ce),Ie=fe;break}else if(T[fe]===null){T[fe]=Ce,Ie=fe;break}if(Ie===-1)break}let ke=w[Ie];ke&&ke.connect(Ce)}}function X(Z,te){te===null?Z.matrixWorld.copy(Z.matrix):Z.matrixWorld.multiplyMatrices(te.matrixWorld,Z.matrix),Z.matrixWorldInverse.copy(Z.matrixWorld).invert()}this.updateCamera=function(Z){if(i===null)return;let te=Z.near,Ce=Z.far;_.texture!==null&&(_.depthNear>0&&(te=_.depthNear),_.depthFar>0&&(Ce=_.depthFar)),A.near=L.near=b.near=te,A.far=L.far=b.far=Ce,(P!==A.near||I!==A.far)&&(i.updateRenderState({depthNear:A.near,depthFar:A.far}),P=A.near,I=A.far),A.layers.mask=Z.layers.mask|6,b.layers.mask=A.layers.mask&-5,L.layers.mask=A.layers.mask&-3;let Ie=Z.parent,ke=A.cameras;X(A,Ie);for(let fe=0;fe<ke.length;fe++)X(ke[fe],Ie);A.projectionMatrix.copy(b.projectionMatrix),A.projectionMatrixInverse.copy(b.projectionMatrixInverse),g===null&&Z.isPerspectiveCamera&&(g={camera:Z,fov:Z.fov,zoom:Z.zoom}),V(Z,A,Ie)};function V(Z,te,Ce){Ce===null?Z.matrix.copy(te.matrixWorld):(Z.matrix.copy(Ce.matrixWorld),Z.matrix.invert(),Z.matrix.multiply(te.matrixWorld)),Z.matrix.decompose(Z.position,Z.quaternion,Z.scale),Z.updateMatrixWorld(!0),Z.projectionMatrix.copy(te.projectionMatrix),Z.projectionMatrixInverse.copy(te.projectionMatrixInverse),Z.isPerspectiveCamera&&(Z.fov=aa*2*Math.atan(1/Z.projectionMatrix.elements[5]),Z.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(!(d===null&&h===null))return o},this.setFoveation=function(Z){o=Z,d!==null&&(d.fixedFoveation=Z),h!==null&&h.fixedFoveation!==void 0&&(h.fixedFoveation=Z)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(A)},this.getCameraTexture=function(Z){return m[Z]};let j=null;function ce(Z,te){if(l=te.getViewerPose(c||n),v=te,l!==null){let Ce=l.views;h!==null&&(e.setRenderTargetFramebuffer(S,h.framebuffer),e.setRenderTarget(S));let Ie=!1;Ce.length!==A.cameras.length&&(A.cameras.length=0,Ie=!0);for(let fe=0;fe<Ce.length;fe++){let $e=Ce[fe],it=null;if(h!==null)it=h.getViewport($e);else{let ze=u.getViewSubImage(d,$e);it=ze.viewport,fe===0&&(e.setRenderTargetTextures(S,ze.colorTexture,ze.depthStencilTexture),e.setRenderTarget(S))}let Fe=C[fe];Fe===void 0&&(Fe=new nr,Fe.layers.enable(fe),Fe.viewport=new wt,C[fe]=Fe),Fe.matrix.fromArray($e.transform.matrix),Fe.matrix.decompose(Fe.position,Fe.quaternion,Fe.scale),Fe.projectionMatrix.fromArray($e.projectionMatrix),Fe.projectionMatrixInverse.copy(Fe.projectionMatrix).invert(),Fe.viewport.set(it.x,it.y,it.width,it.height),fe===0&&(A.matrix.copy(Fe.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),Ie===!0&&A.cameras.push(Fe)}let ke=i.enabledFeatures;if(ke&&ke.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&y){u=r.getBinding();let fe=u.getDepthInformation(Ce[0]);fe&&fe.isValid&&fe.texture&&_.init(fe,i.renderState)}if(ke&&ke.includes("camera-access")&&y){e.state.unbindTexture(),u=r.getBinding();for(let fe=0;fe<Ce.length;fe++){let $e=Ce[fe].camera;if($e){let it=m[$e];it||(it=new Ou,m[$e]=it);let Fe=u.getCameraImage($e);it.sourceTexture=Fe}}}}for(let Ce=0;Ce<w.length;Ce++){let Ie=T[Ce],ke=w[Ce];Ie!==null&&ke!==void 0&&ke.update(Ie,te,c||n)}j&&j(Z,te),te.detectedPlanes&&r.dispatchEvent({type:"planesdetected",data:te}),v=null}let pe=new dh;pe.setAnimationLoop(ce),this.setAnimationLoop=function(Z){j=Z},this.dispose=function(){}}},ex=new lt,qh=new Je;qh.set(-1,0,0,0,1,0,0,0,1);function tx(e,t){function r(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function i(m,p){p.color.getRGB(m.fogColor.value,th(e)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function a(m,p,M,S,w){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?n(m,p):p.isMeshLambertMaterial?(n(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(n(m,p),d(m,p)):p.isMeshPhongMaterial?(n(m,p),u(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(n(m,p),h(m,p),p.isMeshPhysicalMaterial&&v(m,p,w)):p.isMeshMatcapMaterial?(n(m,p),y(m,p)):p.isMeshDepthMaterial?n(m,p):p.isMeshDistanceMaterial?(n(m,p),_(m,p)):p.isMeshNormalMaterial?n(m,p):p.isLineBasicMaterial?(s(m,p),p.isLineDashedMaterial&&o(m,p)):p.isPointsMaterial?c(m,p,M,S):p.isSpriteMaterial?l(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function n(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,r(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,r(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,r(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Qt&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,r(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Qt&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,r(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,r(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,r(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let M=t.get(p),S=M.envMap,w=M.envMapRotation;S&&(m.envMap.value=S,m.envMapRotation.value.setFromMatrix4(ex.makeRotationFromEuler(w)).transpose(),S.isCubeTexture&&S.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(qh),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,r(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,r(p.aoMap,m.aoMapTransform))}function s(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,r(p.map,m.mapTransform))}function o(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function c(m,p,M,S){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*M,m.scale.value=S*.5,p.map&&(m.map.value=p.map,r(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,r(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function l(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,r(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,r(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function u(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function d(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function h(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,r(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,r(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function v(m,p,M){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,r(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,r(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,r(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,r(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,r(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,r(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Qt&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,r(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,r(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=M.texture,m.transmissionSamplerSize.value.set(M.width,M.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,r(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,r(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,r(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,r(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,r(p.specularIntensityMap,m.specularIntensityMapTransform))}function y(m,p){p.matcap&&(m.matcap.value=p.matcap)}function _(m,p){let M=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(M.matrixWorld),m.nearDistance.value=M.shadow.camera.near,m.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:a}}function rx(e,t,r,i){let a={},n={};function s(M,S){let w=S.program;i.uniformBlockBinding(M,w,a[M.id])}function o(M,S){let w=a[M.id];w===void 0&&(y(M),w=c(M),a[M.id]=w,M.addEventListener("dispose",m));let T=S.program;i.updateUBOMapping(M,T);let x=t.render.frame;n[M.id]!==x&&(l(M),n[M.id]=x)}function c(M){let S=e.createBuffer(),w=M.__size,T=M.usage;return e.bindBuffer(e.UNIFORM_BUFFER,S),e.bufferData(e.UNIFORM_BUFFER,w,T),e.bindBuffer(e.UNIFORM_BUFFER,null),S}function l(M){let S=a[M.id],w=M.uniforms,T=M.__cache;e.bindBuffer(e.UNIFORM_BUFFER,S);for(let x=0,f=w.length;x<f;x++){let g=w[x];if(Array.isArray(g))for(let b=0,L=g.length;b<L;b++)u(g[b],x,b,T);else u(g,x,0,T)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(M,S,w,T){if(h(M,S,w,T)===!0){let x=M.__offset,f=M.value;if(Array.isArray(f)){let g=0;for(let b=0;b<f.length;b++){let L=f[b],C=_(L,!0);d(L,M.__data,g),g+=C.storage/Float32Array.BYTES_PER_ELEMENT}}else d(f,M.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,x,M.__data)}}function d(M,S,w){typeof M=="number"||typeof M=="boolean"?S[w]=M:M.isMatrix3?(S[w]=M.elements[0],S[w+1]=M.elements[1],S[w+2]=M.elements[2],S[w+3]=0,S[w+4]=M.elements[3],S[w+5]=M.elements[4],S[w+6]=M.elements[5],S[w+7]=0,S[w+8]=M.elements[6],S[w+9]=M.elements[7],S[w+10]=M.elements[8],S[w+11]=0):ArrayBuffer.isView(M)?S.set(M.subarray(0,S.length-w),w):M.toArray(S,w)}function h(M,S,w,T){let x=M.value,f=S+"_"+w;if(Array.isArray(x)){T[f]===void 0&&(T[f]=[]);let g=T[f],b=!1;for(let L=0;L<x.length;L++)v(x[L],g,L)===!0&&(b=!0);return b}return v(x,T,f)}function v(M,S,w){if(S[w]===void 0)return typeof M=="number"||typeof M=="boolean"?S[w]=M:ArrayBuffer.isView(M)?S[w]=M.slice():S[w]=M.clone(),!0;{let T=S[w];if(typeof M=="number"||typeof M=="boolean"){if(T!==M)return S[w]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(T.equals(M)===!1)return T.copy(M),!0}}return!1}function y(M){let S=M.uniforms,w=0,T=16;for(let f=0,g=S.length;f<g;f++){let b=Array.isArray(S[f])?S[f]:[S[f]];for(let L=0,C=b.length;L<C;L++){let A=b[L],P=Array.isArray(A.value)?A.value:[A.value],I=Array.isArray(S[f])||Array.isArray(A.value),O=w;for(let B=0,X=P.length;B<X;B++){let V=P[B],j=_(V,I),ce=w%T,pe=ce%j.boundary,Z=ce+pe;w+=pe,Z!==0&&T-Z<j.storage&&(w+=T-Z),B===0&&(O=w),w+=j.storage}let G=A.type==="int"?Int32Array:A.type==="uint"?Uint32Array:Float32Array;A.__data=new G((w-O)/Float32Array.BYTES_PER_ELEMENT),A.__offset=O}}let x=w%T;return x>0&&(w+=T-x),M.__size=w,M.__cache={},this}function _(M,S){let w={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(w.boundary=4,w.storage=4):M.isVector2?(w.boundary=8,w.storage=8):M.isVector3||M.isColor?(w.boundary=16,w.storage=12):M.isVector4?(w.boundary=16,w.storage=16):M.isMatrix3?(w.boundary=16,w.storage=48):M.isMatrix4?(w.boundary=16,w.storage=64):M.isTexture?Ke("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(M)?(w.boundary=16,w.storage=M.byteLength):Ke("WebGLRenderer: Unsupported uniform value type.",M),S===!0&&(w.boundary=16,w.storage=Math.ceil(w.storage/16)*16),w}function m(M){let S=M.target;S.removeEventListener("dispose",m),e.deleteBuffer(a[S.id]),delete a[S.id],delete n[S.id]}function p(){for(let M in a)e.deleteBuffer(a[M]);a={},n={}}return{bind:s,update:o,dispose:p}}var ix=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Vr=null;function ax(){return Vr===null&&(Vr=new Lu(ix,16,16,Di,Ur),Vr.name="DFG_LUT",Vr.minFilter=ir,Vr.magFilter=ir,Vr.wrapS=Jr,Vr.wrapT=Jr,Vr.generateMipmaps=!1,Vr.needsUpdate=!0),Vr}var nx=class{constructor(e={}){let{canvas:t=Ap(),context:r=null,depth:i=!0,stencil:a=!1,alpha:n=!1,antialias:s=!1,premultipliedAlpha:o=!0,preserveDrawingBuffer:c=!1,powerPreference:l="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:h=hr}=e;this.isWebGLRenderer=!0;let v;if(r!==null){if(typeof WebGLRenderingContext<"u"&&r instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");v=r.getContextAttributes().alpha}else v=n;let y=h,_=new Set([ho,uo,co]),m=new Set([hr,Ir,Fa,ia,so,oo]),p=new Uint32Array(4),M=new Int32Array(4),S={textures:[],min:[],max:[],resolution:[],intensity:[]},w=null,T=null,x=[],f=[],g=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Zr,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let b=this,L=!1,C=null,A=null,P=null,I=null;this._outputColorSpace=Nt;let O=0,G=0,B=null,X=-1,V=null,j=new wt,ce=new wt,pe=null,Z=new Ze(0),te=0,Ce=t.width,Ie=t.height,ke=1,fe=null,$e=null,it=new wt(0,0,Ce,Ie),Fe=new wt(0,0,Ce,Ie),ze=!1,ue=new Za,me=new g0,he=!1,Ee=!1,Pe=new lt,xe=new D,Ue=new wt,Y={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ie=!1;function Ae(){return B===null?ke:1}let k=r;function pt(R,z){return t.getContext(R,z)}let Ve,et,de,nt,We,je,At,N,E,W,ae,J,ye,_e,H,se,Te,He,U,le,ne,ve,De;try{let R={alpha:!0,depth:i,stencil:a,antialias:s,premultipliedAlpha:o,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine","three.js r188"),t.addEventListener("webglcontextlost",qe,!1),t.addEventListener("webglcontextrestored",at,!1),t.addEventListener("webglcontextcreationerror",Xe,!1),k===null){let z="webgl2";if(k=pt(z,R),k===null)throw pt(z)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Re()}catch(R){throw t.removeEventListener("webglcontextlost",qe,!1),t.removeEventListener("webglcontextrestored",at,!1),t.removeEventListener("webglcontextcreationerror",Xe,!1),dt("WebGLRenderer: "+R.message),R}function Re(){Ve=new l_(k),Ve.init(),ne=new Yy(k,Ve),et=new Zv(k,Ve,e,ne),de=new jy(k,Ve),et.reversedDepthBuffer&&d&&de.buffers.depth.setReversed(!0),A=k.createFramebuffer(),P=k.createFramebuffer(),I=k.createFramebuffer(),nt=new h_(k),We=new Ny,je=new $y(k,Ve,de,We,et,ne,nt),At=new o_(b),N=new cm(k),ve=new Yv(k,N),E=new c_(k,N,nt,ve),W=new f_(k,E,N,ve,nt),He=new d_(k,et,je),H=new Jv(We),ae=new Dy(b,At,Ve,et,ve,H),J=new tx(b,We),ye=new Uy,_e=new Gy(Ve),Te=new $v(b,At,de,W,v,o),se=new Xy(b,W,et),De=new rx(k,nt,et,de),U=new Kv(k,Ve,nt),le=new u_(k,Ve,nt),nt.programs=ae.programs,b.capabilities=et,b.extensions=Ve,b.properties=We,b.renderLists=ye,b.shadowMap=se,b.state=de,b.info=nt}y!==hr&&(g=new m_(y,t.width,t.height,s,i,a));let oe=new Qy(b,k);this.xr=oe,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let R=Ve.get("WEBGL_lose_context");R&&R.loseContext()},this.forceContextRestore=function(){let R=Ve.get("WEBGL_lose_context");R&&R.restoreContext()},this.getPixelRatio=function(){return ke},this.setPixelRatio=function(R){R===void 0||R===ke||(ke=R,this.setSize(Ce,Ie,!1))},this.getSize=function(R){return R.set(Ce,Ie)},this.setSize=function(R,z,K=!0){if(oe.isPresenting){Ke("WebGLRenderer: Can't change size while VR device is presenting.");return}Ce=R,Ie=z,t.width=Math.floor(R*ke),t.height=Math.floor(z*ke),K===!0&&(t.style.width=R+"px",t.style.height=z+"px"),g!==null&&g.setSize(t.width,t.height),this.setViewport(0,0,R,z)},this.getDrawingBufferSize=function(R){return R.set(Ce*ke,Ie*ke).floor()},this.setDrawingBufferSize=function(R,z,K){Ce=R,Ie=z,ke=K,t.width=Math.floor(R*K),t.height=Math.floor(z*K),g!==null&&g.setSize(t.width,t.height),this.setViewport(0,0,R,z)},this.setEffects=function(R){if(y===hr){dt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(R){for(let z=0;z<R.length;z++)if(R[z].isOutputPass===!0){Ke("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}g.setEffects(R||[])},this.getCurrentViewport=function(R){return R.copy(j)},this.getViewport=function(R){return R.copy(it)},this.setViewport=function(R,z,K,$){R.isVector4?it.set(R.x,R.y,R.z,R.w):it.set(R,z,K,$),de.viewport(j.copy(it).multiplyScalar(Ae()).round())},this.getScissor=function(R){return R.copy(Fe)},this.setScissor=function(R,z,K,$){R.isVector4?Fe.set(R.x,R.y,R.z,R.w):Fe.set(R,z,K,$),de.scissor(ce.copy(Fe).multiplyScalar(Ae()).round())},this.getScissorTest=function(){return ze},this.setScissorTest=function(R){de.setScissorTest(ze=R)},this.setOpaqueSort=function(R){fe=R},this.setTransparentSort=function(R){$e=R},this.getClearColor=function(R){return R.copy(Te.getClearColor())},this.setClearColor=function(){Te.setClearColor(...arguments)},this.getClearAlpha=function(){return Te.getClearAlpha()},this.setClearAlpha=function(){Te.setClearAlpha(...arguments)},this.clear=function(R=!0,z=!0,K=!0){let $=0;if(R){let q=!1;if(B!==null){let ge=B.texture.format;q=_.has(ge)}if(q){let ge=B.texture.type,we=m.has(ge),Se=Te.getClearColor(),Ne=Te.getClearAlpha(),Ye=Se.r,Qe=Se.g,ut=Se.b;we?(p[0]=Ye,p[1]=Qe,p[2]=ut,p[3]=Ne,k.clearBufferuiv(k.COLOR,0,p)):(M[0]=Ye,M[1]=Qe,M[2]=ut,M[3]=Ne,k.clearBufferiv(k.COLOR,0,M))}else $|=k.COLOR_BUFFER_BIT}z&&($|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),K&&($|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),$!==0&&k.clear($)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(R){R.setRenderer(this),C=R},this.dispose=function(){t.removeEventListener("webglcontextlost",qe,!1),t.removeEventListener("webglcontextrestored",at,!1),t.removeEventListener("webglcontextcreationerror",Xe,!1),g!==null&&g.dispose(),Te.dispose(),ye.dispose(),_e.dispose(),je.dispose(),We.dispose(),At.dispose(),W.dispose(),E.dispose(),ve.dispose(),De.dispose(),ae.dispose(),oe.dispose(),oe.removeEventListener("sessionstart",rc),oe.removeEventListener("sessionend",ic),Ei.stop()};function qe(R){R.preventDefault(),tu("WebGLRenderer: Context Lost."),L=!0}function at(){tu("WebGLRenderer: Context Restored."),L=!1;let R=nt.autoReset,z=se.enabled,K=se.autoUpdate,$=se.needsUpdate,q=se.type;Re(),nt.autoReset=R,se.enabled=z,se.autoUpdate=K,se.needsUpdate=$,se.type=q}function Xe(R){dt("WebGLRenderer: A WebGL context could not be created. Reason: ",R.statusMessage)}function Le(R){let z=R.target;z.removeEventListener("dispose",Le),ot(z)}function ot(R){vt(R),We.remove(R)}function vt(R){let z=We.get(R).programs;z!==void 0&&(z.forEach(function(K){ae.releaseProgram(K)}),(R.isShaderMaterial||R.isNodeMaterial)&&ae.releaseShaderCache(R))}this.renderBufferDirect=function(R,z,K,$,q,ge){z===null&&(z=Y);let we=q.isMesh&&q.matrixWorld.determinantAffine()<0,Se=Vd(R,z,K,$,q);de.setMaterial($,we);let Ne=K.index,Ye=1;if($.wireframe===!0){if(Ne=E.getWireframeAttribute(K),Ne===void 0)return;Ye=2}let Qe=K.drawRange,ut=K.attributes.position,Be=Qe.start*Ye,ft=(Qe.start+Qe.count)*Ye;ge!==null&&(Be=Math.max(Be,ge.start*Ye),ft=Math.min(ft,(ge.start+ge.count)*Ye)),Ne!==null?(Be=Math.max(Be,0),ft=Math.min(ft,Ne.count)):ut!=null&&(Be=Math.max(Be,0),ft=Math.min(ft,ut.count));let Rt=ft-Be;if(Rt<0||Rt===1/0)return;ve.setup(q,$,Se,K,Ne);let _t,xt=U;if(Ne!==null&&(_t=N.get(Ne),xt=le,xt.setIndex(_t)),q.isMesh)$.wireframe===!0?(de.setLineWidth($.wireframeLinewidth*Ae()),xt.setMode(k.LINES)):xt.setMode(k.TRIANGLES);else if(q.isLine){let Lt=$.linewidth;Lt===void 0&&(Lt=1),de.setLineWidth(Lt*Ae()),q.isLineSegments?xt.setMode(k.LINES):q.isLineLoop?xt.setMode(k.LINE_LOOP):xt.setMode(k.LINE_STRIP)}else q.isPoints?xt.setMode(k.POINTS):q.isSprite&&xt.setMode(k.TRIANGLES);if(q.isBatchedMesh)if(Ve.get("WEBGL_multi_draw"))xt.renderMultiDraw(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount);else{let Lt=q._multiDrawStarts,Ge=q._multiDrawCounts,Jt=q._multiDrawCount,Ai=Ne?N.get(Ne).bytesPerElement:1,Ri=We.get($).currentProgram.getUniforms();for(let Xt=0;Xt<Jt;Xt++)Ri.setValue(k,"_gl_DrawID",Xt),xt.render(Lt[Xt]/Ai,Ge[Xt])}else if(q.isInstancedMesh)xt.renderInstances(Be,Rt,q.count);else if(K.isInstancedBufferGeometry){let Lt=K._maxInstanceCount!==void 0?K._maxInstanceCount:1/0,Ge=Math.min(K.instanceCount,Lt);xt.renderInstances(Be,Rt,Ge)}else xt.render(Be,Rt)};function tc(R,z,K,$){C!==null&&R.isNodeMaterial&&C.setObject($,R),he===!0&&H.setState(R,K,!1),R.transparent===!0&&R.side===Wt&&R.forceSinglePass===!1?(R.side=Qt,R.needsUpdate=!0,Pa(R,z,$),R.side=Ci,R.needsUpdate=!0,Pa(R,z,$),R.side=Wt):Pa(R,z,$)}this.compile=function(R,z,K=null){K===null&&(K=R),C!==null&&C.renderStart(R,z,K),T=_e.get(K),T.init(z),f.push(T),K.traverseVisible(function(q){q.isLight&&q.layers.test(z.layers)&&(T.pushLight(q),q.castShadow&&T.pushShadow(q))}),R!==K&&R.traverseVisible(function(q){q.isLight&&q.layers.test(z.layers)&&(T.pushLight(q),q.castShadow&&T.pushShadow(q))}),T.setupLights(),C!==null&&C.updateLights(T.state.lightsArray),Ee=this.localClippingEnabled,he=H.init(this.clippingPlanes,Ee),he===!0&&H.setGlobalState(this.clippingPlanes,z),C!==null&&se.render(T.state.shadowsArray,K,z);let $=new Set;return R.traverse(function(q){if(!(q.isMesh||q.isPoints||q.isLine||q.isSprite))return;let ge=q.material;if(ge)if(Array.isArray(ge))for(let we=0;we<ge.length;we++){let Se=ge[we];tc(Se,K,z,q),$.add(Se)}else tc(ge,K,z,q),$.add(ge)}),T=f.pop(),C!==null&&C.renderEnd(),$},this.compileAsync=function(R,z,K=null){let $=this.compile(R,z,K);return new Promise(q=>{function ge(){if($.forEach(function(we){let Se=We.get(we).currentProgram;(Se===void 0||Se.isReady())&&$.delete(we)}),$.size===0){q(R);return}setTimeout(ge,10)}Ve.get("KHR_parallel_shader_compile")!==null?ge():setTimeout(ge,10)})};let Vs=null;function Gd(R){Vs&&Vs(R)}function rc(){Ei.stop()}function ic(){Ei.start()}let Ei=new dh;Ei.setAnimationLoop(Gd),typeof self<"u"&&Ei.setContext(self),this.setAnimationLoop=function(R){Vs=R,oe.setAnimationLoop(R),R===null?Ei.stop():Ei.start()},oe.addEventListener("sessionstart",rc),oe.addEventListener("sessionend",ic),this.render=function(R,z){if(z!==void 0&&z.isCamera!==!0){dt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(L===!0)return;C!==null&&C.renderStart(R,z);let K=oe.enabled===!0&&oe.isPresenting===!0,$=g!==null&&(B===null||K)&&g.begin(b,B);if(R.matrixWorldAutoUpdate===!0&&R.updateMatrixWorld(),z.parent===null&&z.matrixWorldAutoUpdate===!0&&z.updateMatrixWorld(),oe.enabled===!0&&oe.isPresenting===!0&&(g===null||g.isCompositing()===!1)&&(oe.cameraAutoUpdate===!0&&oe.updateCamera(z),z=oe.getCamera()),R.isScene===!0&&R.onBeforeRender(b,R,z,B),T=_e.get(R,f.length),T.init(z),T.state.textureUnits=je.getTextureUnits(),f.push(T),Pe.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),z.isArrayCamera?me.setFromArrayCamera(z):ue.setFromProjectionMatrix(Pe,Mr,z.reversedDepth),Ee=this.localClippingEnabled,he=H.init(this.clippingPlanes,Ee),w=ye.get(R,x.length),w.init(),x.push(w),this.info.render.frame++,oe.enabled===!0&&oe.isPresenting===!0){let ge=b.xr.getDepthSensingMesh();ge!==null&&Ws(ge,z,-1/0,b.sortObjects)}Ws(R,z,0,b.sortObjects),w.finish(),C!==null&&C.updateLights(T.state.lightsArray),b.sortObjects===!0&&w.sort(fe,$e),ie=oe.enabled===!1||oe.isPresenting===!1||oe.hasDepthSensing()===!1,ie&&Te.addToRenderList(w,R),this.info.autoReset===!0&&this.info.reset(),he===!0&&H.beginShadows();let q=T.state.shadowsArray;if(se.render(q,R,z),he===!0&&H.endShadows(),($&&g.hasRenderPass())===!1){let ge=w.opaque,we=w.transmissive;if(T.setupLights(),z.isArrayCamera){let Se=z.cameras;if(we.length>0)for(let Ne=0,Ye=Se.length;Ne<Ye;Ne++){let Qe=Se[Ne];nc(ge,we,R,Qe)}ie&&Te.render(R);for(let Ne=0,Ye=Se.length;Ne<Ye;Ne++){let Qe=Se[Ne];ac(w,R,Qe,Qe.viewport)}}else we.length>0&&nc(ge,we,R,z),ie&&Te.render(R),ac(w,R,z)}B!==null&&G===0&&(je.updateMultisampleRenderTarget(B),je.updateRenderTargetMipmap(B)),$&&g.end(b),R.isScene===!0&&R.onAfterRender(b,R,z),ve.resetDefaultState(),X=-1,V=null,f.pop(),f.length>0?(T=f[f.length-1],je.setTextureUnits(T.state.textureUnits),he===!0&&H.setGlobalState(b.clippingPlanes,T.state.camera)):T=null,x.pop(),x.length>0?w=x[x.length-1]:w=null,C!==null&&C.renderEnd()};function Ws(R,z,K,$){if(R.visible===!1)return;if(R.layers.test(z.layers)){if(R.isGroup)K=R.renderOrder;else if(R.isLOD)R.autoUpdate===!0&&R.update(z);else if(R.isLight)T.pushLight(R),R.castShadow&&T.pushShadow(R);else if(R.isSprite){let ge=z.isArrayCamera?me:ue;if(!R.frustumCulled||R.intersectsFrustum(ge)){$&&Ue.setFromMatrixPosition(R.matrixWorld).applyMatrix4(Pe);let we=W.update(R),Se=R.material;Se.visible&&w.push(R,we,Se,K,Ue.z,null,z)}}else if(R.isMesh||R.isLine||R.isPoints){let ge=z.isArrayCamera?me:ue;if(!R.frustumCulled||R.intersectsFrustum(ge)){let we=W.update(R),Se=R.material;if($&&(R.boundingSphere!==void 0?(R.boundingSphere===null&&R.computeBoundingSphere(),Ue.copy(R.boundingSphere.center)):(we.boundingSphere===null&&we.computeBoundingSphere(),Ue.copy(we.boundingSphere.center)),Ue.applyMatrix4(R.matrixWorld).applyMatrix4(Pe)),Array.isArray(Se)){let Ne=we.groups;for(let Ye=0,Qe=Ne.length;Ye<Qe;Ye++){let ut=Ne[Ye],Be=Se[ut.materialIndex];Be&&Be.visible&&w.push(R,we,Be,K,Ue.z,ut,z)}}else Se.visible&&w.push(R,we,Se,K,Ue.z,null,z)}}}let q=R.children;for(let ge=0,we=q.length;ge<we;ge++)Ws(q[ge],z,K,$)}function ac(R,z,K,$){let{opaque:q,transmissive:ge,transparent:we}=R;T.setupLightsView(K),he===!0&&H.setGlobalState(b.clippingPlanes,K),$&&de.viewport(j.copy($)),q.length>0&&Sn(q,z,K),ge.length>0&&Sn(ge,z,K),we.length>0&&Sn(we,z,K),de.buffers.depth.setTest(!0),de.buffers.depth.setMask(!0),de.buffers.color.setMask(!0),de.setPolygonOffset(!1)}function nc(R,z,K,$){if((K.isScene===!0?K.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[$.id]===void 0){let ut=Ve.has("EXT_color_buffer_half_float")||Ve.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[$.id]=new Fr(1,1,{generateMipmaps:!0,type:ut?Ur:hr,minFilter:ra,samples:Math.max(4,et.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:st.workingColorSpace})}let q=T.state.transmissionRenderTarget[$.id],ge=$.viewport||j;q.setSize(ge.z*b.transmissionResolutionScale,ge.w*b.transmissionResolutionScale);let we=b.getRenderTarget(),Se=b.getActiveCubeFace(),Ne=b.getActiveMipmapLevel();b.setRenderTarget(q),b.getClearColor(Z),te=b.getClearAlpha(),te<1&&b.setClearColor(16777215,.5),b.clear(),ie&&Te.render(K);let Ye=b.toneMapping;b.toneMapping=Zr;let Qe=$.viewport;if($.viewport!==void 0&&($.viewport=void 0),T.setupLightsView($),he===!0&&H.setGlobalState(b.clippingPlanes,$),Sn(R,K,$),je.updateMultisampleRenderTarget(q),je.updateRenderTargetMipmap(q),Ve.has("WEBGL_multisampled_render_to_texture")===!1){let ut=!1;for(let Be=0,ft=z.length;Be<ft;Be++){let Rt=z[Be],{object:_t,geometry:xt,material:Lt,group:Ge}=Rt;if(Lt.side===Wt&&_t.layers.test($.layers)){let Jt=Lt.side;Lt.side=Qt,Lt.needsUpdate=!0,sc(_t,K,$,xt,Lt,Ge),Lt.side=Jt,Lt.needsUpdate=!0,ut=!0}}ut===!0&&(je.updateMultisampleRenderTarget(q),je.updateRenderTargetMipmap(q))}b.setRenderTarget(we,Se,Ne),b.setClearColor(Z,te),Qe!==void 0&&($.viewport=Qe),b.toneMapping=Ye}function Sn(R,z,K){let $=z.isScene===!0?z.overrideMaterial:null;for(let q=0,ge=R.length;q<ge;q++){let we=R[q],{object:Se,geometry:Ne,group:Ye}=we,Qe=we.material;Qe.allowOverride===!0&&$!==null&&(Qe=$),Se.layers.test(K.layers)&&sc(Se,z,K,Ne,Qe,Ye)}}function sc(R,z,K,$,q,ge){C!==null&&q.isNodeMaterial&&C.setObject(R,q),R.onBeforeRender(b,z,K,$,q,ge),R.modelViewMatrix.multiplyMatrices(K.matrixWorldInverse,R.matrixWorld),R.normalMatrix.getNormalMatrix(R.modelViewMatrix),q.onBeforeRender(b,z,K,$,R,ge),q.transparent===!0&&q.side===Wt&&q.forceSinglePass===!1?(q.side=Qt,q.needsUpdate=!0,b.renderBufferDirect(K,z,$,q,R,ge),q.side=Ci,q.needsUpdate=!0,b.renderBufferDirect(K,z,$,q,R,ge),q.side=Wt):b.renderBufferDirect(K,z,$,q,R,ge),R.onAfterRender(b,z,K,$,q,ge)}function oc(R){let z=0;for(let K of R)K.texture!==null&&z++;return z}function Pa(R,z,K){z.isScene!==!0&&(z=Y);let $=We.get(R),q=T.state.lights,ge=T.state.shadowsArray,we=q.state.version,Se=ae.getParameters(R,q.state,ge,z,K,T.state.lightProbeGridArray),Ne=ae.getProgramCacheKey(Se),Ye=$.programs;$.environment=R.isMeshStandardMaterial||R.isMeshLambertMaterial||R.isMeshPhongMaterial?z.environment:null,$.fog=z.fog;let Qe=R.isMeshStandardMaterial||R.isMeshLambertMaterial&&!R.envMap||R.isMeshPhongMaterial&&!R.envMap;$.envMap=At.get(R.envMap||$.environment,Qe),$.envMapRotation=$.environment!==null&&R.envMap===null?z.environmentRotation:R.envMapRotation,Ye===void 0&&(R.addEventListener("dispose",Le),Ye=new Map,$.programs=Ye,$.programVariants=new Map);let ut=Ye.get(Ne);if(ut!==void 0){if($.currentProgram===ut&&$.lightsStateVersion===we)return cc(R,Se),ut}else Se.uniforms=ae.getUniforms(R),C!==null&&R.isNodeMaterial&&C.build(R,K,Se),R.onBeforeCompile(Se,b),ut=ae.acquireProgram(Se,Ne),Ye.set(Ne,ut),$.uniforms=Se.uniforms;let Be=$.uniforms;return(!R.isShaderMaterial&&!R.isRawShaderMaterial||R.clipping===!0)&&(Be.clippingPlanes=H.uniform),cc(R,Se),$.needsLights=qd(R),$.lightsStateVersion=we,$.needsLights&&(Be.ambientLightColor.value=q.state.ambient,Be.sunLights.value=q.state.sun,Be.sunLightShadows.value=q.state.sunShadow,Be.directionalLights.value=q.state.directional,Be.directionalLightShadows.value=q.state.directionalShadow,Be.spotLights.value=q.state.spot,Be.spotLightShadows.value=q.state.spotShadow,Be.rectAreaLights.value=q.state.rectArea,Be.ltc_1.value=q.state.rectAreaLTC1,Be.ltc_2.value=q.state.rectAreaLTC2,Be.pointLights.value=q.state.point,Be.pointLightShadows.value=q.state.pointShadow,Be.hemisphereLights.value=q.state.hemi,Be.sunShadowMatrix.value=q.state.sunShadowMatrix,Be.sunShadowCascade.value=q.state.sunShadowCascade,Be.directionalShadowMatrix.value=q.state.directionalShadowMatrix,Be.spotLightMatrix.value=q.state.spotLightMatrix,Be.spotLightMap.value=q.state.spotLightMap,Be.pointShadowMatrix.value=q.state.pointShadowMatrix),$.numLightProbeGrids=oc(T.state.lightProbeGridArray),$.currentProgram=ut,$.uniformsList=null,ut}function Hd(R,z,K,$,q){let ge=We.get(R),we=ge.currentProgram.id+","+$+","+q,Se=ge.programVariants.get(we);return Se===void 0?(Se=Pa(R,z,K),ge.programVariants.set(we,Se)):(ge.currentProgram=Se,ge.uniformsList=null,ge.outputColorSpace=$,ge.toneMapping=q),Se}function lc(R){if(R.uniformsList===null){let z=R.currentProgram.getUniforms();R.uniformsList=Ms.seqWithValue(z.seq,R.uniforms)}return R.uniformsList}function cc(R,z){let K=We.get(R);K.outputColorSpace=z.outputColorSpace,K.batching=z.batching,K.batchingColor=z.batchingColor,K.instancing=z.instancing,K.instancingColor=z.instancingColor,K.instancingMorph=z.instancingMorph,K.skinning=z.skinning,K.morphTargets=z.morphTargets,K.morphNormals=z.morphNormals,K.morphColors=z.morphColors,K.morphTargetsCount=z.morphTargetsCount,K.numClippingPlanes=z.numClippingPlanes,K.numIntersection=z.numClipIntersection,K.vertexAlphas=z.vertexAlphas,K.vertexTangents=z.vertexTangents,K.toneMapping=z.toneMapping}function Vd(R,z,K,$,q){z.isScene!==!0&&(z=Y),je.resetTextureUnits();let ge=z.fog,we=$.isMeshStandardMaterial||$.isMeshLambertMaterial||$.isMeshPhongMaterial?z.environment:null,Se=B===null?b.outputColorSpace:B.isXRRenderTarget===!0?B.texture.colorSpace:st.workingColorSpace,Ne=$.isMeshStandardMaterial||$.isMeshLambertMaterial&&!$.envMap||$.isMeshPhongMaterial&&!$.envMap,Ye=At.get($.envMap||we,Ne),Qe=$.vertexColors===!0&&!!K.attributes.color&&K.attributes.color.itemSize===4,ut=!!K.attributes.tangent&&(!!$.normalMap||$.anisotropy>0),Be=!!K.morphAttributes.position,ft=!!K.morphAttributes.normal,Rt=!!K.morphAttributes.color,_t=Zr;$.toneMapped&&(B===null||B.isXRRenderTarget===!0)&&(_t=b.toneMapping);let xt=K.morphAttributes.position||K.morphAttributes.normal||K.morphAttributes.color,Lt=xt!==void 0?xt.length:0,Ge=We.get($),Jt=T.state.lights;if(he===!0&&(Ee===!0||R!==V)){let yt=R===V&&$.id===X;H.setState($,R,yt)}let Ai=!1,Ri=!1;$.version===Ge.__version?Ge.needsLights&&Ge.lightsStateVersion!==Jt.state.version||q.isBatchedMesh&&Ge.batching===!1||!q.isBatchedMesh&&Ge.batching===!0||q.isBatchedMesh&&Ge.batchingColor===!0&&q._colorsTexture===null||q.isBatchedMesh&&Ge.batchingColor===!1&&q._colorsTexture!==null||q.isInstancedMesh&&Ge.instancing===!1||!q.isInstancedMesh&&Ge.instancing===!0||q.isSkinnedMesh&&Ge.skinning===!1||!q.isSkinnedMesh&&Ge.skinning===!0||q.isInstancedMesh&&Ge.instancingColor===!0&&q.instanceColor===null||q.isInstancedMesh&&Ge.instancingColor===!1&&q.instanceColor!==null||q.isInstancedMesh&&Ge.instancingMorph===!0&&q.morphTexture===null||q.isInstancedMesh&&Ge.instancingMorph===!1&&q.morphTexture!==null||Ge.envMap!==Ye||$.fog===!0&&Ge.fog!==ge||Ge.numClippingPlanes!==void 0&&(Ge.numClippingPlanes!==H.numPlanes||Ge.numIntersection!==H.numIntersection)||Ge.vertexAlphas!==Qe||Ge.vertexTangents!==ut||Ge.morphTargets!==Be||Ge.morphNormals!==ft||Ge.morphColors!==Rt||Ge.morphTargetsCount!==Lt||Ge.numLightProbeGrids!==oc(T.state.lightProbeGridArray)?Ai=!0:(Ge.outputColorSpace!==Se||Ge.toneMapping!==_t)&&(Ri=!0):(Ai=!0,Ge.__version=$.version);let Xt=Ge.currentProgram;(Ai===!0||Ri===!0)&&(Xt=Ri===!0?Hd($,z,q,Se,_t):Pa($,z,q),C&&$.isNodeMaterial&&C.onUpdateProgram($,Xt,Ge));let Mn=!1,di=!1,Li=!1,ht=Xt.getUniforms(),Bt=Ge.uniforms;if(de.useProgram(Xt.program)&&(Mn=!0,di=!0,Li=!0),$.id!==X&&(X=$.id,di=!0),Mn||V!==R){de.buffers.depth.getReversed()&&R.reversedDepth!==!0&&(R._reversedDepth=!0,R.updateProjectionMatrix()),ht.setValue(k,"projectionMatrix",R.projectionMatrix),ht.setValue(k,"viewMatrix",R.matrixWorldInverse);let yt=ht.map.cameraPosition;yt!==void 0&&yt.setValue(k,xe.setFromMatrixPosition(R.matrixWorld)),et.logarithmicDepthBuffer&&ht.setValue(k,"logDepthBufFC",2/(Math.log(R.far+1)/Math.LN2)),($.isMeshPhongMaterial||$.isMeshToonMaterial||$.isMeshLambertMaterial||$.isMeshBasicMaterial||$.isMeshStandardMaterial||$.isShaderMaterial)&&ht.setValue(k,"isOrthographic",R.isOrthographicCamera===!0),V!==R&&(V=R,di=!0,Li=!0)}if(Ge.needsLights&&(Jt.state.sunShadowMap.length>0&&ht.setValue(k,"sunShadowMap",Jt.state.sunShadowMap,je),Jt.state.directionalShadowMap.length>0&&ht.setValue(k,"directionalShadowMap",Jt.state.directionalShadowMap,je),Jt.state.spotShadowMap.length>0&&ht.setValue(k,"spotShadowMap",Jt.state.spotShadowMap,je),Jt.state.pointShadowMap.length>0&&ht.setValue(k,"pointShadowMap",Jt.state.pointShadowMap,je)),q.isSkinnedMesh){ht.setOptional(k,q,"bindMatrix"),ht.setOptional(k,q,"bindMatrixInverse");let yt=q.skeleton;yt&&(yt.boneTexture===null&&yt.computeBoneTexture(),ht.setValue(k,"boneTexture",yt.boneTexture,je))}q.isBatchedMesh&&(ht.setOptional(k,q,"batchingTexture"),ht.setValue(k,"batchingTexture",q._matricesTexture,je),ht.setOptional(k,q,"batchingIdTexture"),ht.setValue(k,"batchingIdTexture",q._indirectTexture,je),ht.setOptional(k,q,"batchingColorTexture"),q._colorsTexture!==null&&ht.setValue(k,"batchingColorTexture",q._colorsTexture,je));let Sr=K.morphAttributes;if((Sr.position!==void 0||Sr.normal!==void 0||Sr.color!==void 0)&&He.update(q,K,Xt),(di||Ge.receiveShadow!==q.receiveShadow)&&(Ge.receiveShadow=q.receiveShadow,ht.setValue(k,"receiveShadow",q.receiveShadow)),($.isMeshStandardMaterial||$.isMeshLambertMaterial||$.isMeshPhongMaterial)&&$.envMap===null&&z.environment!==null&&(Bt.envMapIntensity.value=z.environmentIntensity),Bt.dfgLUT!==void 0&&(Bt.dfgLUT.value=ax()),di){if(ht.setValue(k,"toneMappingExposure",b.toneMappingExposure),Ge.needsLights&&Wd(Bt,Li),ge&&$.fog===!0&&J.refreshFogUniforms(Bt,ge),J.refreshMaterialUniforms(Bt,$,ke,Ie,T.state.transmissionRenderTarget[R.id]),Ge.needsLights&&Ge.numLightProbeGrids>0){let yt=S,jt=0;for(let Dr of T.state.lightProbeGridArray)Dr.texture!==null&&(yt.textures[jt]=Dr.texture,yt.min[jt]=Dr.boundingBox.min,yt.max[jt]=Dr.boundingBox.max,yt.resolution[jt]=Dr.resolution,yt.intensity[jt]=Dr.intensity,jt++);for(let Dr in yt)yt[Dr].length=jt;Bt.probesSH.value=yt.textures,Bt.probesMin.value=yt.min,Bt.probesMax.value=yt.max,Bt.probesResolution.value=yt.resolution,Bt.probesIntensity.value=yt.intensity}Ms.upload(k,lc(Ge),Bt,je)}if($.isShaderMaterial&&$.uniformsNeedUpdate===!0&&(Ms.upload(k,lc(Ge),Bt,je),$.uniformsNeedUpdate=!1),$.isSpriteMaterial&&ht.setValue(k,"center",q.center),ht.setValue(k,"modelViewMatrix",q.modelViewMatrix),ht.setValue(k,"normalMatrix",q.normalMatrix),ht.setValue(k,"modelMatrix",q.matrixWorld),$.uniformsGroups!==void 0){let yt=$.uniformsGroups;for(let jt=0,Dr=yt.length;jt<Dr;jt++){let hc=yt[jt];De.update(hc,Xt),De.bind(hc,Xt)}}return Xt}function Wd(R,z){R.ambientLightColor.needsUpdate=z,R.sunLights.needsUpdate=z,R.sunLightShadows.needsUpdate=z,R.directionalLights.needsUpdate=z,R.directionalLightShadows.needsUpdate=z,R.pointLights.needsUpdate=z,R.pointLightShadows.needsUpdate=z,R.spotLights.needsUpdate=z,R.spotLightShadows.needsUpdate=z,R.rectAreaLights.needsUpdate=z,R.hemisphereLights.needsUpdate=z}function qd(R){return R.isMeshLambertMaterial||R.isMeshToonMaterial||R.isMeshPhongMaterial||R.isMeshStandardMaterial||R.isShadowMaterial||R.isShaderMaterial&&R.lights===!0}this.getActiveCubeFace=function(){return O},this.getActiveMipmapLevel=function(){return G},this.getRenderTarget=function(){return B},this.setRenderTargetTextures=function(R,z,K){let $=We.get(R);$.__autoAllocateDepthBuffer=R.resolveDepthBuffer===!1,$.__autoAllocateDepthBuffer===!1&&($.__useRenderToTexture=!1),We.get(R.texture).__webglTexture=z,We.get(R.depthTexture).__webglTexture=$.__autoAllocateDepthBuffer?void 0:K,$.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(R,z){let K=We.get(R);K.__webglFramebuffer=z,K.__useDefaultFramebuffer=z===void 0},this.setRenderTarget=function(R,z=0,K=0){B=R,O=z,G=K;let $=null,q=!1,ge=!1;if(R){let we=We.get(R);if(we.__useDefaultFramebuffer!==void 0){de.bindFramebuffer(k.FRAMEBUFFER,we.__webglFramebuffer),j.copy(R.viewport),ce.copy(R.scissor),pe=R.scissorTest,de.viewport(j),de.scissor(ce),de.setScissorTest(pe),X=-1;return}else if(we.__webglFramebuffer===void 0)je.setupRenderTarget(R);else if(we.__hasExternalTextures)je.rebindTextures(R,We.get(R.texture).__webglTexture,We.get(R.depthTexture).__webglTexture);else if(R.depthBuffer){let Ye=R.depthTexture;if(we.__boundDepthTexture!==Ye){if(Ye!==null&&We.has(Ye)&&(R.width!==Ye.image.width||R.height!==Ye.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");je.setupDepthRenderbuffer(R)}}let Se=R.texture;(Se.isData3DTexture||Se.isDataArrayTexture||Se.isCompressedArrayTexture)&&(ge=!0);let Ne=We.get(R).__webglFramebuffer;R.isWebGLCubeRenderTarget?(Array.isArray(Ne[z])?$=Ne[z][K]:$=Ne[z],q=!0):R.samples>0&&je.useMultisampledRTT(R)===!1?$=We.get(R).__webglMultisampledFramebuffer:Array.isArray(Ne)?$=Ne[K]:$=Ne,j.copy(R.viewport),ce.copy(R.scissor),pe=R.scissorTest}else j.copy(it).multiplyScalar(ke).round(),ce.copy(Fe).multiplyScalar(ke).round(),pe=ze;if(K!==0&&($=A),de.bindFramebuffer(k.FRAMEBUFFER,$)&&de.drawBuffers(R,$),de.viewport(j),de.scissor(ce),de.setScissorTest(pe),q){let we=We.get(R.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+z,we.__webglTexture,K)}else if(ge){let we=z;for(let Se=0;Se<R.textures.length;Se++){let Ne=We.get(R.textures[Se]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+Se,Ne.__webglTexture,K,we)}}else if(R!==null&&K!==0){let we=We.get(R.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,we.__webglTexture,K)}X=-1};function uc(R){let z=We.get(R);return(z.__readFormat!==R.format||z.__readType!==R.type)&&(z.__readFormat=R.format,z.__readType=R.type,z.__formatReadable=et.textureFormatReadable(R.format),z.__typeReadable=et.textureTypeReadable(R.type)),z}this.readRenderTargetPixels=function(R,z,K,$,q,ge,we,Se=0){if(!(R&&R.isWebGLRenderTarget)){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ne=We.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&we!==void 0&&(Ne=Ne[we]),Array.isArray(Ne)&&(Ne=Ne[0]),Ne){let Ye=de.getBoundFramebuffer(k.READ_FRAMEBUFFER);de.bindFramebuffer(k.READ_FRAMEBUFFER,Ne);try{let Qe=R.textures[Se],ut=Qe.format,Be=Qe.type;R.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Se);let ft=uc(Qe);if(ft.__formatReadable===!1){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(ft.__typeReadable===!1){dt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}z>=0&&z<=R.width-$&&K>=0&&K<=R.height-q&&k.readPixels(z,K,$,q,ne.convert(ut),ne.convert(Be),ge)}finally{de.bindFramebuffer(k.READ_FRAMEBUFFER,Ye)}}},this.readRenderTargetPixelsAsync=async function(R,z,K,$,q,ge,we,Se=0){if(!(R&&R.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ne=We.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&we!==void 0&&(Ne=Ne[we]),Array.isArray(Ne)&&(Ne=Ne[0]),Ne)if(z>=0&&z<=R.width-$&&K>=0&&K<=R.height-q){let Ye=de.getBoundFramebuffer(k.READ_FRAMEBUFFER);de.bindFramebuffer(k.READ_FRAMEBUFFER,Ne);let Qe=R.textures[Se],ut=Qe.format,Be=Qe.type;R.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Se);let ft=uc(Qe);if(ft.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(ft.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Rt=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,Rt),k.bufferData(k.PIXEL_PACK_BUFFER,ge.byteLength,k.STREAM_READ),k.readPixels(z,K,$,q,ne.convert(ut),ne.convert(Be),0),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),de.bindFramebuffer(k.READ_FRAMEBUFFER,Ye);let _t=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await Rp(k,_t,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,Rt),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,ge),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),k.deleteBuffer(Rt),k.deleteSync(_t),ge}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(R,z=null,K=0){let $=Math.pow(2,-K),q=Math.floor(R.image.width*$),ge=Math.floor(R.image.height*$),we=z!==null?z.x:0,Se=z!==null?z.y:0;je.setTexture2D(R,0),de.activeTexture(k.TEXTURE0),k.copyTexSubImage2D(k.TEXTURE_2D,K,0,0,we,Se,q,ge),de.unbindTexture()},this.copyTextureToTexture=function(R,z,K=null,$=null,q=0,ge=0){let we,Se,Ne,Ye,Qe,ut,Be,ft,Rt,_t=R.isCompressedTexture?R.mipmaps[ge]:R.image;if(K!==null)we=K.max.x-K.min.x,Se=K.max.y-K.min.y,Ne=K.isBox3?K.max.z-K.min.z:1,Ye=K.min.x,Qe=K.min.y,ut=K.isBox3?K.min.z:0;else{let ht=Math.pow(2,-q);we=Math.floor(R.width*ht),Se=Math.floor(R.height*ht),R.isDataArrayTexture?Ne=_t.depth:R.isData3DTexture?Ne=Math.floor(_t.depth*ht):Ne=1,Ye=0,Qe=0,ut=0}$!==null?(Be=$.x,ft=$.y,Rt=$.z):(Be=0,ft=0,Rt=0);let xt=ne.convert(z.format),Lt=ne.convert(z.type),Ge;z.isData3DTexture?(je.setTexture3D(z,0),Ge=k.TEXTURE_3D):z.isDataArrayTexture||z.isCompressedArrayTexture?(je.setTexture2DArray(z,0),Ge=k.TEXTURE_2D_ARRAY):(je.setTexture2D(z,0),Ge=k.TEXTURE_2D),de.activeTexture(k.TEXTURE0),de.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,z.flipY),de.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,z.premultiplyAlpha),de.pixelStorei(k.UNPACK_ALIGNMENT,z.unpackAlignment);let Jt=de.getParameter(k.UNPACK_ROW_LENGTH),Ai=de.getParameter(k.UNPACK_IMAGE_HEIGHT),Ri=de.getParameter(k.UNPACK_SKIP_PIXELS),Xt=de.getParameter(k.UNPACK_SKIP_ROWS),Mn=de.getParameter(k.UNPACK_SKIP_IMAGES);de.pixelStorei(k.UNPACK_ROW_LENGTH,_t.width),de.pixelStorei(k.UNPACK_IMAGE_HEIGHT,_t.height),de.pixelStorei(k.UNPACK_SKIP_PIXELS,Ye),de.pixelStorei(k.UNPACK_SKIP_ROWS,Qe),de.pixelStorei(k.UNPACK_SKIP_IMAGES,ut);let di=R.isDataArrayTexture||R.isData3DTexture,Li=z.isDataArrayTexture||z.isData3DTexture;if(R.isDepthTexture){let ht=We.get(R),Bt=We.get(z),Sr=We.get(ht.__renderTarget),yt=We.get(Bt.__renderTarget);de.bindFramebuffer(k.READ_FRAMEBUFFER,Sr.__webglFramebuffer),de.bindFramebuffer(k.DRAW_FRAMEBUFFER,yt.__webglFramebuffer);for(let jt=0;jt<Ne;jt++)di&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,We.get(R).__webglTexture,q,ut+jt),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,We.get(z).__webglTexture,ge,Rt+jt)),k.blitFramebuffer(Ye,Qe,Ye+we,Qe+Se,Be,ft,Be+we,ft+Se,k.DEPTH_BUFFER_BIT,k.NEAREST);de.bindFramebuffer(k.READ_FRAMEBUFFER,null),de.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(q!==0||R.isRenderTargetTexture||We.has(R)){let ht=We.get(R),Bt=We.get(z);de.bindFramebuffer(k.READ_FRAMEBUFFER,P),de.bindFramebuffer(k.DRAW_FRAMEBUFFER,I);for(let Sr=0;Sr<Ne;Sr++)di?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,ht.__webglTexture,q,ut+Sr):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,ht.__webglTexture,q),Li?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Bt.__webglTexture,ge,Rt+Sr):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Bt.__webglTexture,ge),q!==0?k.blitFramebuffer(Ye,Qe,Ye+we,Qe+Se,Be,ft,Be+we,ft+Se,k.COLOR_BUFFER_BIT,k.NEAREST):Li?k.copyTexSubImage3D(Ge,ge,Be,ft,Rt+Sr,Ye,Qe,we,Se):k.copyTexSubImage2D(Ge,ge,Be,ft,Ye,Qe,we,Se);de.bindFramebuffer(k.READ_FRAMEBUFFER,null),de.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else Li?R.isDataTexture||R.isData3DTexture?k.texSubImage3D(Ge,ge,Be,ft,Rt,we,Se,Ne,xt,Lt,_t.data):z.isCompressedArrayTexture?k.compressedTexSubImage3D(Ge,ge,Be,ft,Rt,_t.width,_t.height,Ne,xt,_t.data):k.texSubImage3D(Ge,ge,Be,ft,Rt,we,Se,Ne,xt,Lt,_t):R.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,ge,Be,ft,we,Se,xt,Lt,_t.data):R.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,ge,Be,ft,_t.width,_t.height,xt,_t.data):k.texSubImage2D(k.TEXTURE_2D,ge,Be,ft,we,Se,xt,Lt,_t);de.pixelStorei(k.UNPACK_ROW_LENGTH,Jt),de.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Ai),de.pixelStorei(k.UNPACK_SKIP_PIXELS,Ri),de.pixelStorei(k.UNPACK_SKIP_ROWS,Xt),de.pixelStorei(k.UNPACK_SKIP_IMAGES,Mn),ge===0&&z.generateMipmaps===!0&&z.mipmapsAutoUpdate===!0&&k.generateMipmap(Ge),de.unbindTexture()},this.initRenderTarget=function(R){We.get(R).__webglFramebuffer===void 0&&je.setupRenderTarget(R)},this.initTexture=function(R){R.isCubeTexture?je.setTextureCube(R,0):R.isData3DTexture?je.setTexture3D(R,0):R.isDataArrayTexture||R.isCompressedArrayTexture?je.setTexture2DArray(R,0):je.setTexture2D(R,0),de.unbindTexture()},this.resetState=function(){O=0,G=0,B=null,de.reset(),ve.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Mr}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=st._getDrawingBufferColorSpace(e),t.unpackColorSpace=st._getUnpackColorSpace()}};function ci(e){let t=e>>>0;return()=>(t=t*1664525+1013904223>>>0,t/4294967296)}function Gt(e,t,r){const i=document.createElement("canvas");i.width=e,i.height=t,r(i.getContext("2d"),e,t);const a=new li(i);return a.colorSpace=Nt,a.anisotropy=4,a}function Xh(e,t,r){return e.wrapS=e.wrapT=Pn,e.repeat.set(t,r),e}function sx(){const e=ci(7);return Xh(Gt(512,512,(t,r,i)=>{for(let n=0;n<8;n++){const s=n*i/8;let o=-e()*300;for(;o<r;){const c=180+e()*220,l=52+e()*26;t.fillStyle=`rgb(${l},${l},${l})`,t.fillRect(o,s,c,i/8);for(let u=0;u<14;u++){const d=l+(e()-.5)*22;t.strokeStyle=`rgba(${d},${d},${d},0.6)`,t.lineWidth=.6+e();const h=s+e()*i/8;t.beginPath(),t.moveTo(o,h),t.bezierCurveTo(o+c*.3,h+(e()-.5)*6,o+c*.6,h+(e()-.5)*6,o+c,h),t.stroke()}t.fillStyle="rgb(18,18,18)",t.fillRect(o,s,2,i/8),o+=c}t.fillStyle="rgb(16,16,16)",t.fillRect(0,s,r,2)}}),3,3)}function ba(e=70,t=3){const r=ci(t);return Gt(256,256,(i,a,n)=>{i.fillStyle=`rgb(${e},${e},${e})`,i.fillRect(0,0,a,n);for(let s=0;s<70;s++){const o=e+(r()-.5)*30;i.strokeStyle=`rgba(${o},${o},${o},0.7)`,i.lineWidth=.5+r()*1.5;const c=r()*n;i.beginPath(),i.moveTo(0,c),i.bezierCurveTo(a*.33,c+(r()-.5)*14,a*.66,c+(r()-.5)*14,a,c),i.stroke()}})}function ox(){const e=ci(11);return Gt(512,512,(t,r,i)=>{t.fillStyle="rgb(120,120,120)",t.fillRect(0,0,r,i);for(let a=0;a<9e3;a++){const n=80+e()*90;t.fillStyle=`rgba(${n},${n},${n},0.8)`,t.fillRect(e()*r,e()*i,1+e()*3,1+e()*3)}})}function jh(){const e=ci(5);return Xh(Gt(512,512,(t,r,i)=>{t.fillStyle="rgb(150,150,150)",t.fillRect(0,0,r,i);for(let a=0;a<260;a++){const n=130+e()*40;t.fillStyle=`rgba(${n},${n},${n},0.08)`,t.beginPath(),t.arc(e()*r,e()*i,10+e()*60,0,Math.PI*2),t.fill()}}),2,1)}function bs(e=1,{lines:t=14,photo:r=!1,title:i=!0}={}){const a=ci(e);return Gt(256,330,(n,s,o)=>{n.fillStyle="rgb(214,212,206)",n.fillRect(0,0,s,o);let c=30;r&&(n.fillStyle="rgb(60,60,60)",n.fillRect(24,24,96,120),c=160),i&&(n.fillStyle="rgb(40,40,40)",n.fillRect(r?136:24,30,70+a()*50,9));for(let l=0;l<t&&c<o-24;l++,c+=15)n.fillStyle="rgba(50,50,50,0.75)",n.fillRect(24,c,(s-48)*(.55+a()*.45),4)})}function lx(){return Gt(256,256,(e,t,r)=>{e.fillStyle="#2a2a2a",e.fillRect(0,0,t,r);const i=e.createRadialGradient(t*.62,r*.12,4,t*.62,r*.12,t*.85);i.addColorStop(0,"#b4b4b4"),i.addColorStop(.35,"#6a6a6a"),i.addColorStop(1,"rgba(42,42,42,0)"),e.fillStyle=i,e.fillRect(0,0,t,r);const a=ci(11);e.strokeStyle="rgba(220,220,220,0.13)",e.lineWidth=1;for(let n=0;n<160;n++){const s=a()*t,o=a()*r,c=6+a()*16;e.beginPath(),e.moveTo(s,o),e.lineTo(s-c*.18,o+c),e.stroke()}})}function cx(){return Gt(256,256,(e,t,r)=>{e.fillStyle="black",e.fillRect(0,0,t,r);const i=22;e.fillStyle="white",e.filter="blur(1px)";const a=17;for(let s=0;s<a;s++){const o=i+s*(r-2*i)/a;e.fillRect(i,o,t-2*i,(r-2*i)/a*.5)}e.fillStyle="black",e.fillRect(t/2-4,0,8,r);const n=e.createRadialGradient(0,0,.55,0,0,1);n.addColorStop(0,"rgba(0,0,0,0.68)"),n.addColorStop(1,"rgba(0,0,0,0)"),e.filter="none",e.translate(t/2,r*.44),e.scale(t*.32,r*.36),e.fillStyle=n,e.fillRect(-1,-1,2,2)})}const Il=new Map;function ee(e,{rough:t=.85,metal:r=0,map:i=null,emissive:a=0}={}){const n=[e,t,r,i?.uuid,a].join();if(Il.has(n))return Il.get(n);const s=new Pt({color:new Ze(e,e,e),roughness:t,metalness:r,map:i});return a&&(s.emissive=new Ze(a,a,a)),Il.set(n,s),s}function F(e,t,r=0,i=0,a=0,{cast:n=!0,take:s=!0}={}){const o=new zt(e,t);return o.position.set(r,i,a),o.castShadow=n,o.receiveShadow=s,o}function Ht(e,t=[]){e.updateMatrixWorld(!0);const r=e.matrixWorld.clone().invert(),i=new Map,a=[],n=s=>{if(t.includes(s))return;for(const l of[...s.children])n(l);if(!s.isMesh||s.isInstancedMesh||Array.isArray(s.material))return;let o=s.geometry.clone().applyMatrix4(r.clone().multiply(s.matrixWorld));o.index&&(o=o.toNonIndexed());const c=`${s.material.uuid}|${s.castShadow}|${s.receiveShadow}`;i.has(c)||i.set(c,{mesh:s,geos:[]}),i.get(c).geos.push(o),a.push(s)};n(e);for(const s of a)s.removeFromParent();for(const{mesh:s,geos:o}of i.values()){const c=new ar;for(const l of["position","normal","uv"]){const u=l==="uv"?2:3,d=new Float32Array(o.reduce((v,y)=>v+y.attributes.position.count*u,0));let h=0;for(const v of o){const y=v.attributes[l];for(let _=0;_<v.attributes.position.count;_++)for(let m=0;m<u;m++)d[h++]=y?y.array[_*y.itemSize+m]:0}c.setAttribute(l,new Rr(d,u))}c.computeBoundingSphere(),e.add(F(c,s.material,0,0,0,{cast:s.castShadow,take:s.receiveShadow}))}return e}const Ut=8,Wr=3.2,gt=-3,Zt=6;function ux(){const e=new Oe,t=ee(.55,{map:jh()}),r=ee(.2,{map:ba(60,9),rough:.7}),i=ee(.12,{rough:.6}),a=F(new ct(Ut,Zt-gt),ee(.5,{map:sx(),rough:.55}),0,0,(Zt+gt)/2,{cast:!1});a.rotation.x=-Math.PI/2,e.add(a);const n=F(new ct(Ut,Zt-gt),ee(.25),0,Wr,(Zt+gt)/2,{cast:!1});n.rotation.x=Math.PI/2,e.add(n);const s=F(new ct(Ut,Wr),t,0,Wr/2,gt,{cast:!1});e.add(s);const o=F(new ct(Zt-gt,Wr),t,Ut/2,Wr/2,(Zt+gt)/2,{cast:!1});o.rotation.y=-Math.PI/2,e.add(o);const c=new Gi;c.moveTo(gt,0),c.lineTo(Zt,0),c.lineTo(Zt,Wr),c.lineTo(gt,Wr);const l=new Gi;l.moveTo(Tt.z0,Tt.y0),l.lineTo(Tt.z1,Tt.y0),l.lineTo(Tt.z1,Tt.y1),l.lineTo(Tt.z0,Tt.y1),c.holes.push(l);const u=F(new nn(c,{depth:.01,bevelEnabled:!1}),t,-Ut/2,0,0,{cast:!1});u.rotation.y=Math.PI/2,u.scale.x=-1,e.add(u),e.userData.keep=[u];const d=F(new ct(Ut,Wr),t,0,Wr/2,Zt,{cast:!1});d.rotation.y=Math.PI;const h=F(new ct(Ut,.95),r,0,.95/2,Zt-.016,{cast:!1});h.rotation.y=Math.PI;const v=F(new ct(Ut,.12),i,0,.06,Zt-.03,{cast:!1});v.rotation.y=Math.PI,e.add(d,h,v);const y=.95;e.add(F(new Q(Ut,y,.03),r,0,y/2,gt+.015,{cast:!1})),e.add(F(new Q(Ut,.05,.06),i,0,y,gt+.03,{cast:!1})),e.add(F(new Q(Ut,.12,.04),i,0,.06,gt+.02,{cast:!1}));const _=F(new Q(Zt-gt,y,.03),r,Ut/2-.015,y/2,(Zt+gt)/2,{cast:!1});_.rotation.y=Math.PI/2,e.add(_);const m=F(new Q(Zt-gt,y,.03),r,-Ut/2+.015,y/2,(Zt+gt)/2,{cast:!1});return m.rotation.y=Math.PI/2,e.add(m),e.add(F(new Q(Ut,.1,.08),i,0,Wr-.05,gt+.04,{cast:!1})),e.add(hx(i)),e}const Tt={z0:-2.75,z1:-1.05,y0:1,y1:2.6};function hx(e){const t=new Oe,r=-Ut/2,i=(Tt.z0+Tt.z1)/2,a=(Tt.y0+Tt.y1)/2,n=Tt.z1-Tt.z0,s=Tt.y1-Tt.y0,o=F(new ct(n+.4,s+.4),new Kt({map:lx(),fog:!1}),r-.6,a,i,{cast:!1,take:!1});o.rotation.y=Math.PI/2,t.add(o),t.add(F(new Q(.22,.05,n+.2),e,r+.06,Tt.y0-.02,i,{cast:!1})),t.add(F(new Q(.12,.08,n+.16),e,r+.02,Tt.y1+.04,i,{cast:!1}));for(const h of[Tt.z0-.04,Tt.z1+.04])t.add(F(new Q(.12,s+.16,.08),e,r+.02,a,h,{cast:!1}));t.add(F(new Q(.05,s,.04),e,r,a,i,{cast:!1}));const c=22,l=new Ka(new Q(.06,.006,n-.04),ee(.6,{rough:.6}),c),u=new lt,d=new er().setFromEuler(new gi(0,0,.55));for(let h=0;h<c;h++)u.compose(new D(r+.1,Tt.y1-.05-h*(s-.1)/(c-1),i),d,new D(1,1,1)),l.setMatrixAt(h,u);return l.castShadow=!1,t.add(l),t.add(F(new Q(.08,.05,n),e,r+.1,Tt.y1-.01,i,{cast:!1})),t.add(F(new Me(.004,.004,s*.8),ee(.7),r+.15,a+.1,Tt.z1-.1,{cast:!1})),t}function dx(e,t,r){const i=new Lr(16777215,170,0,.17,.3,1.5);i.position.set(-8.2,3.9,.9),i.target.position.set(0,1.55,gt),i.map=cx(),i.castShadow=!0,i.shadow.mapSize.set(2048,2048),i.shadow.bias=-4e-4,i.shadow.camera.near=2,i.shadow.camera.far=14,e.add(i,i.target);const a=t.userData.bulb,n=new Lr(16777215,11,.95,.95,.7,1);n.position.copy(a),n.target.position.copy(t.userData.pool),e.add(n,n.target);const s=new El(16777215,.6,2.2,2);s.position.copy(a).add(new D(0,-.05,.1)),e.add(s);const o=new Lr(16777215,12,3,.95,.7,1.2);o.position.set(0,2.92,gt+.5),o.target.position.set(0,1.55,gt),e.add(o,o.target);const c=new Lr(16777215,7,4.5,.32,.65,1.3);c.position.copy(r.localToWorld(new D(-.45,2.75,1.5))),c.target.position.copy(r.localToWorld(new D(0,1.12,.45))),e.add(c,c.target),e.add(new tm(10132122,1052688,.35));const l=new El(16777215,9,12,2);return l.position.set(1.5,2.6,4.5),e.add(l),{fill:l,street:i}}const Si="rgb(170,28,28)",qr="rgb(22,22,22)";function Ul(e,t,r,i,a=0){if(e.fillStyle=qr,e.beginPath(),e.ellipse(t,r,15*i,18*i,0,0,Math.PI*2),e.fill(),e.beginPath(),e.moveTo(t-44*i,r+70*i),e.quadraticCurveTo(t-40*i,r+24*i,t,r+22*i),e.quadraticCurveTo(t+40*i,r+24*i,t+44*i,r+70*i),e.fill(),a===1)e.fillRect(t-28*i,r-15*i,56*i,5*i),e.fillRect(t-15*i,r-30*i,30*i,16*i);else if(a===2)for(let n=-2;n<=2;n++)e.beginPath(),e.moveTo(t+n*6*i-5*i,r-12*i),e.lineTo(t+n*7*i,r-28*i),e.lineTo(t+n*6*i+5*i,r-12*i),e.fill();else if(a===3)for(const n of[-1,1])e.beginPath(),e.moveTo(t+n*8*i,r-13*i),e.quadraticCurveTo(t+n*22*i,r-22*i,t+n*20*i,r-36*i),e.lineTo(t+n*13*i,r-14*i),e.fill()}function $h(e,t,r,i,a="trbl"){const n=ci(i),s=()=>2+n()*6;e.beginPath(),e.moveTo(a.includes("l")?s():0,a.includes("t")?s():0);for(let o=0;o<=t;o+=9)e.lineTo(o,a.includes("t")?s():0);for(let o=0;o<=r;o+=9)e.lineTo(a.includes("r")?t-s():t,o);for(let o=t;o>=0;o-=9)e.lineTo(o,a.includes("b")?r-s():r);for(let o=r;o>=0;o-=9)e.lineTo(a.includes("l")?s():0,o);e.closePath()}function Wi(e,t,r,i,a,n=12,s=1,o="rgba(40,40,40,0.7)",c=3){const l=ci(s);e.fillStyle=o;for(let u=0;u<a;u++)e.fillRect(t,r+u*n,i*(.55+l()*.45),c)}function fx(){return Gt(256,310,(e,t,r)=>{e.fillStyle="rgb(230,229,225)",e.fillRect(0,0,t,r);const i=e.createLinearGradient(0,14,0,r-46);i.addColorStop(0,"rgb(165,165,165)"),i.addColorStop(1,"rgb(95,95,95)"),e.fillStyle=i,e.fillRect(14,14,t-28,r-60),e.save(),e.beginPath(),e.rect(14,14,t-28,r-60),e.clip(),Ul(e,t/2,112,2.3,1),e.restore(),e.fillStyle="rgb(225,225,225)",e.font="bold 64px Georgia, serif",e.textAlign="center",e.fillText("?",t/2,136),e.strokeStyle=Si,e.lineWidth=5,e.beginPath(),e.moveTo(t/2-60,r-24),e.quadraticCurveTo(t/2,r-16,t/2+60,r-26),e.stroke()})}function px(){return Gt(512,270,(e,t,r)=>{e.fillStyle="rgb(222,221,217)",e.fillRect(0,0,t,r);const i=(t-50)/4;for(let a=0;a<4;a++){const n=10+a*(i+10);e.fillStyle="rgb(150,150,150)",e.fillRect(n,10,i,r-58),e.fillStyle="rgba(40,40,40,0.55)";for(let s=22;s<r-50;s+=14)e.fillRect(n,s,s%42===22?i:i*.25,2);e.save(),e.beginPath(),e.rect(n,10,i,r-58),e.clip(),Ul(e,n+i/2,86+a%2*8,1.55,[1,0,3,2][a]),e.restore(),e.fillStyle=qr,e.fillRect(n+i*.12,r-44,i*.76,30),Wi(e,n+i*.2,r-36,i*.6,2,10,a+3,"rgba(220,220,220,0.85)")}})}function mx(){return Gt(340,270,(e,t,r)=>{e.fillStyle="rgb(232,231,227)",e.fillRect(0,0,t,r);const i=14,a=14,n=t-28,s=r-40;e.fillStyle="rgb(58,58,58)",e.fillRect(i,a,n,s),e.fillStyle="rgba(0,0,0,0.35)";for(let l=a+20;l<a+s;l+=26)e.fillRect(i,l,n,2);const o=[[[150,120],[175,175]],[[175,175],[150,225]],[[175,175],[215,222]],[[155,132],[105,110]],[[105,110],[80,70]],[[160,128],[210,100]],[[210,100],[250,120]]],c=(l,u,d)=>{e.strokeStyle=l,e.fillStyle=l,e.lineWidth=u,e.lineCap="round";for(const[h,v]of o)e.beginPath(),e.moveTo(h[0],h[1]),e.lineTo(v[0],v[1]),e.stroke();e.beginPath(),e.arc(138,96,d,0,Math.PI*2),e.fill()};c("rgb(235,235,235)",24,19),c("rgb(58,58,58)",17,15.5);for(const[l,u]of[[250,200],[95,190]])e.fillStyle="rgb(228,228,228)",e.beginPath(),e.moveTo(l-13,u+12),e.lineTo(l,u-12),e.lineTo(l+13,u+12),e.fill(),e.fillStyle=qr,e.fillRect(l-3,u-1,6,8);e.fillStyle="rgba(10,10,10,0.6)",e.beginPath(),e.ellipse(190,150,22,12,.4,0,Math.PI*2),e.fill(),Wi(e,i,r-19,120,1,0,4,"rgba(40,40,40,0.7)",4),e.strokeStyle=Si,e.lineWidth=3,e.beginPath(),e.ellipse(t-60,r-14,34,9,-.05,0,Math.PI*2),e.stroke()})}function gx(){return Gt(340,270,(e,t,r)=>{$h(e,t,r,17,"rb"),e.save(),e.clip(),e.fillStyle="rgb(214,212,205)",e.fillRect(0,0,t,r),e.strokeStyle="rgba(80,80,80,0.18)",e.lineWidth=1;for(let a=0;a<t;a+=24)e.beginPath(),e.moveTo(a,0),e.lineTo(a,r),e.stroke();for(let a=0;a<r;a+=24)e.beginPath(),e.moveTo(0,a),e.lineTo(t,a),e.stroke();e.strokeStyle="rgb(70,70,70)",e.lineWidth=11,e.lineCap="round";const i=[[[30,r-20],[40,120],[70,20]],[[30,r-20],[150,150],[t-20,40]],[[30,r-20],[190,r-40],[t-10,r-70]]];for(const[a,n,s]of i)e.beginPath(),e.moveTo(...a),e.quadraticCurveTo(...n,...s),e.stroke();e.fillStyle=qr,e.fillRect(14,r-40,34,34);for(const[a,n]of[[40,150],[52,84],[120,162],[205,104],[140,r-46],[230,r-66]])e.fillRect(a-7,n-7,14,14);e.strokeStyle=Si,e.lineWidth=4,e.beginPath(),e.moveTo(70,200),e.quadraticCurveTo(140,175,196,112),e.stroke(),e.beginPath(),e.moveTo(196,112),e.lineTo(178,116),e.moveTo(196,112),e.lineTo(192,130),e.stroke(),e.beginPath(),e.ellipse(210,100,26,20,.2,0,Math.PI*2),e.stroke(),e.restore()})}function vx(){return Gt(200,320,(e,t,r)=>{e.strokeStyle="rgb(200,200,195)",e.lineWidth=3,e.beginPath(),e.moveTo(t/2-4,46),e.bezierCurveTo(t/2-30,20,t/2+10,10,t/2+6,0),e.stroke(),e.beginPath(),e.moveTo(42,24),e.lineTo(t-42,24),e.lineTo(t-6,64),e.lineTo(t-6,r-6),e.lineTo(6,r-6),e.lineTo(6,64),e.closePath(),e.fillStyle="rgb(196,190,176)",e.fill(),e.fillStyle="rgb(150,146,136)",e.beginPath(),e.arc(t/2,50,14,0,Math.PI*2),e.fill(),e.globalCompositeOperation="destination-out",e.beginPath(),e.arc(t/2,50,6,0,Math.PI*2),e.fill(),e.globalCompositeOperation="source-over",e.fillStyle=qr,e.fillRect(14,80,t-28,34),e.fillStyle="rgb(200,196,186)",e.font="bold 22px 'Courier New', monospace",e.textAlign="center",e.fillText("EVIDENCE",t/2,104),e.fillStyle="rgba(40,40,40,0.6)";for(let i=140;i<r-70;i+=22)e.fillRect(18,i,t-36,2);Wi(e,20,130,t-70,4,22,8),e.strokeStyle=Si,e.lineWidth=4,e.beginPath(),e.arc(t/2,r-40,22,0,Math.PI*2),e.stroke(),e.fillStyle=Si,e.fillRect(t/2-3,r-52,6,24)})}function _x(){return Gt(330,270,(e,t,r)=>{$h(e,t,r,23),e.save(),e.clip(),e.fillStyle="rgb(206,203,194)",e.fillRect(0,0,t,r),e.fillStyle=qr,e.fillRect(16,16,t-40,18),e.fillRect(16,40,t*.58,18);const i=16,a=70,n=130,s=110;for(let o=a;o<a+s;o+=5)for(let c=i;c<i+n;c+=5){const l=(c-i-n/2)/34,u=(o-a-38)/40,d=o>a+66&&Math.abs(c-i-n/2)<(o-a-40)*.9,h=l*l+u*u<1||d?2.4:1;e.beginPath(),e.arc(c,o,h,0,Math.PI*2),e.fill()}for(let o=0;o<3;o++){const c=o===0?16:158+(o-1)*82;Wi(e,c,o===0?192:70,o===0?130:72,o===0?5:15,11,30+o,"rgba(30,30,30,0.75)")}e.restore(),e.strokeStyle=Si,e.lineWidth=4,e.beginPath(),e.ellipse(240,140,66,56,-.1,0,Math.PI*2),e.stroke()})}function yx(){return Gt(240,320,(e,t,r)=>{e.fillStyle="rgb(214,206,188)",e.fillRect(0,0,t,r);const i=e.createRadialGradient(t/2,r/2,60,t/2,r/2,210);i.addColorStop(0,"rgba(0,0,0,0)"),i.addColorStop(1,"rgba(60,50,30,0.45)"),e.fillStyle=i,e.fillRect(0,0,t,r),e.fillStyle=qr,e.textAlign="center",e.font="bold 48px Georgia, 'Times New Roman', serif",e.fillText("WANTED",t/2,58),e.fillRect(24,68,t-48,3),e.fillStyle="rgb(120,116,108)",e.fillRect(44,82,t-88,130),e.save(),e.beginPath(),e.rect(44,82,t-88,130),e.clip(),Ul(e,t/2,130,1.6,2),e.restore(),e.strokeStyle=qr,e.lineWidth=3,e.strokeRect(44,82,t-88,130),Wi(e,40,228,t-80,3,13,12,"rgba(30,30,30,0.8)",4),e.font="bold 22px Georgia, serif",e.fillStyle=qr,e.fillText("REWARD",t/2,290),e.fillStyle="rgba(20,20,20,0.7)";for(const[a,n]of[[12,12],[t-12,12],[12,r-12],[t-12,r-12]])e.beginPath(),e.arc(a,n,3,0,Math.PI*2),e.fill()})}function xx(){return Gt(256,300,(e,t,r)=>{e.fillStyle="rgb(232,231,226)",e.fillRect(0,0,t,r),e.fillStyle=qr,e.font="bold 28px 'Courier New', monospace",e.textAlign="left",e.fillText("MEMO",22,46),e.fillRect(22,56,t-44,3),Wi(e,22,72,120,3,13,40,"rgba(30,30,30,0.8)");for(let i=0;i<9;i++)e.fillStyle="rgba(30,30,30,0.8)",e.fillRect(22,126+i*15,6,4);Wi(e,36,126,t-70,9,15,41),e.save(),e.translate(t-70,r-46),e.rotate(-.18),e.strokeStyle=Si,e.lineWidth=4,e.strokeRect(-46,-18,92,36),e.fillStyle=Si,e.fillRect(-34,-6,68,5),e.fillRect(-26,4,52,4),e.restore(),e.strokeStyle="rgb(120,120,120)",e.lineWidth=4,e.beginPath(),e.moveTo(t-46,40),e.lineTo(t-46,6),e.arc(t-37,6,9,Math.PI,0),e.lineTo(t-28,48),e.arc(t-35,48,7,0,Math.PI),e.lineTo(t-42,14),e.stroke()})}const Yh=10361627,Sx=new Pt({color:Yh,roughness:.4}),Mx=new Pt({color:Yh,roughness:.6,emissive:2753283}),Kh={heroes:{art:px,x:-.98,top:.62,w:.56,h:.3,tilt:-.03},players:{art:fx,x:-.32,top:.7,w:.4,h:.48,tilt:.02},matches:{art:mx,x:.34,top:.64,w:.46,h:.36,tilt:.04},board:{art:gx,x:.98,top:.66,w:.5,h:.4,tilt:-.05,cutout:!0},items:{art:vx,x:-1,top:-.04,w:.24,h:.38,tilt:.07,cutout:!0},pro:{art:_x,x:-.34,top:-.07,w:.44,h:.36,tilt:-.04,cutout:!0},leaderboard:{art:yx,x:.34,top:-.04,w:.3,h:.4,tilt:.03},patches:{art:xx,x:.98,top:-.06,w:.34,h:.4,tilt:-.06}},wx={heroes:{x:-.38,top:1.09,size:1.08,tilt:-.03},players:{x:.38,top:1.13,size:.76,tilt:.02},matches:{x:-.38,top:.54,size:.93,tilt:.03},board:{x:.38,top:.55,size:.86,tilt:-.04},items:{x:-.38,top:-.05,size:.9,tilt:.06},pro:{x:.38,top:-.05,size:.94,tilt:-.04},leaderboard:{x:-.38,top:-.64,size:.86,tilt:.03},patches:{x:.38,top:-.64,size:.86,tilt:-.05}},bx={wide:{w:2.7,h:1.6,y:1.78,spots:Kh,gap:.035,ties:[["heroes","players"],["players","matches"],["matches","board"],["items","pro"],["pro","leaderboard"],["leaderboard","patches"]]},tall:{w:1.62,h:2.42,y:1.58,spots:wx,gap:.014,ties:[["heroes","players"],["matches","board"],["items","pro"],["leaderboard","patches"]]}},Tx=.66,cn=e=>e<Tx?"tall":"wide";function Ex(e,t,r=!0){const i=F(new zr(.018,12,8),r?Sx:ee(.15,{rough:.3,metal:.4}),e,t,.05);return i.castShadow=!1,i}function Ax(e,{art:t,w:r,h:i,cutout:a}){const n=new Oe,s=new ct(r,i,1,6),o=s.attributes.position;for(let d=0;d<o.count;d++){const h=(i/2-o.getY(d))/i;o.setZ(d,h*h*.02)}s.computeVertexNormals();const c=t(),l=new Pt({map:c,roughness:.88,emissiveMap:c,emissive:0});a&&(l.alphaTest=.5);const u=F(s,l,0,-i/2+.03,0);return n.add(u),n.userData={lead:e,mat:l,tilt:0,size:1,gap:0,lift:0,target:0,w:r,h:i},n}function Rx(e,t){const r=e.clone().lerp(t,.5);r.y-=e.distanceTo(t)*.06,r.z+=.01;const i=new us([e,r,t]),a=new zt(new Qu(i,16,.0035,5),Mx);return a.castShadow=!0,a}function Lx({w:e,h:t,spots:r,ties:i}){const a=new Oe;a.add(F(new Q(e,t,.03),ee(.62,{map:ox(),rough:1}),0,0,.015));const n=ee(.28,{map:ba(80,13),rough:.55}),s=.07,o=.07;a.add(F(new Q(e+2*s,s,o),n,0,t/2+s/2,o/2)),a.add(F(new Q(e+2*s,s,o),n,0,-t/2-s/2,o/2)),a.add(F(new Q(s,t,o),n,-e/2-s/2,0,o/2)),a.add(F(new Q(s,t,o),n,e/2+s/2,0,o/2)),a.add(F(new Q(e*.8,.025,.09),n,0,-t/2-s-.012,.06));const c=ee(.45,{metal:.9,rough:.3});a.add(F(new Me(.05,.05,.9,16,1,!0,0,Math.PI).rotateZ(Math.PI/2).rotateX(-.6),c,0,t/2+.3,.42,{cast:!1})),a.add(F(new Me(.03,.03,.86,12).rotateZ(Math.PI/2),new Kt({color:15921906}),0,t/2+.28,.42,{cast:!1,take:!1}));for(const u of[-.3,.3])a.add(F(new Me(.008,.008,.5,8).rotateX(Math.PI/2-.5),c,u,t/2+.18,.21,{cast:!1}));const l={};for(const[u,{x:d,top:h,size:v=1}]of Object.entries(r))l[u]=new D(d,h-.03*v,.05),a.add(Ex(d,l[u].y));for(const[u,d]of i)a.add(Rx(l[u],l[d]));return Ht(a)}function Cx(e="wide"){const t=new Oe,r=Object.entries(Kh).map(([s,o])=>Ax(s,o));t.add(...r);const i=new Lr(16777215,0,3.2,.2,.7,1);i.target.position.set(0,0,0),t.add(i,i.target),t.userData.leads=r,t.userData.glint=i;const a={};let n=null;return t.userData.shape=s=>{if(s===n)return!1;n&&t.remove(a[n]),n=s;const o=bx[s];t.add(a[s]||=Lx(o)),t.position.y=o.y,i.position.set(0,o.h/2+.25,.9);for(const c of r){const{x:l,top:u,tilt:d,size:h=1}=o.spots[c.userData.lead];c.position.set(l,u-.03*h,.035),c.rotation.z=d,c.scale.setScalar(h),Object.assign(c.userData,{tilt:d,size:h,gap:o.gap})}return!0},t.userData.shape(e),t}function Px(e){const t=e.userData.leads,r=e.userData.glint;let i=null;function a(s){i=s;for(const c of t)c.userData.target=c.userData.lead===s?1:0;const o=t.find(c=>c.userData.lead===s);o&&r.target.position.set(o.position.x,o.position.y-o.userData.h*o.userData.size/2,.05)}function n(s){let o=!1,c=0;for(const l of t){const u=l.userData;if(u.lift!==u.target){const h=u.target>u.lift?6.25:4.545454545454546;u.lift=u.target>u.lift?Math.min(u.target,u.lift+s*h):Math.max(u.target,u.lift-s*h),o=!0}const d=u.lift*(2-u.lift);l.rotation.x=-.5*d,l.rotation.z=u.tilt*(1-d),l.position.z=.035+.04*d,l.scale.setScalar(u.size*(1+.12*d)),u.mat.emissive.setScalar(.3*d),l.userData.lead===i&&(c=Math.max(c,d))}return r.intensity=12*c,o}return{set:a,step:n,get current(){return i}}}function Dx(e){const{h:t,size:r,gap:i}=e.userData;return new D(e.position.x,e.position.y-(t-.03)*r-i,.05)}const Ts=1.7,Es=.85,_r=.76;function Zh(e,t,r,i,a){const n=new Gi;n.moveTo(-e/2+i,-t/2),n.lineTo(e/2-i,-t/2),n.quadraticCurveTo(e/2,-t/2,e/2,-t/2+i),n.lineTo(e/2,t/2-i),n.quadraticCurveTo(e/2,t/2,e/2-i,t/2),n.lineTo(-e/2+i,t/2),n.quadraticCurveTo(-e/2,t/2,-e/2,t/2-i),n.lineTo(-e/2,-t/2+i),n.quadraticCurveTo(-e/2,-t/2,-e/2+i,-t/2);const s=new nn(n,{depth:r,bevelEnabled:!0,bevelThickness:.008,bevelSize:.008,bevelSegments:2,curveSegments:4});return s.rotateX(-Math.PI/2),F(s,a)}function Jh(e,t,r){const i=new Oe,a=.44,n=_r-.05;i.add(F(new Q(a,n,Es-.06),t,0,n/2,0));const s=ee(.55,{metal:.9,rough:.35});for(let o=0;o<3;o++){const c=n-.13-o*.23;i.add(F(new Q(a-.05,.2,.012),r,0,c,(Es-.06)/2+.006,{cast:!1})),i.add(F(new Q(.1,.018,.02),s,0,c+.03,(Es-.06)/2+.02,{cast:!1}))}return i.position.x=e,i}function Nx(){const e=new Oe,t=ee(.5,{metal:.85,rough:.3}),r=new sn([new re(0,0),new re(.085,0),new re(.09,.012),new re(.06,.03),new re(.02,.05),new re(0,.05)],24);e.add(F(r,t)),e.add(F(new Me(.009,.009,.3,10),t,0,.2,0)),e.add(F(new Me(.008,.008,.12,8).rotateX(Math.PI/2),t,0,.34,.05));const i=new Me(.075,.075,.34,24,1,!0,0,Math.PI).rotateZ(Math.PI/2),a=F(i,ee(.08,{rough:.25,metal:.2}),0,.37,.1);e.add(a);const n=F(new Me(.071,.071,.33,24,1,!0,0,Math.PI).rotateZ(Math.PI/2),new Kt({color:15263976,side:Qt}),0,.37,.1,{cast:!1});e.add(n);for(const s of[-1,1])e.add(F(new Me(.077,.077,.008,24,1,!1,0,Math.PI).rotateZ(Math.PI/2),t,s*.17,.37,.1));return e.add(F(new Me(.014,.014,.22,10).rotateZ(Math.PI/2),new Kt({color:16777215}),0,.35,.1,{cast:!1,take:!1})),e}function Ix(){const e=new Oe,t=ee(.82,{rough:.25});return e.add(F(new Me(.07,.06,.012,24),t,0,.006,0)),e.add(F(new sn([new re(0,.012),new re(.03,.012),new re(.042,.03),new re(.046,.085),new re(.042,.085),new re(.038,.035),new re(0,.03)],24),t)),e.add(F(new Me(.039,.039,.002,20),ee(.05,{rough:.1}),0,.072,0,{cast:!1})),e.add(F(new ms(.018,.005,6,12,Math.PI*1.3),t,.05,.055,0)),e}function Ux(){const e=new Oe,t=ee(.2,{map:ba(60,23),rough:.45}),r=ee(.35,{metal:.8,rough:.35}),i=.47;e.add(Zh(.48,.46,.05,.12,t).translateY(i));const a=.27,n=2.3,s=new ms(a,.022,6,20,n).rotateZ(Math.PI/2-n/2).rotateX(-Math.PI/2).scale(1,2.2,1);e.add(F(s,t,0,i+.42,.02));for(let o=0;o<7;o++){const c=Math.PI-n/2+.15+o*(n-.3)/6;e.add(F(new Me(.011,.013,.34,6),t,Math.sin(c)*(a-.01),i+.2,.02+Math.cos(c)*(a-.01)))}for(const o of[-1,1])e.add(F(new Q(.05,.025,.3),t,o*.245,i+.23,.12)),e.add(F(new Me(.014,.016,.22,6),t,o*.245,i+.11,.22));e.add(F(new Me(.03,.04,.3,10),r,0,i-.17,0)),e.add(F(new Me(.11,.11,.025,16),r,0,i-.02,0));for(let o=0;o<4;o++){const c=Math.PI/4+o*Math.PI/2,l=F(new Q(.04,.035,.34),t,Math.sin(c)*.15,.11,Math.cos(c)*.15);l.rotation.set(-.35,c,0,"YXZ"),e.add(l),e.add(F(new zr(.03,8,6),r,Math.sin(c)*.3,.03,Math.cos(c)*.3))}return e}function Ox(){const e=new Oe,t=ee(.38,{map:ba(85,17),rough:.5}),r=ee(.3,{map:ba(70,19),rough:.55});e.add(Zh(Ts,Es,.045,.03,t).translateY(_r-.045)),e.add(F(new Q(.7,.004,.45),ee(.1,{rough:.6}),.12,_r+.011,.08,{cast:!1})),e.add(Jh(-Ts/2+.25,r,t)),e.add(Jh(Ts/2-.25,r,t)),e.add(F(new Q(Ts-.9,_r-.25,.03),r,0,_r-.18-(_r-.25)/2+.1,-.1));const i=Nx();i.position.set(.58,_r+.012,-.26),i.rotation.y=.25,e.add(i),i.updateMatrix(),e.userData.bulbLocal=new D(0,.35,.1).applyMatrix4(i.matrix),e.userData.poolLocal=new D(.12,_r,.1);const a=new Oe;a.add(F(new Q(.22,.03,.29),ee(.78),0,0,0,{cast:!1}));const n=F(new ct(.22,.29),ee(.9,{map:bs(31),rough:.9}),0,.0155,0,{cast:!1});n.rotation.x=-Math.PI/2,a.add(n),a.position.set(-.4,_r+.03,.14),a.rotation.y=-.25,e.add(a);const s=Ix();s.position.set(-.67,_r+.012,.2),e.add(s);const o=F(new Me(.06,.055,.02,20),ee(.25,{metal:.6,rough:.3}),-.6,_r+.02,-.18,{cast:!1});e.add(o);const c=F(new Me(.004,.004,.07,6).rotateZ(Math.PI/2),ee(.85),-.57,_r+.035,-.18,{cast:!1});c.rotation.y=.4,e.add(c);const l=Ux();return l.position.set(.1,0,.72),l.rotation.y=Math.PI-.3,e.add(l),e}const Mi={w:.24,d:.31},Qh=1.1,ed=.45,As=e=>{const t=Math.max(0,Math.min(1,e));return t*t*(3-2*t)};function Fx(){const{w:e,d:t}=Mi,r=new Oe,i=ee(.42,{rough:.85,emissive:.1}),a=ee(.3,{rough:.95});r.add(F(new Q(e,.003,t),i,e/2,.0015,0,{cast:!1})),r.add(F(new Q(.022,.003,.09),i,e+.011,.0015,-t/2+.07,{cast:!1}));const n=F(new ct(e-.025,t-.025),ee(.86,{map:bs(47),rough:.95}),e/2,.0034,0,{cast:!1});n.rotation.x=-Math.PI/2,r.add(n),r.add(F(new Q(.05,.004,.012),ee(.55,{metal:.8,rough:.35}),e/2,.005,-t/2+.012,{cast:!1}));const s=new Oe;return s.position.y=.0065,s.add(F(new Q(e,.003,t),i,e/2,0,0,{cast:!1})),s.add(F(new Q(.15,8e-4,.06),ee(.85,{map:bs(31),rough:.95,emissive:.08}),e/2,.0019,-.07,{cast:!1})),s.add(F(new Q(.07,8e-4,.025),new Pt({color:9379098,roughness:.9}),e/2+.03,.0019,.07,{cast:!1})),s.add(F(new Q(.1,8e-4,.12),ee(.04,{rough:.6}),e/2,-.002,-.05,{cast:!1})),s.add(F(new Q(.15,8e-4,.05),a,e/2,-.002,.08,{cast:!1})),r.add(s),r.userData.hinge=s,r.userData.sheet=n,r}function Rs(e,t){const r=new D(0,1,0),i=new D(0,0,1).applyQuaternion(t),a=new D().crossVectors(r,i),n=new lt().makeBasis(r,i,a),s=new er().setFromRotationMatrix(n);return{pos:e.clone().addScaledVector(r,-.24/2+.06),quat:s}}function kx(e,{camera:t,rest:r}){const i={where:"away",travel:0,open:0,goTravel:0,goOpen:0,start:r,lift:0};e.visible=!1;const a=()=>{const c=t.quaternion.clone(),l=new er().setFromRotationMatrix(new lt().makeBasis(new D(1,0,0),new D(0,0,1),new D(0,-1,0)));return c.multiply(new er().setFromAxisAngle(new D(1,0,0),-.75)).multiply(l),{pos:new D(.04,-.16,-.6).applyQuaternion(t.quaternion).add(t.position).addScaledVector(new D(1,0,0).applyQuaternion(c),-.24/2),quat:c}},n=(c,l,u)=>({pos:c.pos.clone().lerp(l.pos,u),quat:c.quat.clone().slerp(l.quat,u)});function s(){const c=i.start(),l={pos:c.pos.clone().add(new D(0,i.lift,0)),quat:c.quat},u=i.travel;let d=n(c,l,As(u/.1));d=n(d,a(),As((u-.05)/.25)),d=n(d,r(),As((u-.66)/.34)),e.position.copy(d.pos),e.quaternion.copy(d.quat),e.userData.hinge.rotation.z=Math.PI*As(i.open)*.995,e.visible=i.where!=="away"}return{take(c,{instant:l=!1,lift:u=0}={}){Object.assign(i,{start:c,lift:u,where:"out"}),i.goTravel=1,i.goOpen=1,(l||i.travel>=1)&&(i.travel=1),l&&(i.open=1),s()},swap(c,{instant:l=!1,lift:u=0}={}){Object.assign(i,{start:c,lift:u,open:l?1:0}),s()},hold(c){i.where!=="out"&&(Object.assign(i,{start:c,where:"held",travel:0,open:0,goTravel:0,goOpen:0}),s())},drop(){i.where==="held"&&(i.where="away",s())},put({instant:c=!1}={}){i.where==="out"&&(i.goTravel=0,i.goOpen=0,c&&(i.travel=0,i.open=0,i.where="away"),s())},step(c,l=null){if(i.where!=="out")return!1;let u=!1;return l!=null&&(i.travel=i.goTravel?Math.max(i.travel,l):Math.min(i.travel,1-l)),i.goTravel===1?i.travel<1?(l==null&&(i.travel=Math.min(1,i.travel+c/Qh)),u=!0):i.open<1&&(i.open=Math.min(1,i.open+c/ed),u=!0):(i.open>0&&(i.open=Math.max(0,i.open-c/(ed*.6)),u=!0),i.travel>0&&(l==null&&(i.travel=Math.max(0,i.travel-c/Qh)),u=!0),i.travel<=0&&i.open<=0&&(i.where="away")),s(),u},finish(){i.where==="out"&&(i.travel=i.goTravel,i.open=i.goOpen,i.goTravel||(i.where="away"),s())},follow:()=>i.where==="out"&&s(),get travel(){return i.travel},get openness(){return i.open},get out(){return i.where==="out"},get open(){return i.where==="out"&&i.travel>=1?i.open:0},get moving(){return i.where==="out"&&(i.travel!==i.goTravel||i.open!==i.goOpen)},sheetCorners(){const{w:c,d:l}=Mi,u=.0125,d=.0036;return e.updateMatrixWorld(!0),[[u,d,-l/2+u],[c-u,d,-l/2+u],[c-u,d,l/2-u],[u,d,l/2-u]].map(([h,v,y])=>e.localToWorld(new D(h,v,y)))},coverCorners(){const{w:c,d:l}=Mi,u=.012,d=-.0032,h=e.userData.hinge;return e.updateMatrixWorld(!0),[[c-u,-l/2+u],[u,-l/2+u],[u,l/2-u],[c-u,l/2-u]].map(([v,y])=>h.localToWorld(new D(v,d,y)))}}}const un=.5,Ls=.66,Ta=1.34,td=4,Bx=new Pt({color:14079182,roughness:.9}),qi={cardW:.3,cardH:.08,cardY:.05,depth:.58,out:.44,wall:.05};function zx(e,t,r,i,a){const n=new Oe,s=ee(.5,{metal:.85,rough:.3}),o=a?qi.cardW:.11,c=a?qi.cardH:.04,l=a?qi.cardY:.05;n.add(F(new Q(un-.04,t-.02,.02),r,0,0,0,{cast:!1}));const u=a?-.085:-.06;if(n.add(F(new Q(.16,.03,.03),ee(.55,{metal:.9,rough:.3}),0,u,.02,{cast:!1})),n.add(F(new Q(.12,.012,.012),ee(.08),0,u-.013,.03,{cast:!1})),n.add(F(new Q(o+.02,c+.015,.006),s,0,l,.013,{cast:!1})),n.add(F(new ct(o,c),i,0,l,.0175,{cast:!1})),a){const d=ee(.2,{metal:.4,rough:.6}),h=qi.depth,v=un-.08,y=t/2-qi.wall,_=-t/2+.03;n.add(F(new Q(v,.01,h),d,0,_,-h/2-.01,{cast:!1}));for(const m of[-v/2,v/2])n.add(F(new Q(.01,y-_,h),d,m,(y+_)/2,-h/2-.01,{cast:!1}));n.add(F(new Q(v,y-_,.01),d,0,(y+_)/2,-h-.01,{cast:!1})),n.add(F(new Q(.006,.006,h),s,-v/2+.012,y-.008,-h/2-.01,{cast:!1})),n.add(F(new Q(.006,.006,h),s,v/2-.012,y-.008,-h/2-.01,{cast:!1})),n.userData.inside={x:v/2-.015,y,z0:-.03,depth:h}}return n.userData.card={w:o,h:c,y:l,z:.018},n.position.set(0,e,Ls/2+.01),n.userData.rest=n.position.z,n}function Gx(){const e=new Oe,t=ee(.1,{rough:.9}),r=new sn([new re(0,.13),new re(.03,.125),new re(.075,.13),new re(.09,.11),new re(.095,.03),new re(.1,.012),new re(.17,.008),new re(.19,.02),new re(.185,.026),new re(.15,.016),new re(.095,.02),new re(0,.02)],32);return r.scale(1,1,.86),e.add(F(r,t)),e.add(F(new Me(.097,.099,.028,32,1,!0).scale(1,1,.86),ee(.03,{rough:.5}),0,.045,0)),e}function Hx(){const e=new Oe,t=ee(.42,{metal:.55,rough:.45}),r=Bx;e.add(F(new Q(un,Ta,Ls),t,0,Ta/2+.04,0)),e.add(F(new Q(un+.012,.015,Ls+.012),t,0,Ta+.047,0)),e.add(F(new Q(un-.04,.04,Ls-.04),ee(.1),0,.02,0));const i=Ta/td;e.userData.drawers=[];for(let n=0;n<td;n++){const s=zx(.04+Ta-i/2-n*i,i,t,r,n===0);e.userData.drawers.push(s),e.add(s)}const a=Gx();return a.position.set(-.02,Ta+.055,.05),a.rotation.set(0,.6,.04),e.add(a),e}const Vx=e=>1-(1-e)**3;function Wx(e){const t=e.userData.drawers[0],r={amount:0,from:0,to:0,time:0,duration:.55,shake:0};return{get amount(){return r.amount},get moving(){return r.time<r.duration||r.shake>0},open(i){const a=i?1:0;a===r.to&&r.time>=r.duration||Object.assign(r,{from:r.amount,to:a,time:0,duration:.55*Math.max(.3,Math.abs(a-r.amount))})},rattle(){r.shake=.45},finish(){r.time=r.duration,r.shake=0,this.step(0)},step(i){const a=this.moving;r.time=Math.min(r.duration,r.time+i),r.amount=r.from+(r.to-r.from)*Vx(r.duration?r.time/r.duration:1),r.shake=Math.max(0,r.shake-i);const n=r.shake>0?Math.abs(Math.sin(r.shake*28))*.012*(r.shake/.45):0;return t.position.z=t.userData.rest+r.amount*qi.out+n,a}}}function Ol(e){const t=e.userData.drawers[0],r=t.userData.card,i=t.userData.inside,a=(s,o,c)=>t.localToWorld(new D(s,o,c)),n=Math.min(i.z0-.01,-(t.position.z-t.userData.rest)-.01);return{card:[a(-r.w/2,r.y+r.h/2,r.z),a(r.w/2,r.y+r.h/2,r.z),a(r.w/2,r.y-r.h/2,r.z),a(-r.w/2,r.y-r.h/2,r.z)],inside:[a(-i.x,i.y,n),a(i.x,i.y,n),a(i.x,i.y,i.z0),a(-i.x,i.y,i.z0)]}}const qx=e=>e<.5?4*e*e*e:1-(-2*e+2)**3/2,Xx=e=>-(Math.cos(Math.PI*e)-1)/2;function qt(e,t,r,i,a,n){const s=Math.tan(Ga.degToRad(a)/2),o=Math.max(i/2/s,r/2/(s*n));return{pos:e.clone().addScaledVector(t,-o),look:e.clone(),fov:a}}function jx(e,t,r,i={}){const a={place:null,move:null,look:new D};function n(l,u){const d=t[l](u);e.position.copy(d.pos),e.fov=d.fov,e.aspect=u,e.updateProjectionMatrix(),e.lookAt(d.look),a.look.copy(d.look),a.place=l,a.move=null}function s(l,u){const d=t[l](u),h=e.position.clone(),v=[h],y=(i[l]||l)===(i[a.place]||a.place),_=!y&&!a.move&&a.place&&r[i[a.place]||a.place];_&&_.distanceTo(h)>.3&&v.push(_.clone()),!y&&r[l]&&r[l].distanceTo(d.pos)>.3&&r[l].distanceTo(h)>.3&&v.push(r[l].clone()),v.push(d.pos.clone());const m=v.length>2?new us(v,!1,"centripetal"):null,p=m?m.getLength():h.distanceTo(d.pos);a.move={to:l,view:d,path:m,from:h,q1:$x(d.pos,d.look),look0:a.look.clone(),fov0:e.fov,time:0,duration:Math.min(1.2,.7+p*.09),steps:Math.max(1,Math.round(p/.75))},a.place=l}function o(l){const u=a.move;if(!u)return!1;u.time=Math.min(u.duration,u.time+l);const d=u.time/u.duration,h=qx(d);return u.path?e.position.copy(u.path.getPoint(h)):e.position.lerpVectors(u.from,u.view.pos,h),e.position.y+=Math.sin(Math.PI*d)*Math.abs(Math.sin(Math.PI*u.steps*h))*.018,a.look.lerpVectors(u.look0,u.view.look,Xx(Math.min(1,d*1.6))),e.lookAt(a.look),e.fov=u.fov0+(u.view.fov-u.fov0)*h,e.updateProjectionMatrix(),d>=1?(a.move=null,e.position.copy(u.view.pos),e.quaternion.copy(u.q1),a.look.copy(u.view.look),!1):!0}function c(){a.move&&o(a.move.duration)}return{state:a,snap:n,walk:s,step:o,finish:c}}function $x(e,t){const r=new nr;return r.position.copy(e),r.lookAt(t),r.quaternion.clone()}const Fl=.05,Cs=.36,Ea=.72,Xr=2.4,Ps=.62,hn=.45,Xi=2.62,dn=1.42,kl=38,Bl=1.085,rd={slot:.36,gap:.2,half:Xr-.06,lead:.3};function fn(e){return 1.68+(Math.max(.42,Math.min(.585,e))-.5)*5.5}const zl=e=>dn+(e-dn)*Bl;function Yx(){return Gt(Math.round(2*Xr*400),Math.round((Xi-hn)*400),(t,r,i)=>{const a=n=>(Xi-n)*400;t.fillStyle="rgb(196,196,196)",t.fillRect(0,0,r,i),t.fillStyle="rgb(120,120,120)",t.fillRect(0,a(zl(fn(.43))),r,i);for(let n=43;n<=57;n++){const s=a(zl(fn(n/100))),o=n===50,c=n%2===0;t.fillStyle=o?"rgb(10,10,10)":c?"rgba(20,20,20,0.8)":"rgba(30,30,30,0.32)";const l=o?11:c?5:2;t.fillRect(0,s-l/2,r,l)}for(let n=1;n<4;n++)t.fillStyle="rgba(0,0,0,0.35)",t.fillRect(n*r/4,0,2,i)})}const pn={w:.4,h:.32,paper:{x:.185,top:.13,bottom:-.152}};function Kx(){const e=new Oe;e.add(F(new Q(pn.w,pn.h,.008),ee(.16,{rough:.6}),0,0,-.005,{cast:!1}));const{x:t,top:r,bottom:i}=pn.paper;return e.add(F(new ct(2*t,r-i),new Kt({color:10263188}),0,(r+i)/2,.001,{cast:!1})),e.add(F(new Q(.12,.028,.02),ee(.6,{metal:.9,rough:.3}),0,.147,.006,{cast:!1})),Ht(e)}function Zx(){const e=new Oe,t=new Oe,r=F(new ct(2*Xr,Xi-hn),ee(.85,{map:Yx(),rough:.95}),0,(Xi+hn)/2,Fl,{cast:!1});t.add(r);const i=ee(.05,{rough:.5});t.add(F(new Q(2*Xr+.6,Ps,.05),ee(.02,{map:jh(),rough:.7}),0,Ps/2,Ea,{cast:!1})),t.add(F(new Q(2*Xr+.6,.035,.12),ee(.09,{rough:.4}),0,Ps,Ea,{cast:!1}));for(const o of[-1,1])t.add(F(new Q(.28,3.2,.7),i,o*(Xr+.14),1.6,.4,{cast:!1}));t.add(F(new Q(2*Xr,.06,.05),i,0,Xi+.03,.03,{cast:!1})),t.add(F(new Q(1.7,.06,.22),i,0,3.02,1.3,{cast:!1})),t.add(F(new ct(1.6,.14).rotateX(Math.PI/2),new Kt({color:15921906,side:Wt}),0,2.985,1.3,{cast:!1})),e.add(Ht(t));const a=new Lr(16777215,0,0,.8,.14,1.2);a.position.set(0,2.7,2.5),a.target.position.set(0,1.52,0),e.add(a,a.target);const n=Kx();e.add(n);const s=Array.from({length:6},()=>{const o=F(new Q(.02,Xi-hn,.006),ee(.02),0,(Xi+hn)/2,Fl+.004,{cast:!1});return o.visible=!1,e.add(o),o});return e.userData={lamp:a,clip:n,marks:s},e}const Ds={w:1.6,h:2.6},id=e=>Math.max(Ds.w,Ds.h*e);function Jx(e){const t=e.localToWorld(new D(0,dn,Cs)),r=new D(0,0,-1).applyQuaternion(e.quaternion);return i=>qt(t,r,Ds.w,Ds.h,kl,i)}function Qx(){const e=new Oe,t=ee(.022,{rough:.7}),r=ee(.02,{rough:.8}),i=[[.001,-.225],[.05,-.23],[.1,-.255],[.142,-.285],[.16,-.33],[.158,-.45],[.142,-.62],[.15,-.8],[.168,-1]],a=F(new sn(i.map(([n,s])=>new re(n,s)),20),t);a.scale.z=.62,e.add(a),e.add(F(new Me(.04,.05,.08,10),r,0,-.21,0));for(const n of[-1,1])e.add(F(new Me(.062,.05,.75,10),r,n*.072,-1.3,0));for(const n of[-1,1]){const s=F(new Me(.042,.036,.29,8),t,n*.15,-.44,.02);s.rotation.z=n*.1,e.add(s);const o=F(new Me(.034,.028,.2,8),t,n*.145,-.575,.09);o.rotation.x=Math.PI/2,e.add(o)}for(const n of[-1,1]){const s=F(new Q(.03,.17,.008),ee(.06),n*.03,-.32,.098);s.rotation.z=n*.3,e.add(s)}return Ht(e)}function e1(e){const t=new Oe,r=ee(.02,{rough:.7}),i=F(new zr(.072,16,12),r,0,-.098,0);if(i.scale.set(.92,1.3,1),t.add(i),e===0)t.add(F(new Me(.13,.13,.01,20),r,0,-.052,0)),t.add(F(new Me(.066,.078,.085,16),r,0,-.012,0));else if(e===2)for(let a=-2;a<=2;a++){const n=F(new Me(.001,.024,.08,6),r,a*.026,-.01-Math.abs(a)*.012,0);n.rotation.z=-a*.3,t.add(n)}else if(e===3)for(const a of[-1,1]){const n=F(new Me(.001,.018,.1,6),r,a*.062,-.01,0);n.rotation.z=-a*.45,t.add(n)}else if(e===4){const a=F(new zr(.09,14,10),r,0,-.13,-.02);a.scale.set(1,1.55,.8),t.add(a)}return Ht(t)}function t1(){return Gt(128,256,(e,t,r)=>{e.clearRect(0,0,t,r),e.fillStyle="black",e.filter="blur(2px)",e.beginPath(),e.ellipse(64,34,22,29,0,0,Math.PI*2),e.fill(),e.beginPath(),e.moveTo(8,r),e.lineTo(12,104),e.quadraticCurveTo(18,74,64,68),e.quadraticCurveTo(110,74,116,104),e.lineTo(120,r),e.fill()})}const r1=.26,i1=.6,ji=e=>e*e*(3-2*e),jr=(e,t,r)=>e+(t-e)*r;function a1(e,{camera:t,render:r}){const{lamp:i,clip:a,marks:n}=e.userData,s=Qx(),o=[0,1,2,3,4].map(e1),c=new Kt({map:t1(),transparent:!0,opacity:.62,depthWrite:!1}),l=new ct(.42,.84),u=new Map,d={t:1,scroll:0,faces:!1,light:0,wanted:0,up:0,upTo:0,marks:[]},h={id:null,t:0,to:0};function v(x){if(u.has(x))return u.get(x);const f=new Oe,g=o[x%o.length].clone(),b=new zt(l,c);f.add(s.clone(),g),e.add(f,b);const L={id:x,g:f,head:g,shadow:b,face:!1,x:0,h:1.68,x0:0,h0:1.68,x1:0,h1:1.68,out:0,outTo:0};return u.set(x,L),L}function y(){for(const x of u.values()){const f=x.x-d.scroll,g=x.on&&Math.abs(f)<Xr+.1;x.g.visible=x.shadow.visible=g,g&&(x.g.position.set(f,x.h,Cs+_(x)),x.g.scale.setScalar(p(x)),x.head.visible=!(x.face&&d.faces&&(!h.to||x.id===h.id)),x.shadow.position.set(f*Bl*1.05+.05,zl(x.h)-.42-.07,Fl+.01))}n.forEach((x,f)=>{const g=d.marks[f]==null?null:(d.marks[f].x-d.scroll)*Bl;x.visible=g!=null&&Math.abs(g)<Xr,x.visible&&(x.position.x=g)})}const _=x=>x.id===h.id?r1*ji(Math.min(1,h.t*1.5)):0,m=()=>ji(Math.max(0,h.t*1.5-.5)),p=x=>1+.07*ji(x.out)+(x.x0!==x.x1?.05*Math.sin(Math.PI*d.t):0);function M(){const f=Math.tan(Ga.degToRad(kl)/2)*t.position.distanceTo(e.localToWorld(new D(0,dn,Ea)))*t.aspect,g=new D(Math.min(Xr-.3,f-.26),t.aspect<.6?.2:.43,Ea+.04),b=e.worldToLocal(t.position.clone()),L=pn.h/2/Math.tan(Ga.degToRad(kl)/2)*1.12,C=new D(0,dn-.004,b.z-L),A=ji(d.up);a.position.lerpVectors(g,C,A),a.position.y+=Math.sin(Math.PI*A)*.06,a.rotation.set(-.5*Math.sin(Math.PI*A),0,jr(-.035,0,A))}const S=(x,f,g)=>x<f?Math.min(f,x+g):Math.max(f,x-g);function w(x){let f=!1;d.t<1&&(d.t=Math.min(1,d.t+x/.8),f=!0);const g=ji(d.t);for(const A of u.values())A.x=jr(A.x0,A.x1,g),A.h=jr(A.h0,A.h1,g),A.out!==A.outTo&&(A.out=S(A.out,A.outTo,x/.18),f=!0);for(const A of d.marks)A.x=jr(A.x0,A.x1,g);d.light!==d.wanted&&(d.light=S(d.light,d.wanted,x/.4),f=!0),d.up!==d.upTo&&(d.up=S(d.up,d.upTo,x/.55),f=!0),h.t!==h.to&&(h.t=S(h.t,h.to,x/i1),f=!0);const b=d.wanted&&d.light>.25&&d.light<.45?.2:d.light,L=ji(h.t),C=u.get(h.id);return i.angle=jr(.8,.27,L),i.penumbra=jr(.14,.45,L),i.target.position.set(C?jr(0,C.x-d.scroll,L):0,jr(1.52,C?C.h-.3:1.52,L),0),i.intensity=17*b*(1-.72*ji(d.up)),y(),M(),f}const T=x=>(a.updateWorldMatrix(!0,!1),x.map(([f,g])=>a.localToWorld(new D(f,g,.002))));return{step:w,figures:u,state:d,set(x,f,{walk:g=!1}={}){for(const L of u.values())L.on=!1;for(const{id:L,x:C,h:A}of x){const P=u.has(L),I=v(L);Object.assign(I,{on:!0,x0:g&&P?I.x:C,h0:g&&P?I.h:A,x1:C,h1:A})}const b=new Map(d.marks.map(L=>[L.key,L.x]));d.marks=f.map(({key:L,x:C})=>({key:L,x0:g?b.get(L)??C:C,x1:C,x:C})),d.t=g?0:1,r()},scroll(x){d.scroll=x,r()},faces(x){d.faces=x},face(x){v(x).face=!0,r()},out(x=[]){for(const f of u.values())f.outTo=x.includes(f.id)?1:0;r()},sizeOf:p,pick(x,{instant:f=!1}={}){x!=null&&(x!==h.id&&(h.t=0),h.id=x),h.to=x!=null?1:0,f&&(h.t=h.to),r()},get picked(){return h.to||h.t?h.id:null},get holding(){return h.to?h.id:null},get offering(){return h.t>0},get stepping(){return h.t!==h.to},handing(){const x=u.get(h.id),f=m(),g=x?.on?x.x-d.scroll:0,b=x?.on?x.h:1.68,L=e.quaternion.clone().multiply(new er().setFromAxisAngle(new D(1,0,0),(Math.PI/2-.12)*f)),C=new D(g,jr(Ps+.03,b-.57,f),jr(Ea+.03,Ea+.1,f));return{pos:e.localToWorld(C).addScaledVector(new D(1,0,0).applyQuaternion(L),-.24/2),quat:L}},light(x){const f=x?1:0;d.wanted!==f&&(d.wanted=f,r())},clipboard(x,{instant:f=!1}={}){d.upTo=x?1:0,f&&(d.up=d.upTo),r()},get moving(){return d.t<1||d.up!==d.upTo||h.t!==h.to},finish(){d.t=1,d.up=d.upTo,d.light=d.wanted,h.t=h.to;for(const x of u.values())x.out=x.outTo},paper(){const{x,top:f,bottom:g}=pn.paper;return T([[-x,f],[x,f],[x,g],[-x,g]])},at:(x,f)=>e.localToWorld(new D(x,f,Cs)),headOf:x=>[0,-1].map(f=>e.localToWorld(new D(x.x-d.scroll,x.h+f,Cs+_(x))))}}const Aa={w:1.64,h:1.02,y:1.92,z:.07},$r={half:.98,low:.34,high:.8,depth:.32,top:1.2},$i=new D(1.45,0,1),mn=1.32,ad=1.1;function n1(){const e=new Oe,{w:t,h:r,y:i,z:a}=Aa,n=.06;return e.add(F(new Q(t+.34,.09,.09),ee(.06,{metal:.5,rough:.4}),0,i+r/2+n+.16,a+.02,{cast:!1})),e.add(F(new Q(t+2*n,r+2*n+.14,.006),ee(.03,{rough:.9}),0,i+.07,a-.008,{cast:!1})),e.add(F(new ct(t,r),new Kt({color:14276818}),0,i,a,{cast:!1})),e.add(F(new Q(t+.18,.025,.025),ee(.08,{metal:.6,rough:.35}),0,i-r/2-n-.01,a+.01,{cast:!1})),e.add(F(new Me(.004,.004,.22,6),ee(.1),.3,i-r/2-n-.12,a+.01,{cast:!1})),e}function s1(){const e=new Oe,{half:t,depth:r,top:i}=$r,a=ee(.16,{rough:.55}),n=r/2+.02;for(const s of[-1,1])e.add(F(new Q(.04,i,r),a,s*(t+.02),i/2,n));e.add(F(new Q(2*t+.08,.04,r+.02),a,0,i,n)),e.add(F(new Q(2*t,i,.02),ee(.04),0,i/2,.03,{cast:!1}));for(const s of[.06,$r.low,$r.high])e.add(F(new Q(2*t,.03,r),a,0,s-.015,n));return e}function o1(){const e=new Oe,t=ee(.32,{metal:.6,rough:.35,emissive:.03}),r=ee(.17,{metal:.3,rough:.45,emissive:.025}),i=ee(.42,{metal:.55,rough:.4,emissive:.04}),a=1.08,n=.26;for(let u=0;u<3;u++){const d=u/3*Math.PI*2+.4,h=new D(Math.cos(d)*n,0,Math.sin(d)*n),v=new D(Math.cos(d)*.035,a,Math.sin(d)*.035),y=h.distanceTo(v),_=F(new Me(.013,.017,y,6),t,0,0,0);_.position.copy(h).add(v).multiplyScalar(.5),_.quaternion.setFromUnitVectors(new D(0,1,0),v.clone().sub(h).normalize()),e.add(_),e.add(F(new Me(.022,.026,.02,8),ee(.05),h.x,.01,h.z))}e.add(F(new Me(.065,.06,.07,12),r,0,a,0)),e.add(F(new Me(.022,.022,mn-.16-a,8),t,0,(a+mn-.16)/2,0));const s=new Oe;s.position.set(0,mn-.04,0),s.add(F(new Q(.16,.02,.3),t,0,-.09,0)),s.add(F(new Q(.2,.24,.36),r,0,.04,0));for(let u=0;u<4;u++)s.add(F(new Q(.004,.012,.07),t,.102,.1-u*.03,.22,{cast:!1}));s.add(F(new Q(.16,.16,.1),t,0,.06,.22));const o=F(new Me(.045,.05,.16,14),t,0,.04,-.24);o.rotation.x=Math.PI/2,s.add(o),s.add(F(new Me(.036,.036,.004,14).rotateX(Math.PI/2),new Kt({color:15921642}),0,.04,-.322,{cast:!1}));const c=[];for(const[u,d,h]of[[-.12,.42,.17],[.16,.4,.16]]){const v=F(new Q(.02,.3,.03),t,.03,.24,u*.55);v.rotation.x=u<0?.3:-.3,s.add(v);const y=new Oe;y.position.set(.05,d,u);const _=F(new Me(h,h,.035,24),i,0,0,0);_.rotation.z=Math.PI/2,y.add(_);for(let p=0;p<3;p++){const M=F(new Q(.038,h*.55,h*.32),ee(.04),0,0,0,{cast:!1}),S=p/3*Math.PI*2;M.position.set(0,Math.cos(S)*h*.55,Math.sin(S)*h*.55),M.rotation.x=-S,y.add(M)}const m=F(new Me(.03,.03,.06,10),r,0,0,0);m.rotation.z=Math.PI/2,y.add(m),s.add(y),c.push(y)}const l=F(new Q(.008,.36,.012),ee(.06),.05,.24,-.02,{cast:!1});return l.rotation.x=.45,s.add(l),e.add(s),e.userData.head=s,e.userData.reels=c,e}function l1(e){const{w:t,h:r,y:i,z:a}=Aa,n=[[-t/2,i+r/2],[t/2,i+r/2],[t/2,i-r/2],[-t/2,i-r/2]].map(([u,d])=>new D(u,d,a+.002)),s=[];for(let u=0;u<4;u++){const d=n[u],h=n[(u+1)%4];s.push(e.x,e.y,e.z,d.x,d.y,d.z,h.x,h.y,h.z)}const o=new ar;o.setAttribute("position",new Rr(new Float32Array(s),3));const c=new Kt({color:16777215,transparent:!0,opacity:.045,blending:2,depthWrite:!1,side:Wt}),l=new zt(o,c);return l.renderOrder=2,l}function c1(){const e=new Oe,t=new Oe;t.add(n1(),s1());const r=o1();r.position.copy($i),r.rotation.y=Math.atan2($i.x,$i.z-Aa.z),r.userData.head.rotation.x=Math.atan2(Aa.y-mn,Math.hypot($i.x,$i.z-Aa.z))*.9,t.add(r),e.add(t),Ht(t,r.userData.reels);const i=new D($i.x-Math.sin(r.rotation.y)*.32,mn,$i.z-Math.cos(r.rotation.y)*.32);e.add(l1(i));const a=new El(16777215,1.6,3.2,1.6);a.position.set(0,1.5,.9),e.add(a);const n=e.children[e.children.length-2],s={left:0};e.userData.run=()=>s.left=ad,e.userData.stop=()=>(s.left=0,o(0));const o=c=>{s.left=Math.max(0,s.left-c);const l=s.left>0;if(l)for(const[u,d]of r.userData.reels.entries())d.rotation.x-=c*(u?7:9);return n.material.opacity=l?.045+.09*Math.min(1,(ad-s.left)/.25):.045,a.intensity=l?2.4:1.6,l};return e.userData.step=o,e.userData.frontReel=()=>r.userData.reels[0].getWorldPosition(new D),e}function nd(e){const{w:t,h:r,y:i,z:a}=Aa,n=(o,c,l)=>e.localToWorld(new D(o,c,l)),s=$r.depth+.03;return{screen:[n(-t/2,i+r/2,a),n(t/2,i+r/2,a),n(t/2,i-r/2,a),n(-t/2,i-r/2,a)],rack:[n(-.98,$r.top,s),n($r.half,$r.top,s),n($r.half,.04,s),n(-.98,.04,s)],shelves:[$r.high,$r.low].map(o=>n(0,o,s)),reel:e.userData.frontReel()}}function u1(e){const t=e.localToWorld(new D(.42,1.25,.2)),r=e.localToWorld(new D(.42,1.2,.2)),i=new D(0,0,-1).applyQuaternion(e.quaternion);return a=>a<1?qt(r,i,2.5,2.5,40,a):qt(t,i,3.2,2.5,40,a)}const yr=1,ui=yr*pr.aspect,kt={w:1.5,d:1.62,y:.8},sr=new D(0,2.36,-.5),Et=1024,Yi=Math.round(Et*pr.aspect),Gl="#b3261e",sd={silver:"#c9c9c9",red:Gl,t0:"#f4f1ea",t1:"#141414"};function h1(){const e=document.createElement("canvas");e.width=Et,e.height=Yi;const t=e.getContext("2d");t.fillStyle="#2b2b2a",t.fillRect(0,0,Et,Yi);const r=Xd((n,s)=>+pr.ground[n][s],pr.cols,pr.rows,Et,Yi),i=["#454544","#626261","#858583","#a9a8a4"];for(const[,n,s]of r.matchAll(/class="g(\d)"[^>]*d="([^"]+)"/g))t.fillStyle=i[n-1],t.fill(new Path2D(s),"evenodd");t.strokeStyle="rgba(255,255,255,0.06)",t.lineWidth=1;for(let n=Et/10;n<Et;n+=Et/10)t.strokeRect(n,-1,0,Yi+2);for(let n=Et/10;n<Yi;n+=Et/10)t.strokeRect(-1,n,Et+2,0);t.setLineDash([10,8]),t.strokeStyle="rgba(255,255,255,0.25)",t.lineWidth=2;const a=pr.boss?.y*Et;return t.beginPath(),t.moveTo(0,a),t.lineTo(Et,a),t.stroke(),t.setLineDash([]),pr.boss&&(t.strokeStyle="#ddd",t.lineWidth=3,t.beginPath(),t.arc(pr.boss.x*Et,pr.boss.y*Et,20,0,Math.PI*2),t.stroke(),t.fillStyle="#ddd",t.beginPath(),t.arc(pr.boss.x*Et,pr.boss.y*Et,7,0,Math.PI*2),t.fill()),t.font="600 22px Georgia, serif",t.fillStyle="rgba(255,255,255,0.55)",t.fillText("ARCHMOTHER",18,34),t.fillText("HIDDEN KING",18,Yi-18),e}function d1(e,t){const r=t.x*Et,i=t.y*Et,a={Guardian:11,Walker:15,"Base Guardian":10,Shrine:10,Patron:20}[t.name];if(e.fillStyle=t.team===0?"#f4f1ea":"#111",e.strokeStyle=t.team===0?"#111":"#f4f1ea",e.lineWidth=3,e.beginPath(),t.name==="Shrine")e.arc(r,i,a,0,Math.PI*2);else if(t.name==="Guardian")e.rect(r-a,i-a,a*2,a*2);else{const n=t.name==="Patron"?6:4;for(let s=0;s<=n;s++){const o=Math.PI*2*s/n-Math.PI/2;e.lineTo(r+Math.cos(o)*a,i+Math.sin(o)*a)}}e.fill(),e.stroke()}function f1(e,t){const r=t.x*Et,i=t.y*Et,a=15;e.strokeStyle=Gl,e.lineWidth=5,e.beginPath(),e.moveTo(r-a,i-a),e.lineTo(r+a,i+a),e.moveTo(r+a,i-a),e.lineTo(r-a,i+a),e.stroke()}function p1(e,t){const r=t.p.map(([i,a])=>[i*Et,a*Et]);if(e.strokeStyle=e.fillStyle=sd[t.c]||sd.silver,e.lineWidth=6,e.lineCap=e.lineJoin="round",e.shadowColor=t.c==="t1"?"rgba(255,255,255,0.55)":"rgba(0,0,0,0.7)",e.shadowBlur=4,t.k==="pin"){const[i,a]=r[0];e.beginPath(),e.arc(i,a,18,0,Math.PI*2),e.moveTo(i-30,a),e.lineTo(i-10,a),e.moveTo(i+10,a),e.lineTo(i+30,a),e.moveTo(i,a-30),e.lineTo(i,a-10),e.moveTo(i,a+10),e.lineTo(i,a+30),e.stroke(),e.beginPath(),e.arc(i,a,4,0,Math.PI*2),e.fill()}else if(t.k==="arrow"){const[i,a]=[r[0],r[r.length-1]],n=Math.atan2(a[1]-i[1],a[0]-i[0]);e.beginPath(),e.moveTo(i[0],i[1]),e.lineTo(a[0]-Math.cos(n)*12,a[1]-Math.sin(n)*12),e.stroke(),e.beginPath(),e.moveTo(a[0]+Math.cos(n)*6,a[1]+Math.sin(n)*6),e.lineTo(a[0]-Math.cos(n-.45)*30,a[1]-Math.sin(n-.45)*30),e.lineTo(a[0]-Math.cos(n+.45)*30,a[1]-Math.sin(n+.45)*30),e.closePath(),e.fill()}else e.beginPath(),r.forEach(([i,a],n)=>n?e.lineTo(i,a):e.moveTo(i,a)),r.length===1&&e.lineTo(r[0][0]+.1,r[0][1]),e.stroke();e.shadowBlur=0,e.shadowColor="transparent"}function m1(){const e=h1(),t=document.createElement("canvas");t.width=Et,t.height=Yi;const r=t.getContext("2d"),i=new li(t);i.colorSpace=Nt,i.anisotropy=8;const a=new zt(new ct(yr,ui),new Pt({map:i,roughness:.9}));a.rotation.x=-Math.PI/2,a.position.y=kt.y+.006,a.receiveShadow=!0;const n=pr.objectives.filter(s=>s.name!=="Weakened Patron");return a.userData.redraw=(s=[],o=new Set)=>{r.drawImage(e,0,0);for(const c of n)d1(r,c);for(const c of n)o.has(`${c.team}:${c.id}`)&&f1(r,c);for(const c of s)p1(r,c);i.needsUpdate=!0},a.userData.redraw(),a}const g1=[[0,0],[.026,0],[.026,.007],[.02,.011],[.012,.018],[.0085,.034],[.011,.04],[.019,.044],[.019,.05],[0,.05]].map(([e,t])=>new re(e,t)),v1=.05,_1=new sn(g1,28),y1=(()=>{const e=document.createElement("canvas");e.width=e.height=64;const t=e.getContext("2d"),r=t.createRadialGradient(32,32,4,32,32,31);return r.addColorStop(0,"rgba(0,0,0,0.85)"),r.addColorStop(.55,"rgba(0,0,0,0.5)"),r.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=r,t.fillRect(0,0,64,64),new li(e)})(),od=e=>ee(e===0?.8:.06,{rough:.35});function x1(e,t){const r=document.createElement("canvas");r.width=r.height=128;const i=r.getContext("2d");i.fillStyle=e===0?"#efece4":"#121212",i.fillRect(0,0,128,128),i.strokeStyle=e===0?"#222":"#ddd",i.lineWidth=5,i.beginPath(),i.arc(64,64,56,0,Math.PI*2),i.stroke(),i.fillStyle=e===0?"#000":"#f2f2f2",i.font="900 66px Georgia, serif",i.textAlign="center",i.textBaseline="middle",e===0&&(i.strokeStyle="#000",i.lineWidth=4,i.strokeText(t,64,68)),i.fillText(t,64,68);const a=new li(r);return a.colorSpace=Nt,a.anisotropy=4,a}function S1(e){const t=new Oe,r=new zt(_1,od(e));r.castShadow=!0;const i=new zt(new ct(.036,.036),new Pt({roughness:.9,transparent:!0}));i.rotation.x=-Math.PI/2,i.position.y=v1+6e-4,i.material.alphaMap=M1;const a=new zt(new ct(.085,.085),new Kt({map:y1,transparent:!0,depthWrite:!1,opacity:.75}));a.rotation.x=-Math.PI/2;const n=new zt(new ct(.075,.075),new Kt({map:w1,transparent:!0,depthWrite:!1}));n.rotation.x=-Math.PI/2,n.visible=!1;const s=new Oe;return s.add(r,i),t.add(a,n,s),t.userData={team:e,stand:s,body:r,crown:i,shadow:a,ring:n,label:""},t}const M1=(()=>{const e=document.createElement("canvas");e.width=e.height=64;const t=e.getContext("2d");return t.fillStyle="#000",t.fillRect(0,0,64,64),t.fillStyle="#fff",t.beginPath(),t.arc(32,32,31,0,Math.PI*2),t.fill(),new li(e)})(),w1=(()=>{const e=document.createElement("canvas");e.width=e.height=128;const t=e.getContext("2d");t.strokeStyle=Gl,t.lineWidth=9,t.beginPath(),t.arc(64,64,54,0,Math.PI*2),t.stroke();const r=new li(e);return r.colorSpace=Nt,r})();function b1(){const e=new Oe,t=ee(.42,{map:ba(60,11),rough:.6}),r=ee(.16,{rough:.7});e.add(F(new Q(kt.w,.05,kt.d),t,0,kt.y-.025,0)),e.add(F(new Q(kt.w-.1,.1,kt.d-.1),r,0,kt.y-.1,0));for(const o of[-1,1])for(const c of[-1,1])e.add(F(new Q(.07,kt.y-.05,.07),t,o*(kt.w/2-.09),(kt.y-.05)/2,c*(kt.d/2-.09)));e.add(F(new Q(yr+.06,.006,ui+.06),ee(.68,{rough:.95}),0,kt.y+.002,0,{cast:!1}));const i=3.2-sr.y-.1;e.add(F(new Me(.005,.005,i,6),r,sr.x,sr.y+.1+i/2,sr.z,{cast:!1}));const a=F(new Me(.05,.27,.2,28,1,!0),ee(.12,{rough:.4,metal:.6}),sr.x,sr.y+.07,sr.z,{cast:!1});a.material.side=Wt,e.add(a),e.add(F(new Me(.05,.05,.05,16),ee(.12,{rough:.4,metal:.6}),sr.x,sr.y+.19,sr.z,{cast:!1})),e.add(F(new zr(.04,16,10),ee(1,{emissive:1}),sr.x,sr.y,sr.z,{cast:!1}));const n=m1(),s=new Oe;return e.add(n,s),e.userData={map:n,pieces:s,keep:[n,s]},e}function Hl(e,t,r=0){return new D((e-.5)*yr,kt.y+.008+r,t*yr-ui/2)}function T1(e){const t=e.userData.pieces,r=[];let i=-1,a=-1;function n(u,d){for(;r.length<u;){const h=S1(d[r.length]);h.userData.at=new D,h.userData.goal=new D,h.userData.lie=0,t.add(h),r.push(h)}}function s(u,{instant:d=!1}={}){n(u.length,u.map(h=>h.team)),r.forEach((h,v)=>{const y=u[v];if(h.visible=!!y&&y.x>=0,!y)return;const _=h.userData;_.team!==y.team&&(_.team=y.team,_.body.material=od(y.team),_.label=null),_.label!==y.label&&(_.crown.material.map?.dispose(),_.crown.material.map=x1(_.team,y.label||"?"),_.crown.material.needsUpdate=!0,_.label=y.label),_.goal.copy(Hl(y.x,y.y,v===i?.06:0)),_.dead=!!y.dead,(d||!h.userData.placed)&&(_.at.copy(_.goal),_.lie=_.dead?1:0,_.placed=!0)}),o()}function o(){r.forEach((u,d)=>{const h=u.userData,v=h.at.y-(kt.y+.008);u.position.set(h.at.x,kt.y+.008,h.at.z),h.stand.position.y=v,h.stand.rotation.z=h.lie*Math.PI/2,h.stand.position.x=-h.lie*.004,h.stand.position.y+=h.lie*.026,h.shadow.position.y=.002,h.shadow.scale.setScalar(1+v*6+h.lie*.3),h.shadow.material.opacity=.75/(1+v*14),h.ring.position.y=.003,h.ring.visible=d===a})}function c(u){let d=!1;const h=1-Math.exp(-u*22);for(const v of r){const y=v.userData,_=y.dead?1:0;y.at.distanceTo(y.goal)>5e-4||Math.abs(y.lie-_)>.01?(y.at.lerp(y.goal,u?h:0),y.lie+=(_-y.lie)*(u?Math.min(1,u*9):0),d=!0):(y.at.copy(y.goal),y.lie=_)}return o(),d}function l(){for(const u of r)u.userData.at.copy(u.userData.goal),u.userData.lie=u.userData.dead?1:0;o()}return{set:s,step:c,finish:l,hold(u){i=u},pick(u){a=u,o()},get held(){return i},get moving(){return r.some(u=>u.userData.at.distanceTo(u.userData.goal)>5e-4)}}}function E1(e,t){const r=e.localToWorld(new D(0,kt.y,.1)),i=new D(0,-2.4,-1).applyQuaternion(e.quaternion).normalize(),a=e.localToWorld(new D(0,kt.y,.12)),n=new D(0,-3.2,-1).applyQuaternion(e.quaternion).normalize();return s=>s<.9?t(a,n,yr+.04,ui+.3,40,s):t(r,i,yr+.75,ui+.36,40,s)}const rr={bay:.98,post:.035,depth:.4,top:2.08,shelves:[1.52,1.1,.68,.26]},Dt={w:.06,h:.39,d:.022,tag:.07},gn=(3*rr.bay+4*rr.post)/2,Vt={x:-gn-.2,y:1.36,w:.24,h:.33},Mt={w:128,h:160,cols:16,rows:10},Cr={w:2048,h:2048},Vl=Mt.h*Mt.rows,Wl=Mt.cols*Mt.rows,Ki=e=>-gn+rr.post+e*(rr.bay+rr.post)+rr.bay/2;function A1(e,t,r,i){e.fillStyle="rgb(236,234,226)",e.fillRect(t+2,r+2,Mt.w-4,Mt.h-4),e.strokeStyle="rgb(20,20,20)",e.lineWidth=3,e.strokeRect(t+6,r+6,Mt.w-12,Mt.h-12),e.fillStyle="rgb(16,16,16)",e.font="bold 20px 'Courier New', monospace",e.textAlign="left",e.textBaseline="top",e.fillText("EVIDENCE",t+12,r+12),e.font="bold 26px sans-serif",e.textAlign="right",e.fillText(i.mark,t+Mt.w-12,r+9),e.textAlign="left",e.font="bold 21px 'Courier New', monospace";const a=i.name.toUpperCase().split(/\s+/),n=[];for(const s of a){const o=n[n.length-1];o&&e.measureText(o+" "+s).width<=Mt.w-22?n[n.length-1]=o+" "+s:n.push(s)}n.slice(0,3).forEach((s,o)=>e.fillText(s,t+11,r+44+o*24,Mt.w-22)),e.fillRect(t+11,r+Mt.h-40,Mt.w-22,2),e.font="bold 18px 'Courier New', monospace",e.fillText(`${i.roman} · ${i.price}`,t+11,r+Mt.h-32)}const hi={w:680,h:150},Zi={w:512,h:72},ld=e=>({x:e*hi.w,y:Vl}),cd=e=>({x:e%4*Zi.w,y:Vl+hi.h+8});function R1(e,t,r){t.forEach((i,a)=>{const{x:n,y:s}=ld(a);e.fillStyle="rgb(18,18,18)",e.fillRect(n+4,s+4,hi.w-8,hi.h-8),e.strokeStyle="rgb(200,200,196)",e.lineWidth=5,e.strokeRect(n+16,s+16,hi.w-32,hi.h-32),e.fillStyle="rgb(226,224,218)",e.font="bold 74px 'Courier New', monospace",e.textAlign="center",e.textBaseline="middle",e.fillText(`${i.mark} ${i.label.toUpperCase()}`,n+hi.w/2,s+hi.h/2+4)}),r.forEach((i,a)=>{const{x:n,y:s}=cd(a);e.fillStyle="rgb(222,220,212)",e.fillRect(n+2,s+2,Zi.w-4,Zi.h-4),e.fillStyle="rgb(14,14,14)",e.font="bold 36px 'Courier New', monospace",e.textAlign="left",e.textBaseline="middle",e.fillText(`TIER ${i.roman}`,n+18,s+Zi.h/2+2),e.textAlign="right",e.fillText(i.label,n+Zi.w-18,s+Zi.h/2+2)})}function L1(e){const t=e.map(i=>i.index?i.toNonIndexed():i),r=new ar;for(const[i,a]of[["position",3],["normal",3],["uv",2]]){const n=new Float32Array(t.reduce((o,c)=>o+c.attributes[i].array.length,0));let s=0;for(const o of t)n.set(o.attributes[i].array,s),s+=o.attributes[i].array.length;r.setAttribute(i,new Rr(n,a))}return r.computeBoundingSphere(),r}function ud(e,t,r,i){const a=new ct(e,t),n=a.attributes.uv;for(let s=0;s<n.count;s++)n.setXY(s,(r.x+n.getX(s)*r.w)/Cr.w,1-(r.y+(1-n.getY(s))*r.h)/Cr.h);return F(a,i,0,0,0,{cast:!1})}function C1(){const e=new Oe,t=ee(.36,{metal:.7,rough:.42}),r=ee(.06,{rough:.9}),{bay:i,post:a,depth:n,top:s,shelves:o}=rr;for(let x=0;x<4;x++){const f=-gn+a/2+x*(i+a);for(const g of[.03,n-.01])e.add(F(new Q(a,s,.035),t,f,s/2,g));for(let g=.12;g<s-.05;g+=.09)e.add(F(new Q(.012,.03,.002),r,f,g,n+.008,{cast:!1}))}for(let x=0;x<3;x++)for(const f of[...o,.04,s-.02])e.add(F(new Q(i,.02,n),t,Ki(x),f-.01,n/2)),e.add(F(new Q(i,.045,.012),t,Ki(x),f-.022,n+.004));e.add(F(new Q(2*gn,s,.01),ee(.08,{rough:.95}),0,s/2,.005,{cast:!1})),e.add(F(new Me(.006,.006,.05,6),t,Vt.x,Vt.y+Vt.h/2+.03,.03,{cast:!1})),e.add(F(new Q(Vt.w,Vt.h,.01),ee(.2,{rough:.7}),Vt.x,Vt.y,.02)),e.add(F(new ct(Vt.w-.03,Vt.h-.05),ee(.8,{map:bs(9,{lines:16,title:!0})}),Vt.x,Vt.y-.012,.0262,{cast:!1})),e.add(F(new Q(.09,.03,.016),ee(.45,{metal:.8,rough:.3}),Vt.x,Vt.y+Vt.h/2-.02,.03));const c=document.createElement("canvas");c.width=Cr.w,c.height=Cr.h;const l=new li(c);l.colorSpace=Nt,l.anisotropy=8;const u=new Pt({map:l,roughness:.8}),d=new Oe;for(let x=0;x<3;x++){const f=ud(.62,.137,{...ld(x),...hi},u);f.position.set(Ki(x),s+.1,n+.02),d.add(f);for(const g of[-1,1])d.add(F(new Me(.003,.003,.05,4),t,Ki(x)+g*.27,s+.18,n+.02,{cast:!1}));for(let g=0;g<4;g++){const b=ud(.19,.027,{...cd(g),...Zi},u);b.position.set(Ki(x),o[g]-.022,n+.0115),d.add(b)}}e.add(d);const h=new Pt({color:new Ze(.86,.86,.84),roughness:.22,metalness:.05,transparent:!0,opacity:.42,depthWrite:!1}),v=new Pt({color:new Ze(.16,.16,.16),roughness:.6}),y=new Pt({map:l,roughness:.85});y.onBeforeCompile=x=>{x.vertexShader=x.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
#ifdef USE_INSTANCING_COLOR
vMapUv = vec2(uv.x * ${(Mt.w/Cr.w).toFixed(6)}, uv.y * ${(Mt.h/Cr.h).toFixed(6)}) + instanceColor.rg;
#endif`).replace("#include <color_vertex>",`#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
vColor = vec4(vec3(instanceColor.b), 1.0);
#endif`)};const _=new Q(Dt.w,Dt.h,Dt.d);_.translate(0,Dt.h/2,0);const m=new Q(Dt.w*.7,Dt.h*.5,Dt.d*.5);m.translate(0,Dt.h*.3,0);const p=new Q(Dt.w*1.04,.011,Dt.d*1.1);p.translate(0,Dt.h-.0055,0);const M=L1([m,p]),S=new ct(Dt.w*.9,Dt.tag);S.translate(0,Dt.h-Dt.tag/2-.006,Dt.d/2+.0012);const w=(x,f,g)=>{const b=new Ka(x,f,Wl);return b.count=0,b.castShadow=g,b.receiveShadow=!0,b.frustumCulled=!1,e.add(b),b},T={body:w(_,h,!0),inside:w(M,v,!1),tags:w(S,y,!1)};return e.userData={sheet:c,tex:l,bags:T,keep:[d,T.body,T.inside,T.tags]},e}function P1(e,{types:t,tiers:r}){const{sheet:i,tex:a,bags:n}=e.userData,s=i.getContext("2d");s.fillStyle="rgb(30,30,30)",s.fillRect(0,0,Cr.w,Cr.h),R1(s,t,r),a.needsUpdate=!0;let o=[],c=new Float32Array(0),l=new Float32Array(0),u=new Float32Array(0),d=-1,h=!1,v=-1;const y=new lt,_=new er,m=new gi,p=new D(1,1,1),M=new D,S=new Ze;function w(f,g){const b=o[f];M.set(b.x,rr.shelves[b.row]+g*.07,b.z+g*.14),m.set(-.08*(1-g)-g*.12,b.turn*(1-g),b.lean*(1-g)),_.setFromEuler(m),f===v?p.setScalar(1e-4):p.set(b.sx*(1+g*.4),1+g*.4,1+g*.4),y.compose(M,_,p);for(const L of Object.values(n))L.setMatrixAt(f,y)}function T(f){const g=l[f];S.setRGB(.25+.75*g,.25+.75*g,.25+.75*g),n.body.setColorAt(f,S),n.inside.setColorAt(f,S);const b=f%Wl;S.setRGB(b%Mt.cols*Mt.w/Cr.w,1-(Math.floor(b/Mt.cols)+1)*Mt.h/Cr.h,.18+.82*g),n.tags.setColorAt(f,S)}const x=()=>{for(const f of Object.values(n))f.instanceMatrix.needsUpdate=!0,f.instanceColor&&(f.instanceColor.needsUpdate=!0)};return{set(f){o=f.slice(0,Wl).map((b,L)=>{const C=Math.sin((L+1)*12.9898)*43758.5453,A=C-Math.floor(C);return{...b,turn:(A-.5)*.14,lean:(A*7%1-.5)*.04,z:rr.depth*.55+(A-.5)*.03}});const g=new Map;o.forEach(b=>g.set(`${b.bay}:${b.row}`,[...g.get(`${b.bay}:${b.row}`)||[],b]));for(const b of g.values()){const L=rr.bay-.04,C=Math.min(.14,L/b.length);b.forEach((A,P)=>{A.x=Ki(A.bay)-L/2+C*(P+.5)+(L-C*b.length)/2,A.sx=C*.94/Dt.w})}s.fillStyle="rgb(30,30,30)",s.fillRect(0,0,Cr.w,Vl),o.forEach((b,L)=>A1(s,L%Mt.cols*Mt.w,Math.floor(L/Mt.cols)*Mt.h,b)),a.needsUpdate=!0,c=new Float32Array(o.length),u=new Float32Array(o.length),l=new Float32Array(o.length).fill(1);for(const b of Object.values(n))b.count=o.length;o.forEach((b,L)=>{w(L,0),T(L)}),d=-1,v=-1,x()},point(f,g=!1){d=f??-1,u.fill(0),d>=0&&d<o.length&&(u[d]=1),g&&c.set(u),h=!0},hide(f){if(f===v)return;const g=v;v=f;for(const b of[g,f])b>=0&&b<o.length&&w(b,c[b]||0);x()},middle(f){const g=o[f];return g?[g.x,rr.shelves[g.row]+Dt.h*.6,g.z+.1]:null},light(f){o.forEach((g,b)=>{l[b]=f(g,b)?1:0,T(b)}),x()},step(f){if(!h)return!1;let g=!0;for(let b=0;b<o.length;b++){const L=u[b]-c[b];Math.abs(L)<.002&&c[b]===u[b]||(c[b]=Math.abs(L)<.01?u[b]:c[b]+L*Math.min(1,f*14),w(b,c[b]),g=g&&c[b]===u[b])}return x(),h=!g,!0},finish(){c.set(u),o.forEach((f,g)=>w(g,c[g])),x(),h=!1},get moving(){return h},get pointed(){return d},corners(f){const g=o[f],b=c[f]||0,L=rr.shelves[g.row],C=L+b*.07+Dt.h*(1+b*.4),A=Dt.w*g.sx*(1+b*.4)/2,P=g.z+b*.14+Dt.d/2;return[[g.x-A,C,P],[g.x+A,C,P],[g.x+A,L,P],[g.x-A,L,P]]},get count(){return o.length}}}function D1(e,t){const r=new D(0,-.12,-1).applyQuaternion(e.quaternion).normalize();return i=>{const a=t();if(a==null&&i>=1)return qt(e.localToWorld(new D(-.13,1.17,rr.depth)),r,2*gn+.6,2.34,40,i);const n=e.localToWorld(new D(Ki(a??0),i<1?1.38:1.17,rr.depth));return qt(n,r,rr.bay+.08,i<1?1.9:2.34,40,i)}}const N1={w:.15,d:.24,t:.02};function I1(){const{w:e,d:t,t:r}=N1,i=new Oe,a=new Pt({color:new Ze(.9,.9,.88),roughness:.2,metalness:.05,transparent:!0,opacity:.38,depthWrite:!1});i.add(F(new Q(e,r,t),a,0,r/2,0,{cast:!1})),i.add(F(new Q(e*.62,r*.5,t*.46),ee(.1,{rough:.6}),0,r*.4,t*.08,{cast:!1})),i.add(F(new Q(e*1.02,r*1.1,.014),new Pt({color:9379098,roughness:.8}),0,r/2,-t/2+.01,{cast:!1}));const n=document.createElement("canvas");n.width=256,n.height=128;const s=new li(n);s.colorSpace=Nt;const o=F(new ct(e*.86,e*.43),ee(.9,{map:s,rough:.9}),0,r+.001,-t/2+.06,{cast:!1});return o.rotation.x=-Math.PI/2,i.add(o),i.userData={canvas:n,tex:s},i.visible=!1,i}function U1(e,{name:t,mark:r=""}){const{canvas:i,tex:a}=e.userData,n=i.getContext("2d");n.fillStyle="rgb(236,234,226)",n.fillRect(0,0,256,128),n.strokeStyle="rgb(20,20,20)",n.lineWidth=4,n.strokeRect(6,6,244,116),n.fillStyle="rgb(16,16,16)",n.font="bold 22px 'Courier New', monospace",n.textBaseline="top",n.fillText("EVIDENCE",16,14),n.textAlign="right",n.fillText(r,240,14),n.textAlign="left",n.font="bold 28px 'Courier New', monospace",n.fillText(String(t).toUpperCase(),16,58,224),a.needsUpdate=!0}const xr={w:1.3,d:.5,y:.74},or={x:-.17,w:.82,h:.26,d:.4},lr={x:or.x,w:.7,y0:xr.y+or.h+.07,y1:2.42,z:.12},hd=.8;function O1(){const e=new Oe,t=ee(.2,{rough:.5}),{w:r,d:i,y:a}=xr;e.add(F(new Q(r,.04,i),t,0,a-.02,i/2+.02)),e.add(F(new Q(r-.06,.08,i-.06),ee(.14,{rough:.6}),0,a-.08,i/2+.02));for(const n of[-1,1])for(const s of[0,1]){const o=n*(r/2-.05),c=.07+s*(i-.1);e.add(F(new Me(.022,.016,a-.04,8),t,o,(a-.04)/2,c))}return e.add(F(new Q(r-.1,.025,i-.12),t,0,.22,i/2+.02)),e.add(F(new Q(.26,.06,.2),ee(.36),-.24,.265,.27)),e.add(F(new Q(.22,.035,.17),ee(.1),-.22,.31,.27)),e}function F1(){const e=new Oe,t=ee(.3,{metal:.45,rough:.4,emissive:.03}),r=ee(.1,{metal:.3,rough:.5}),{w:i,h:a,d:n}=or,s=new Gi;s.moveTo(0,0),s.lineTo(n,0),s.lineTo(n,.07),s.lineTo(n-.16,a),s.lineTo(0,a),s.closePath();const o=F(new nn(s,{depth:i,bevelEnabled:!0,bevelSize:.008,bevelThickness:.008,bevelSegments:2}),t,0,0,0);o.geometry.rotateY(-Math.PI/2),o.geometry.translate(i/2,0,0),e.add(o);const c=ee(.82,{rough:.5}),l=Math.atan2(a-.07,.16);for(let y=0;y<3;y++){const _=.25+y*.27,m=n-_*.16,p=.07+_*(a-.07)+.012;for(let M=0;M<12-y;M++){const S=F(new Me(.016,.016,.014,10),c,-.25+y*.022+M*.044,p,m);S.rotation.x=Math.PI/2-l,e.add(S)}}e.add(F(new Q(.26,.016,.03),c,0,.075,n-.015)),e.add(F(new Q(i*.86,.06,n-.18),t,0,a+.03,(n-.16)/2)),e.add(F(new ct(i*.6,.04),ee(.04,{rough:.2,metal:.4}),0,a+.03,n-.16+5e-4,{cast:!1}));const u=F(new Me(.035,.035,lr.w+.08,16),r,0,a+.07,.045);u.rotation.z=Math.PI/2,e.add(u);for(const y of[-1,1])e.add(F(new Me(.045,.045,.02,16),ee(.7,{metal:.6,rough:.3}),y*(lr.w/2+.06),a+.07,.045).rotateZ(Math.PI/2));const d=new Oe;d.position.set(0,a+.03,-.04);const h=F(new Me(.045,.045,lr.w,20),ee(.86,{rough:.9}),0,0,0);h.rotation.z=Math.PI/2;const v=F(new Me(.018,.018,lr.w+.04,10),r,0,0,0);return v.rotation.z=Math.PI/2,d.add(h,v),e.add(d),e.userData.roll=d,e.add(F(new Q(.14,.03,.004),ee(.75,{metal:.8,rough:.25}),0,.035,n+.002,{cast:!1})),e}function k1(){const e=new Oe,t=ee(.06,{rough:.25,metal:.1,emissive:.02}),r=new Gi;r.moveTo(-.11,0),r.lineTo(.11,0),r.lineTo(.075,.09),r.lineTo(-.085,.1),r.closePath();const i=F(new nn(r,{depth:.2,bevelEnabled:!0,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),t,0,0,0);i.geometry.rotateY(Math.PI/2),i.geometry.translate(-.1,0,0),e.add(i);const a=new Oe;a.position.set(0,.06,.1),a.rotation.x=-Math.atan2(.09,.035)+Math.PI/2,a.add(F(new Me(.052,.052,.008,28),ee(.8,{metal:.5,rough:.3}),0,.006,0).rotateX(0));for(let o=0;o<10;o++){const c=-Math.PI*.15+o/10*Math.PI*1.6;a.add(F(new Me(.008,.008,.004,10),t,Math.cos(c)*.036,.011,Math.sin(c)*.036))}a.add(F(new Me(.016,.016,.004,14),ee(.92),0,.012,0)),e.add(a);for(const o of[-1,1])e.add(F(new Q(.016,.05,.03),t,o*.085,.12,-.02));const n=new Oe;n.position.set(0,.15,-.02),n.add(F(new Me(.016,.016,.2,10),t,0,0,0).rotateZ(Math.PI/2));for(const o of[-1,1]){const c=F(new Me(.03,.022,.045,14),t,o*.11,-.012,0);n.add(c)}e.add(n);const s=[new D(-.13,.13,-.02),new D(-.18,.04,0),new D(-.2,.005,.09),new D(-.15,.004,.16),new D(-.09,.03,.12)];return e.add(F(new Qu(new us(s),40,.006,6),t,0,0,0)),e}function B1(){const e=new Oe,{w:t,y0:r,y1:i,z:a}=lr,n=new ct(t,1,1,1);n.translate(0,.5,0);const s=F(n,new Pt({color:15131868,roughness:.95,side:Wt}),0,r,a,{cast:!0});return s.scale.y=i-r,e.add(s),e.add(F(new Q(.12,.05,.02),ee(.55,{metal:.7,rough:.3}),0,i+.005,a+.008)),e.add(F(new ms(.025,.004,6,16,Math.PI),ee(.55,{metal:.7,rough:.3}),0,i+.03,a+.008)),e.add(F(new Me(.005,.005,a+.02,6),ee(.3,{metal:.7}),0,i+.06,(a+.02)/2).rotateX(Math.PI/2)),e.userData.sheet=s,e}function z1(){const e=new Oe,t=ee(.18,{metal:.6,rough:.35});e.add(F(new Q(.08,.12,.02),t,0,0,.01)),e.add(F(new Me(.008,.008,.2,6),t,0,-.02,.1).rotateX(Math.PI/2-.3));const r=F(new Me(.025,.09,.11,18,1,!0),new Pt({color:2763306,roughness:.5,metalness:.4,side:Wt}),0,-.06,.2);return e.add(r),e.add(F(new zr(.025,10,8),new Kt({color:16777215}),0,-.1,.2,{cast:!1})),e}function G1(){const e=new Oe,t=new Oe,r=F1();r.position.set(or.x,xr.y,.09);const i=k1();i.position.set(.47,xr.y,.3),i.rotation.y=-.35;const a=F(new Q(.1,.008,.14),ee(.85,{rough:.95}),.5,xr.y+.004,.08);a.rotation.y=.15;const n=F(new Me(.004,.004,.15,6),ee(.4),.42,xr.y+.006,.12).rotateZ(Math.PI/2),s=z1();s.position.set(.5,1.78,0);const o=B1();t.add(O1(),r,i,a,n,s),e.add(t,o),Ht(t,[r.userData.roll]);const c=new Lr(16777215,6,3.2,.95,.6,1.2);c.position.set(.5,1.66,.2),c.target.position.set(.05,xr.y,.2),e.add(c,c.target);const l=o.userData.sheet,u=lr.y1-lr.y0,d={left:0};e.userData.feed=()=>d.left=hd,e.userData.stop=()=>(d.left=0,h(0));const h=v=>{d.left=Math.max(0,d.left-v);const y=1-d.left/hd;return l.scale.y=Math.max(.001,u*(d.left>0?1-Math.pow(1-y,2):1)),d.left>0&&(r.userData.roll.rotation.x-=v*9),d.left>0};return e.userData.step=h,e}function H1(e,t=lr.y1){const{x:r,w:i,y0:a,z:n}=lr,s=(c,l,u)=>e.localToWorld(new D(c,l,u)),o=Math.max(a+.05,Math.min(lr.y1,t));return{strip:[s(r-i/2,o,n),s(r+i/2,o,n),s(r+i/2,a,n),s(r-i/2,a,n)],keys:[s(or.x-or.w/2,xr.y+or.h,.33),s(or.x+or.w/2,xr.y+or.h,.33),s(or.x+or.w/2,xr.y+.07,.49),s(or.x-or.w/2,xr.y+.07,.49)],phone:s(.47,xr.y+.15,.3)}}function V1(e){const t=e.localToWorld(new D(.08,1.2,.2)),r=e.localToWorld(new D(lr.x+.06,1.36,.2)),i=new D(0,-.12,-1).applyQuaternion(e.quaternion).normalize();return a=>a<1?qt(r,i,.9,1.6,40,a):qt(t,i,2,1.3,40,a)}const Ns=.048,wi=[{x:0,y:2.56,w:.6,h:.78},{x:-.78,y:2.5,w:.42,h:.56},{x:.78,y:2.5,w:.42,h:.56},...[1.95,1.55,1.15].map(e=>({x:-.78,y:e,w:.29,h:.36})),...[1.95,1.55,1.15].map(e=>({x:.78,y:e,w:.29,h:.36})),{x:0,y:1.42,w:.86,h:1.36}],Is=wi.length-1,Ji=.7;function dd({print:e=!0}={}){const t=ci(22);return Gt(256,320,(r,i,a)=>{r.fillStyle="rgb(206,202,190)",r.fillRect(0,0,i,a);const n=r.createRadialGradient(i/2,a/2,i*.3,i/2,a/2,i*.85);n.addColorStop(0,"rgba(0,0,0,0)"),n.addColorStop(1,"rgba(40,36,28,0.45)"),r.fillStyle=n,r.fillRect(0,0,i,a);for(let s=0;s<6;s++)r.fillStyle=`rgba(70,60,40,${.05+t()*.07})`,r.beginPath(),r.arc(t()*i,t()*a,8+t()*26,0,Math.PI*2),r.fill();e&&(r.fillStyle="rgb(36,34,30)",r.fillRect(i*.12,a*.06,i*.76,a*.1),r.fillRect(i*.11,a*.18,i*.78,a*.006),r.fillStyle="rgb(52,50,46)",r.fillRect(i*.14,a*.23,i*.72,a*.44),r.fillStyle="rgba(36,34,30,0.85)",r.fillRect(i*.24,a*.73,i*.52,a*.045),r.fillRect(i*.18,a*.81,i*.64,a*.02)),r.strokeStyle="rgba(0,0,0,0.12)",r.lineWidth=1,r.beginPath(),r.moveTo(0,a*.48),r.lineTo(i,a*.52),r.moveTo(i*.5,0),r.lineTo(i*.47,a),r.stroke()})}function W1(){const e=new Oe,t=ee(.32,{metal:.6,rough:.35});e.add(F(new Q(.16,.06,.03),t,0,3,.015,{take:!1}));const r=F(new Me(.008,.008,.34,6),t,0,2.98,.17,{take:!1});r.rotation.x=Math.PI/2,e.add(r);const i=F(new Me(.045,.06,.62,12,1,!0,Math.PI,Math.PI),t,0,2.97,.34,{take:!1});return i.rotation.z=Math.PI/2,e.add(i),e.add(F(new Q(.56,.012,.03),ee(1,{emissive:1}),0,2.935,.34,{cast:!1,take:!1})),e}function q1(){const e=new Oe,t=new Pt({map:dd(),roughness:.95,side:Wt}),r=new Ka(new ct(1,1),t,Is);r.receiveShadow=!0,r.castShadow=!1;const i=wi.flatMap((_,m)=>[[_.x-_.w/2+.03,_.y+_.h/2-.03],[_.x+_.w/2-.03,_.y+_.h/2-.03],...m===Is?[[_.x-_.w/2+.03,_.y-_.h/2+.03],[_.x+_.w/2-.03,_.y-_.h/2+.03]]:[]]),a=new Ka(new zr(.011,8,6),new Pt({color:10230292,roughness:.4}),i.length),n=new lt;i.forEach(([_,m],p)=>a.setMatrixAt(p,n.makeTranslation(_,m,Ns+.012)));const s=wi[Is],o=F(new ct(s.w,s.h),new Pt({map:dd({print:!1}),roughness:.95}),s.x,s.y,Ns,{cast:!1});e.add(r,a,o,W1()),Ht(e,[r,a]);const c={t:Ji,seeds:wi.map((_,m)=>.6+m*37%10/25)},l=new er,u=new D(1,0,0),d=new D,h=new D,v=new lt,y=()=>{const _=c.t/Ji;wi.slice(0,Is).forEach((m,p)=>{const M=_>=1?0:.55*c.seeds[p]*Math.sin(Math.PI*Math.min(1,_*1.15))*(1-_*.4);l.setFromAxisAngle(u,-M),h.set(m.x,m.y+m.h/2,Ns),v.makeTranslation(0,-m.h/2,0),n.compose(h,l,d.set(1,1,1)).multiply(v).multiply(new lt().makeScale(m.w,m.h,1)),r.setMatrixAt(p,n)}),r.instanceMatrix.needsUpdate=!0};return y(),e.userData={papers:r,lamp:{from:new D(0,2.93,.4),to:new D(0,1.5,0)},flap(){c.t=0},step(_){return c.t>=Ji?!1:(c.t=Math.min(Ji,c.t+_),y(),c.t<Ji)},stop(){c.t=Ji,y()},get flapping(){return c.t<Ji}},e}function X1(e,t){const r=wi[t];return[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,a])=>e.localToWorld(new D(r.x+i*r.w/2,r.y+a*r.h/2,Ns+.001)))}function j1(e){const t=new D(0,-.04,-1).applyQuaternion(e.quaternion).normalize(),r=e.localToWorld(new D(0,1.8,.05)),i=e.localToWorld(new D(0,1.86,.05));return a=>a<1?qt(i,t,1,2.62,40,a):qt(r,t,2.3,2.62,40,a)}const ql={wide:{slots:4,w:.82,step:.066,lip:.05,x:0,z:.31},tall:{slots:3,w:.9,step:.141,lip:.07,x:-.06,z:-.3},phone:{slots:3,w:.74,step:.1,lip:.055,x:.14,z:-.3}},Us=.024,$1=.018;function Y1(e,t,r){const i=new Oe,a=ee(.4+.05*(r%2),{rough:.85,emissive:.03});return i.add(F(new Q(e,t,.006),a,0,t/2,0,{cast:!1})),i.add(F(new Q(e*.2,.014,.006),a,e*(-.34+.22*r),t+.005,0,{cast:!1})),i.add(F(new Q(e-.05,t,.004),ee(.8,{emissive:.05}),.008,t/2+.004,-.007,{cast:!1})),Ht(i)}function K1({slots:e,w:t,step:r,lip:i}){const a=new Oe,n=ee(.22,{metal:.7,rough:.4}),s=e*Us+.02;a.add(F(new Q(t+.03,.008,s+.02),n,0,.004,-s/2+.02,{cast:!1})),a.add(F(new Q(t+.03,i,.006),n,0,i/2,.022,{cast:!1}));for(const c of[-1,1])a.add(F(new Q(.006,i+r*.6,s),n,c*(t/2+.012),(i+r*.6)/2,-s/2+.02,{cast:!1}));const o=Array.from({length:e},(c,l)=>{const u=Y1(t,i+(l+1)*r,l);return u.position.z=-l*Us,u.userData={lift:0},u});return a.add(...o),Ht(a,o),a.userData={folders:o},a}function Z1(){const e=new Oe,t=Object.fromEntries(Object.entries(ql).map(([o,c])=>[o,K1(c)]));for(const[o,c]of Object.entries(ql))t[o].position.set(-c.x,0,-c.z),e.add(t[o]);const r={size:"wide",n:0,pointed:-1,hidden:-1},i=()=>ql[r.size],a=o=>Math.min(r.n,i().slots)-1-o;function n(){e.visible=r.n>0;for(const[o,c]of Object.entries(t))c.visible=o===r.size,c.userData.folders.forEach((l,u)=>l.visible=u<r.n&&u!==(r.hidden<0?-1:a(r.hidden)))}function s(o,c,l,u=0){const d=t[r.size],h=i().w/2;return d.updateWorldMatrix(!0,!1),[[-h,l],[h,l],[h,c],[-h,c]].map(([v,y])=>d.localToWorld(new D(v,y+u,o)))}return n(),{root:e,set(o){r.n=Math.min(o,i().slots),n()},size(o){return o===r.size?!1:(r.size=o,n(),!0)},point(o){r.pointed=o},hide(o){r.hidden=o,n()},step(o){let c=!1;return t[r.size].userData.folders.forEach((l,u)=>{const d=l.userData,h=r.pointed>=0&&u===a(r.pointed)?1:0;d.lift!==h&&(d.lift=h>d.lift?Math.min(h,d.lift+o/.14):Math.max(h,d.lift-o/.2),c=!0),l.position.y=$1*d.lift*(2-d.lift)}),c},get slots(){return i().slots},get count(){return r.n},corners(o){const{step:c,lip:l}=i(),u=a(o),d=t[r.size].userData.folders[u];return s(-u*Us+.003,l+u*c,l+(u+1)*c,d?.position.y||0)},lip:()=>s(.026,0,i().lip),middle(o){const c=s(-a(o)*Us,i().lip,i().lip+(a(o)+1)*i().step);return c[0].add(c[1]).add(c[2]).add(c[3]).multiplyScalar(.25)}}}const Pr={w:1,d:.56,y:.7},Qi={x:-.14,z:.26,w:.42,d:.34,h:.1},Ra={y:Pr.y+.17,z:Qi.z-.08,r:.032,w:.46},bi={w:.3,h:.4},Yr={x:.33,z:.24,w:.26,h:.34,y:Pr.y+.035},fd=.07,pd=.8;function J1(){const e=new Oe,t=ee(.24,{rough:.55}),r=ee(.32,{metal:.6,rough:.35}),{w:i,d:a,y:n}=Pr;e.add(F(new Q(i,.035,a),t,0,n-.018,a/2)),e.add(F(new Q(i-.04,.06,.02),ee(.16,{rough:.6}),0,n-.065,a-.02));for(const o of[-1,1])for(const c of[0,1]){const l=F(new Me(.014,.012,n-.03,8),r,o*(i/2-.08),(n-.03)/2,.06+c*(a-.12));l.rotation.z=o*.05,e.add(l)}e.add(F(new Me(.01,.01,i-.16,6),r,0,.18,a-.06).rotateZ(Math.PI/2));const s=F(new Me(.13,.1,.3,14,1,!0),new Pt({color:1842204,roughness:.7,metalness:.3,side:Wt}),.24,.15,a/2+.05);e.add(s);for(const[o,c,l]of[[.2,.3,.045],[.28,.33,.04],[.24,.25,.038]])e.add(F(new zr(l,5,4),ee(.78,{rough:.95}),o,.27,c));return e}function Q1(){const e=new Oe,t=ee(.08,{rough:.3,metal:.2,emissive:.015}),r=ee(.72,{metal:.85,rough:.22}),{w:i,d:a,h:n}=Qi,s=new Gi;s.moveTo(0,0),s.lineTo(a,0),s.lineTo(a,.03),s.lineTo(a*.45,n),s.lineTo(0,n+.02),s.closePath();const o=F(new nn(s,{depth:i,bevelEnabled:!0,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),t,0,0,0);o.geometry.rotateY(-Math.PI/2),o.geometry.translate(i/2,0,-a/2),e.add(o),e.add(F(new Me(.15,.15,.012,24,1,!1,-Math.PI/2,Math.PI),ee(.03,{rough:.5}),0,n+.016,-a/2+.04,{cast:!1}));const c=ee(.55,{metal:.8,rough:.3});for(let v=0;v<25;v++){const y=-Math.PI/2+v/24*Math.PI,_=F(new Q(.004,.003,.11),c,Math.sin(y)*.085,n+.026,-a/2+.04+Math.cos(y)*.085,{cast:!1});_.rotation.y=y,e.add(_)}const l=ee(.06,{rough:.35}),u=r;for(let v=0;v<4;v++){const y=a/2-.035-v*.03,_=.045+v*.016;for(let m=0;m<11-(v===3?1:0);m++){const p=-.17+v%2*.012+m*.032;e.add(F(new Me(.011,.011,.007,12),l,p,_,y)),e.add(F(new ms(.011,.0018,4,12),u,p,_+.004,y,{cast:!1}).rotateX(Math.PI/2)),e.add(F(new Me(.0018,.0018,_-.02,4),c,p,(_+.02)/2,y-.004,{cast:!1}))}}e.add(F(new Q(.22,.008,.014),r,0,.03,a/2-.004)),e.add(F(new Q(.1,.012,.003),r,0,.016,a/2+.004,{cast:!1}));const d=new Oe;d.position.set(0,n+.026,-a/2+.125);const h=F(new Q(.005,.004,.1),r,0,0,-.05,{cast:!1});return d.add(h),e.add(d),e.userData.striker=d,e}function eS(){const e=new Oe,t=ee(.05,{rough:.4,metal:.15}),r=ee(.72,{metal:.85,rough:.22}),{r:i,w:a}=Ra;e.add(F(new Me(i,i,a,18),t,0,0,0).rotateZ(Math.PI/2));for(const l of[-1,1])e.add(F(new Me(.022,.022,.03,14),t,l*(a/2+.02),0,0).rotateZ(Math.PI/2)),e.add(F(new Q(.012,.05,.1),r,l*(a/2-.01),-.02,-.02));const n=F(new Q(a-.04,.004,.14),r,0,.03,-.08,{cast:!1});n.rotation.x=-.9,e.add(n),e.add(F(new Me(.003,.003,a-.06,6),r,0,i+.012,i*.6,{cast:!1}).rotateZ(Math.PI/2));for(const l of[-1,1])e.add(F(new Me(.007,.007,.014,10),t,l*.07,i+.012,i*.6,{cast:!1}).rotateZ(Math.PI/2));const s=new Oe;s.position.set(-a/2-.02,.025,.01),s.add(F(new Me(.004,.004,.1,6),r,-.03,.01,.03,{cast:!1}).rotateZ(1.1).rotateX(-.6)),s.add(F(new zr(.008,8,6),r,-.075,.03,.06,{cast:!1})),e.add(s),Ht(e);const o=new Oe;o.position.set(0,i*.8,i*.4),o.rotation.x=-.24;const c=F(new ct(bi.w,bi.h),ee(.9,{rough:.95,emissive:.05}),0,bi.h/2,0,{cast:!1});return o.add(c),e.add(o),e.userData.sheet=o,e}function tS(){const e=new Oe,t=ee(.16,{rough:.55}),{w:r,h:i}=Yr,a=new Oe;a.rotation.x=-.42,a.add(F(new Q(r+.03,i+.03,.012),t,0,i/2,-.008));for(let s=0;s<4;s++)a.add(F(new ct(r-.01*s,i-.02),ee(.8-s*.05,{rough:.95}),.004*s-.006,i/2-.01-.004*s,.001+4e-4*(4-s),{cast:!1}));a.add(F(new Q(.09,.022,.016),ee(.7,{metal:.85,rough:.25}),0,i+.004,.006)),a.add(F(new Q(r+.03,.02,.03),t,0,-.005,.01)),e.add(a);const n=F(new Q(.03,.012,i*.75),t,0,.12,-.16);return n.rotation.x=.55,e.add(n),e}function rS(){const e=new Oe,t=ee(.07,{metal:.4,rough:.4});e.add(F(new Me(.05,.06,.02,16),t,0,.01,0)),e.add(F(new Me(.006,.006,.32,6),t,0,.17,0)),e.add(F(new Me(.006,.006,.18,6),t,.05,.37,.04).rotateZ(-.9).rotateX(.3));const r=F(new Me(.012,.055,.09,16,1,!0),new Pt({color:2236962,roughness:.5,metalness:.4,side:Wt}),.13,.42,.08);return r.rotation.z=2.2,e.add(r),e.add(F(new zr(.018,10,8),new Kt({color:16777215}),.15,.4,.09,{cast:!1})),e}function iS(){const e=new Oe,t=new Oe,r=Q1();r.position.set(Qi.x,Pr.y,Qi.z);const i=eS(),a=new D(Qi.x,Ra.y,Ra.z);i.position.copy(a);const n=tS();n.position.set(Yr.x,Yr.y,Yr.z);const s=rS();s.position.set(-.46,Pr.y,.16),s.rotation.y=.95;const o=F(new Me(.03,.026,.09,12),ee(.2,{metal:.3,rough:.5}),.43,Pr.y+.045,.1),c=F(new Me(.03,.03,.012,14),ee(.5,{metal:.6,rough:.35}),.42,Pr.y+.006,.44);t.add(J1(),r,n,s,o,c);for(let y=0;y<4;y++)t.add(F(new Me(.003,.003,.13,5),ee(.4+y*.1),.43+(y-1.5)*.008,Pr.y+.12,.1+y%2*.006,{cast:!1}).rotateZ((y-1.5)*.12));e.add(t,i),Ht(t,[r.userData.striker]);const l=new Lr(16777215,5,2.2,.9,.6,1.2);l.position.set(-.28,Pr.y+.42,.2),l.target.position.set(Qi.x,Pr.y+.3,Ra.z),e.add(l,l.target);const u=i.userData.sheet,d=r.userData.striker,h={left:0},v=y=>{h.left=Math.max(0,h.left-y);const _=1-h.left/pd,m=h.left>0,p=m?Math.min(1,_/.3):1;u.scale.y=Math.max(.02,1-Math.pow(1-p,2));const M=m?Math.max(0,(_-.3)/.7):0,S=14,w=Math.floor(M*S)/S,T=Math.min(1,_/.12);i.position.x=a.x+fd*(m?_<.3?-.5+T:.5-w:-.5);const x=m&&_>=.3?Math.sin(M*S%1*Math.PI):0;return d.rotation.x=x*1.25,m};return e.userData.feed=()=>h.left=pd,e.userData.stop=()=>(h.left=0,v(0)),e.userData.step=v,e.userData.feeding=()=>h.left>0,e.userData.carriage=i,v(0),e}function aS(e,t=1){const r=e.userData.carriage,i=r.userData.sheet,a=bi.h*Math.max(.05,Math.min(1,t)),n=(c,l)=>i.localToWorld(new D(c,l,.001)),s=(c,l)=>{const u=new D(c,l,.003).applyAxisAngle(new D(1,0,0),-.42);return e.localToWorld(u.add(new D(Yr.x,Yr.y,Yr.z)))},o=Yr.w/2-.005;return{sheet:[n(-.3/2,a),n(bi.w/2,a),n(bi.w/2,0),n(-.3/2,0)],pile:[s(-o,Yr.h-.03),s(o,Yr.h-.03),s(o,.005),s(-o,.005)]}}function nS(e){const t=e.localToWorld(new D(.06,Pr.y+.32,.18)),r=e.localToWorld(new D(Qi.x-fd/2,Ra.y+.2,Ra.z)),i=new D(0,-.32,-1).applyQuaternion(e.quaternion).normalize(),a=new D(0,-.22,-1).applyQuaternion(e.quaternion).normalize();return n=>n<1?qt(r,a,bi.w+.05,bi.h+.08,40,n):qt(t,i,1.25,.8,40,n)}function sS(e,{camera:t,walker:r,render:i,targets:a,pick:n,hover:s,busy:o,finish:c}){const l=new om;function u(y,_){const m=e.getBoundingClientRect();l.setFromCamera(new re((y-m.left)/m.width*2-1,-(_-m.top)/m.height*2+1),t);const p=l.intersectObjects(Object.values(a),!0)[0];if(!p)return null;if(r.state.place==="board"&&!r.state.move){for(let M=p.object;M;M=M.parent)if(M.userData.lead)return"lead:"+M.userData.lead}for(let M=p.object;M;M=M.parent)for(const[S,w]of Object.entries(a))if(M===w)return S;return null}let d=!1;e.addEventListener("pointerdown",y=>{(r.state.move||o?.())&&(c?c():r.finish(),i(),y.preventDefault(),d=!0)}),e.addEventListener("click",y=>{if(d){d=!1;return}const _=u(y.clientX,y.clientY);_&&n(_)});let h=null;const v=y=>{(y||h)&&s(y),h=y};e.addEventListener("pointermove",y=>{if(y.pointerType!=="mouse"||r.state.move)return;const _=u(y.clientX,y.clientY),m=_?.startsWith("lead:")?_.slice(5):null;e.style.cursor=m||_&&_!==r.state.place&&_!=="board"?"pointer":"",v(m)}),e.addEventListener("pointerleave",()=>v(null))}const Xl=150,Os=18,oS=2,lS=1e3/30,cS=2e4,jl=5.2;function md(e,t){const r=document.createElement("canvas");r.width=r.height=e;const i=r.getContext("2d"),a=i.createRadialGradient(e/2,e/2,0,e/2,e/2,e/2);a.addColorStop(0,"rgba(255,255,255,1)"),a.addColorStop(t,"rgba(255,255,255,0.35)"),a.addColorStop(1,"rgba(255,255,255,0)"),i.fillStyle=a,i.fillRect(0,0,e,e);const n=new li(r);return n.colorSpace=Nt,n}function gd(e){let t=e;return()=>(t=t*16807%2147483647)/2147483647}function vd(e,t,r,i){const a=new Kt({map:r,transparent:!0,depthWrite:!1,blending:oS,fog:!1}),n=new Ka(new ct(t,t),a,e);n.frustumCulled=!1,n.renderOrder=5;for(let s=0;s<e;s++)n.setColorAt(s,new Ze(0,0,0));return i.add(n),n}function uS(e){const t=document.createElement("canvas");t.width=t.height=160;const r=t.getContext("2d"),i=r.createImageData(160,160),a=gd(7);for(let s=0;s<i.data.length;s+=4){const o=128+(a()-.5)*255;i.data[s]=i.data[s+1]=i.data[s+2]=o,i.data[s+3]=255}r.putImageData(i,0,0);const n=document.createElement("div");return n.className="air-grain",n.setAttribute("aria-hidden","true"),n.style.backgroundImage=`url(${t.toDataURL()})`,e.appendChild(n),n}function hS({scene:e,camera:t,desk:r,street:i,host:a,reduced:n,place:s}){const o=gd(1931),c=uS(a),l=r.userData.bulb.clone(),u=r.userData.pool.clone(),d=vd(Xl,.007,md(32,.4),e),h=[];for(let I=0;I<Xl;I++){const O=I%2===0;let G;if(O){const B=.15+o()*.85,X=.04+B*.32*Math.sqrt(o()),V=o()*Math.PI*2;G=l.clone().lerp(u,B).add(new D(Math.cos(V)*X,0,Math.sin(V)*X))}else G=new D(-Ut/2+.6+o()*4.6,.9+o()*1.8,gt+.4+o()*2.6);h.push({base:G,lamp:O,phase:o()*100,speed:.4+o()*.8,glow:O?.55+o()*.45:.18+o()*.3})}const v=r.localToWorld(new D(-.535,.795,-.18)),y=vd(Os,1,md(64,.25),e),_=Array.from({length:Os},(I,O)=>({age:O/Os*jl,spin:o()*6,drift:o()-.5})),m={pos:i.position.clone(),power:i.intensity};let p=null,M=6+o()*6;const S=new lt,w=new er,T=new D,x=new D,f=new Ze,g={clock:0,lastInput:performance.now(),at:0,active:!1,slow:!1,force:!1,cost:0,draw:0,samples:0,passes:0};function b(I){w.copy(t.quaternion);for(let O=0;O<Xl;O++){const G=h[O],B=I*G.speed+G.phase;x.set(Math.sin(B*.31)*.05,Math.sin(B*.17)*.04+(G.lamp?B*.004%.08:0),Math.cos(B*.23)*.05),x.add(G.base);const X=.65+.35*Math.sin(B*1.7);S.compose(x,w,T.setScalar(1)),d.setMatrixAt(O,S),d.setColorAt(O,f.setScalar(G.glow*X))}d.instanceMatrix.needsUpdate=!0,d.instanceColor.needsUpdate=!0;for(let O=0;O<Os;O++){const G=_[O],X=(G.age+I)%jl/jl;x.set(Math.sin(X*5+G.spin)*.03*X+G.drift*.05*X*X,X*.42,Math.cos(X*4+G.spin)*.02*X).add(v);const V=.018+X*.11;S.compose(x,w,T.setScalar(V)),y.setMatrixAt(O,S);const j=Math.min(1,X*6)*(1-X)*(1-X)*.16;y.setColorAt(O,f.setScalar(j))}y.instanceMatrix.needsUpdate=!0,y.instanceColor.needsUpdate=!0}function L(I){if(!p){if(M-=I,M>0)return;p={t:0,dir:o()<.5?-1:1,time:2.4+o()*1.2},g.passes++}p.t+=I;const O=Math.min(1,p.t/p.time);i.position.copy(m.pos).add(x.set(0,0,p.dir*(O-.5)*3.2)),i.intensity=m.power*(1+.35*Math.sin(Math.PI*O)),O>=1&&(p=null,M=9+o()*12,C())}function C(){i.position.copy(m.pos),i.intensity=m.power}function A(I){return!n()&&!document.hidden&&(g.force||!g.slow&&s()==="board"&&I-g.lastInput<cS)}return b(0),c.classList.toggle("still",n()),{state:g,step(I){const O=A(I),G=I-g.at,B=g.active&&O?Math.min(.1,G/1e3):0;if(g.active&&O&&!g.force&&(g.cost=g.samples?g.cost*.8+G*.2:G,g.samples++,g.samples>8&&g.cost>100&&(g.slow=!0)),g.at=I,O){const X=performance.now();g.clock+=B,b(g.clock),L(B),g.stepMs=performance.now()-X}else g.active&&(p=null,C());return g.active=O,c.classList.toggle("moving",O),O},measure(I){g.draw=I},wake(){return g.lastInput=performance.now(),A(g.lastInput)},get frame(){return lS}}}const Fs=new D(.12,.776,.03);function dS(e){if(cn(e)==="tall"){const o=new D(.12,1.95,4.8),c=Math.max(4,1.86/e);return{pos:o,look:new D(0,1.2,gt),fov:Ga.radToDeg(2*Math.atan(c/2/(o.z-gt)))}}const t=new D(.3,1.62,4.8),r=t.z-gt,a=Math.max(2.8,Math.min(5.2,3.3*e))/2/e,n=Math.min(68,Ga.radToDeg(2*Math.atan(a/r))),s=new D(0,1.48-Math.max(0,1-e)*.45,gt);return{pos:t,look:s,fov:n}}function fS(e,t,r,i,a,n,s,o,c,l){const u=e.localToWorld(new D(0,1.17,.34)),d=new D(.18,-.22,-1).applyQuaternion(e.quaternion).normalize(),h=e.userData.drawers[0],v=e.localToWorld(new D(0,h.position.y+.02,h.userData.rest+qi.out-.24)),y=new D(.05,-1.7,-1).applyQuaternion(e.quaternion).normalize(),_=new D(.03,-3.2,-1).applyQuaternion(e.quaternion).normalize(),m=t.localToWorld(Fs.clone()),p=t.localToWorld(Fs.clone().add(new D(Mi.w/2,0,0))),M=new D(0,-5,-1).applyQuaternion(t.quaternion).normalize();return{views:{board:dS,cabinet:S=>qt(u,d,.6,.62,38,S),drawer:S=>S<1?qt(v,_,.5,.6,38,S):qt(v,y,.58,.6,38,S),desk:S=>S<.9?qt(p,M,Mi.w+.01,Mi.d+.02,38,S):qt(m,M,Mi.w*2+.14,Mi.d+.1,38,S),lineup:Jx(r),projector:u1(i),table:E1(a,qt),shelf:D1(n,s),wire:V1(o),wanted:j1(c),typewriter:nS(l)},stands:{cabinet:e.localToWorld(new D(-.35,1.62,1.7)),desk:t.localToWorld(new D(-1.15,1.62,.75)),lineup:r.localToWorld(new D(.3,1.6,3.6)),projector:i.localToWorld(new D(.4,1.6,3.4)),table:a.localToWorld(new D(.2,1.6,1.5)),shelf:n.localToWorld(new D(0,1.6,3.4)),wire:o.localToWorld(new D(.1,1.6,2.2)),wanted:c.localToWorld(new D(.3,1.6,4.3)),typewriter:l.localToWorld(new D(0,1.6,1.6))}}}function pS(e,{onPick:t}={}){const r=new nx({antialias:!0,powerPreference:"high-performance"});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)),r.shadowMap.enabled=!0,r.shadowMap.type=Lc,r.toneMapping=ro,r.toneMappingExposure=1.05,r.outputColorSpace=Nt,e.appendChild(r.domElement);const i=new n0;i.background=new Ze(328965),i.fog=new a0(328965,7,16);const a=ux();Ht(a,a.userData.keep),i.add(a);const n=Cx(cn((e.clientWidth||1)/(e.clientHeight||1))),s=Px(n);n.position.z=gt+.02;const o=Ht(Ox());o.position.set(.2,0,1.05),o.rotation.y=Math.PI+.06;const c=Z1();c.root.position.y=.772,c.root.rotation.y=Math.PI,o.add(c.root);const l=Hx();Ht(l,[l.userData.drawers[0]]),Ht(l.userData.drawers[0]),l.position.set(2.45,0,gt+.36),l.rotation.y=-.08;const u=Zx();u.position.set(Ut/2,0,3.55),u.rotation.y=-Math.PI/2;const d=c1();d.position.set(-Ut/2,0,2.2),d.rotation.y=Math.PI/2;const h=b1();Ht(h,h.userData.keep),h.position.set(-1.75,0,4.45);const v=T1(h),y=C1();Ht(y,y.userData.keep),y.position.set(Ut/2-.02,0,-.72),y.rotation.y=-Math.PI/2;const _=P1(y,{types:Kr,tiers:wn.map(Y=>({...Y,label:Y.label+" souls"}))});let m=null;const p=G1();p.position.set(-Ut/2+.01,0,-.3),p.rotation.y=Math.PI/2;const M=q1();M.position.set(-2.62,0,gt+.01);const S=iS();S.position.set(1.95,0,Zt-.02),S.rotation.y=Math.PI,i.add(n,o,l,u,d,h,y,p,M,S),i.updateMatrixWorld(!0),o.userData.bulb=o.localToWorld(o.userData.bulbLocal.clone()),o.userData.pool=o.localToWorld(o.userData.poolLocal.clone());const w=dx(i,o,l),T=w.fill.intensity,x=new Lr(16777215,8,3.4,.75,.55,1);x.position.copy(h.localToWorld(sr.clone())),x.target.position.copy(h.localToWorld(new D(0,kt.y,0))),i.add(x,x.target);const f=new Lr(16777215,12,5.5,.66,.7,1.1);f.position.copy(y.localToWorld(new D(0,3,1.7))),f.target.position.copy(y.localToWorld(new D(0,1,.2))),i.add(f,f.target);const g=new Lr(16777215,4,3.6,1,.75,1);g.position.copy(M.localToWorld(M.userData.lamp.from.clone())),g.target.position.copy(M.localToWorld(M.userData.lamp.to.clone())),i.add(g,g.target);const b=new nr(40,1,.05,40),{views:L,stands:C}=fS(l,o,u,d,h,y,()=>m,p,M,S),A=jx(b,L,C,{drawer:"cabinet"}),P=Wx(l),I=a1(u,{camera:b,render:()=>ze()}),O=Fx();i.add(O);const G=I1();G.rotation.y=-Math.PI/2,G.position.set(-.24/2,.006,0),O.add(G);let B=-1,X=-1;const V=()=>{const Y=Ol(l).inside;return Y[0].clone().add(Y[1]).add(Y[2]).add(Y[3]).multiplyScalar(.25)},j=kx(O,{camera:b,rest:()=>({pos:o.localToWorld(Fs.clone()),quat:o.quaternion.clone()})}),ce=(Y,ie)=>Y==="line"?[I.handing,{lift:0}]:Y==="shelf"?[()=>Rs(ie||y.localToWorld(new D(0,1.4,.4)),y.quaternion),{lift:.05}]:Y==="cases"?[()=>Rs(c.middle(Math.max(0,X)),c.root.getWorldQuaternion(new er)),{lift:.16}]:Y==="projector"?[()=>Rs(nd(d).reel.clone().add(new D(0,-.25,0)),d.quaternion),{lift:.1}]:[()=>Rs(ie||V().add(new D(0,-.12,0)),l.quaternion),{lift:.32}],pe=()=>(e.clientWidth||1)/(e.clientHeight||1);A.snap("board",pe());const Z=o.localToWorld(Fs.clone()),te={frames:0,airFrames:0,calls:0,triangles:0,place:"board",moving:!1,progress:1,lead:null},Ce=matchMedia("(prefers-reduced-motion: reduce)"),Ie=hS({scene:i,camera:b,desk:o,street:w.street,host:e,reduced:()=>Ce.matches,place:()=>A.state.place});let ke=!1,fe=!1,$e=0,it=0;const Fe=Y=>{ke=!1;const ie=fe;fe=!1;const Ae=e.clientWidth||1,k=e.clientHeight||1,pt=r.getSize(new re);(pt.x!==Ae||pt.y!==k)&&(r.setSize(Ae,k,!1),c.size(cn(Ae/k)==="tall"?"phone":Ae/k<.9?"tall":"wide"),n.userData.shape(cn(Ae/k)),A.state.move||A.snap(A.state.place,Ae/k),b.aspect=Ae/k,b.updateProjectionMatrix());const Ve=A.state.move&&Ue.holdAt!==null&&A.state.move.time/A.state.move.duration>=Ue.holdAt,et=Math.min(.1,it?(Y-it)/1e3:0),de=Ve||A.step(et),nt=s.step(et),We=P.step(et),je=j.step(Ve?0:et,A.state.move?A.state.move.time/A.state.move.duration:null);if(!je&&de&&j.follow(),G.visible){G.position.y=.006+.09*Math.sin(Math.PI*Math.min(1,j.openness));for(const U of O.children)U!==G&&(U.visible=j.travel>.22)}if(B>=0&&!j.out){_.hide(-1),B=-1;for(const U of O.children)U.visible=U!==G}X>=0&&!j.out&&(X=-1,c.hide(-1));const At=c.step(et),N=I.step(et),E=d.userData.step(et),W=v.step(et),ae=_.step(et),J=p.userData.step(et),ye=M.userData.step(et),_e=S.userData.step(et);Ue.onTick?.({typing:_e,running:E,feeding:J}),I.offering?j.hold(I.handing):j.drop(),w.fill.intensity=T*(1-.9*I.state.light),it=de||nt||We||je||N||E||W||ae||J||ye||_e||At?Y:0;const H=Math.max(0,Math.min(1,1-(b.position.distanceTo(Z)-.5)/1.1));r.toneMappingExposure=1.05-H*.78;const se=Ie.step(Y),Te=!!it,He=performance.now();r.render(i,b),ie||Te?te.frames++:(te.airFrames++,Ie.measure(performance.now()-He)),te.air=se,te.calls=r.info.render.calls,te.triangles=r.info.render.triangles,te.place=A.state.place,te.moving=de,te.progress=A.state.move?A.state.move.time/A.state.move.duration:1,Ue.onDraw?.();for(const U of Ue.afterDraw)U();de&&!Ve||nt||We||je&&!Ve||N||E||W||ae||J||ye||_e||At?ze():se&&!$e&&($e=setTimeout(ue,Math.max(0,Ie.frame-(performance.now()-Y))))},ze=()=>{fe=!0,ke||(ke=!0,requestAnimationFrame(Fe))},ue=()=>{$e=0,ke||(ke=!0,requestAnimationFrame(Fe))},me=()=>{Ie.wake()&&!$e&&!ke&&ue()};for(const Y of["pointermove","pointerdown","keydown","wheel","touchstart"])window.addEventListener(Y,me,{passive:!0});document.addEventListener("visibilitychange",me);const he=new ResizeObserver(ze);he.observe(e),ze(),sS(r.domElement,{camera:b,walker:A,render:ze,targets:{cabinet:l,desk:o,board:n,lineup:u,projector:d,table:h,shelf:y,wire:p,wanted:M,typewriter:S},pick:Y=>t?.(Y),hover:Y=>Ue.hover(Y),busy:()=>j.moving||I.moving,finish:()=>Ue.finish()});function Ee(Y,ie){for(const Ae of O.children)Ae.visible=Ae!==G;G.visible=Y==="shelf",G.visible&&(U1(G,ie||{name:""}),ie?.i!=null&&ie.i!==B&&(_.hide(ie.i),B=ie.i))}function Pe(Y,ie){X=Y==="cases"?ie??X:-1,c.hide(X)}const xe=Y=>{const ie=r.domElement.getBoundingClientRect(),Ae=Y.clone().project(b);return{x:(Ae.x+1)/2*ie.width,y:(1-Ae.y)/2*ie.height,behind:Ae.z>1}},Ue={render:ze,info:te,scene:i,camera:b,holdAt:null,afterDraw:[],drawer:{open(Y){P.open(Y),ze()},rattle(){P.rattle(),ze()},finish(){P.finish(),ze()},get amount(){return P.amount},get moving(){return P.moving}},line:I,projectorSpots(){const Y=nd(d);return{screen:Y.screen.map(xe),rack:Y.rack.map(xe),shelves:Y.shelves.map(xe),reel:xe(Y.reel)}},shelf:{set(Y){_.set(Y),ze()},point(Y,ie){_.point(Y,ie),ze()},light(Y){_.light(Y),ze()},frame(Y,{instant:ie=!1}={}){Y!==m&&(m=Y,A.state.place==="shelf"&&(ie?A.snap("shelf",pe()):(A.walk("shelf",pe()),te.moving=!0),ze()))},get bay(){return m},from(Y){const ie=_.middle(Y);return ie?y.localToWorld(new D(ie[0],ie[1]+.12,ie[2])):null},get out(){return B},get pointed(){return _.pointed},get moving(){return _.moving},spots(){const Y=ie=>xe(y.localToWorld(new D(...ie)));return{bags:Array.from({length:_.count},(ie,Ae)=>_.corners(Ae).map(Y)),rack:[[-1.6,2.3,.42],[1.6,2.3,.42],[1.6,0,.42],[-1.6,0,.42]].map(Y),clip:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([ie,Ae])=>Y([Vt.x+ie*Vt.w/2,Vt.y+Ae*Vt.h/2,.03]))}}},cases:{set(Y,ie=-1){X>=0&&(X=ie),c.set(Y),c.hide(X),ze()},point(Y){c.point(Y),ze()},get slots(){return c.slots},spots(){return{folders:Array.from({length:c.count},(Y,ie)=>c.corners(ie).map(xe)),lip:c.lip().map(xe)}}},wire:{feed(){p.userData.feed(),ze()},spots(Y=1){const ie=H1(p,lr.y0+Y*(lr.y1-lr.y0));return{strip:ie.strip.map(xe),keys:ie.keys.map(xe),phone:xe(ie.phone)}}},typewriter:{feed(){S.userData.feed(),ze()},stop(){S.userData.stop(),ze()},get feeding(){return S.userData.feeding()},spots(Y=1){const ie=aS(S,Y);return{sheet:ie.sheet.map(xe),pile:ie.pile.map(xe)}}},wanted:{flap(){M.userData.flap(),ze()},get flapping(){return M.userData.flapping},spots(){return wi.map((Y,ie)=>X1(M,ie).map(xe))},point(Y){const ie=wi[Y];return M.localToWorld(new D(ie.x,ie.y,.12))}},projector:{run(){d.userData.run(),ze()},stop(){d.userData.stop(),ze()}},table:{pieces:{set(Y,ie){v.set(Y,ie),ze()},hold(Y){v.hold(Y)},pick(Y){v.pick(Y),ze()}},ink(Y,ie){h.userData.map.userData.redraw(Y,ie),ze()},at(Y,ie){const Ae=r.domElement.getBoundingClientRect(),k=new D((Y-Ae.left)/Ae.width*2-1,-(ie-Ae.top)/Ae.height*2+1,.5).unproject(b).sub(b.position).normalize(),pt=h.localToWorld(new D(0,kt.y+.008,0)).y;if(Math.abs(k.y)<1e-6)return null;const Ve=(pt-b.position.y)/k.y;if(Ve<=0)return null;const et=h.worldToLocal(b.position.clone().addScaledVector(k,Ve)),de=et.x/yr+.5,nt=(et.z+ui/2)/yr;return{x:de,y:nt,inside:de>=0&&de<=1&&nt>=0&&nt<=ui/yr}},spot(Y,ie,Ae=0){return xe(h.localToWorld(Hl(Y,ie,Ae)))},corners(){return[[0,0],[1,0],[1,ui/yr],[0,ui/yr]].map(([Y,ie])=>xe(h.localToWorld(Hl(Y,ie))))}},screen(Y){return Y.map(xe)},folder:{take(Y,{instant:ie=!1,home:Ae="cabinet",bag:k=null,place:pt}={}){Ee(Ae,k),Pe(Ae,pt);const[Ve,et]=ce(Ae,Y);j.take(Ve,{instant:ie,...et}),ze()},swap({instant:Y=!1,home:ie="cabinet",bag:Ae=null}={}){Ee(ie,Ae),Pe(ie);const[k,pt]=ce(ie,Ae?.from);j.swap(k,{instant:Y,...pt}),ze()},put({instant:Y=!1}={}){j.put({instant:Y}),ze()},get out(){return j.out},get open(){return j.open},get moving(){return j.moving},sheetSpots(Y="sheet"){return(Y==="cover"?j.coverCorners():j.sheetCorners()).map(xe)}},drawerPoint(Y,ie){const[Ae,k,pt,Ve]=Ol(l).inside,et=Ae.clone().lerp(k,Y),de=Ve.clone().lerp(pt,Y);return et.lerp(de,ie)},drawerSpots(){const Y=Ol(l);return{card:Y.card.map(xe),inside:Y.inside.map(xe)}},onDraw:null,onHover:null,hover(Y){Y!==s.current&&(s.set(Y),te.lead=Y,Ue.onHover?.(Y),ze())},leadSpots(){const Y=Ae=>{const{x:k,y:pt}=xe(n.localToWorld(Ae.clone()));return{x:k,y:pt}},ie=Y(new D(1,0,.05)).x-Y(new D(0,0,.05)).x;return n.userData.leads.map(Ae=>({id:Ae.userData.lead,...Y(Dx(Ae)),tilt:Ae.userData.tilt,metre:ie}))},get place(){return A.state.place},get moving(){return!!A.state.move},go(Y,{instant:ie=!1}={}){!L[Y]||Y===A.state.place&&!A.state.move||(ie?A.snap(Y,pe()):A.walk(Y,pe()),te.place=Y,te.moving=!ie,te.progress=ie?1:0,Ue.onGo?.(Y),ze())},finish(){Ue.holdAt=null,A.finish(),P.finish(),j.finish(),I.finish(),d.userData.stop(),p.userData.stop(),M.userData.stop(),S.userData.stop(),v.finish(),_.finish(),ze()},air:Ie.state,wakeAir:me,dispose(){he.disconnect(),clearTimeout($e),r.dispose(),r.domElement.remove()}};return Ue}function mS(e,t,r,i){const a=new Map;for(const s of r){const o=document.createElement("a");o.href=s.href,o.className="lead-label",o.dataset.lead=s.id,o.innerHTML=`<b>${s.label}</b><span>${s.hint}</span>`;const c=()=>t.hover(s.id),l=()=>t.info.lead===s.id&&t.hover(null);o.addEventListener("pointerenter",c),o.addEventListener("focus",c),o.addEventListener("pointerleave",()=>document.activeElement!==o&&l()),o.addEventListener("blur",l),s.place&&o.addEventListener("click",u=>{u.preventDefault(),i(s)}),e.appendChild(o),a.set(s.id,o)}t.onHover=s=>{for(const[o,c]of a)c.classList.toggle("lit",o===s)};let n=null;t.onDraw=()=>{const s=t.info.place==="board"&&!t.info.moving;if(s!==n&&(n=s,e.classList.toggle("away",!s)),!s)return;const o=t.leadSpots(),c=o[0]?.metre||300,l=cn(innerWidth/innerHeight)==="tall";e.style.setProperty("--label-size",`${(l?Math.max(13.8,Math.min(18,c*.066)):Math.max(10.5,Math.min(17,c*.05))).toFixed(1)}px`),e.style.setProperty("--label-width",`${Math.round(c*(l?.74:.62))}px`),e.classList.toggle("small",!l&&c<210);for(const u of o){const d=a.get(u.id);d.style.transform=`translate(${u.x.toFixed(1)}px, ${u.y.toFixed(1)}px) translateX(-50%) rotate(${(-u.tilt*.6).toFixed(3)}rad)`}}}const gS=40;function vS({groups:e=["fx","ui"],context:t=null}={}){let r=t,i=null,a=null,n=null,s=0;const o={master:1},c={},l=new Map;for(const M of e)o[M]=1;function u(){if(!r){const M=globalThis.AudioContext??globalThis.webkitAudioContext;if(!M)return!1;r=new M}if(!i){const M=r.createDynamicsCompressor();M.threshold.value=-10,M.knee.value=6,M.ratio.value=12,M.attack.value=.002,M.release.value=.15,i=r.createGain(),i.gain.value=o.master,i.connect(M),M.connect(r.destination);for(const w of e)c[w]=r.createGain(),c[w].gain.value=o[w],c[w].connect(i);n=r.createBuffer(1,r.sampleRate,r.sampleRate);const S=n.getChannelData(0);for(let w=0;w<S.length;w++)S[w]=Math.random()*2-1;a=i}return!0}function d(){u()&&r.state==="suspended"&&r.resume?.()}function h(M,S){o[M]=Math.max(0,Math.min(1,S));const w=M==="master"?i:c[M];w&&w.gain.setTargetAtTime(o[M],r.currentTime,.02)}const v=()=>r?.suspend?.(),y=()=>r?.state==="suspended"&&r.resume?.();function _(M,S){let w=S;const T=(g,b,L,C,A,P="exp")=>{g.setValueAtTime(1e-4,L),g.linearRampToValueAtTime(b,L+C),P==="exp"?g.exponentialRampToValueAtTime(1e-4,L+C+A):g.linearRampToValueAtTime(0,L+C+A)},x=(g,b,L,C,A)=>{g.setValueAtTime(b,C),L!==void 0&&L!==b&&g.exponentialRampToValueAtTime(Math.max(1,L),C+A)},f={tone({type:g="sine",freq:b=440,to:L,time:C=.1,attack:A=.003,gain:P=.2,delay:I=0,vibrato:O=null,filter:G=null,curve:B}={}){const X=S+I,V=r.createOscillator(),j=r.createGain();if(V.type=g,x(V.frequency,b,L,X,A+C),O){const pe=r.createOscillator(),Z=r.createGain();pe.frequency.value=O.rate,Z.gain.value=O.depth,pe.connect(Z),Z.connect(V.frequency),pe.start(X),pe.stop(X+A+C+.05)}T(j.gain,P,X,A,C,B);let ce=V;if(G){const pe=r.createBiquadFilter();pe.type=G.type??"lowpass",pe.frequency.value=G.freq,pe.Q.value=G.q??.7,V.connect(pe),ce=pe}return ce.connect(j),j.connect(M),V.start(X),V.stop(X+A+C+.05),w=Math.max(w,X+A+C+.05),f},noise({type:g="bandpass",freq:b=1e3,to:L,q:C=1,time:A=.1,attack:P=.002,gain:I=.2,delay:O=0,curve:G}={}){const B=S+O,X=r.createBufferSource(),V=r.createBiquadFilter(),j=r.createGain();return X.buffer=n,X.loop=!0,V.type=g,V.Q.value=C,x(V.frequency,b,L,B,P+A),T(j.gain,I,B,P,A,G),X.connect(V),V.connect(j),j.connect(M),X.start(B,Math.random()*.9),X.stop(B+P+A+.05),w=Math.max(w,B+P+A+.05),f},sample(g,{offset:b=0,time:L=.25,rate:C=1,gain:A=.5}={}){const P=Math.min(L,(g.duration-b)/C);if(P<=0)return f;const I=r.createBufferSource(),O=r.createGain();return I.buffer=g,I.playbackRate.value=C,O.gain.setValueAtTime(A,S),O.gain.setValueAtTime(A,S+Math.max(0,P-.018)),O.gain.linearRampToValueAtTime(0,S+P),I.connect(O),O.connect(M),I.start(S,b),I.stop(S+P),w=Math.max(w,S+P),f},get end(){return w}};return f}function m(M,{group:S="fx",gain:w=1,pan:T=0,key:x=null,gap:f=.03}={}){if(w<=.001||o.master<=0||o[S]<=0||!u()||r.state==="closed")return;const g=r.currentTime;if(x!==null){if(g-(l.get(x)??-1)<f)return;l.set(x,g)}if(s>=gS)return;const b=r.createGain();b.gain.value=w;let L=b;if(T&&r.createStereoPanner){const P=r.createStereoPanner();P.pan.value=Math.max(-1,Math.min(1,T)),P.connect(b),L=P}b.connect(c[S]??a);const C=_(L,g+.005);M(C),s++;const A=Math.max(.05,C.end-g)*1e3+50;setTimeout(()=>{s--,b.disconnect()},A)}function p(M,{group:S="fx",gain:w=1}={}){if(!u())return{set(){},level(){},stop(){}};const T=r.currentTime,x=r.createGain(),f=[];x.gain.setValueAtTime(0,T),x.gain.linearRampToValueAtTime(w,T+.08),x.connect(c[S]??a),M({tone({type:b="sine",freq:L=220,gain:C=.1,filter:A=null}={}){const P=r.createOscillator(),I=r.createGain();P.type=b,P.frequency.value=L,I.gain.value=C;let O=P;if(A){const G=r.createBiquadFilter();G.type=A.type??"lowpass",G.frequency.value=A.freq,G.Q.value=A.q??.7,P.connect(G),O=G}O.connect(I),I.connect(x),P.start(T),f.push({osc:P,freq:L})}});let g=!1;return{set(b){for(const{osc:L,freq:C}of f)L.frequency.setTargetAtTime(C*b,r.currentTime,.03)},level(b){g||x.gain.setTargetAtTime(w*b,r.currentTime,.03)},stop(){if(g)return;g=!0;const b=r.currentTime;x.gain.cancelScheduledValues(b),x.gain.setTargetAtTime(0,b,.04);for(const{osc:L}of f)L.stop(b+.3);setTimeout(()=>x.disconnect(),400)}}}return{play:m,loop:p,unlock:d,setVolume:h,suspend:v,resume:y,volume:M=>o[M],get context(){return r}}}const _d="dl-office-sound";function _S(e,t){const r=e.sampleRate*4,i=e.createBuffer(1,r,e.sampleRate),a=i.getChannelData(0);let n=0;for(let l=0;l<r;l++)n=(n+(Math.random()*2-1)*.08)*.985,a[l]=n+(Math.random()<9e-4?(Math.random()-.5)*.5:0);const s=e.createBufferSource();s.buffer=i,s.loop=!0;const o=e.createBiquadFilter();o.type="lowpass",o.frequency.value=1800;const c=e.createGain();return c.gain.value=0,c.gain.linearRampToValueAtTime(.5,e.currentTime+2.5),s.connect(o),o.connect(c),c.connect(t),s.start(),{stop:()=>{c.gain.cancelScheduledValues(e.currentTime),c.gain.linearRampToValueAtTime(0,e.currentTime+.4),s.stop(e.currentTime+.5)}}}const yd={drawer:e=>{e.noise({type:"lowpass",freq:500,to:220,q:2,time:.32,gain:.18}),e.tone({type:"triangle",freq:70,to:50,time:.1,gain:.12,delay:.3})},paper:e=>{e.noise({type:"highpass",freq:2600,to:4200,time:.12,gain:.07}),e.noise({type:"bandpass",freq:3200,q:.8,time:.08,gain:.05,delay:.09})},key:e=>{e.noise({type:"bandpass",freq:1800+Math.random()*900,q:3,time:.025,gain:.12}),e.tone({type:"square",freq:120,to:60,time:.02,gain:.03})},reel:e=>{e.noise({type:"bandpass",freq:900,q:6,time:.05,gain:.06}),e.tone({type:"sawtooth",freq:48,time:.09,gain:.025,filter:{type:"lowpass",freq:300}})},wire:e=>{e.noise({type:"bandpass",freq:2400,q:4,time:.03,gain:.06})},step:e=>{e.noise({type:"lowpass",freq:260,to:120,time:.09,gain:.08})}},yS={cabinet:"drawer",drawer:"drawer",desk:"paper",wire:"paper",wanted:"paper",shelf:"paper",table:"paper",typewriter:"paper",projector:"reel"};function xS(e){let t=!1,r=null,i=null,a=null;const n={on:!1,started:!1,played:0},s=(()=>{try{return localStorage.getItem(_d)==="on"}catch{return!1}})();function o(){e.setAttribute("aria-pressed",String(t)),e.textContent=t?"Sound: on":"Sound: off",e.title=t?"Turn the room's sounds off":"Turn on the room's sounds: rain, drawers, the projector, the typewriter"}function c(){i||(i=new(window.AudioContext||window.webkitAudioContext),r=vS({groups:["fx"],context:i}),r.setVolume("master",.6),n.started=!0),i.resume?.(),a||(a=_S(i,i.destination))}function l(d){t=d,n.on=t;try{localStorage.setItem(_d,t?"on":"off")}catch{}t?c():(a?.stop(),a=null,i?.suspend?.()),o()}if(e.addEventListener("click",()=>l(!t)),s){const d=()=>{window.removeEventListener("pointerdown",d),window.removeEventListener("keydown",d),t||l(!0)};window.addEventListener("pointerdown",d),window.addEventListener("keydown",d)}o();const u={state:n,play(d,h={}){!t||!r||!yd[d]||(r.play(yd[d],{gain:1,key:d,gap:h.gap??.05,pan:h.pan??0}),n.played++)},arrive(d){u.play(yS[d]||"step",{gap:.3})},tick({typing:d,running:h,feeding:v}){t&&(d&&Math.random()<.45&&u.play("key",{gap:.06}),h&&u.play("reel",{gap:.11}),v&&Math.random()<.5&&u.play("wire",{gap:.05}))}};return u}function SS([e,t,r,i]){const a=t.x-r.x,n=i.x-r.x,s=e.x-t.x+r.x-i.x,o=t.y-r.y,c=i.y-r.y,l=e.y-t.y+r.y-i.y,u=a*c-n*o,d=Math.abs(u)<1e-9?0:(s*c-n*l)/u,h=Math.abs(u)<1e-9?0:(a*l-s*o)/u;return{a:t.x-e.x+d*t.x,b:i.x-e.x+h*i.x,c:e.x,d:t.y-e.y+d*t.y,e:i.y-e.y+h*i.y,f:e.y,g:d,h}}const ks=(e,t)=>Math.hypot(t.x-e.x,t.y-e.y);function cr(e,t,{min:r=0}={}){if(t.some(d=>d.behind||!Number.isFinite(d.x)||!Number.isFinite(d.y)))return e.style.visibility="hidden",!1;const[i,a,n,s]=t,o=Math.max(r,Math.round(Math.max(ks(i,a),ks(s,n)))),c=Math.max(1,Math.round(Math.max(ks(i,s),ks(a,n))));(e.offsetWidth!==o||e.offsetHeight!==c)&&(e.style.width=`${o}px`,e.style.height=`${c}px`);const l=SS(t),u=d=>+d.toFixed(6);return e.style.transformOrigin="0 0",e.style.transform=`matrix3d(${[l.a/o,l.d/o,0,l.g/o,l.b/c,l.e/c,0,l.h/c,0,0,1,0,l.c,l.f,0,1].map(u).join(",")})`,e.style.visibility="",!0}function MS({office:e,caseFile:t,card:r,inside:i,onPick:a,reduced:n}){const s=r.querySelector("input"),o=r.querySelector(".card-note"),c=r.querySelector(".retry"),l={text:null,answer:null,asked:0,status:"idle"};let u=null,d=!1;const h=m=>{l.status=m,r.dataset.status=m,document.body.dataset.drawer=m,o.textContent=m==="searching"?dc.searching:m==="failed"?dc.failed:"",c.hidden=m!=="failed",s.readOnly=m==="searching",e.render()},v=()=>[...i.querySelectorAll(".folder")];function y(){const m=i.querySelector(".below");if(!m)return;const p=i.scrollTop+i.clientHeight,M=v().filter(S=>S.offsetTop+S.offsetHeight*.6>p-(m.hidden?0:m.offsetHeight)).length;m.hidden=!M||p>=i.scrollHeight-2,m.innerHTML=`${M} more below <span aria-hidden="true">&darr;</span>`}i.addEventListener("scroll",y,{passive:!0}),i.addEventListener("click",m=>{if(m.target.closest(".below"))return i.scrollBy({top:i.clientHeight*.75,behavior:n()?"auto":"smooth"});const p=m.target.closest(".folder");if(!p)return;const M=(p.offsetLeft+p.offsetWidth/2)/i.offsetWidth,S=(p.offsetTop-i.scrollTop+p.offsetHeight/2)/i.offsetHeight;a(Number(p.dataset.id),{u:Math.max(0,Math.min(1,M)),v:Math.max(0,Math.min(1,S))})}),i.addEventListener("keydown",m=>{const p=v(),M=p.indexOf(document.activeElement);if(M<0||!["ArrowDown","ArrowUp","Home","End"].includes(m.key))return;m.preventDefault();const S=m.key==="Home"?0:m.key==="End"?p.length-1:Math.max(0,Math.min(p.length-1,M+(m.key==="ArrowDown"?1:-1)));p[S].focus({preventScroll:!0}),p[S].scrollIntoView({block:"nearest"})});async function _(m,p=!1){const M=++l.asked;l.text=m,s.value=m,h("searching");const S=await jd(t.api,m,{cache:t.cache});if(M===l.asked){if(l.answer=S,S.kind==="failed"||S.kind==="empty"){h(S.kind==="failed"?"failed":"idle"),e.drawer.open(!1),S.kind==="failed"&&e.drawer.rattle(),e.go("cabinet",{instant:n()});return}i.innerHTML=$d(S,m),i.dataset.kind=S.kind,h(S.kind),e.drawer.open(!0),(p||n())&&e.drawer.finish(),e.go("drawer",{instant:p||n()}),d=!0,e.render()}}return e.afterDraw.push(()=>{const m=e.info.place,p=(m==="cabinet"||m==="drawer")&&!e.folder.moving;r.hidden=!p;const M=p?e.drawerSpots():null;p&&cr(r,M.card);const S=e.drawer.amount,w=p&&S>.55&&l.answer&&l.answer.kind!=="failed";i.hidden=!w,w&&(cr(i,M.inside),y(),i.style.opacity=Math.min(1,(S-.55)/.35).toFixed(2),d&&(d=!1,(v()[0]||i.querySelector(".empty-drawer"))?.focus({preventScroll:!0})));const T=p&&!e.info.moving;if(T&&u!==m&&m==="cabinet"){const x=document.activeElement;(!x||x===document.body||x.closest("#leads")||i.contains(x))&&s.focus({preventScroll:!0})}u=T?m:null}),{show(m,p,{instant:M=!1}={}){if(m!=="cabinet"){l.status==="searching"&&(l.asked++,l.text=null,h("idle")),e.drawer.open(!1);return}if(p==null){e.drawer.open(!1),l.status!=="searching"&&h("idle"),l.answer=null,l.text=null;return}p!==l.text||!l.answer||l.answer.kind==="failed"?_(p,M):(e.drawer.open(!0),e.go("drawer",{instant:n()}))},retry:()=>l.text&&_(l.text),nameOf(m){return l.answer?.players?.find(p=>p.id===m)?.name||""},focus:()=>s.focus({preventScroll:!0}),get status(){return l.status}}}const xd=()=>innerWidth<640,wS=e=>e*e*(3-2*e),Sd=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button;function bS({office:e,sheet:t,cover:r,kinds:i,go:a,named:n=()=>{}}){const s={kind:null,key:null,status:"idle"};let o=!1;const c={sheet:t,cover:r,scroller:t,say(d){s.status=d,document.body.dataset.file=d,n()},focus(){o=!0,e.render()},type(d,{turn:h=0,name:v=""}={}){const y=document.activeElement?.closest?.(".folder-sheet")?document.activeElement:null,_=y&&(y.dataset.turn?`[data-turn="${y.dataset.turn}"]`:y.dataset.copy?`[data-copy="${y.dataset.copy}"]`:y.matches("select")?`select[aria-label="${y.getAttribute("aria-label")}"]`:y.matches("h2")?"h2":null),m=t.scrollTop,p=new Map([...t.querySelectorAll("details[data-build]")].map(M=>[M.dataset.build,M.open]));t.innerHTML=d,t.dataset.sheet=v;for(const M of t.querySelectorAll("details[data-build]"))M.open=p.get(M.dataset.build)??M.open;t.scrollTop=h?Math.min(m,t.querySelector(".index-tabs")?.offsetTop||0):m,h&&t.querySelector(".page")?.classList.add(h>0?"turn-next":"turn-back"),_&&t.querySelector(_)?.focus({preventScroll:!0})}},l=Object.fromEntries(Object.entries(i).map(([d,h])=>[d,h(c)]));async function u(d){const h=d.dataset.copy;try{await navigator.clipboard.writeText(h),d.textContent="Copied"}catch{const v=d.parentElement.querySelector("b");getSelection().selectAllChildren(v),d.textContent="Selected"}setTimeout(()=>d.textContent="Copy",1600)}return t.addEventListener("click",d=>{if(d.target.closest(".retry"))return l[s.kind]?.retry();const h=d.target.closest("button[data-copy]");if(h)return u(h);const v=d.target.closest("a[href^='#/']");!v||!Sd(d)||(d.preventDefault(),a(v.getAttribute("href"),{step:!v.dataset.turn}))}),r.addEventListener("click",d=>{const h=d.target.closest("a[data-pick]");!h||!Sd(d)||(d.preventDefault(),a(h.getAttribute("href"),{step:!1}))}),t.addEventListener("change",d=>{d.target.matches("select[data-filter]")&&a(d.target.value,{step:!1})}),t.addEventListener("keydown",d=>{const h=d.target.closest?.("a[data-turn]");if(!h||d.key!=="ArrowRight"&&d.key!=="ArrowLeft")return;const v=[...(h.closest("nav")||t).querySelectorAll("a[data-turn]")],y=v[(v.indexOf(h)+(d.key==="ArrowRight"?1:v.length-1))%v.length];d.preventDefault(),y.focus(),a(y.getAttribute("href"),{step:!1})}),e.afterDraw.push(()=>{const d=e.folder.open,h=d>.6&&e.info.place==="desk";if(t.hidden=!h,r.hidden=!h||xd(),!h)return;const v=Math.min(1,(d-.6)/.3);let y=e.folder.sheetSpots();if(xd()&&!y.some(_=>_.behind)){const _=wS(Math.min(1,(d-.6)/.4)),m=64,p=8,M=8,S=[{x:p,y:m},{x:innerWidth-p,y:m},{x:innerWidth-p,y:innerHeight-M},{x:p,y:innerHeight-M}];y=y.map((w,T)=>({x:w.x+(S[T].x-w.x)*_,y:w.y+(S[T].y-w.y)*_}))}cr(t,y),t.style.opacity=v.toFixed(2),r.hidden||(cr(r,e.folder.sheetSpots("cover")),r.style.opacity=v.toFixed(2)),o&&d>=1&&!e.info.moving&&(o=!1,t.querySelector("h2")?.focus({preventScroll:!0}))}),{show(d,{from:h=null,place:v=null,instant:y=!1}={}){const _=s.kind,m=s.key;if(s.kind=d?.kind||null,s.key=d?.key??null,_&&_!==s.kind&&l[_].leave(),!d){e.folder.put({instant:y}),c.say("idle");return}const p=l[d.kind],M=p.bag?.(d.key)||null;!e.folder.out||e.folder.moving?e.folder.take(h||M?.from,{instant:y,home:v!=null?"cases":p.home,place:v,bag:M}):(_&&_!==d.kind||M&&d.key!==m)&&e.folder.swap({instant:y,home:p.home,bag:M}),t.setAttribute("aria-label",`${p.label}'s file`),r.setAttribute("aria-label",`${p.label}'s card`),p.show(d.key,d.query)},refresh(){l[s.kind]?.refresh?.()},ahead:(d,h)=>l[d].ahead(h),get status(){return s.status}}}function TS({office:e,sheet:t}){let r=!1;return{write(i,a){const n=t.querySelector(".list-scroll")?.scrollLeft||0;t.innerHTML=i?Yd(i,a):'<p class="nothing">No hero numbers came in. Reload the page to ask again.</p>';const s=t.querySelector(".list-scroll");s&&(s.scrollLeft=n)},focus(){r=!0,e.render()},follow(i,a){if(t.hidden=i<=.55,t.hidden)return;let n=a;if(innerWidth<640){const s=(i-.55)/.45,o=60,c=6,l=innerHeight-8,u=[{x:c,y:o},{x:innerWidth-c,y:o},{x:innerWidth-c,y:l},{x:c,y:l}];n=a.map((d,h)=>({x:d.x+(u[h].x-d.x)*s,y:d.y+(u[h].y-d.y)*s}))}cr(t,n),t.style.opacity=Math.min(1,(i-.55)/.3).toFixed(2),r&&i>=1&&(r=!1,t.querySelector("h2")?.focus({preventScroll:!0}))}}}const{slot:Bs,lead:ES}=rd;function AS({root:e,office:t,state:r,scroller:i,ol:a,box:n,bring:s,open:o}){const c=_=>e.querySelector(_),l=c("input"),u=c(".lu-find p"),d=_=>r.spots.get(_).x-n().width/2/n().m;function h(){if(!r.line)return;const _=l.value.trim(),m=Kd(r.line.rows,_);r.found=_?m:null,e.classList.toggle("calling",!!_&&m.length>0),u.textContent=Zd(m,_),u.classList.toggle("nobody",!!_&&!m.length);const p=m.map(M=>M.hero_id);for(const M of a.children)M.classList.toggle("called",p.includes(Number(M.dataset.id)));for(const M of e.querySelectorAll(".lu-outline i"))M.classList.toggle("called",p.includes(Number(M.dataset.id)));t.line.out(p.length<=3?p:p.slice(0,1)),p.length&&n()&&s(d(p[0]))}a.addEventListener("click",_=>{const m=_.target.closest("a");!m||_.ctrlKey||_.metaKey||_.shiftKey||_.button||(_.preventDefault(),o(m))});const v=_=>t.line.out([Number(_.target.closest("li")?.dataset.id)]),y=()=>!r.leaving&&t.line.out((r.found||[]).slice(0,3).map(_=>_.hero_id));a.addEventListener("focusin",v),a.addEventListener("focusout",y),a.addEventListener("pointerover",_=>_.pointerType==="mouse"&&_.target.closest("li")&&v(_)),a.addEventListener("pointerleave",y),a.addEventListener("keydown",_=>{const m=_.target.closest("li"),p={ArrowRight:m?.nextElementSibling,ArrowLeft:m?.previousElementSibling,Home:a.firstElementChild,End:a.lastElementChild}[_.key];p&&(_.preventDefault(),p.firstChild.focus({preventScroll:!0}),s(d(Number(p.dataset.id))))}),a.addEventListener("focusin",_=>{const m=Number(_.target.closest("li")?.dataset.id),p=r.spots.get(m),M=n()&&p?p.x*n().m-i.scrollLeft:null;M!=null&&(M<Bs*n().m||M>n().width-Bs*n().m)&&s(d(m))}),e.addEventListener("wheel",_=>{Math.abs(_.deltaY)<=Math.abs(_.deltaX)||_.ctrlKey||(_.preventDefault(),i.scrollLeft+=_.deltaY*(_.deltaMode?30:1))},{passive:!1});for(const[_,m]of[["back",-1],["on",1]])c(`.lu-step.${_}`).addEventListener("click",()=>s(i.scrollLeft/n().m+m*Math.max(Bs,n().width/n().m-Bs*1.5)));return c(".lu-outline").addEventListener("click",_=>{const m=r.tiers.find(p=>p.tier===_.target.closest("button")?.dataset.tier);m&&s(m===r.tiers[0]?0:m.start-ES)}),l.addEventListener("input",h),l.addEventListener("keydown",_=>{_.key==="Escape"&&l.value&&(_.stopPropagation(),_.preventDefault(),l.value="",h());const m=r.found?.[0]?.hero_id;_.key==="ArrowDown"&&(_.preventDefault(),(m?a.querySelector(`[data-hero="${m}"]`):a.querySelector("a"))?.focus({preventScroll:!0}))}),c(".lu-find").addEventListener("submit",_=>{_.preventDefault();const m=r.found?.[0]?.hero_id;m&&o(a.querySelector(`[data-hero="${m}"]`))}),{find:h}}const{slot:La,gap:zs,half:$l,lead:RS}=rd,Md=[.56,.54,.52,.5,.48,.46,.44],LS=()=>innerWidth<640;function CS({office:e,caseFile:t,root:r,sheet:i,go:a,reduced:n,onPick:s=()=>{}}){r.innerHTML=Jd(Md);const o=A=>r.querySelector(A),c=o(".lu-scroll"),l=o(".lu-line"),u=o("input"),d=o(".lu-signs"),h={here:!1,address:bn(""),line:null,from:null,spots:new Map,length:0,tiers:[],found:null,leaving:null,centre:null,want:null};let v=null,y=!1;const _=TS({office:e,sheet:i}),m=()=>t.see(Nr.lineup,{later:!h.here});function p(A){const{S:P,L:I,status:O}=m(),G=P?Qd(P,I.hero,h.address.rank):null,B=o(".lu-none");if(B.hidden=!!G?.rows.length,!G?.rows.length){B.textContent=P||O==="none"?"No hero numbers came in, so nobody is in the line. Reload the page to ask again.":"Bringing them in…",h.line=null;return}h.line=G,h.from=P;const X=ef(G.rows);let V=RS;h.spots=new Map,h.tiers=X.map(ce=>{const pe=V;for(const Z of ce.rows)h.spots.set(Z.hero_id,{x:V+La/2,h:fn(Z.win_rate)}),V+=La;return V+=zs,{...ce,start:pe,end:V-zs}}),h.length=V-zs+.12;const j=new Map([...l.children].map(ce=>[Number(ce.dataset.id),ce]));l.replaceChildren(...G.rows.map(ce=>{const pe=j.get(ce.hero_id)||document.createElement("li");pe.dataset.id=ce.hero_id;const Z=pe.querySelector("img"),te=document.createElement("div");te.innerHTML=tf(ce,G.rank);const Ce=te.firstChild,Ie=Ce.querySelector("img");return Z&&Ie&&Z.getAttribute("src")===Ie.getAttribute("src")?Ie.replaceWith(Z):Ie&&M(Ie,ce.hero_id),pe.replaceChildren(Ce),pe})),o(".lu-count").textContent=rf(G),o(".lu-ranks").innerHTML=af(G.rank),d.innerHTML=h.tiers.map(ce=>`<div>${nf(ce)}</div>`).join(""),o(".lu-outline").innerHTML=sf(G.rows,ce=>(fn(ce)-1.1)/1.04),e.line.set([...h.spots].map(([ce,pe])=>({id:ce,...pe})),h.tiers.map(ce=>({key:ce.tier,x:ce.start-zs/2})).slice(1),{walk:A}),document.body.dataset.lineup=G.rank,v||e.line.scroll(Math.min($l,id(innerWidth/innerHeight)/2)),L(),v=null}function M(A,P){const I=()=>{A.classList.add("in"),e.line.face(P)};A.addEventListener("load",I),A.addEventListener("error",()=>A.remove()),A.complete&&A.naturalWidth&&I()}function S(){const[A,P,I,O]=e.screen([e.line.at(0,1),e.line.at(1,1),e.line.at(0,2),e.line.at(0,.56)]),G=P.x-A.x,B=Math.min(innerWidth,2*$l*G);v={m:G,w:innerWidth,h:innerHeight,width:B,left:(innerWidth-B)/2,y:X=>I.y+(2-X)*(A.y-I.y),foot:O.y},r.style.setProperty("--slot",`${(La*G).toFixed(2)}px`),r.style.setProperty("--m",`${G.toFixed(2)}px`),Object.assign(c.style,{left:`${v.left}px`,width:`${B}px`,top:`${v.y(2.36)}px`,height:`${v.foot-v.y(2.36)}px`}),l.style.width=`${Math.max(B,h.length*G)}px`,[...o(".lu-scale").children].forEach((X,V)=>X.style.transform=`translate(${v.left}px, ${v.y(fn(Md[V])).toFixed(1)}px) translateY(-50%)`),d.style.top=`${v.y(2.17)}px`;for(const X of r.querySelectorAll(".lu-step"))X.style.top=`${v.y(1)}px`;r.style.setProperty("--foot",`${innerHeight-v.y(.6)}px`),h.spots.has(h.centre)&&f(h.spots.get(h.centre).x-v.width/2/G,!1),h.centre=null,x()}function w(A){const P=h.spots.get(A),I=Math.min($l,id(innerWidth/innerHeight)/2);P&&(h.centre=A,v=null,e.line.scroll(Math.max(I,Math.min(h.length-I,P.x))))}function T(){const A=v.y(2.36);for(const P of l.children){const I=e.line.figures.get(Number(P.dataset.id));if(!I)continue;let O=I.x*v.m,G=v.y(I.h),B=e.line.sizeOf(I);if(I.id===e.line.picked){const[X,V]=e.screen(e.line.headOf(I));O=X.x-v.left+c.scrollLeft,G=X.y,B*=(V.y-X.y)/v.m}P.style.transform=`translate(${(O-La/2*v.m).toFixed(1)}px, ${(G-A).toFixed(1)}px) scale(${B.toFixed(3)})`}}function x(){if(!v)return;const A=c.scrollLeft/v.m;e.line.scroll(A+v.width/2/v.m),h.tiers.forEach((I,O)=>{const G=d.children[O],B=Math.max(0,(I.start-A)*v.m),X=(I.end-A)*v.m,V=Math.min(B,X-G.offsetWidth);G.style.transform=`translateX(${(v.left+V).toFixed(1)}px)`,G.classList.toggle("off",X<G.offsetWidth*.8||B>v.width-20)});const P=[...h.spots].filter(([,I])=>I.x>A+La/3&&I.x<A+v.width/v.m-La/3).map(([I])=>String(I));for(const I of r.querySelectorAll(".lu-outline i"))I.classList.toggle("seen",P.includes(I.dataset.id));o(".lu-step.back").disabled=c.scrollLeft<4,o(".lu-step.on").disabled=c.scrollLeft>c.scrollWidth-c.clientWidth-4}const f=(A,P=!0)=>c.scrollTo({left:A*v.m,behavior:P&&!n()?"smooth":"instant"});function g(A){if(h.leaving)return;const P=Number(A.dataset.hero),I=h.spots.get(P).x*v.m-c.scrollLeft;(I<0||I>v.width)&&f(h.spots.get(P).x-v.width/2/v.m,!1),h.leaving=A.getAttribute("href"),s(P),e.line.out([]),b(P),e.line.pick(P,{instant:n()})}function b(A){r.classList.toggle("picking",A!=null);for(const P of l.children)P.classList.toggle("picked",Number(P.dataset.id)===A)}const{find:L}=AS({root:r,office:e,state:h,scroller:c,ol:l,box:()=>v,bring:f,open:g});c.addEventListener("scroll",x,{passive:!0});const C=A=>{const P=A.target.closest("a[data-rank], a[data-turn]"),I=A.target.closest("a[href^='#/hero/']");if(!(P||I)||A.ctrlKey||A.metaKey||A.shiftKey||A.button)return;if(A.preventDefault(),I)return a(I.getAttribute("href"),{step:!0});const O=P.dataset.rank?[r,`[data-rank="${P.dataset.rank}"]`]:[i,`[data-turn="${P.dataset.turn}"]`];a(P.getAttribute("href"),{step:!1}),O[0].querySelector(O[1])?.focus({preventScroll:!0})};return o(".lu-ranks").addEventListener("click",C),i.addEventListener("click",C),o(".lu-list").addEventListener("click",()=>a(qs({...h.address,list:!0}),{step:!0})),e.afterDraw.push(()=>{const A=h.here&&e.info.place==="lineup"&&!e.info.moving,P=e.line.state.up,I=h.address.list,O=A&&!I&&P<.3,{moving:G,progress:B}=e.info,X=e.line.holding!=null;if(A||X&&h.here&&B>.45?e.line.light(!0):X&&!h.here&&(!G||B>.45)&&e.line.light(!1),r.classList.contains("away")===O&&(r.classList.toggle("away",!O),r.inert=!O,e.line.faces(O),e.render()),A&&(!v||v.w!==innerWidth||v.h!==innerHeight)&&S(),A&&h.leaving&&!e.line.stepping){const V=h.leaving;h.leaving=null,a(V,{step:!0})}else A&&!h.leaving&&e.line.holding!=null&&!e.folder.out&&e.line.state.light===1&&(e.line.pick(null,{instant:n()}),b(null));if(A&&v){T();const V=e.screen(e.line.paper());O&&cr(o(".lu-list"),V),_.follow(I?P:0,V)}else i.hidden=!0;if(O&&y&&!e.line.moving){y=!1;const V=document.activeElement,j=l.querySelector(`[data-hero="${h.back}"]`);j?j.focus({preventScroll:!0}):(!V||V===document.body||V.closest("#leads, #line-sheet")||V===r)&&(matchMedia("(hover: hover)").matches&&!LS()?u:o("h2")).focus({preventScroll:!0})}}),{show(A,P,{instant:I=!1}={}){const O=h.address,G=h.here;if(h.here=A,!A){h.leaving=null,(e.line.holding==null||I)&&e.line.light(!1),e.line.clipboard(!1,{instant:I});return}h.address=bn(P);const B=O.rank!==h.address.rank;(!h.line||B||h.from!==m().S)&&p(G&&B&&!h.address.list&&!I&&!n()),G||(h.back=e.line.holding,b(h.back),B&&h.back!=null&&w(h.back)),h.address.list?(_.write(h.line,h.address),(!O.list||!G)&&_.focus()):(O.list||!G)&&(y=!0),e.line.clipboard(h.address.list,{instant:I||n()}),(I||n())&&(e.line.light(!0),e.line.finish()),e.render()},hold(A,P){if(h.want=A&&{slug:A,query:P},!A)return;const I=t.lookups?.heroBySlug(A);I==null||!m().S||e.line.holding===I||(h.line||(h.address=bn(P),p(!1)),w(I),e.line.pick(I,{instant:!0}))},refresh(){h.want&&this.hold(h.want.slug,h.want.query),!(!h.here&&!h.line||h.line&&h.from===m().S)&&(p(!1),h.address.list&&_.write(h.line,h.address),e.render())}}}const PS=.6,DS=.45;function NS({office:e,caseFile:t,root:r,go:i,reduced:a}){r.innerHTML=`<h2 class="sr-only" tabindex="-1">The projector: recent matches</h2><div class="pj-screen" aria-live="polite"></div><div class="pj-rack"><div class="pj-controls"></div><div class="pj-row" role="list" aria-label="Reels"></div><div class="pj-idle" aria-hidden="true">${"<span></span>".repeat(9)}</div><p class="pj-note" role="status"></p></div>`;const n=T=>r.querySelector(T),s=n(".pj-screen"),o=n(".pj-row"),c=n(".pj-note"),l=n(".pj-controls"),u={here:!1,address:Xs(""),reels:[],pointed:0,asked:0,blank:"",focusNext:!1,last:null,thread:null,from:null};function d(){const T=t.lookups;return T?T.heroIds().map(x=>({id:x,...T.hero(x)})).filter(x=>x.active!==!1).sort((x,f)=>x.name.localeCompare(f.name)):[]}async function h(T){if(T==="pro"){const{S:x,status:f}=t.see(Nr.reels);if(!x)throw new Error(f==="none"?"No match list came in. Reload the page to ask again.":"wait");return u.from=x,x.pro?.recent||[]}return t.cache.live("top-feed",()=>ff(t.api)).catch(x=>{throw new Error(`The live Eternus list didn't answer (${x.message}). Switch shelf and back to ask again.`)})}async function v(T=!1){const x=++u.asked,f=u.address;l.innerHTML=of(f,d()),r.dataset.feed=f.feed,T||(c.textContent="");let g=[],b=null,L="";try{g=await h(f.feed)}catch(P){L=P.message==="wait"?"Bringing the reels in…":P.message}if(f.match){const P=await lf(t.api,f.match).catch(I=>({failed:I.message}));P.match?b=P.match:L=P.wrong!=null?`"${P.wrong}" is no match id: an id is the number in a match's address, like 61234567.`:P.none?`No match has the id ${P.none}.`:`The match couldn't be fetched (${P.failed}).`}if(x!==u.asked)return;const C=t.lookups,A=f.hero&&C?C.heroBySlug(f.hero):null;u.reels=C?cf(g,C.hero,A??null,b):[],u.pointed=Math.max(0,u.reels.findIndex(P=>String(P.id)===String(u.last))),o.innerHTML=u.reels.map((P,I)=>`<div role="listitem">${uf(P,I)}</div>`).join(""),!u.reels.length&&!L&&(L=f.hero?`No ${C?.hero(A).name||"such hero"} in these matches. Pick another hero or "Any hero".`:"No matches on this shelf right now."),c.textContent=L,o.querySelectorAll(".pj-reel").forEach((P,I)=>P.tabIndex=I===u.pointed?0:-1),u.pointed&&o.querySelectorAll(".pj-reel")[u.pointed]?.scrollIntoView({block:"nearest",inline:"center"}),u.blank=L,y(),document.body.dataset.reels=`${f.feed}:${u.reels.length}`}function y(){const T=u.reels[u.pointed];s.innerHTML=T?hf(T):df(u.blank||"The reels are coming in…"),s.dataset.match=T?T.id:"",o.querySelectorAll(".pj-reel").forEach((x,f)=>x.classList.toggle("on",f===u.pointed))}function _(T,{focus:x=!1}={}){if(T<0||T>=u.reels.length)return;u.pointed=T;const f=o.querySelectorAll(".pj-reel");f.forEach((g,b)=>g.tabIndex=b===T?0:-1),x&&f[T].focus(),f[T].scrollIntoView({block:"nearest",inline:"nearest",behavior:a()?"auto":"smooth"}),y()}function m(T){const x=u.reels[T];if(!x)return;if(u.thread)return p();u.last=x.id,t.matches.open(Number(x.id));const f=fc(x.id,u.address);if(a())return i(f,{step:!0});const g=o.querySelectorAll(".pj-reel")[T],b=g.querySelector(".pj-can"),L=b.getBoundingClientRect(),C=e.projectorSpots().reel,A={x:Math.min(innerWidth-L.width*.3,C.x),y:Math.max(L.height,Math.min(innerHeight*.4,C.y))},P=b.cloneNode(!0);P.className="pj-can pj-fly",Object.assign(P.style,{left:`${L.left}px`,top:`${L.top}px`,width:`${L.width}px`,height:`${L.height}px`}),document.body.append(P),g.classList.add("gone"),r.classList.add("threading"),s.classList.add("flare"),document.body.dataset.thread="flying";const I=A.x-(L.left+L.width/2),O=A.y-(L.top+L.height/2),G=P.animate([{transform:"translate(0, 0) rotate(0deg) scale(1)"},{transform:`translate(${I*.45}px, ${O*.45-90}px) rotate(200deg) scale(0.95)`,offset:.5},{transform:`translate(${I}px, ${O}px) rotate(420deg) scale(0.8)`,opacity:.2}],{duration:PS*1e3,easing:"cubic-bezier(.4,0,.3,1)",fill:"forwards"}),B={to:f,fly:P,btn:g,timer:0};u.thread=B,G.onfinish=()=>{u.thread===B&&(P.remove(),e.projector.run(),document.body.dataset.thread="running",B.timer=setTimeout(p,DS*1e3))}}function p(){const T=u.thread;T&&(M(),i(T.to,{step:!0}))}function M(){const T=u.thread;u.thread=null,T&&(clearTimeout(T.timer),T.fly.remove(),T.btn.classList.remove("gone"),r.classList.remove("threading"),s.classList.remove("flare"),delete document.body.dataset.thread)}addEventListener("keydown",T=>{u.thread&&(T.preventDefault(),T.stopImmediatePropagation(),p())},!0),addEventListener("pointerdown",T=>{u.thread&&!T.target.closest?.(".pj-reel")&&(T.preventDefault(),p())},!0);const S=T=>T.target.closest(".pj-reel");let w=null;return o.addEventListener("pointerover",T=>T.pointerType==="mouse"&&S(T)&&_(Number(S(T).dataset.i))),o.addEventListener("pointerdown",T=>w=S(T)&&T.pointerType!=="mouse"?Number(S(T).dataset.i)===u.pointed:null),o.addEventListener("focusin",T=>S(T)&&_(Number(S(T).dataset.i))),o.addEventListener("click",T=>{const x=S(T);if(!x)return;const f=Number(x.dataset.i),g=w===!1;if(w=null,g)return _(f);m(f)}),o.addEventListener("keydown",T=>{const x={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[T.key];x?(T.preventDefault(),_(Math.max(0,Math.min(u.reels.length-1,u.pointed+x)),{focus:!0})):(T.key==="Home"||T.key==="End")&&(T.preventDefault(),_(T.key==="Home"?0:u.reels.length-1,{focus:!0}))}),l.addEventListener("click",T=>{const x=T.target.closest("[data-feed]");x&&i(Tn({...u.address,feed:x.dataset.feed}),{step:!1})}),l.addEventListener("change",T=>{T.target.matches("select")&&i(Tn({...u.address,hero:T.target.value||null}),{step:!1})}),l.addEventListener("submit",T=>{T.preventDefault();const x=T.target.querySelector("input").value.trim();i(Tn({...u.address,match:x||null}),{step:!1})}),e.afterDraw.push(()=>{const T=u.here&&e.info.place==="projector"&&!e.info.moving;if(r.classList.contains("away")===T&&(r.classList.toggle("away",!T),r.inert=!T),!T)return;const x=e.projectorSpots();cr(s,x.screen);const[f,g,,b]=x.rack,L=Math.min(f.x,b.x),C=Math.max(g.x,x.rack[2].x);if(Object.assign(n(".pj-rack").style,{left:`${L}px`,width:`${C-L}px`,top:`${f.y}px`,height:`${b.y-f.y}px`}),r.style.setProperty("--s0",`${(x.shelves[0].y-f.y).toFixed(1)}px`),r.style.setProperty("--s1",`${(x.shelves[1].y-f.y).toFixed(1)}px`),r.style.setProperty("--gap",`${(x.shelves[1].y-x.shelves[0].y).toFixed(1)}px`),u.focusNext){u.focusNext=!1;const A=o.querySelector(".pj-reel[tabindex='0']");(A&&matchMedia("(hover: hover)").matches?A:n("h2")).focus({preventScroll:!0})}}),{show(T,x){const f=u.here,g=u.address;if(u.here=T,!T){M();return}u.address=Xs(x),(!f||g.feed!==u.address.feed||g.hero!==u.address.hero||g.match!==u.address.match||!u.reels.length)&&v(),f||(u.focusNext=!0),e.render()},refresh(){if(!u.here)return;const T=u.address.feed==="pro"?t.see(Nr.reels).S:t.lookups;(!T||T!==u.from)&&(u.from=T,v(!0))}}}const IS=[["move","Move","✥"],["pen","Pen","✎"],["arrow","Arrow","➚"],["pin","Pin","⌖"],["erase","Erase","⌫"]],US=[["silver","Silver"],["red","Red"],["t0","Hidden King (white)"],["t1","Archmother (black)"]],wd=["Hidden King","Archmother"],OS=e=>String(e??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),FS=e=>String(e||"?").split(/[\s-]+/).filter(Boolean).map(t=>t[0]).join("").slice(0,2).toUpperCase();function kS({office:e,caseFile:t,root:r}){r.innerHTML='<h2 class="sr-only" tabindex="-1">The map table: plan a fight</h2><div class="mt-surface" aria-hidden="true"></div><div class="mt-keys" role="group" aria-label="Pieces on the map"></div><p class="mt-tag" aria-hidden="true"></p><div class="mt-bar"><div class="mt-tools" role="toolbar" aria-label="Map tools">'+IS.map(([g,b,L],C)=>`<button type="button" class="mt-tool" data-tool="${g}" aria-pressed="${C?"false":"true"}" title="${b}"><i aria-hidden="true">${L}</i><span>${b}</span></button>`).join("")+'</div><div class="mt-inks" role="group" aria-label="Ink">'+US.map(([g,b],L)=>`<button type="button" class="mt-ink ink-${g}" data-ink="${g}" aria-pressed="${L?"false":"true"}" aria-label="${b} ink" title="${b}"></button>`).join("")+'</div><div class="mt-acts"><button type="button" data-act="undo">Undo</button><button type="button" data-act="clear">Clear ink</button><button type="button" data-act="reset">Reset pieces</button></div><label class="mt-who"><span class="mt-team"></span><select aria-label="Hero of the picked piece"></select></label></div><p class="mt-note sr-only" role="status"></p>';const i=g=>r.querySelector(g),a=i(".mt-surface"),n=i(".mt-keys"),s=i(".mt-tag"),o=i(".mt-who select"),c=i(".mt-note"),l={here:!1,pool:[],pieces:[],ink:[],fallen:new Set,lent:!1,tool:"move",ink0:"silver",picked:0,undo:[],loaded:!1},u=g=>g!=null&&t.lookups?t.lookups.hero(g):null,d=()=>l.pieces.map(g=>({...g,label:FS(u(g.hero)?.name)}));function h({instant:g=!1,save:b=!0}={}){e.table.pieces.set(d(),{instant:g}),e.table.ink(l.ink,l.fallen),e.table.pieces.pick(l.here?l.picked:-1),b&&!l.lent&&l.loaded?pf(globalThis.localStorage,l):b&&l.lent&&l.onInk?.(l.ink),_(),p(),document.body.dataset.table=`${l.pieces.length}:${l.ink.length}`}const v=()=>{l.undo.push(JSON.stringify({pieces:l.pieces,ink:l.ink})),l.undo.length>60&&l.undo.shift()};function y(){const{S:g,L:b}=t.see(Nr.lineup,{later:!l.here});if(l.pool=mf(g,g&&b),l.loaded&&l.pieces.length)return;const L=gf(globalThis.localStorage,l.pool);Object.assign(l,L),l.loaded=!!g,h({instant:!0,save:!1})}function _({move:g=!0}={}){n.children.length!==l.pieces.length&&(n.innerHTML=l.pieces.map((b,L)=>`<button type="button" class="mt-piece" data-i="${L}"></button>`).join("")),l.pieces.forEach((b,L)=>{const C=n.children[L],A=u(b.hero)?.name||"Hero";C.setAttribute("aria-label",`${A}, ${wd[b.team]}${b.dead?`, dead, back in ${b.respawn||0} seconds`:""}${b.x<0?", no position":""}${l.lent?"":". Arrow keys move it."}`),C.classList.toggle("t1",b.team===1),C.classList.toggle("on",L===l.picked),C.classList.toggle("marked",!!b.marked),C.classList.toggle("gone",b.x<0);const P=b.dead&&b.respawn?`${b.respawn}s`:"";C.textContent!==P&&(C.textContent=P)}),g&&m()}function m(){if(!l.here)return;l.pieces.forEach((b,L)=>{const C=n.children[L];if(!C)return;const A=e.table.spot(b.x,b.y,.05);C.style.transform=`translate(${A.x.toFixed(1)}px, ${A.y.toFixed(1)}px)`});const g=l.pieces[l.picked];if(g){const b=e.table.spot(g.x,g.y,.05);s.textContent=u(g.hero)?.name||"",s.style.transform=`translate(${b.x.toFixed(1)}px, ${(b.y-18).toFixed(1)}px)`}}function p(){const g=l.pieces[l.picked];i(".mt-team").textContent=g?wd[g.team]:"",i(".mt-who").classList.toggle("t1",g?.team===1);const b=l.pool.map(C=>[C,u(C).name]).sort((C,A)=>C[1].localeCompare(A[1])),L=b.map(([C,A])=>`<option value="${C}">${OS(A)}</option>`).join("");o.dataset.opts!==String(b.length)&&(o.innerHTML=L,o.dataset.opts=String(b.length)),g?.hero!=null&&(o.value=String(g.hero)),o.disabled=!g||!b.length||l.lent}function M(g,{focus:b=!1}={}){l.picked=g,e.table.pieces.pick(g),_(),p(),b&&n.children[g]?.focus()}function S(g){l.tool=g,r.dataset.tool=g,r.querySelectorAll(".mt-tool").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tool===g)))}let w=null;a.addEventListener("pointerdown",g=>{if(!l.here||e.moving){e.finish();return}const b=e.table.at(g.clientX,g.clientY);if(!b?.inside)return;g.preventDefault(),a.setPointerCapture(g.pointerId);const[L,C]=En(b.x,b.y);if(l.tool==="move"){const P=vf(l.pieces,L,C);if(P<0||l.lent)return;v(),M(P),e.table.pieces.hold(P),w={kind:"move",i:P,dx:l.pieces[P].x-L,dy:l.pieces[P].y-C},T(g);return}if(v(),l.tool==="erase"){w={kind:"erase",hit:!1},x(L,C);return}const A={k:l.tool,c:l.ink0,p:[[+L.toFixed(4),+C.toFixed(4)]]};l.ink.push(A),l.tool==="arrow"&&A.p.push(A.p[0].slice()),w=l.tool==="pin"?null:{kind:l.tool,m:A},h()});function T(g){const b=e.table.at(g.clientX,g.clientY);if(!b||!w)return;if(w.kind==="move"){const[I,O]=En(b.x+w.dx,b.y+w.dy);Object.assign(l.pieces[w.i],{x:I,y:O}),e.table.pieces.set(d()),m();return}const[L,C]=En(b.x,b.y);if(w.kind==="erase")return x(L,C);const A=w.m.p,P=A[A.length-1];w.kind==="arrow"?A[1]=[+L.toFixed(4),+C.toFixed(4)]:Math.hypot(L-P[0],C-P[1])>.004&&A.push([+L.toFixed(4),+C.toFixed(4)]),e.table.ink(l.ink,l.fallen)}function x(g,b){const L=_f(l.ink,g,b);L>=0&&(l.ink.splice(L,1),w.hit=!0,e.table.ink(l.ink,l.fallen))}a.addEventListener("pointermove",g=>w&&T(g));const f=()=>{w&&(w.kind==="move"&&e.table.pieces.hold(-1),w.kind==="erase"&&!w.hit&&l.undo.pop(),w=null,h())};return a.addEventListener("pointerup",f),a.addEventListener("pointercancel",f),n.addEventListener("keydown",g=>{const b=g.target.closest(".mt-piece"),L={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[g.key];if(!b||!L||l.lent)return;g.preventDefault();const C=+b.dataset.i,A=l.pieces[C],P=g.shiftKey?.05:.012;v(),[A.x,A.y]=En(A.x+L[0]*P,A.y+L[1]*P),l.picked!==C&&M(C),h(),c.textContent=`${u(A.hero)?.name||"Hero"} moved.`}),n.addEventListener("focusin",g=>{const b=g.target.closest(".mt-piece");b&&+b.dataset.i!==l.picked&&M(+b.dataset.i)}),n.addEventListener("click",g=>{const b=g.target.closest(".mt-piece");b&&M(+b.dataset.i)}),r.querySelector(".mt-bar").addEventListener("click",g=>{const b=g.target.closest("button");if(!b)return;if(b.dataset.tool)return S(b.dataset.tool);if(b.dataset.ink){l.ink0=b.dataset.ink,r.querySelectorAll(".mt-ink").forEach(C=>C.setAttribute("aria-pressed",String(C===b)));return}const L=b.dataset.act;if(L==="undo"){const C=l.undo.pop();if(!C)return void(c.textContent="Nothing to undo.");const A=JSON.parse(C);Object.assign(l,l.lent?{ink:A.ink}:A),c.textContent="Undone."}else if(L==="clear"){if(!l.ink.length)return;v(),l.ink=[],c.textContent="Ink cleared."}else if(L==="reset"){if(l.lent)return;v(),l.pieces=pc(l.pool),c.textContent="Pieces back in their rows."}h()}),o.addEventListener("change",()=>{const g=l.pieces[l.picked];g&&(v(),g.hero=Number(o.value),h())}),e.afterDraw.push(m),S("move"),y(),{show(g){g!==l.here&&(l.here=g,r.classList.toggle("away",!g),r.inert=!g,e.table.pieces.pick(g?l.picked:-1),g&&m())},refresh(){l.loaded||(y(),p(),_())},lend(g,{instant:b=!1}={}){if(g&&l.lent&&l.lentId===g.id){const L=(g.fallen||[]).join();l.pieces=g.pieces,e.table.pieces.set(d(),{instant:b}),L!==[...l.fallen].join()&&(l.fallen=new Set(g.fallen||[]),e.table.ink(l.ink,l.fallen)),_({move:!1});return}g?(l.saved??={pieces:l.pieces,ink:l.ink,undo:l.undo},Object.assign(l,{lent:!0,lentId:g.id,onInk:g.onInk,pieces:g.pieces,ink:g.ink||[],undo:[],fallen:new Set(g.fallen||[])})):l.saved&&Object.assign(l,l.saved,{lent:!1,lentId:null,onInk:null,saved:null,fallen:new Set}),r.classList.toggle("lent",l.lent),l.picked=Math.min(l.picked,l.pieces.length-1),h({save:!1,instant:!g})},adopt(){if(!l.lent||!l.saved)return;const g=l.pieces.filter(A=>A.x>=0),b=pc(l.pool),L=[0,1].flatMap(A=>{const P=g.filter(O=>O.team===A),I=l.pieces.filter(O=>O.team===A&&O.x<0);return b.filter(O=>O.team===A).map((O,G)=>P[G]?{team:A,hero:P[G].hero,x:P[G].x,y:P[G].y,dead:!1}:{...O,hero:I[G-P.length]?.hero??O.hero})}),C=l.ink;Object.assign(l,l.saved,{lent:!1,lentId:null,onInk:null,saved:null,fallen:new Set}),v(),Object.assign(l,{pieces:L,ink:JSON.parse(JSON.stringify(C))}),r.classList.remove("lent"),h()},get lent(){return l.lent}}}const BS=12,Yl=["Hidden King","Archmother"],vn=e=>String(e??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),_n=e=>`${Math.floor(e/60)}:${String(Math.floor(e%60)).padStart(2,"0")}`;function zS({office:e,table:t,host:r,go:i,back:a,plan:n}){const s=document.createElement("div");s.className="mb",s.hidden=!0,s.setAttribute("role","group"),s.setAttribute("aria-label","The match on the table"),r.append(s);const o={F:null,q:null,B:null,t:0,marks:new Set,here:!1,want:!1,raf:0,from:0,t0:0,H:null,address:null,back:null},c=p=>s.querySelector(p);function l(){const{B:p,F:M}=o,S=p.end,w=f=>(f/S*100).toFixed(2),T=p.kills.map(f=>`<i class="k k${f.by}" style="left:${w(f.t)}%"></i>`).join("")+p.fell.map(f=>`<i class="o o${f.by}" style="left:${w(f.t)}%"></i>`).join("")+p.boss.map(f=>`<i class="m m${f.by}" style="left:${w(f.t)}%"></i>`).join(""),x=Array.from({length:Math.floor(S/300)},(f,g)=>(g+1)*300).filter(f=>f<S-60).map(f=>`<span${f%600?' class="odd"':""} style="left:${w(f)}%">${_n(f)}</span>`).join("");s.innerHTML=`<h2 class="sr-only" tabindex="-1">Match ${vn(M.id)} on the map table</h2><div class="mb-head"><p class="mb-case"></p><button type="button" class="mb-take">To strategy board</button></div><div class="mb-read" aria-live="off"><span class="r0"><b data-r="k0">0</b> ${Yl[0]}</span><span class="mb-alive"><b data-r="a0">6</b>–<b data-r="a1">6</b> alive</span><span class="r1">${Yl[1]} <b data-r="k1">0</b></span><span class="mb-boss" data-r="boss"></span><span class="mb-lost" data-r="lost"></span></div><div class="mb-time"><div class="mb-steps"><button type="button" class="mb-play" data-jump="-1" aria-label="Last kill or structure" title="Last kill or structure"><i aria-hidden="true">⏮</i></button><button type="button" class="mb-play" data-act="play" aria-label="Play" title="Play (Space)"><i aria-hidden="true">▶</i></button><button type="button" class="mb-play" data-jump="1" aria-label="Next kill or structure" title="Next kill or structure"><i aria-hidden="true">⏭</i></button></div><div class="mb-track"><input type="range" min="0" max="${S}" step="1" value="0" aria-label="Match time"><div class="mb-ticks" aria-hidden="true">${T}</div><div class="mb-mins" aria-hidden="true">${x}</div></div><output class="mb-clock">0:00</output></div>`}function u(){const p=mc[o.q.c],M=o.B.people.filter(S=>o.marks.has(S.slot)).map(S=>`<b class="t${S.team}">${vn(o.H(S.hero)?.name||"Hero")}${d(S.slot)?` (${vn(d(S.slot))})`:""}</b>`).join("");c(".mb-case").innerHTML=p?`<span class="what">${vn(p[0])}</span><span class="at">${_n(o.q.t)}</span>${M?`<span class="who">${M}</span>`:""}`:M?`<span class="who">${M}</span>`:""}const d=p=>o.F.teams.flatMap(M=>M.players).find(M=>M.slot===p)?.name||"";function h(p,{instant:M=!1,write:S=!0}={}){const w=o.B;p=Math.max(0,Math.min(w.end,p)),o.t=p;const T=Xf(w,p);o.here&&t.lend({id:o.F.id,ink:t.lent?null:xf(globalThis.localStorage,o.F.id),onInk:g=>yf(globalThis.localStorage,o.F.id,g),fallen:T.fallen,pieces:T.pieces.map(g=>({team:g.team,hero:g.hero,x:g.x??-1,y:g.y??-1,dead:g.dead,respawn:g.respawn,marked:o.marks.has(g.slot)}))},{instant:M});const x=c(".mb-track input");x.value=T.t,x.setAttribute("aria-valuetext",_n(T.t)),c(".mb-clock").textContent=_n(T.t);const f=(g,b)=>{const L=s.querySelector(`[data-r="${g}"]`);L.textContent!==String(b)&&(L.textContent=b)};f("k0",T.kills[0]),f("k1",T.kills[1]),f("a0",T.alive[0]),f("a1",T.alive[1]),f("boss",T.boss.length?`Mid Boss: ${T.boss.map(g=>`${Yl[g.by]} ${_n(g.t)}`).join(", ")}`:""),f("lost",T.lost.length?`No position: ${T.lost.map(g=>o.H(w.people.find(b=>b.slot===g).hero)?.name||"Hero").join(", ")}`:""),document.body.dataset.matchAt=String(T.t),S&&!o.raf&&history.replaceState(history.state,"",o.address({t:T.t,m:[...o.marks],c:o.q.c}))}function v(){if(!o.raf)return;cancelAnimationFrame(o.raf),o.raf=0;const p=c('[data-act="play"]');p.classList.remove("on"),p.setAttribute("aria-label","Play"),p.querySelector("i").textContent="▶",o.here&&h(Math.round(o.t))}function y(){if(o.raf)return v();o.t0=o.t>=o.B.end?0:o.t,o.from=performance.now();const p=c('[data-act="play"]');p.classList.add("on"),p.setAttribute("aria-label","Pause"),p.querySelector("i").textContent="❚❚";const M=S=>{if(!o.here)return v();const w=o.t0+(S-o.from)/1e3*BS;o.raf=requestAnimationFrame(M),h(w,{instant:!0}),w>=o.B.end&&v()};o.raf=requestAnimationFrame(M)}const _=p=>{v(),h(jf(o.B,Math.round(o.t),p))};s.addEventListener("input",p=>{p.target.matches(".mb-track input")&&(v(),h(Number(p.target.value)))}),s.addEventListener("click",p=>{const M=p.target.closest("button, a");if(M){if(M.dataset.jump)return _(Number(M.dataset.jump));if(M.dataset.act==="play")return y();if(M.classList.contains("mb-take"))return v(),t.adopt(),o.here=!1,n();M.classList.contains("mb-back")&&!p.metaKey&&!p.ctrlKey&&!p.shiftKey&&p.button===0&&(p.preventDefault(),a())}}),window.addEventListener("keydown",p=>{if(!o.here||s.hidden||p.altKey||p.ctrlKey||p.metaKey)return;const M=p.target.closest?.("input, select, textarea, .mt-piece");if(p.key===" "&&!(M&&!M.matches(".mb-track input"))&&!p.target.closest?.("button, a"))return p.preventDefault(),y();(p.key==="ArrowLeft"||p.key==="ArrowRight")&&!M?(p.preventDefault(),v(),h(Math.round(o.t)+(p.key==="ArrowRight"?1:-1)*(p.shiftKey?10:1))):(p.key==="PageDown"||p.key==="PageUp")&&(!M||M.matches(".mb-track input"))&&(p.preventDefault(),_(p.key==="PageDown"?1:-1))});function m(){const p=o.want&&!!o.B;s.hidden=!(o.want&&o.F),p!==o.here&&(o.here=p,p?(h(o.t,{instant:!0,write:!1}),requestAnimationFrame(()=>c(".mb-track input")?.focus({preventScroll:!0}))):(v(),t.lent&&t.lend(null)))}return{open(p,M,{back:S,lookups:w,addressOf:T}){const x=o.F===p&&o.B;if(Object.assign(o,{F:p,q:M,H:w.hero,address:T,back:S,marks:new Set(M.m)}),!p.board){s.innerHTML=`<p class="mb-none">This match's data has no positions to lay out. <a class="mb-back" href="${vn(S)}">Back to the file</a></p>`,o.B=null;return}v(),(!x||o.B!==p.board)&&(o.B=p.board,l()),u(),o.here?h(M.t,{instant:!x,write:!1}):(o.t=M.t,m())},named(p){o.H=p.hero,o.B&&u()},show(p){o.want=p,m()},get t(){return o.t}}}const Kl=()=>innerWidth<innerHeight,GS=e=>/^https:\/\//.test(e.icon||"")?`<img src="${Na(e.icon)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:"";matchMedia("(hover: hover) and (pointer: fine)");function HS({office:e,caseFile:t,root:r,go:i,open:a}){r.innerHTML='<h2 class="sr-only" tabindex="-1">The evidence shelf: every item in a tagged bag</h2><div class="ev-panel"><div class="ev-filters"></div><form class="ev-find" role="search"><label><span>Find an item</span><input type="search" name="find" autocomplete="off" spellcheck="false" placeholder="find by name"></label></form><button type="button" class="ev-hook">Take the list off the hook</button><p class="ev-count" role="status"></p></div><div class="ev-bags" role="list" aria-label="Evidence bags, by type and tier"></div><div class="ev-card" aria-live="polite" hidden></div><button type="button" class="ev-clip" tabindex="-1" aria-hidden="true" title="The register: every item, by the numbers"></button><article class="ev-list line-sheet" aria-label="The full list of items" hidden></article>';const n=S=>r.querySelector(S),s=n(".ev-bags"),o=n(".ev-card"),c=n(".ev-list"),l=n("input"),u=n(".ev-count"),d={here:!1,address:Da(""),rows:[],order:[],from:null,pointed:-1,focusNext:!1,tapped:-1},h=()=>t.see(Nr.shelf,{later:!d.here});function v(){const{S,L:w}=h();!S||S===d.from||(d.from=S,d.rows=wf(S,w.item),d.order=bf(d.rows).filter(T=>Kr.some(x=>x.k===T.slot)&&wn.some(x=>x.k===String(T.tier))),e.shelf.set(d.order.map(T=>({name:T.name,mark:Kr.find(x=>x.k===T.slot).mark,roman:wn.find(x=>x.k===String(T.tier)).roman,price:(T.cost||0).toLocaleString("en-US"),bay:Kr.findIndex(x=>x.k===T.slot),row:Number(T.tier)-1}))),s.innerHTML=d.order.map((T,x)=>`<a role="listitem" class="ev-bag" href="${Na(gc(T))}" data-i="${x}" tabindex="${x?-1:0}" aria-label="${Na(T.name)}, ${Na(Kr.find(f=>f.k===T.slot).label)}, tier ${wn.find(f=>f.k===String(T.tier)).roman}, ${(T.cost||0).toLocaleString("en-US")} souls"><span class="ev-in" aria-hidden="true">${GS(w.item(T.item_id))}<span class="ev-name">${Na(T.name)}</span></span></a>`).join(""),y(),d.pointed=-1,_())}function y(){const S=[...s.querySelectorAll(".ev-name")],w=document.createElement("div");w.className="ev-ruler",w.innerHTML=S.map(x=>`<span class="ev-name">${x.innerHTML}</span>`).join(""),r.append(w);const T=[...w.children].map(x=>x.getBoundingClientRect().width/100);w.remove(),S.forEach((x,f)=>{x.style.setProperty("--em",Math.max(3,T[f]).toFixed(2)),x.parentElement.classList.toggle("long",T[f]>8.5),x.classList.toggle("narrow",T[f]>9.5)})}function _(){const S=d.address;e.shelf.light((x,f)=>$s(d.order[f],S));const w=d.order.filter(x=>$s(x,S)).length;u.textContent=d.order.length?`${w} of ${d.order.length} items on the shelf`:h().status==="none"?"No item numbers came in. Reload the page to ask again.":"Bringing the evidence in…",n(".ev-filters").innerHTML=Tf(S),[...s.children].forEach((x,f)=>x.classList.toggle("out",!$s(d.order[f],S)));const T=Kr.findIndex(x=>x.k===S.slot);if(e.shelf.frame(T>=0?T:Kl()?d.pointed>=0?Kr.findIndex(x=>x.k===d.order[d.pointed].slot):0:null),l.value!==S.find&&document.activeElement!==l&&(l.value=S.find),S.find&&p(S.find,!1),c.hidden=!S.list,r.classList.toggle("listed",S.list),n(".ev-hook").textContent=S.list?"Hang the list back up":"Take the list off the hook",n(".ev-hook").setAttribute("aria-expanded",String(S.list)),S.list){const x=c.querySelector(".list-scroll")?.scrollLeft||0;c.innerHTML=d.rows.length?Ef(d.rows,S,d.from.general?.window?.days??7):'<p class="nothing">No item numbers came in. Reload the page to ask again.</p>';const f=c.querySelector(".list-scroll");f&&(f.scrollLeft=x)}e.render()}function m(S){if(S!==d.pointed){if(d.pointed=S??-1,e.shelf.point(S),d.pointed<0){o.hidden=!0;return}o.innerHTML=Sf(d.order[S]),o.hidden=!1,Kl()&&d.address.slot==="all"&&e.shelf.frame(Kr.findIndex(w=>w.k===d.order[S].slot)),[...s.children].forEach((w,T)=>w.tabIndex=T===S?0:-1)}}function p(S,w){const T=Mf(d.order,S),x=T?d.order.indexOf(T):-1;l.closest("form").classList.toggle("missing",!!S.trim()&&x<0),!(x<0)&&(m(x),w&&s.children[x]?.focus({preventScroll:!0}))}s.addEventListener("pointermove",S=>{const w=S.target.closest(".ev-bag");w&&S.pointerType==="mouse"&&m(Number(w.dataset.i))}),s.addEventListener("pointerout",S=>{S.pointerType==="mouse"&&!S.relatedTarget?.closest?.(".ev-bag")&&m(null)}),s.addEventListener("focusin",S=>{const w=S.target.closest(".ev-bag");w&&m(Number(w.dataset.i))}),s.addEventListener("click",S=>{const w=S.target.closest(".ev-bag");if(!w||S.ctrlKey||S.metaKey||S.shiftKey||S.button)return;S.preventDefault();const T=Number(w.dataset.i);if(S.pointerType==="touch"&&d.tapped!==T){d.tapped=T,m(T);return}d.tapped=-1,m(null),a(gc(d.order[T]),e.shelf.from(T))}),s.addEventListener("keydown",S=>{const w=d.pointed;if(w<0||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(S.key))return;S.preventDefault();const T=d.order[w],x=g=>d.order.filter(b=>b.slot===T.slot&&b.tier===g);let f=null;if(S.key==="ArrowLeft"||S.key==="ArrowRight")f=d.order[w+(S.key==="ArrowRight"?1:-1)];else if(S.key==="Home"||S.key==="End")f=S.key==="Home"?d.order[0]:d.order[d.order.length-1];else{const g=x(T.tier+(S.key==="ArrowDown"?1:-1)),b=x(T.tier).indexOf(T);f=g[Math.min(b,g.length-1)]}f&&s.children[d.order.indexOf(f)].focus({preventScroll:!0})}),l.addEventListener("input",()=>{p(l.value,!1),i(js({...d.address,find:l.value.trim()}),{step:!1})}),n(".ev-find").addEventListener("submit",S=>{S.preventDefault(),p(l.value,!0)});const M=()=>{d.focusNext=!0,i(js({...d.address,list:!d.address.list}),{step:!d.address.list})};return n(".ev-hook").addEventListener("click",M),n(".ev-clip").addEventListener("click",M),r.addEventListener("click",S=>{const w=S.target.closest("a[data-turn]");w&&(S.preventDefault(),i(w.getAttribute("href"),{step:!1}))}),e.afterDraw.push(()=>{const S=d.here&&e.info.place==="shelf"&&!e.info.moving;if(r.classList.contains("away")===S&&(r.classList.toggle("away",!S),r.inert=!S),!S)return;const w=e.shelf.spots();w.bags.forEach((f,g)=>{const b=s.children[g];if(!b)return;const L=Math.min(f[0].x,f[3].x),C=Math.max(f[1].x,f[2].x),A=Math.min(f[0].y,f[1].y),P=Math.max(f[2].y,f[3].y);b.style.transform=`translate(${L.toFixed(1)}px, ${A.toFixed(1)}px)`,b.style.width=`${(C-L).toFixed(1)}px`,b.style.height=`${(P-A).toFixed(1)}px`,b.hidden=C<0||L>innerWidth});const[T,,x]=w.clip;if(Object.assign(n(".ev-clip").style,{transform:`translate(${T.x.toFixed(1)}px, ${T.y.toFixed(1)}px)`,width:`${(x.x-T.x).toFixed(1)}px`,height:`${(x.y-T.y).toFixed(1)}px`}),d.pointed>=0&&!o.hidden&&!Kl()){const f=w.bags[d.pointed],g=o.getBoundingClientRect(),b=(f[0].x+f[1].x)/2,L=Math.min(f[0].y,f[1].y),C=Math.max(f[2].y,f[3].y),A=Math.max(8,Math.min(innerWidth-g.width-8,b-g.width/2)),P=L-g.height-14>70?L-g.height-14:Math.min(innerHeight-g.height-8,C+14);o.style.transform=`translate(${A.toFixed(0)}px, ${P.toFixed(0)}px)`}else o.style.transform="";d.focusNext&&(d.focusNext=!1,(d.address.list?c.querySelector("h2"):n("h2"))?.focus({preventScroll:!0}))}),{show(S,w){const T=d.here,x=d.address;if(d.here=S,!S){m(null);return}d.address=Da(w),v(),(!T||x.list!==d.address.list)&&(d.focusNext=!0),_()},refresh(){d.here&&(h().S!==d.from||!d.from)&&(v(),_())},get rows(){return d.order},bagOf(S){v();const w=d.order.findIndex(x=>x.slug===S);if(w<0)return null;const T=d.order[w];return{i:w,name:T.name,mark:Kr.find(x=>x.k===T.slot).mark,from:e.shelf.from(w)}}}}const VS=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button,WS=58;function qS({office:e,caseFile:t,root:r,go:i,reduced:a}){r.innerHTML=`<h2 class="sr-only" tabindex="-1">The wire: the pros' report</h2><article class="wr-strip" aria-label="The report on the pros"><div class="wr-feed" tabindex="0"></div></article><div class="wr-keys"></div>`;const n=_=>r.querySelector(_),s=n(".wr-strip"),o=n(".wr-feed"),c=n(".wr-keys"),l={here:!1,address:vc(""),printed:"",builds:void 0,look:null,from:null,asked:0,focusNext:!1,feedNext:!1},u=()=>t.see(Nr.pros(l.address.c)),d=_=>{const{L:m}=u(),p=l.builds&&l.look||m;return Cf(_,l.address,{builds:l.builds,H:p.hero,I:m.item,A:p.ability})};async function h(_){const m=++l.asked;l.builds=void 0;const p=await Lf(t,_).catch(()=>({list:null,look:u().L}));if(m!==l.asked||!l.here)return;l.builds=p.list,l.look=p.look;const M=d(_),S=document.createElement("template");S.innerHTML=M;const w=S.content.querySelector(".wr-wins"),T=o.querySelector(".wr-wins");w&&T?(T.replaceWith(w),l.printed=M):v({refeed:!1})}function v({refeed:_}){const{S:m,L:p,status:M}=u(),S=m?_c(m,p,l.address):null;l.from=m;let w;if(S?w=d(S):w=`<p class="nothing" role="status">${M==="none"?"The wire is silent: no data came in. Reload the page to ask again.":"Waiting for the wire…"}</p>`,c.innerHTML=S?Rf(S,l.address):"",w===l.printed&&!_)return S;const T=o.scrollTop;return o.innerHTML=w,l.printed=w,_?(o.scrollTop=0,s.classList.remove("feeding"),s.offsetWidth,a()||s.classList.add("feeding"),e.wire.feed()):o.scrollTop=T,S}function y(){const _=v({refeed:!0});_&&_.matches&&h(_)}return e.afterDraw.push(()=>{const _=l.here&&e.info.place==="wire"&&!e.info.moving;if(r.classList.contains("away")===_&&(r.classList.toggle("away",!_),r.inert=!_,_&&l.feedNext&&(l.feedNext=!1,y())),!_)return;const m=e.wire.spots(),p=(m.strip[2].y+m.strip[3].y)/2,M=(m.strip[0].y+m.strip[1].y)/2,S=Math.max(.1,Math.min(1,(p-WS)/Math.max(1,p-M))),w=S<1?e.wire.spots(S):m;cr(s,w.strip);const T=w.keys,x=Math.min(T[0].x,T[3].x),f=Math.max(T[1].x,T[2].x),g=(x+f)/2,b=Math.min(innerWidth-16,Math.max(300,f-x+80));Object.assign(c.style,{left:`${Math.max(8,Math.min(innerWidth-b-8,g-b/2))}px`,width:`${b}px`,top:`${Math.min(innerHeight-c.offsetHeight-8,(T[0].y+T[2].y)/2)}px`}),l.focusNext&&(l.focusNext=!1,(matchMedia("(hover: hover)").matches?o:n("h2")).focus({preventScroll:!0}))}),r.addEventListener("click",_=>{const m=_.target.closest("button[data-copy]");if(m){navigator.clipboard?.writeText(m.dataset.copy).then(()=>m.textContent="Copied",()=>m.textContent="Select it");return}if(_.target.closest(".retry")){const{S,L:w}=u(),T=S?_c(S,w,l.address):null;return T&&(l.builds=void 0,v({refeed:!1}),h(T))}const p=_.target.closest("a[href^='#/']");if(!p||!VS(_))return;_.preventDefault();const M=p.getAttribute("href");i(M,{step:!M.startsWith("#/pro")})}),{show(_,m){const p=l.here,M=l.address;if(l.here=_,!_){l.asked++;return}l.address=vc(m);const S=l.address;p?M.c!==S.c||M.range!==S.range||M.hero!==S.hero?(l.asked++,(u().S||u().status==="none")&&y()):v({refeed:!1}):(l.focusNext=!0,l.feedNext=!0,e.info.place==="wire"&&!e.info.moving&&!r.classList.contains("away")&&(l.feedNext=!1,y())),e.render()},refresh(){const{S:_,status:m}=u();l.here&&(_||m==="none")&&(!_||_!==l.from)&&y()},address:()=>Af(l.address)}}const XS=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button;function jS({office:e,caseFile:t,root:r,go:i,open:a,reduced:n}){r.innerHTML=`<h2 class="sr-only" tabindex="-1">The wanted wall: the ranked ladder</h2><div class="wt-posters">${Array.from({length:yc},()=>'<div class="wt-spot"></div>').join("")}</div><article class="wt-list" aria-label="The ladder"><div class="wt-sheet" tabindex="0"></div></article><div class="wt-keys"></div>`;const s=M=>r.querySelector(M),o=[...r.querySelectorAll(".wt-spot")],c=s(".wt-list"),l=s(".wt-sheet"),u=s(".wt-keys");function d(){const M=u.querySelector(".wt-regions"),S=M?.querySelector("[aria-current]");if(!M||M.scrollWidth<=M.clientWidth)return;const w=S?S.getBoundingClientRect().right-M.getBoundingClientRect().left+M.scrollLeft:0;M.scrollLeft=w>M.clientWidth?w-M.clientWidth+8:0}const h={here:!1,address:xc(""),got:null,S:null,from:null,key:"",asked:0,focusNext:!1,printed:""},v=()=>t.see(h.address.hero?Nr.people:Nr.ladder(h.address.region)),y=M=>`${M.region}|${M.hero||""}`;function _(){const M=t.lookups;if(!M){l.innerHTML=`<p class="nothing" role="status">${v().status==="none"?"No data came in. Reload the page to ask again.":"Reading the ladder…"}</p>`;return}const S=h.address;u.innerHTML=Df(S,{L:M,hero:S.hero?M.heroBySlug(S.hero)??null:null}),d();const w=h.got?Nf(h.S,h.got,S):null,T=If(S,w,M.hero);o.forEach((f,g)=>{const b=w?.posters[g];f.innerHTML=b?Uf(b,g,{H:M.hero,where:T}):"",f.classList.toggle("bare",!b)});const x=w?Of(w,S,{H:M.hero,where:T}):`<p class="nothing" role="status">Reading the ${T} ladder…</p>`;if(x!==h.printed){const f=l.scrollTop;l.innerHTML=x,l.scrollTop=h.got&&h.printedPage===S.page&&h.printedKey===h.key?f:0,h.printed=x,h.printedPage=S.page,h.printedKey=h.key}}async function m(){const M=++h.asked;h.key=y(h.address),h.got=null,_(),n()||e.wanted.flap(),r.classList.add("changing");const{got:S,S:w}=await Sc(t,h.address);M===h.asked&&(Object.assign(h,{got:S,S:w,from:v().S}),_(),r.classList.remove("changing"),e.render())}async function p(){const M=++h.asked;h.from=v().S;const{got:S,S:w}=await Sc(t,h.address);M!==h.asked||!S||(Object.assign(h,{got:S,S:w}),_(),e.render())}return e.afterDraw.push(()=>{const M=h.here&&e.info.place==="wanted"&&!e.info.moving;if(r.classList.contains("away")===M&&(r.classList.toggle("away",!M),r.inert=!M),!M)return;r.classList.toggle("flapping",e.wanted.flapping);const S=e.wanted.spots();o.forEach((f,g)=>cr(f,S[g])),cr(c,S[S.length-1]);const w=c.getBoundingClientRect(),T=w.bottom-u.getBoundingClientRect().top,x=T>0?`${Math.ceil((T+12)*c.offsetHeight/Math.max(1,w.height))}px`:"";l.style.paddingBottom!==x&&(l.style.paddingBottom=x),h.focusNext&&(h.focusNext=!1,(matchMedia("(hover: hover)").matches?l:s("h2")).focus({preventScroll:!0}))}),r.addEventListener("click",M=>{if(M.target.closest(".retry"))return t.cache.forget(`lb-${h.address.region}-${h.got?.hero??null}`),m();const S=M.target.closest("a[href^='#/']");if(!S||!XS(M))return;M.preventDefault();const w=S.getAttribute("href"),T=w.match(/^#\/player\/(\d+)$/)?.[1];if(T){const x=o.findIndex(f=>f.contains(S));return a(Number(T),e.wanted.point(x<0?yc:x))}i(w,{step:!w.startsWith("#/leaderboard")})}),r.addEventListener("change",M=>{M.target.matches(".wt-hero select, .wt-pages select")&&i(M.target.value,{step:!1})}),{show(M,S){const w=h.here;h.here=M,M&&(h.address=xc(S),w||(h.focusNext=!0),!h.got||y(h.address)!==h.key||!w&&h.got.error?m():_(),e.render())},refresh(){h.here&&(h.got&&v().S!==h.from?p():!h.got&&!r.classList.contains("changing")?m():_())},address:()=>Pf(h.address)}}const $S=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button,YS=56,KS=22;function ZS({office:e,caseFile:t,root:r,go:i,reduced:a}){r.innerHTML='<h2 class="sr-only" tabindex="-1">The typewriter: the patch notes</h2><article class="tw-sheet" aria-label="The patch in the typewriter"><div class="tw-page" tabindex="0" aria-live="polite"></div></article><button type="button" class="tw-more" aria-expanded="false">Older patches</button><nav class="tw-pile" aria-label="Older patches"></nav>';const n=y=>r.querySelector(y),s=n(".tw-sheet"),o=n(".tw-page"),c=n(".tw-pile"),l=n(".tw-more"),u={here:!1,address:Mc(""),list:null,failed:"",asked:0,typed:"",from:null,focusNext:!1,feedNext:!1};async function d(){const y=++u.asked;u.failed="";try{const m=await wc(t);if(y!==u.asked)return;u.list=m,u.from=t.see(Nr.patches).S}catch(m){if(y!==u.asked)return;u.list=null,u.failed=m?.message||"no answer"}const _=!r.classList.contains("away");_&&(u.feedNext=!1),v({feed:_})}function h(){o.classList.contains("typing")&&(o.classList.remove("typing"),e.typewriter.stop())}function v({feed:y}){const _=t.lookups,m=u.list;let p;u.failed?p=`<p class="nothing" role="status">Could not load the patch notes (${u.failed.replace(/[<>&"]/g,"")}).</p><button type="button" class="retry">Try again</button>`:m?m.length?p=kf(m[Math.min(u.address.p,m.length-1)],_?Bf(_):null):p='<p class="nothing" role="status">No patch notes came in.</p>':p='<p class="nothing" role="status">Rolling in the paper…</p>',c.innerHTML=m?.length?zf(m,Math.min(u.address.p,m.length-1)):"",l.hidden=!m?.length,!(p===u.typed&&!y)&&(o.innerHTML=p,u.typed=p,o.scrollTop=0,o.querySelectorAll("li").forEach((M,S)=>M.style.setProperty("--i",Math.min(S,KS))),o.classList.remove("typing"),y&&m?.length&&!a()&&(o.offsetWidth,o.classList.add("typing"),e.typewriter.feed()))}return e.afterDraw.push(()=>{const y=u.here&&e.info.place==="typewriter"&&!e.info.moving;if(r.classList.contains("away")===y&&(r.classList.toggle("away",!y),r.inert=!y,y&&u.feedNext&&(u.list||u.failed)&&(u.feedNext=!1,v({feed:!0}))),!y)return;o.classList.contains("typing")&&!e.typewriter.feeding&&setTimeout(()=>!e.typewriter.feeding&&o.classList.remove("typing"),120);const _=e.typewriter.spots(),m=(_.sheet[2].y+_.sheet[3].y)/2,p=(_.sheet[0].y+_.sheet[1].y)/2,M=Math.max(.1,Math.min(1,(m-YS)/Math.max(1,m-p))),S=M<1?e.typewriter.spots(M):_;cr(s,S.sheet);const w=innerWidth<innerHeight;r.classList.toggle("narrow",w),w?c.style.transform=c.style.width=c.style.height="":(cr(c,S.pile),r.classList.remove("open"),l.setAttribute("aria-expanded","false")),u.focusNext&&(u.focusNext=!1,(matchMedia("(hover: hover)").matches?o:n("h2")).focus({preventScroll:!0}))}),o.addEventListener("pointerdown",h),r.addEventListener("keydown",y=>y.key!=="Escape"&&y.key!=="Tab"&&h()),l.addEventListener("click",()=>{const y=r.classList.toggle("open");l.setAttribute("aria-expanded",String(y)),y&&c.querySelector("a")?.focus()}),r.addEventListener("click",y=>{if(y.target.closest(".retry"))return d();const _=y.target.closest("a[href^='#/']");if(!_||!$S(y))return;y.preventDefault();const m=_.getAttribute("href");r.classList.remove("open"),i(m,{step:!m.startsWith("#/patches")})}),{show(y,_){const m=u.here,p=u.address;if(u.here=y,!y){u.asked++;return}u.address=Mc(_),m?p.p!==u.address.p&&v({feed:!0}):(u.focusNext=!0,u.feedNext=!0,u.list=null,u.typed="",u.failed="",v({feed:!1}),d()),e.render()},refresh(){if(!u.here||!u.list)return;const{S:y}=t.see(Nr.patches);y!==u.from&&(u.from=y,wc(t).then(_=>{u.list=_,v({feed:!1})}).catch(()=>{}))},address:()=>Ff(u.address)}}const JS=e=>!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button;function QS({office:e,root:t,open:r}){let i=[],a="",n=0,s=null;function o(){n=e.cases.slots,i=Hf().slice(0,n);const u=i.length?Vf(i):"";if(u!==a){const d=t.contains(document.activeElement)?document.activeElement.getAttribute("href"):null;t.innerHTML=a=u,d&&t.querySelector(`[href="${CSS.escape(d)}"]`)?.focus({preventScroll:!0})}e.cases.set(i.length,i.findIndex(d=>d.path===s))}const c=u=>u.target.closest?.(".cs-case"),l=u=>e.cases.point(c(u)?Number(c(u).dataset.i):-1);return t.addEventListener("pointerover",u=>u.pointerType==="mouse"&&l(u)),t.addEventListener("pointerleave",()=>e.cases.point(-1)),t.addEventListener("focusin",l),t.addEventListener("focusout",()=>e.cases.point(-1)),t.addEventListener("click",u=>{const d=c(u);if(!d||!JS(u))return;u.preventDefault();const h=Number(d.dataset.i);s=i[h].path,e.cases.point(-1),r(d.getAttribute("href"),h)}),window.addEventListener("storage",u=>(u.key===Gf||u.key===null)&&o()),e.afterDraw.push(()=>{e.cases.slots!==n&&o();const u=e.info.place==="board"&&!e.info.moving&&!e.folder.moving&&i.length>0;if(t.classList.toggle("away",!u),!u)return;const d=e.cases.spots();cr(t.querySelector(".cs-title"),d.lip),t.querySelectorAll(".cs-case").forEach((h,v)=>cr(h,d.folders[v]))}),o(),{show(u){u==="board"&&o()}}}const eM={"":"board",players:"cabinet",desk:"desk",player:"desk",heroes:"lineup",hero:"desk",matches:"projector",match:"desk",board:"table",items:"shelf",item:"desk",pro:"wire",leaderboard:"wanted",patches:"typewriter"},yn={board:"#/",cabinet:"#/players",desk:"#/desk",lineup:"#/heroes",projector:"#/matches",table:"#/board",shelf:"#/items",wire:"#/pro",wanted:"#/leaderboard",typewriter:"#/patches"};function xn(){return Gs()?"table":eM[location.hash.replace(/^#\/?/,"").split(/[/?]/)[0]]??"board"}function Zl(){const e=location.hash.match(/^#\/players\/(.+)$/);if(!e)return null;try{return decodeURIComponent(e[1]).trim()||null}catch{return e[1]}}function bd(){const[,e,t]=location.hash.match(/^#\/(player|hero|match|item)\/([^?]+)/)||[];if(e==="match")return{kind:e,key:t,query:ur()};if(e==="player")return/^\d+/.test(t)?{kind:e,key:parseInt(t,10),query:ur()}:null;try{return e?{kind:e,key:decodeURIComponent(t).toLowerCase(),query:ur()}:null}catch{return null}}const ur=()=>location.hash.split("?")[1]||"",Gs=()=>/^#\/match\/[^?]+\?(.*&)?tab=board(&|$)/.test(location.hash);function Jl(){const e=bn(ur());return xn()==="lineup"&&e.list?e.rank:null}function tM(){const e=bd();if(e?.kind==="hero")return qs({rank:Wf(e.query).rank});if(e?.kind==="match"&&Gs()){const t=bc(e.query);return fc(e.key,t,{tab:qf(t),p:t.p,tu:t.tu,dm:t.dm})}return e?.kind==="match"?Tn(Xs(e.query)):e?.kind==="item"?yn.shelf:Jl()!=null?qs({rank:Jl()}):xn()==="shelf"&&Da(ur()).list?js({...Da(ur()),list:!1}):e||Zl()!=null?yn.cabinet:yn.board}const Ql=document.getElementById("back"),rM=document.getElementById("site-home"),ec=document.getElementById("folder-sheet"),Ti=matchMedia("(prefers-reduced-motion: reduce)");function iM(e,t,r,i,a,n,s,o,c,l,u,d,h,v){let y=null,_=null;const m=g=>{const b=xn(),L=Zl(),C=bd();n.hold(C?.kind==="hero"?C.key:null,C?.query),a.show(C,{from:y,place:_,instant:g||Ti.matches}),y=_=null,b!=="board"&&r.hover(null),L!=null&&r.place==="drawer"||r.go(b,{instant:g||Ti.matches}),i.show(b,L,{instant:g}),n.show(b==="lineup",ur(),{instant:g}),s.show(b==="projector",ur()),o.show(b==="table"),l.show(b==="shelf",ur()),u.show(b==="wire",ur()),d.show(b==="wanted",ur()),h.show(b==="typewriter",ur()),c.show(Gs()),v.show(b),Ac(ec),Ql.hidden=b==="board",t(),document.body.dataset.data=e.info.status,rM.hidden=b!=="board",Ql.innerHTML=Gs()?`&larr; Back to ${mc[bc(ur()).c]?.[0].toLowerCase()||"the file"}`:Jl()!=null||b==="shelf"&&Da(ur()).list?"&larr; Hang the list up":C?.kind==="item"?"&larr; Put the bag back":C?"&larr; Put the file away":L!=null?"&larr; Shut drawer":"&larr; Board",document.body.dataset.place=b},p=g=>{g!==xn()&&(history.pushState({office:!0},"",yn[g]),m(!1))},M=()=>{xn()!=="board"&&(history.state?.office?history.back():(history.replaceState(null,"",tM()),m(!1)))},S=g=>{const b="#/players/"+encodeURIComponent(g);if(location.hash===b)return i.retry();Zl()!=null?history.replaceState(history.state,"",b):history.pushState({office:!0},"",b),m(!1)},w=(g,b)=>{y=b,history.pushState({office:!0},"",`#/player/${g}`),m(!1)},T=(g,{step:b})=>{location.hash!==g&&(b?history.pushState({office:!0},"",g):history.replaceState(history.state,"",g),m(!1))};return window.addEventListener("hashchange",()=>{Tc(e,()=>m(!1)),m(!1)}),window.addEventListener("keydown",g=>{if(r.moving||r.folder.moving||r.line.moving&&g.key==="Escape"){r.finish(),g.key==="Escape"&&g.preventDefault();return}g.key==="Escape"&&M()}),Ql.addEventListener("click",M),Tc(e,()=>m(!0)),m(!0),{visit:p,searchFor:S,openFile:w,openItem:(g,b)=>{y=b,history.pushState({office:!0},"",g),m(!1)},openCase:(g,b)=>{_=b,history.pushState({office:!0},"",g),m(!1)},turnTo:T,leave:M}}function aM({host:e,caseFile:t,age:r}){let i=null,a=null,n=null;const s=x=>i?.(x.place),o=pS(e,{onPick:x=>{if(x.startsWith("lead:"))return s(Ec.find(f=>f.id===x.slice(5)));if(!(x===o.place&&(x==="lineup"||x==="projector"||x==="table"||x==="shelf"||x==="wire"||x==="wanted"||x==="typewriter"))){if(x==="cabinet"&&o.place!=="board"&&o.place!=="desk")return a?.focus();i?.(x)}}});mS(document.getElementById("leads"),o,Ec,s);const c=document.getElementById("air-sound");c.hidden=!1;const l=xS(c);o.onGo=x=>l.arrive(x),o.onTick=x=>l.tick(x),window.officeSounds=l.state;const u=document.getElementById("drawer-card");let d=null;a=MS({office:o,caseFile:t,card:u,inside:document.getElementById("drawer-open"),reduced:()=>Ti.matches,onPick:(x,{u:f,v:g})=>d?.openFile(x,o.drawerPoint(f,g))});const h=(x,f)=>d.turnTo(x,f),v=kS({office:o,caseFile:t,root:document.getElementById("table")});window.officeTable=v;const y=zS({office:o,table:v,host:document.getElementById("table"),go:h,back:()=>d.leave(),plan:()=>d.turnTo(yn.table,{step:!0})}),_=bS({office:o,sheet:ec,cover:document.getElementById("folder-cover"),go:h,named:()=>Ac(ec),kinds:{player:An("player",{caseFile:t,names:x=>a.nameOf(x)}),hero:An("hero",{caseFile:t}),match:An("match",{caseFile:t,board:y}),item:An("item",{caseFile:t,bagOf:x=>n?.bagOf(x)})}}),m=CS({office:o,caseFile:t,root:document.getElementById("lineup"),sheet:document.getElementById("line-sheet"),go:h,reduced:()=>Ti.matches,onPick:x=>_.ahead("hero",x)}),p=NS({office:o,caseFile:t,root:document.getElementById("projector"),go:h,reduced:()=>Ti.matches});n=HS({office:o,caseFile:t,root:document.getElementById("shelf"),go:h,open:(x,f)=>d.openItem(x,f)}),window.officeShelf=n;const M=qS({office:o,caseFile:t,root:document.getElementById("wire"),go:h,reduced:()=>Ti.matches}),S=jS({office:o,caseFile:t,root:document.getElementById("wanted"),go:h,reduced:()=>Ti.matches,open:(x,f)=>d.openFile(x,f)}),w=ZS({office:o,caseFile:t,root:document.getElementById("typewriter"),go:h,reduced:()=>Ti.matches}),T=QS({office:o,root:document.getElementById("cases"),open:(x,f)=>d.openCase(x,f)});return d=iM(t,r,o,a,_,m,p,v,y,n,M,S,w,T),window.officeMatch=y,i=d.visit,u.addEventListener("submit",x=>{x.preventDefault();const f=u.querySelector("input").value.trim();f&&d.searchFor(f)}),u.querySelector(".retry").addEventListener("click",()=>a.retry()),window.office=o.info,window.officeControl=o,window.officeDesk=_,document.body.dataset.office="ready",{refresh:()=>[m,_,p,v,n,M,S,w].forEach(x=>x?.refresh())}}export{aM as openRoom};
