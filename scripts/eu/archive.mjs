// No public HTTP endpoint. Only read TechCodex release assets.
export default {
 async scheduled(controller,env){
   for(const code of ["NL","DE","SE","HR","BE","LV"]){
     const result=await fetch("https://techcodex.org/eu-data/archive-"+code+".json",{cache:"no-store"});
     if(!result.ok)throw Error(code+" unavailable");
     const {stamp,entries,changes}=await result.json();
     if(!stamp||!entries.length||!Array.isArray(changes)) throw Error(code+" invalid snapshot");
     const last=await env.DB.prepare("SELECT stamp FROM checks WHERE country=?").bind(code).first("stamp");
     if(last && last>=stamp)continue;
     const sql=[env.DB.prepare("DELETE FROM registrations WHERE country=?").bind(code)];
     for(let i=0;i<entries.length;i+=400)
       sql.push(env.DB.prepare("INSERT INTO registrations SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)").bind(code,JSON.stringify(entries.slice(i,i+400))));
     for(let i=0;i<changes.length;i+=200)
       sql.push(env.DB.prepare("INSERT OR IGNORE INTO events SELECT ?,value FROM json_each(?)").bind(code,JSON.stringify(changes.slice(i,i+200))));
     sql.push(env.DB.prepare("INSERT OR REPLACE INTO checks VALUES(?,?,?)").bind(code,stamp,entries.length));
     await env.DB.batch(sql);
   }
 }
};