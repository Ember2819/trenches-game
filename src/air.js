// The air between things. Depth fog alone turns every direction the same
// flat grey. Two extra terms cost a few vertex instructions and no extra
// pass: a cold layer of mist that lies along the forest floor, and light
// scattered forward from the low sun. The view matrix already holds the
// world's up axis, so this needs no uniforms and reaches every material.
const AIR_TINT=`
  // Night fog is dark enough to tell the two deployments apart.
  vec3 airTint(vec3 air,float toward){
    float day=smoothstep(.08,.22,air.r),t=max(0.,toward);
    return air*(1.+day*t*t*t*vec3(.92,.52,.17)-day*.13*max(0.,-toward)*vec3(1.,.8,.5));
  }`;
const AIR_SUN='vec3(.6951,.4309,.5757)';
Object.assign(THREE.ShaderChunk,{
  fog_pars_vertex:`
#ifdef USE_FOG
  varying float vFogDepth;varying vec2 vFogAir;
#endif`,
  fog_vertex:`
#ifdef USE_FOG
  vFogDepth=-mvPosition.z;
  {
    float reach=length(mvPosition.xyz);
    float height=cameraPosition.y+dot(viewMatrix[1].xyz,mvPosition.xyz);
    vFogAir=vec2((1.-exp(-.034*max(0.,reach-2.5)))*exp(-1.05*max(0.,height-.1)),
      dot(mvPosition.xyz,mat3(viewMatrix)*${AIR_SUN})/max(.01,reach));
  }
#endif`,
  fog_pars_fragment:`
#ifdef USE_FOG
  uniform vec3 fogColor;varying float vFogDepth;varying vec2 vFogAir;
  uniform float fogNear,fogFar;
  ${AIR_TINT}
#endif`,
  fog_fragment:`
#ifdef USE_FOG
  // Only the forest keeps its haze close enough for the ground mist.
  float fogFactor=1.-(1.-smoothstep(fogNear,fogFar,vFogDepth))*(1.-.62*vFogAir.x*step(fogNear,12.));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,airTint(fogColor,vFogAir.y),fogFactor);
#endif`
});
// Underground, the air only shows what little light gets in.
const darkAir=open=>`
  vec3 clearAir=gl_FragColor.rgb;
  #include <fog_fragment>
  #ifdef USE_FOG
    gl_FragColor.rgb=mix(clearAir*exp(-.045*vFogDepth),gl_FragColor.rgb,max(.05,${open}));
  #endif
`;
