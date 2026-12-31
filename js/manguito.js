// MANGUITO de proteção solar: tecido justo pintado e levantado 1,6 mm sobre a própria malha do braço. Dobra junto com o músculo e não pesa nada a mais.
//   const m = manguito({ THREE, ps, material, trama })   m.usa('#cor' ou '')
export function manguito({ THREE, ps, material, trama }) {
  const U = { uMang: { value: new THREE.Vector4(1, 1, 1, 0) }, tMan: { value: trama } }, v = q => `vec3(${q.x.toFixed(5)},${q.y.toFixed(5)},${q.z.toFixed(5)})`, J = k => ps.J[ps.i[k]], E = ps.medida ? ps.medida.s : 1;
  const L = J('maoL').distanceTo(J('anteL')), f = material.onBeforeCompile, k = material.customProgramCacheKey();
  material.onBeforeCompile = (s, r) => { f.call(material, s, r); Object.assign(s.uniforms, U);
    // vMg: x = metros até o punho (positivo no braço), y = volta em torno do antebraço, z = metros depois do cotovelo
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uMang;varying vec4 vMg;').replace('#include <begin_vertex>', `#include <begin_vertex>
{bool e=position.x>0.;vec3 c=e?${v(J('anteL'))}:${v(J('anteR'))},d=e?${v(ps.dir.anteL)}:${v(ps.dir.anteR)},b=e?${v(ps.dir.bracoL)}:${v(ps.dir.bracoR)},r=position-c;float t=dot(r,d),pu=${L.toFixed(4)}-t;vec3 q=r-(t>0.?d:b)*dot(r,t>0.?d:b);vec3 l=normalize(vec3(d.y,-d.x,0.));vMg=vec4(pu,atan(q.z,dot(q,l)),t,length(q));
transformed+=objectNormal*uMang.w*.0016*smoothstep(-.012,-.009,pu)*step(-.03,pu);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uMang;uniform sampler2D tMan;varying vec4 vMg;float gMan=0.;vec3 gMt=vec3(0.);')
      .replace('float roughnessFactor=clamp(gRel', `gMan=uMang.w*smoothstep(-.0112,-.0098,vMg.x);
if(gMan>0.){vec2 q=vec2(vMg.y*max(vMg.w,.02),vMg.z);gMt=texture2D(tMan,q*34.).xyz-.5;
float ba=smoothstep(.0085,.0095,vMg.x)*smoothstep(.0112,.0102,vMg.x),co=(1.-smoothstep(.0006,.0014,abs(vMg.y-1.9)*max(vMg.w,.02)));
vec3 c=uMang.rgb*(1.+.35*gMt.z)*(1.-.30*ba)*(1.-.28*co)*(.93+.14*texture2D(tMan,q*3.1).z);
diffuseColor.rgb=mix(diffuseColor.rgb,c,gMan);gRel=mix(gRel,vec4(mix(vec2(.5),gRel.xy,.55),.62,0.),gMan);gTr*=1.-gMan;}
float roughnessFactor=clamp(gRel`)
      .replace('gLisa=normal;', `if(gMan>0.){ // rugas do tecido na dobra do cotovelo e o degrau da barra no punho
vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);float z=vMg.z,nr=texture2D(tMan,vec2(vMg.y*.21,z*2.3)).z-.5,h=.0008*exp(-z*z/.0020)*(.35+.65*cos(vMg.y*.5+.4)*cos(vMg.y*.5+.4))*(sin(z*250.+4.*sin(vMg.y*1.3+z*22.)+1.5*nr)+.45*sin(z*390.+5.*sin(vMg.y*1.9+1.)))+.0007*smoothstep(-.0125,-.0095,vMg.x)-.0004*smoothstep(.0085,.0112,vMg.x)+.00018*sin(z*95.+2.*sin(vMg.y*2.+z*30.));
float hx=dFdx(h),hy=dFdy(h);vec3 a=cross(q1,normal),b=cross(normal,q0);float D=dot(q0,a);if(abs(D)>1e-14)normal=normalize(abs(D)*normal-sign(D)*(hx*a+hy*b)*gMan);}
gLisa=normal;`)
      .replace('d*=mix(vec3(1.),d,vec3(.14,.05,.03));', 'd*=mix(vec3(1.),d,vec3(.14,.05,.03));d=mix(d,vec3(clamp(a,0.,1.)),gMan);').replace('float fz=clamp(', 'float fz=(1.-gMan)*clamp(')
      .replace('reflectedLight.indirectDiffuse*=vec3(1.10,.985,.87);', 'gS*=1.-gMan;reflectedLight.indirectDiffuse*=mix(vec3(1.10,.985,.87),vec3(1.12),gMan);reflectedLight.directSpecular*=1.-.5*gMan;'); };
  material.customProgramCacheKey = () => k + 'Mg'; material.needsUpdate = true;
  const c = new THREE.Color();
  return { U, usa: cor => { if (!cor) { U.uMang.value.w = 0; return; } c.set(cor); U.uMang.value.set(c.r, c.g, c.b, 1); } };
}
