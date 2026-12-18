import * as T from '../vendor/three.js';

// Share photographs across plot rebuilds. Use neutral modulation until each
// image is decoded so city interaction doesn't depend on the downloads.
export function citySurfaces(dry,redraw){
  const loader=new T.TextureLoader();
  const maps={},uniforms={};
  for(const [key,file] of Object.entries({
    paving:'asphalt_02',brickwork:'brown_brick_02',cement:'concrete_wall_007',
    soil:dry?'dry_ground_01':'aerial_grass_rock'
  })){
    const ready=uniforms[key+'Ready']={value:0};
    const tex=loader.load('assets/surfaces/'+file+'.jpg',()=>{ready.value=1;redraw();});
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    maps[key]=tex;uniforms[key]={value:tex};
  }
  return {
    dispose(){Object.values(maps).forEach(t=>t.dispose());},
    material(){
      const mat=new T.MeshLambertMaterial();
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        const vary='varying vec3 positionM; varying vec3 faceM; varying float kindM;\n';
        shader.vertexShader=vary+'attribute float surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          positionM=(instanceMatrix*vec4(position,1.)).xyz;
          faceM=normalize(mat3(instanceMatrix)*normal);
          kindM=surface;
        `);
        shader.fragmentShader=vary+`
          uniform sampler2D paving, brickwork, cement, soil;
          uniform float pavingReady, brickworkReady, cementReady, soilReady;
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=positionM, n=abs(normalize(faceM));
          vec2 st=n.y>.6?p.xz:vec2(n.z>n.x?p.x:p.z,p.y);
          vec3 tint=vec3(1.);
          if(kindM>4.5){
            // Glazing mirrors sky above and a darker neighbouring street below.
            float sky=.5+.5*sin(p.y*.36+floor(st.x*.54)*.9);
            tint=mix(vec3(.44,.51,.57),vec3(1.7,1.93,2.1),sky);
          }else if(kindM>3.5){
            vec3 leaf=texture2D(soil,p.xz*.49+p.y*.15).rgb;
            tint=mix(vec3(1.),leaf*2.45,soilReady)*(.56+.51*n.y);
          }else if(kindM>2.5){
            vec3 dirt=texture2D(soil,st/15.).rgb;
            tint=mix(vec3(1.),dirt*${dry?'2.05':'2.7'},soilReady);
          }else if(kindM>1.5){
            vec3 brick=texture2D(brickwork,st/3.6).rgb;
            tint=mix(vec3(1.),brick*1.68,brickworkReady);
          }else if(kindM>.5){
            vec3 tar=texture2D(paving,st/9.).rgb;
            tint=mix(vec3(1.),tar*2.3,pavingReady);
            vec2 lane=abs(mod(p.xz,24.)-12.);
            float edge=min(lane.x,lane.y);
            tint*=.72+.33*smoothstep(.05,.75,abs(edge-1.28));
          }else{
            tint=mix(vec3(1.),texture2D(cement,st/6.).rgb*1.86,cementReady*.81);
          }
          if(p.y<.16){
            vec2 curb=abs(mod(p.xz+12.,24.)-12.);
            tint*=.53+.47*smoothstep(0.,.8,abs(max(curb.x,curb.y)-9.5));
          }
          diffuseColor.rgb*=clamp(tint,vec3(.15),vec3(2.25));
        `);
      };
      return mat;
    }
  };
}
