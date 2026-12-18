import * as T from '../vendor/three.js';

// Orthographic depth is linear. Reconstruct the local surface normal from
// the shorter depth differences to keep silhouettes free of dark fringes.
export function cityLight(renderer,software){
  const target=new T.WebGLRenderTarget(1,1,{
    samples:software||matchMedia('(pointer:coarse)').matches?0:Math.min(4,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  const size=new T.Vector2();
  const uniforms={
    sceneColor:{value:target.texture},depthMap:{value:target.depthTexture},
    texel:{value:new T.Vector2()},metres:{value:1},rangeM:{value:1},centre:{value:0}
  };
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D sceneColor,depthMap;
      uniform vec2 texel;
      uniform float metres,rangeM,centre;
      float depth(vec2 p){return texture2D(depthMap,p).r*rangeM;}
      float slope(vec2 axis,float z){
        float a=z-depth(st-axis),b=depth(st+axis)-z;
        return abs(a)<abs(b)?a:b;
      }
      void main(){
        vec3 rgb=texture2D(sceneColor,st).rgb;
        float z=depth(st);
        vec3 normal=normalize(vec3(slope(vec2(texel.x,0.),z),slope(vec2(0.,texel.y),z),metres));
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float angle=6.283185*noise;
        vec2 dir=vec2(cos(angle),sin(angle));
        float occlusion=0.;
        for(int i=0;i<16;i++){
          float f=(float(i)+.5)/16.;
          vec2 d=round(dir*(1.5+f*f*min(34.,3./metres)));
          vec3 v=vec3(d*metres,z-depth(st+d*texel));
          float len=length(v);
          occlusion+=max(0.,dot(normal,v)/max(.001,len)-.09)*(1.-smoothstep(.4,4.5,len));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        rgb*=max(.28,1.-occlusion*.185);
        // Cool skylight in the distance, warm shoulder on sunlit surfaces.
        rgb=mix(rgb,vec3(.54,.63,.72),.115*smoothstep(10.,120.,z-centre));
        rgb*=.85-.29*dot(st-.5,st-.5);
        rgb=rgb*(1.2*rgb+.067)/(rgb*(1.15*rgb+.43)+.055);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  });
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),material);
  pass.frustumCulled=false;
  return {
    render(world,camera){
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x,size.y);
      uniforms.texel.value.set(1/size.x,1/size.y);
      uniforms.metres.value=(camera.right-camera.left)/size.x;
      uniforms.rangeM.value=camera.far-camera.near;
      uniforms.centre.value=-camera.matrixWorldInverse.elements[14]-camera.near;
      renderer.setRenderTarget(target);
      renderer.render(world,camera);
      renderer.setRenderTarget(null);
      renderer.render(pass,camera);
    },
    dispose(){target.dispose();material.dispose();pass.geometry.dispose();}
  };
}
