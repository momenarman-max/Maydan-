import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

// The development server and the hosted Worker share a storage interface.
// Conditional inserts and updates are single statements, including across processes.
export function sqliteBucket(file){
  mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS objects(
      key TEXT PRIMARY KEY, etag TEXT NOT NULL, metadata TEXT NOT NULL, body BLOB NOT NULL
    ) STRICT;`);
  const read=db.prepare('SELECT * FROM objects WHERE key=?');
  const insert='INSERT INTO objects(key,etag,metadata,body) VALUES(?,?,?,?)';
  const create=db.prepare(insert+' ON CONFLICT(key) DO NOTHING');
  const replace=db.prepare(insert+' ON CONFLICT(key) DO UPDATE SET etag=excluded.etag,metadata=excluded.metadata,body=excluded.body');
  const update=db.prepare('UPDATE objects SET etag=?,metadata=?,body=? WHERE key=? AND etag=?');
  const remove=db.prepare('DELETE FROM objects WHERE key=?');
  const scan=db.prepare('SELECT key,etag,metadata FROM objects WHERE key>? AND substr(key,1,length(?))=? ORDER BY key LIMIT ?');
  function meta({key,etag,metadata}){
    return {key,etag,version:etag,customMetadata:JSON.parse(metadata)};
  }
  return {
    async get(key){
      const row=read.get(key);
      if(!row)return null;
      const body=Buffer.from(row.body);
      return {...meta(row),body,text:async()=>body.toString(),json:async()=>JSON.parse(body.toString()),arrayBuffer:async()=>Uint8Array.from(body).buffer};
    },
    async put(key,value,{onlyIf={},customMetadata={}}={}){
      const body=typeof value==='string'?Buffer.from(value):Buffer.from(await new Response(value).arrayBuffer());
      const etag=randomUUID(),metadata=JSON.stringify(customMetadata);
      const result=onlyIf.etagMatches!==undefined
        ?update.run(etag,metadata,body,key,onlyIf.etagMatches)
        :(onlyIf.etagDoesNotMatch==='*'?create:replace).run(key,etag,metadata,body);
      return result.changes?meta({key,etag,metadata}):null;
    },
    async list({prefix='',cursor='',limit=1000}={}){
      const rows=scan.all(cursor,prefix,prefix,limit+1);
      const objects=rows.slice(0,limit).map(meta);
      return {objects,truncated:rows.length>limit,cursor:objects.at(-1)?.key};
    },
    async delete(key){remove.run(key)},
    close(){db.close()}
  };
}
