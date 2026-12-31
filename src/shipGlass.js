// Fixed, backed deadlights high above the playable deck. Their reflections
// look out over the foredeck or the horizon, depending on the window.
materials.deadlight=new T.ShaderMaterial({
  fog:true,vertexColors:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),
    mirrors:{value:scenery.mirrors},wear:{value:scenery.wear},night},
  vertexShader:`
    varying vec3 at,N;
    varying vec2 pane;
    flat varying float lit;
    #include <fog_pars_vertex>
    void main(){
      N=normal;at=position;pane=uv*2.-1.;lit=color.r;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }
  `,
  fragmentShader:`
    varying vec3 at,N;
    varying vec2 pane;
    flat varying float lit;
    uniform float night;
    uniform sampler2D mirrors,wear;
    #include <fog_pars_fragment>
    void main(){
      vec3 v=normalize(at-cameraPosition);
      vec3 grit=texture2D(wear,vec2(at.x+at.z,-at.y)*vec2(.73,.43)).rgb;
      vec3 r=reflect(v,N);
      r.y+=.22+.04*(grit.g-.55);
      float sky=smoothstep(-.07,.36,r.y);
      r/=dot(abs(r),vec3(1.));
      vec2 oct=r.z<0.?(1.-abs(r.yx))*(step(vec2(0.),r.xy)*2.-1.):r.xy;
      float slot=abs(N.x)>.5||at.y>9.?3.:0.;
      vec2 uv=vec2(.125+.25*slot,.4375+.5*night)+oct*vec2(56./512.,56./1024.);
      vec3 q=textureLod(mirrors,uv,.49).rgb;
      vec3 image=q*q/max(vec3(.26),1.-q*q);
      float edge=smoothstep(.87,1.,max(abs(pane.x),abs(pane.y)));
      float rim=pow(1.-abs(dot(v,N)),3.);
      vec3 glass=vec3(.011,.032,.039)*mix(.87,1.21,grit.g)*(1.-.78*night);
      glass+=image*vec3(.24,.36,.41)*(.39+.57*sky+.86*rim);
      float shade=.79+.23*pane.y-.13*abs(pane.x);
      glass+=night*vec3(.31,.176,.064)*lit*shade*(.53+.56*grit.r);
      gl_FragColor=vec4(glass*(1.-.54*edge),1.);
      #include <fog_fragment>
      #include <colorspace_fragment>
    }
  `
});
function deadlight(x,y,z,w,h,side=0){
  // Choose a cabin once for all four corners. A spatial threshold in
  // the fragment shader would cut some windows in half.
  const lit=Math.sin(x*71.21+y*14.73+z*28.019)>.667;
  face(x,y,z,w,h,side,lit?0xffffff:0,'deadlight','print',1,1);
}
