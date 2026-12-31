  const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x908a80,shininess:30});
  material.onBeforeCompile=shader=>{
    shadeFinish(shader);
    Object.assign(shader.uniforms,{detailMap:{value:detail},slopeMap:{value:slopes},kitLight,kitSky});
    shader.vertexShader='attribute vec4 coat; varying vec4 vCoat; varying vec2 vMm;\n'+
      shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvCoat=coat;vMm=uv;');
    shader.fragmentShader=`uniform sampler2D detailMap,slopeMap; uniform vec4 kitLight,kitSky;
      varying vec4 vCoat; varying vec2 vMm;\n`+shader.fragmentShader
    .replace('#include <specularmap_fragment>',`
      // x gloss, y stipple, z edge wear, w exposure to the sky.
      vec4 fine=texture2D(detailMap,vMm/34.);
      vec4 broad=texture2D(detailMap,vMm.yx/121.+.31);
      float steel=smoothstep(.2,.36,vCoat.x),grit=vCoat.y,open=vCoat.w;
      // Coatings hide most of the machining. Bare metal shows all of it.
      float bare=smoothstep(.68,.90,vCoat.x);
      float grain=mix(fine.g,mix(.5,fine.r,.34+.66*bare),steel)*(1.-grit)+.5*grit;
      // The cut and the mould texture average away at arm's length.
      // Keep a little grain at the coarser scale in the reflected light too.
      grain=clamp(grain+(mix(broad.g,broad.r,steel)-.5)*(.62-.47*grit),0.,1.);
      diffuseColor.rgb*=.72+.56*grain;
      diffuseColor.rgb*=mix(1.,.76+.40*fine.b,grit);
      // A service finish is even. Handling only just shifts its depth.
      diffuseColor.rgb*=.90+.17*smoothstep(.22,.74,broad.a);
      // Holster wear on the proud edges, sand packed into the corners.
      float rub=smoothstep(.56,1.12,vCoat.z+(broad.r-.5)*.5+(fine.r-.5)*.4+(broad.a-.5)*.7);
      vec3 base=mix(diffuseColor.rgb*1.24+.012,mix(diffuseColor.rgb*1.9+.018,vec3(.30,.275,.24),bare),steel);
      diffuseColor.rgb=mix(diffuseColor.rgb,base,rub*mix(.55,.73,steel));
      float sand=smoothstep(.25,.95,(1.-open)*.95+(broad.a-.5)*1.2);
      diffuseColor.rgb*=mix(.34,1.,open);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.155,.10),sand*(.05+.12*(1.-open))*step(.05,open));
      float polish=clamp(vCoat.x+rub*.20*steel-sand*.10,0.,1.);
      float specularStrength=mix(.15+.10*grit*fine.b,.03+.80*polish*polish*polish,steel)*(.45+1.1*grain)*mix(.2,1.,open);
    `).replace('#include <normal_fragment_maps>',`
      vec4 bump=texture2D(slopeMap,vMm/34.)*2.-1.;
      vec2 slope=mix(bump.zw*mix(.42,.05,steel),bump.xy*1.25,grit);
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
      vec2 ux=dFdx(vMm),uy=dFdy(vMm);
      vec3 qy=cross(py,normal),qx=cross(normal,px);
      vec3 tu=qy*ux.x+qx*uy.x,tv=qy*ux.y+qx*uy.y;
      normal=normalize(normal-(tu*slope.x+tv*slope.y)*inversesqrt(max(dot(tu,tu),dot(tv,tv))+1e-20));
    `).replace('#include <lights_phong_fragment>',`
      #include <lights_phong_fragment>
      material.specularShininess=mix(13.,14.+78.*polish*polish,steel);
    `).replace('#include <envmap_fragment>',`
      // Keep the slide's horizon and the bright side of the room in
      // step with the carbine, including during the hand-off.
      vec3 eye=normalize(vViewPosition);
      float edge=1.-clamp(dot(normal,eye),0.,1.);
      vec3 reflected=reflect(-eye,normal);
      float sky=mix(.16+.86*smoothstep(.17,1.,dot(reflected,kitLight.xyz)),
                    smoothstep(-.16,.72,dot(reflected,kitSky.xyz)),kitSky.w);
      float sunward=max(0.,dot(reflected,kitLight.xyz));
      sunward*=sunward;sunward*=sunward;sunward*=sunward;
      vec3 tint=mix(vec3(.74,.64,.51),vec3(.90,.96,1.03),sky);
      float metalness=polish*polish*steel;
      float resin=(1.-steel)*(1.-grit);
      float sheen=.003+(.072*metalness+resin*(.007+.014*rub))*sky+(.049+.19*metalness)*edge*edge*edge;
      float outdoors=clamp(2.5*kitLight.w-1.5,0.,1.);
      float shine=outdoors*metalness*(.05*max(0.,dot(normal,kitLight.xyz))+.17*sunward);
      outgoingLight+=(tint*sheen+vec3(1.,.91,.79)*shine*beam)*kitLight.w*open*(.6+.8*grain);
    `);
  };
