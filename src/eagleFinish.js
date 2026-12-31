// Keep the district probes in world space as the wrist rotates. The
// machining grain and the stamped recesses remain in the part's own frame.
const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x999997,shininess:46});
material.onBeforeCompile=shader=>{
  shadeFinish(shader);
  Object.assign(shader.uniforms,opticalField,{kitLight,kitSky,stampMap:{value:stamp},
    detailMap:{value:detail},slopeMap:{value:slopes}});
  shader.vertexShader='attribute vec4 coat; varying vec4 vCoat; varying vec2 vMm;\n'+
    shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvCoat=coat;vMm=uv;');
  shader.fragmentShader=mirroredLight+`
    uniform sampler2D detailMap,slopeMap,stampMap;
    uniform vec4 kitLight,kitSky;
    varying vec4 vCoat;
    varying vec2 vMm;
  `+shader.fragmentShader
  .replace('#include <specularmap_fragment>',`
    float rubber=step(.91,vCoat.y),steel=smoothstep(.23,.57,vCoat.x);
    float silver=smoothstep(.64,.78,vCoat.x),open=vCoat.w;
    vec4 fine=texture2D(detailMap,vMm/32.);
    vec4 longCut=texture2D(detailMap,vMm*vec2(.0053,.046));
    vec4 broad=texture2D(detailMap,vMm.yx/108.+.205);
    float rough=mix(.28*(fine.g-.5),.74*(longCut.r-.5)+.49*(fine.r-.5),steel);
    float grain=rough+.19*(broad.a-.5);
    float rub=smoothstep(.6,1.26,vCoat.z+rough+.43*(broad.r-.5));
    float polish=clamp(vCoat.x+.19*rub+.14*grain,0.,1.);
    // Signed slope of a recessed stamp, one strip per side.
    float marked=step(.26,vCoat.y)*step(vCoat.y,.75);
    vec2 st=(vMm*vec2(1.,-1.)+vec2(247.,-3.+32.*step(.5,vCoat.y)))/vec2(256.,64.);
    vec3 stamp=texture2D(stampMap,st).rgb;
    marked*=step(-34.,vMm.y)*step(vMm.y,-4.);
    float floorInk=marked*stamp.r;
    diffuseColor.rgb*=mix(1.,.34,silver)*max(.41,1.+.91*grain+rub*.18+rubber*(fine.b-.5)*.72);
    diffuseColor.rgb+=vec3(.036,.031,.027)*rub*steel;
    float specularStrength=(.036+.44*polish*polish+.072*rubber*fine.b)*max(.25,1.+1.52*grain);
  `).replace('#include <normal_fragment_maps>',`
    vec4 bump=texture2D(slopeMap,vMm/32.)*2.-1.;
    vec2 slope=mix(bump.zw*mix(.36,.042,steel),bump.xy*1.14,rubber);
    // The grain runs across a slightly crowned flat, rolling the line of
    // reflected daylight along the upper and lower machined shoulders.
    slope.y+=rough*.23*steel;
    slope.y-=marked*.106*clamp((vMm.y+10.)*.114,-1.,1.);
    slope-=marked*(stamp.gb-.502)*1.23;
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
    vec2 ux=dFdx(vMm),uy=dFdy(vMm);
    vec3 qy=cross(py,normal),qx=cross(normal,px);
    vec3 tu=qy*ux.x+qx*uy.x,tv=qy*ux.y+qx*uy.y;
    normal=normalize(normal-(tu*slope.x+tv*slope.y)*inversesqrt(max(dot(tu,tu),dot(tv,tv))+1e-20));
  `).replace('#include <lights_phong_fragment>',`
    #include <lights_phong_fragment>
    material.specularShininess=12.+82.*polish*polish;
  `).replace('#include <envmap_fragment>',`
    vec3 eye=normalize(vViewPosition);
    float rim=1.-clamp(dot(normal,eye),0.,1.);
    vec3 ray=reflect(-eye,normal);
    float y=dot(ray,kitSky.xyz);
    float sky=mix(smoothstep(.24,.96,dot(ray,kitLight.xyz)),smoothstep(-.25,.62,y),kitSky.w);
    float sun=max(0.,dot(ray,kitLight.xyz));
    sun*=sun;sun*=sun;sun*=sun;
    vec3 room=sampleMirror(ray,2.77-.68*rub);
    room=mix(vec3(room.g),room,.53);
    vec3 tint=mix(vec3(.21,.19,.16),vec3(.84,.93,1.),sky);
    float glint=clamp(kitLight.w*2.4-1.4,0.,1.)*beam*sun;
    float shine=.007+.41*silver+.047*steel*polish+.42*rim*rim*(.28+.72*steel);
    vec3 reflection=.62*room+(.29*tint+vec3(1.,.92,.82)*glint)*kitLight.w;
    outgoingLight+=reflection*shine*max(.3,1.+1.28*grain+.32*rub);
    // Roll the broad sun glint off before the lens clips it to white.
    outgoingLight/=1.+max(vec3(0.),outgoingLight-.30)*(.88*silver);
    outgoingLight*=mix(.055,1.,open*open)*(1.-.85*floorInk);
  `);
};
