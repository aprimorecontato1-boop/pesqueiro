// PELE do pescador: um material para rosto, pescoço, antebraços e mãos. MIT.
//   materialPele({ THREE, fx, cor, relevo, vert, tom, chave })  -> material para malha com osso
//     cor     textura sRGB (atlas); relevo = pele_relevo.webp no mesmo atlas (RG inclinação, B aspereza, A luz que atravessa); sem relevo usa valores médios
//     vert(s) quem precisa somar formas (piscar, sorrir) no sombreador de pontos; comAo = a malha tem o atributo vAo
//     atravessa  luz que passa por dentro (orelha e nariz); desligada em braço e mão
//     tom     THREE.Color que multiplica a cor (para igualar a mão ao rosto)
export function materialPele({ THREE, fx, cor, relevo, vert, comAo = false, tom, pelo = 0 /* 1: o A do relevo diz onde há pelo fino (braço e peito) */, gotas = 240 /* gotinhas de suor na largura da imagem */, suor = .34, macia = 1 /* quanto a luz por dentro alisa o relevo: rosto 1, braço menos (músculo e veia aparecem) */, chave = 'pelePescador', atravessa = !/raco|mao/i.test(chave) }) {
  const im = relevo && relevo.image, proporcao = (im && im.width ? im.height / im.width : 1).toFixed(3), U = { tRel: { value: relevo || null }, uForca: { value: .38 }, uTom: { value: tom || new THREE.Color(1, 1, 1) }, uOleo: { value: 1 }, uMolhaP: { value: 0 }, uSuor: { value: new THREE.Vector2(gotas, suor) }, uNeutra: (globalThis.NEUTRA = globalThis.NEUTRA || { value: .42 }), uRosto: (globalThis.LUZP = globalThis.LUZP || { value: 4.2 }) };
  const m = fx(new THREE.MeshStandardMaterial({ map: cor, roughness: .55, metalness: 0 }), s => {
    Object.assign(s.uniforms, U); vert && vert(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRel;uniform float uForca,uOleo,uMolhaP;uniform vec2 uSuor;uniform vec3 uTom;uniform float uNeutra;${comAo ? 'varying float vAo;' : ''}vec4 gRel;vec3 gLisa,gGota;float gTr,gS=0.;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb*=uTom;${relevo ? 'gRel=texture2D(tRel,vMapUv);' : 'gRel=vec4(.5,.5,.55,.1);'}{float l=dot(diffuseColor.rgb,vec3(.30,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.17,.97,.56),uNeutra*smoothstep(.015,.07,l));} // pele menos laranja; o pelo escuro fica como está
gTr=${atravessa ? 'max(gRel.a-.1,0.)*1.11' : '0.'};`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRel.b+.05-.20*uMolhaP,.25,.9);')
      // relevo: a inclinação foi tirada da foto; aqui vira direção da superfície sem precisar de tangente na malha
      .replace('#include <normal_fragment_maps>', `gLisa=normal;${relevo ? `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 p1=cross(q1,normal),p0=cross(normal,q0);vec3 t=p1*a.x+p0*b.x,v=p1*a.y+p0*b.y;float d=max(dot(t,t),dot(v,v));gGota=normal;if(d>1e-22){float k=inversesqrt(d);vec2 h=(gRel.xy*2.-1.)*uForca;normal=normalize(normal+(t*h.x+v*h.y)*k);
// suor: gotinhas miúdas, juntas em manchas e só na pele oleosa; de longe somem sozinhas e não piscam
vec2 c=vMapUv*uSuor.x*vec2(1.,${proporcao});float fw=max(length(dFdx(c)),length(dFdy(c))),pe=1.-smoothstep(.40,1.05,fw);if(pe>.01){vec2 i=floor(c),f=fract(c)-.5;vec3 q=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);q=fract((q.xxy+q.yzz)*q.zyx);vec2 o=f-(q.xy-.5)*.55;float es=clamp(sqrt(length(v)*${proporcao}/max(length(t),1e-12)),.45,2.2);o*=vec2(es,1./es);float r=.13+.20*q.z,l=length(o)/r,mz=smoothstep(-.10,.35,sin(c.x*.23+2.*sin(c.y*.13))*sin(c.y*.19+1.7*sin(c.x*.11+1.)));gS=pe*(1.-smoothstep(.75,1.,l))*step(.42,fract(q.x*7.7+q.y*3.1))*mz*(1.-smoothstep(.54,.70,gRel.b))*smoothstep(.05,.13,dot(diffuseColor.rgb,vec3(.33)));o*=.85/r;gGota=normalize(normal+(t*o.x+v*o.y)*k);}}}` : ''}`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
uniform float uRosto;
// luz sob a pele: o vermelho anda mais que o azul, então cada cor enxerga um relevo mais liso e passa um pouco da linha da sombra
void RE_Pele(const in IncidentLight L,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial mt,inout ReflectedLight r){
float a=dot(gn,L.direction),b=dot(gLisa,L.direction);vec3 nl=mix(vec3(a),vec3(b),vec3(.85,.45,.25)*${macia.toFixed(2)}),w=vec3(.07,.045,.035);vec3 d=clamp((nl+w)/(1.+w),0.,1.);d*=mix(vec3(1.),d,vec3(.14,.05,.03));
vec3 dd=d*L.color*BRDF_Lambert(mt.diffuseColor);r.directDiffuse+=dd/(1.+max(dot(dd,vec3(.3,.5,.2))-.45,0.)*.9);float s=clamp(a,0.,1.);
if(s>0.){PhysicalMaterial o=mt;vec3 e=BRDF_GGX(L.direction,gv,gn,mt)*.62;o.roughness=max(mt.roughness*.55,.2);e+=BRDF_GGX(L.direction,gv,gn,o)*.17*uOleo*(1.-smoothstep(.55,.67,mt.roughness));e*=s*L.color;r.directSpecular+=e/(1.+e*1.6);if(gS>.004){o.roughness=.37;vec3 g=BRDF_GGX(L.direction,gv,gGota,o)*clamp(dot(gGota,L.direction),0.,1.)*smoothstep(0.,.15,s)*L.color*gS*(uSuor.y*4.+uMolhaP*2.);r.directSpecular+=g/(1.+g*.8);}}
${pelo ? `// pelo fino contra a luz: um véu dourado na beirada\n{float fz=clamp((gRel.a-.35)*1.54,0.,1.),nv=1.-clamp(dot(gLisa,gv),0.,1.);r.directDiffuse+=L.color*fz*nv*nv*nv*(.22+.78*clamp(.35-dot(gv,L.direction),0.,1.))*smoothstep(-.45,.15,b)*vec3(.115,.078,.044);}` : ''}}
#define LUZ_PASSA
#undef RE_Direct
#define RE_Direct RE_Pele`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vec3(1.06,1.,.95)*mix(uRosto*${comAo ? '1.' : chave === 'pelePeito' ? '.8' : '.62'},min(uRosto,1.5),smoothstep(.0,.16,dot(reflectedLight.directDiffuse,vec3(.3,.5,.2)))); // na sombra a pele fica quente, não cinza: a luz do céu volta tingida de sangue
{float pl=smoothstep(.012,.075,dot(diffuseColor.rgb,vec3(.33)));reflectedLight.directSpecular*=pl;reflectedLight.indirectSpecular*=.6*(.15+.85*pl);} // pelo pintado na pele não brilha como pele
${comAo ? `{float ao=mix(1.,vAo,.88);vec3 mb=pow(vec3(max(ao,.02)),vec3(.90,.96,1.));reflectedLight.indirectDiffuse*=mb;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=smoothstep(0.,.22,vAo);reflectedLight.directSpecular*=smoothstep(.05,.4,vAo);}` : ''}
#if NUM_DIR_LIGHTS > 0
{vec3 Ld=directionalLights[0].direction;float tras=pow(clamp(dot(normalize(vViewPosition),-normalize(Ld+gLisa*.35)),0.,1.),2.)*.55+.45*clamp(-dot(gLisa,Ld)*.8+.2,0.,1.);reflectedLight.directDiffuse+=directionalLights[0].color*uLz.x*gTr*tras*vec3(.022,.009,.005);}
#endif`)
    ; }, chave + (relevo ? 'R' : '') + (comAo ? 'A' : '') + (pelo ? 'P' : '') + (macia !== 1 ? 'M' + macia : ''));
  sombraPerto(m, 'gLisa', .008);
  m.userData.U = U; return m;
}

// sombra projetada: ponto de leitura mais perto da pele (a aba do boné fica a poucos cm da testa) e borda macia
export function sombraPerto(m, n = 'geometryNormal', d = .008, f = .0009) { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes(s, r); s.fragmentShader = s.fragmentShader.replace('sombraN(vGW+transpose(mat3(viewMatrix))*geometryNormal*.02,.0016)', `sombraQ(vGW+transpose(mat3(viewMatrix))*${n}*${d.toFixed(4)},${f.toFixed(4)})`).replace('float sombraP(vec3 w)', `float sombraQ(vec3 w,float fz){if(uSbL<.5)return 1.;vec3 s=(mSb*vec4(w,1.)).xyz;if(s.x<.02||s.y<.02||s.x>.98||s.y>.98||s.z>1.)return 1.;float z=1.-s.z+fz,a=0.,g0=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<9;i++){float t=float(i)*2.39996+g0,r=sqrt((float(i)+.5)/9.)*3.5*uSbP;a+=smoothstep(-.0006,.0004,z-texture2D(tSb,s.xy+vec2(cos(t),sin(t))*r).r);}return a/9.;}
float sombraP(vec3 w)`); }; }
