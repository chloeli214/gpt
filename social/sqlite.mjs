import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

export function store(path=':memory:'){
  const db=new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout=2500; PRAGMA foreign_keys=ON');
  try{
    db.exec('BEGIN IMMEDIATE');
    const migration=name=>db.exec(readFileSync(new URL('../netlify/database/migrations/'+name+'.sql',import.meta.url),'utf8'));
    if(!db.prepare("SELECT name FROM sqlite_master WHERE name='rl_people'").get())
      migration('20261226000100_park_friends');
    if(!db.prepare('PRAGMA table_info(rl_people)').all().some(c=>c.name==='valid_until'))
      migration('20261226000200_circle_access');
    if(!db.prepare("SELECT name FROM sqlite_master WHERE name='rl_nonce_limits'").get())
      migration('20261226000300_circle_nonce_limit');
    if(!db.prepare("SELECT name FROM sqlite_master WHERE name='rl_notes'").get())
      migration('20261226000400_circle_notes');
    if(!db.prepare("SELECT name FROM sqlite_master WHERE name='rl_sync'").get())
      migration('20261226000500_study_sync');
    db.exec('COMMIT');
  }catch(e){db.close();throw e}
  let previous=Promise.resolve();
  const transaction=fn=>{
    const next=previous.then(async()=>{
      db.exec('BEGIN IMMEDIATE');
      try{
        const value=await fn((sql,...params)=>db.prepare(sql).all(...params));
        db.exec('COMMIT');
        return value;
      }catch(e){
        db.exec('ROLLBACK');
        throw e;
      }
    });
    previous=next.catch(()=>{});
    return next;
  };
  return {transaction,close:()=>db.close()};
}
