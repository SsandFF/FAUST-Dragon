// Tiny purpose-drawn star/dragon emblem. BGRA premultiplied for Windows.
export function emblem(size=64) {
  const pixels=Buffer.alloc(size*size*4);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const o=(row*size+col)*4,sy=(row+.5)*2/size-1,sx=(col+.5)*2/size-1;
    const x=Math.abs(sx),y=sy-.08, inside=x*x+y*y<=.77;
    const horn=Math.hypot(x-.78,y+.64)<.39&&Math.hypot(x-.88,y+.85)>.38&&y<-.31&&x<.84;
    const cross=Math.pow(x/.56,.54)+Math.pow(Math.abs(y)/.69,.54)<1;
    const color=horn?[245,251,255]:!inside?[0,0,0]:cross?[255,255,255]:[119-39*sy,112+19*sy,222+25*sy];
    pixels[o]=color[2];pixels[o+1]=color[1];pixels[o+2]=color[0];pixels[o+3]=horn||inside?255:0;
  }
  return pixels;
}
