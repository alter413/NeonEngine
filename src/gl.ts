const fullscreen = `#version 300 es
out vec2 uv;
void main() {
  vec2 p=vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv=p;
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
export class Program {
  readonly handle:WebGLProgram;
  private locations=new Map<string,WebGLUniformLocation|null>();
  constructor(readonly gl:WebGL2RenderingContext, fragment:string, vertex=fullscreen) {
    const compile=(kind:number,source:string)=>{
      const shader=gl.createShader(kind)!;
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(message??'Invalid GLSL');
      }
      return shader;
    };
    const vert=compile(gl.VERTEX_SHADER,vertex);
    let frag:WebGLShader|undefined;
    this.handle=gl.createProgram()!;
    try {
      frag=compile(gl.FRAGMENT_SHADER,fragment);
      gl.attachShader(this.handle,vert);gl.attachShader(this.handle,frag);gl.linkProgram(this.handle);
      if(!gl.getProgramParameter(this.handle,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.handle)??'GL link failure');
    } catch (error) {
      gl.deleteProgram(this.handle);throw error;
    } finally {gl.deleteShader(vert);if(frag)gl.deleteShader(frag);}
  }
  use(){ this.gl.useProgram(this.handle);return this; }
  private locate(key:string){
    if(!this.locations.has(key)) this.locations.set(key,this.gl.getUniformLocation(this.handle,key));
    return this.locations.get(key)??null;
  }
  f(key:string,v:number){this.gl.uniform1f(this.locate(key),v);}
  i(key:string,v:number){this.gl.uniform1i(this.locate(key),v);}
  v2(key:string,x:number,y:number){this.gl.uniform2f(this.locate(key),x,y);}
  v3(key:string,x:number,y:number,z:number){this.gl.uniform3f(this.locate(key),x,y,z);}
  v4(key:string,x:number,y:number,z:number,w:number){this.gl.uniform4f(this.locate(key),x,y,z,w);}
  array(key:string,data:Float32Array){this.gl.uniform4fv(this.locate(key),data);}
  texture(key:string,texture:WebGLTexture,unit:number){
    const gl=this.gl;
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);this.i(key,unit);
  }
  draw(){this.gl.drawArrays(this.gl.TRIANGLES,0,3);}
  dispose(){this.gl.deleteProgram(this.handle);}
}

export function texture(gl:WebGL2RenderingContext,w:number,h:number,format:number,data:ArrayBufferView|null=null,linear=false):WebGLTexture {
  const t=gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D,t);
  const filter=linear?gl.LINEAR:gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,gl.RGBA,format===gl.RGBA32F?gl.FLOAT:format===gl.RGBA16F?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,data);
  return t;
}
export class Target {
  readonly framebuffer:WebGLFramebuffer;
  readonly textures:WebGLTexture[]=[];
  constructor(readonly gl:WebGL2RenderingContext,readonly width:number,readonly height:number,format:number,n=1,linear=false) {
    this.framebuffer=gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.framebuffer);
    const buffers=[];
    for(let i=0;i<n;i++) {
      const t=texture(gl,width,height,format,null,linear);
      this.textures.push(t);
      const slot=gl.COLOR_ATTACHMENT0+i;
      gl.framebufferTexture2D(gl.FRAMEBUFFER,slot,gl.TEXTURE_2D,t,0);buffers.push(slot);
    }
    gl.drawBuffers(buffers);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){this.dispose();throw new Error('Incomplete WebGL framebuffer');}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  bind(){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.framebuffer);this.gl.viewport(0,0,this.width,this.height);}
  read(index=0){const gl=this.gl;this.bind();gl.readBuffer(gl.COLOR_ATTACHMENT0+index);
    const data=new Float32Array(this.width*this.height*4);gl.readPixels(0,0,this.width,this.height,gl.RGBA,gl.FLOAT,data);return data;}
  dispose(){this.gl.deleteFramebuffer(this.framebuffer);this.textures.forEach(t=>this.gl.deleteTexture(t));}
}
export const glHeader=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 frag;`;
export const noiseGL=`
float hash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec4 smoothTex(sampler2D t,vec2 p) {
  ivec2 n=textureSize(t,0);
  vec2 x=clamp(p*vec2(n)-.5,vec2(0),vec2(n-1));
  ivec2 i=ivec2(floor(x)),j=min(i+1,n-1);
  vec2 f=fract(x);
  return mix(mix(texelFetch(t,i,0),texelFetch(t,ivec2(j.x,i.y),0),f.x),
         mix(texelFetch(t,ivec2(i.x,j.y),0),texelFetch(t,j,0),f.x),f.y);
}`;
