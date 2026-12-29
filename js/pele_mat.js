// PELE do pescador: um material para rosto, pescoço, antebraços e mãos. MIT.
//   materialPele({ THREE, fx, cor, relevo, vert, tom, chave })  -> material para malha com osso
//     cor     textura sRGB (atlas); relevo = pele_relevo.webp no mesmo atlas (RG inclinação, B aspereza, A luz que atravessa); sem relevo usa valores médios
//     vert(s) quem precisa somar formas (piscar, sorrir) no sombreador de pontos; comAo = a malha tem o atributo vAo
//     atravessa  luz que passa por dentro (orelha e nariz); desligada em braço e mão
//     tom     THREE.Color que multiplica a cor (para igualar a mão ao rosto)
export function materialPele({ THREE, fx, cor, relevo, vert, comAo = false, tom, chave = 'pelePescador', atravessa = !/raco|mao/i.test(chave) }) {
  const U = { tRel: { value: relevo || null }, uForca: { value: .38 }, uTom: { value: tom || new THREE.Color(1, 1, 1) }, uOleo: { value: 1 }, uMolhaP: { value: 0 } };
  const m = fx(new THREE.MeshStandardMaterial({ map: cor, roughness: .55, metalness: 0 }), s => {
    Object.assign(s.uniforms, U); vert && vert(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRel;uniform float uForca,uOleo,uMolhaP;uniform vec3 uTom;${comAo ? 'varying float vAo;' : ''}vec4 gRel;vec3 gLisa;float gTr;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb*=uTom;${relevo ? 'gRel=texture2D(tRel,vMapUv);' : 'gRel=vec4(.5,.5,.55,.1);'}gTr=${atravessa ? 'max(gRel.a-.1,0.)*1.11' : '0.'};`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRel.b+.05-.20*uMolhaP,.25,.9);')
      // relevo: a inclinação foi tirada da foto; aqui vira direção da superfície sem precisar de tangente na malha
      .replace('#include <normal_fragment_maps>', `gLisa=normal;${relevo ? `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 p1=cross(q1,normal),p0=cross(normal,q0);vec3 t=p1*a.x+p0*b.x,v=p1*a.y+p0*b.y;float d=max(dot(t,t),dot(v,v));if(d>1e-14){float k=inversesqrt(d);vec2 h=(gRel.xy*2.-1.)*uForca;normal=normalize(normal+(t*h.x+v*h.y)*k);}}` : ''}`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
// luz sob a pele: o vermelho anda mais que o azul, então cada cor enxerga um relevo mais liso e passa um pouco da linha da sombra
void RE_Pele(const in IncidentLight L,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial mt,inout ReflectedLight r){
float a=dot(gn,L.direction),b=dot(gLisa,L.direction);vec3 nl=mix(vec3(a),vec3(b),vec3(.85,.45,.25)),w=vec3(.07,.045,.035);vec3 d=clamp((nl+w)/(1.+w),0.,1.);d*=mix(vec3(1.),d,vec3(.14,.05,.03));
vec3 dd=d*L.color*BRDF_Lambert(mt.diffuseColor);r.directDiffuse+=dd/(1.+max(dot(dd,vec3(.3,.5,.2))-.45,0.)*.9);float s=clamp(a,0.,1.);
if(s>0.){PhysicalMaterial o=mt;vec3 e=BRDF_GGX(L.direction,gv,gn,mt)*.62;o.roughness=max(mt.roughness*.55,.2);e+=BRDF_GGX(L.direction,gv,gn,o)*.17*uOleo*(1.-smoothstep(.55,.67,mt.roughness));e*=s*L.color;r.directSpecular+=e/(1.+e*1.6);}}
#undef RE_Direct
#define RE_Direct RE_Pele`)
      .replace('#include <aomap_fragment>', `{float pl=smoothstep(.012,.075,dot(diffuseColor.rgb,vec3(.33)));reflectedLight.directSpecular*=pl;reflectedLight.indirectSpecular*=.6*(.15+.85*pl);} // pelo pintado na pele não brilha como pele
${comAo ? `{float ao=mix(1.,vAo,.88);vec3 mb=pow(vec3(max(ao,.02)),vec3(.90,.96,1.));reflectedLight.indirectDiffuse*=mb;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=smoothstep(0.,.22,vAo);reflectedLight.directSpecular*=smoothstep(.05,.4,vAo);}` : ''}
#if NUM_DIR_LIGHTS > 0
{vec3 Ld=directionalLights[0].direction;float tras=pow(clamp(dot(normalize(vViewPosition),-normalize(Ld+gLisa*.35)),0.,1.),2.)*.55+.45*clamp(-dot(gLisa,Ld)*.8+.2,0.,1.);reflectedLight.directDiffuse+=directionalLights[0].color*uLz.x*gTr*tras*vec3(.022,.009,.005);}
#endif`)
    ; }, chave + (relevo ? 'R' : '') + (comAo ? 'A' : ''));
  sombraPerto(m, 'gLisa', .008);
  m.userData.U = U; return m;
}

// sombra projetada: ponto de leitura mais perto da pele (a aba do boné fica a poucos cm da testa) e borda macia
export function sombraPerto(m, n = 'geometryNormal', d = .008, f = .0009) { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes(s, r); s.fragmentShader = s.fragmentShader.replace('sombraN(vGW+transpose(mat3(viewMatrix))*geometryNormal*.02,.0016)', `sombraQ(vGW+transpose(mat3(viewMatrix))*${n}*${d.toFixed(4)},${f.toFixed(4)})`).replace('float sombraP(vec3 w)', `float sombraQ(vec3 w,float fz){if(uSbL<.5)return 1.;vec3 s=(mSb*vec4(w,1.)).xyz;if(s.x<.02||s.y<.02||s.x>.98||s.y>.98||s.z>1.)return 1.;float z=1.-s.z+fz,a=0.,g0=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<9;i++){float t=float(i)*2.39996+g0,r=sqrt((float(i)+.5)/9.)*3.5*uSbP;a+=smoothstep(-.0006,.0004,z-texture2D(tSb,s.xy+vec2(cos(t),sin(t))*r).r);}return a/9.;}
float sombraP(vec3 w)`); }; }
