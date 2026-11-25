#ifdef USE_INSTANCING
float treeDistance=distance(cameraPosition.xz,(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz);
transformed*=1.-smoothstep(uTreeFade.x,uTreeFade.y,treeDistance);
#endif
