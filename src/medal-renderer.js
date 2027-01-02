import { engravingCanvas, METAL_COLORS } from './medal-art.js';
const VERTEX = `attribute vec2 position;varying vec2 uv;void main(){uv=position;gl_Position=vec4(position,0.,1.);}`;
const FRAGMENT = `precision highp float;
varying vec2 uv;uniform float angle;uniform float tilt;uniform float aspect;uniform vec3 metal;uniform float jewelled;uniform sampler2D frontArt;uniform sampler2D backArt;
mat3 orient(){float c=cos(angle),s=sin(angle),t=cos(tilt),u=sin(tilt);return mat3(c,0.,-s,s*u,t,c*u,s*t,-u,c*t);}
float gemShape(vec3 p){float sector=6.2831853/36.;float a=atan(p.y,p.x);float center=floor(a/sector+.5)*sector;vec2 axis=vec2(cos(center),sin(center));vec2 q=vec2(dot(p.xy,axis)-.985,dot(p.xy,vec2(-axis.y,axis.x)));return (abs(q.x)+abs(q.y)+abs(p.z)-.072)*.57735;}
float shape(vec3 p){vec2 q=vec2(length(p.xy)-.967,abs(p.z)-.033);float disc=min(max(q.x,q.y),0.)+length(max(q,0.))-.033;return jewelled>.5?min(disc,gemShape(p)):disc;}
vec3 normalAt(vec3 p){vec2 e=vec2(.0007,0.);return normalize(vec3(shape(p+e.xyy)-shape(p-e.xyy),shape(p+e.yxy)-shape(p-e.yxy),shape(p+e.yyx)-shape(p-e.yyx)));}
float etch(vec2 v,float side){return side>0.?texture2D(frontArt,v).r:texture2D(backArt,v).r;}
// Panneaux lumineux d'un studio : reflet directionnel, jamais un vernis blanc fixe.
vec3 studio(vec3 r,float rough){
 float az=atan(r.x,r.z),el=asin(clamp(r.y,-1.,1.));
 float key=exp(-pow((az+.55)/(.11+rough),8.))*exp(-pow((el-.38)/.83,8.));
 float fill=exp(-pow((az-1.12)/(.20+rough),6.))*exp(-pow((el+.08)/1.12,6.));
 float top=exp(-pow((el-.97)/.22,4.));
 float floorLight=.25+.23*smoothstep(-.7,.85,r.y);
 float softbox=2.3*exp(-pow((az+.16)/.18,4.))*exp(-pow((el-.12)/1.25,4.));
 return vec3(floorLight+softbox)+vec3(1.,.98,.93)*key*2.7+vec3(.83,.91,1.)*fill*1.6+vec3(1.)*top*.85;
}
void main(){
 mat3 rotation=orient();vec3 origin=vec3(0.,0.,4.5)*rotation;
 vec3 direction=normalize(vec3(uv.x*aspect*1.27,uv.y*1.27,-4.5))*rotation;
 float along=max(0.,-dot(origin,direction)-1.08);vec3 p=origin+direction*along;bool hit=false;
 for(int i=0;i<76;i++){float d=shape(p);if(d<.0007){hit=true;break;}along+=d;p=origin+direction*along;if(along>6.)break;}
 if(!hit){gl_FragColor=vec4(0.);return;}
 vec3 n=normalAt(p);float radial=length(p.xy);float side=sign(p.z);vec2 coords=vec2(p.x*side,p.y)*.5+.5;
 float face=smoothstep(.68,.96,abs(n.z));float engraving=etch(coords,side)*face;
 float eps=.0012;float gx=(etch(coords+vec2(eps,0.),side)-etch(coords-vec2(eps,0.),side));float gy=(etch(coords+vec2(0.,eps),side)-etch(coords-vec2(0.,eps),side));
 // Les parois de la gravure inclinent la normale vers l'intérieur du métal.
 n=normalize(n+vec3(gx*side,gy,0.)*.36*face);
 float grooves=sin(radial*650.)*.0018;
 float ring=exp(-pow((radial-.895)/.0035,2.))+exp(-pow((radial-.94)/.0025,2.));
 n=normalize(n+vec3(p.xy*(grooves+.18),0.)*face+vec3(p.xy*sin((radial-.895)*700.)*.085,0.)*face*exp(-pow((radial-.895)/.012,2.)));
 vec3 reflected=reflect(direction,n);vec3 world=rotation*reflected;
 float fresnel=pow(1.-max(0.,dot(n,-direction)),5.);vec3 specular=mix(metal,vec3(.98),fresnel);
 vec3 color=specular*studio(world,.10+engraving*.055);
 if(jewelled>.5){
  // Cerclages d'or, platine et cuivre ; gemmes facettées sur toute la tranche.
  float bands=sin(radial*145.);vec3 alloy=bands>.25?vec3(.90,.74,.40):(bands<-.25?vec3(.80,.85,.92):vec3(.83,.51,.34));
  if(radial>.865)color=alloy*studio(world,.08);
  if(abs(gemShape(p))<.0025&&radial>.92){float index=mod(floor(atan(p.y,p.x)*36./6.2831853+.5)+72.,4.);vec3 gem=index<1.?vec3(.11,.56,.91):index<2.?vec3(.12,.75,.44):index<3.?vec3(.90,.16,.28):vec3(.90,.94,1.);float sparkle=pow(max(0.,dot(normalize(vec3(-.3,.7,1.)),rotation*n)),16.);color=gem*(.6+1.7*max(0.,dot(n,-direction)))+studio(world,.025)*(.22+sparkle)*.7;}
 }
 color*=1.-ring*.24*face;color*=1.-engraving*.90;
 color+=metal*.012*engraving;
 float grain=fract(sin(dot(floor(p.xy*1700.),vec2(12.9898,78.233)))*43758.5453)-.5;color+=grain*.012;
 color=color/(color+vec3(.72));color=pow(color,vec3(.82));
 float alpha=jewelled>.5?1.:1.-smoothstep(.999,1.004,radial);gl_FragColor=vec4(color,alpha);
}`;
function shader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    throw Error('Rendu 3D indisponible.');
  }
  return s;
}
export function createMedalRenderer(canvas, badge, award, { size = 640 } = {}) {
  let gl;
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
  } catch {
    return null;
  }
  if (!gl) return null;
  let program, vertex, fragment, buffer;
  const textures = [];
  const dispose = (releaseContext = false) => {
    textures.forEach((t) => gl.deleteTexture(t));
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (releaseContext) gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  try {
    canvas.width = canvas.height = size;
    vertex = shader(gl, gl.VERTEX_SHADER, VERTEX);
    fragment = shader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Rendu 3D indisponible.');
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    for (let side = 0; side < 2; side++) {
      const texture = gl.createTexture();
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + side);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const art = engravingCanvas(badge, award, !!side);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      } finally {
        art.width = art.height = 0;
      }
      gl.uniform1i(gl.getUniformLocation(program, side ? 'backArt' : 'frontArt'), side);
    }
    gl.uniform1f(gl.getUniformLocation(program, 'jewelled'), badge.metal === 'heirloom' ? 1 : 0);
    gl.uniform3fv(gl.getUniformLocation(program, 'metal'), METAL_COLORS[badge.metal].base);
    gl.uniform1f(gl.getUniformLocation(program, 'aspect'), 1);
    const angle = gl.getUniformLocation(program, 'angle'),
      tilt = gl.getUniformLocation(program, 'tilt');
    const draw = (y = 0, x = 0) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(angle, (y * Math.PI) / 180);
      gl.uniform1f(tilt, (x * Math.PI) / 180);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    draw();
    return { draw, dispose };
  } catch {
    dispose();
    return null;
  }
}
