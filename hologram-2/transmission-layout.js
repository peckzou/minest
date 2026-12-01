// A segment gap is neither rendered into nor touchable.
export function split(height, segments, fraction = .5) {
  if (segments && segments.length === 2) {
    const [a,b] = Array.from(segments).sort((x,y) => x.top-y.top);
    const upper=Math.round(a.top+a.height), lower=Math.round(b.top);
    if (upper>0 && upper<=lower && lower<height) return {upper,lower};
  }
  const middle=Math.round(height*Math.min(.7,Math.max(.3,fraction)));
  return {upper:middle,lower:middle};
}

export function screenPoint(x,y,w,h,panels,folded) {
  if (x<0 || x>w || y<0 || y>h) return null;
  const upper = y < panels.upper;
  if (folded && !upper && y < panels.lower) return null;
  const start = folded && !upper ? panels.lower : 0;
  const end = folded && upper ? panels.upper : h;
  if (end<=start) return null;
  return {x:x/w*2-1, y:1-(y-start)/(end-start)*2, view:folded ? (upper?'upper':'lower') : 'flat'};
}

export function revealHeight(seconds, reduced, top) {
  if (reduced) return top+.1;
  // Light the emitter, resolve successive scan rows, then extinguish the leading edge.
  const p=Math.min(1,Math.max(0,(seconds-.18)/2.05));
  return -.05+(top+.15)*p*p*(3-2*p);
}
