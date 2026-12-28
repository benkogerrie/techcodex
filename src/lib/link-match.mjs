// Treat input as text only. Never fetch, render or follow an unknown URL.
function key(input){
  if(/^https?:\/\//i.test(input)){
    try{
      const url=new URL(input);
      if(!url.username && !url.password){
        url.hash="";
        return url.href;
      }
    }catch{ /* A malformed URL remains unmatched. */ }
    return "invalid:"+input;
  }
  return "reg:"+input.normalize("NFKC").replace(/\s/g,"").replace(/[‐‑‒–−]/g,"-").toUpperCase();
}
export function matchLinks(rows,country,text){
  const wanted=new Map(text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>[key(x),x]));
  const missing=new Map(wanted);
  const results=rows.filter(r=>{
    if(country && country!==r.country)return false;
    if(!wanted.size)return true;
    const reg=key(r.reg),url=key(r.url);
    missing.delete(reg);missing.delete(url);
    return wanted.has(reg)||wanted.has(url);
  });
  return {results,missing:[...missing.values()],total:wanted.size};
}
