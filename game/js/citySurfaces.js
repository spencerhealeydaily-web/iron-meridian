import * as T from '../vendor/three.js';

// Share photographs across plot rebuilds. Use neutral modulation until each
// image is decoded so city interaction doesn't depend on the downloads.
export function citySurfaces(dry,redraw){
  const loader=new T.TextureLoader();
  const maps={},uniforms={};
  for(const [key,file] of Object.entries({
    tiles:'grey_roof_tiles',walk:'concrete_pavement_02',
    paving:'asphalt_02',brickwork:'brown_brick_02',cement:'concrete_wall_007',
    soil:dry?'dry_ground_01':'aerial_grass_rock'
  })){
    const ready=uniforms[key+'Ready']={value:0};
    const tex=loader.load('assets/surfaces/'+file+'.jpg',()=>{ready.value=1;redraw();});
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    maps[key]=tex;uniforms[key]={value:tex};
  }
  const leaf=loader.load('assets/surfaces/tree_small_02leaves_diff.jpg',redraw);
  leaf.colorSpace=T.SRGBColorSpace;
  const mask=loader.load('assets/surfaces/tree_small_02leaves_alpha.jpg',redraw);
  maps.leaf=leaf;maps.mask=mask;
  return {
    foliage(){return new T.MeshLambertMaterial({map:leaf,alphaMap:mask,side:T.DoubleSide,alphaTest:.46,emissive:0x101509});},
    dispose(){Object.values(maps).forEach(t=>t.dispose());},
    material(){
      const mat=new T.MeshLambertMaterial();
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        const vary='varying vec3 panelM; varying vec3 positionM; varying vec3 faceM; varying float kindM;\n';
        shader.vertexShader=vary+'attribute float surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          panelM=position;
          positionM=(instanceMatrix*vec4(position,1.)).xyz;
          faceM=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
          kindM=surface;
        `);
        shader.fragmentShader=vary+`
          uniform sampler2D tiles,walk,paving, brickwork, cement, soil;
          uniform float tilesReady,walkReady,pavingReady, brickworkReady, cementReady, soilReady;
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=positionM, n=abs(normalize(faceM));
          vec2 st=n.y>.6?p.xz:vec2(n.z>n.x?p.x:p.z,p.y);
          vec3 tint=vec3(1.);
          if(kindM>7.5){
            vec3 earth=texture2D(soil,st/9.).rgb;
            tint=mix(vec3(1.),earth*earth*3.9,soilReady);
          }else if(kindM>6.5){
            tint=mix(vec3(1.),texture2D(walk,p.xz/5.).rgb*1.82,walkReady);
          }else if(kindM>5.5){
            vec2 roofUV=n.x>n.z?p.zx:p.xz;
            tint=mix(vec3(1.),texture2D(tiles,roofUV/3.2).rgb*2.78,tilesReady);
          }else if(kindM>4.5){
            // Reflect the camera direction in the facade. Pane offsets vary
            // by floor and bay so individual panes catch different skylight.
            vec3 ray=reflect(-normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),normalize(faceM));
            vec2 pane=floor(st/vec2(1.68,2.85));
            float variance=fract(sin(dot(pane,vec2(17.71,55.38)))*1831.);
            float sky=smoothstep(-.85,.35,ray.y+p.y*.048+variance*.48);
            tint=mix(vec3(.22,.30,.38),vec3(1.12,1.26,1.47),sky)*(.62+variance*.62);
            vec2 edge=abs(fract(st/vec2(1.68,2.85))-.5);
            tint*=1.-.55*smoothstep(.46,.49,max(edge.x,edge.y));
            vec2 frame=abs(vec2(n.x>n.z?panelM.z:panelM.x,panelM.y));
            float border=max(frame.x,frame.y);
            tint*=1.-.76*smoothstep(.428,.456,border);
            tint*=1.-.56*(1.-smoothstep(.01,.03,frame.x));
            tint*=1.-.49*(1.-smoothstep(.012,.029,abs(panelM.y-.18)));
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
          if(p.y>.17 && n.y<.1 && kindM<3.){
            float damp=texture2D(cement,st/2.5).g;
            tint*=mix(.42+.33*damp,1.,smoothstep(.18,1.3,p.y));
          }
          diffuseColor.rgb*=clamp(tint,vec3(.15),vec3(2.25));
        `).replace('#include <opaque_fragment>',`
          if(kindM>4.5&&kindM<5.5){
            vec3 reflected=reflect(-normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)),normalize(faceM));
            float sparkle=pow(max(0.,dot(reflected,normalize(vec3(-89.,68.,24.)))),64.);
            outgoingLight+=vec3(.9,.62,.32)*sparkle+vec3(.009,.012,.016)*tint;
          }
          #include <opaque_fragment>
        `);
      };
      return mat;
    }
  };
}
