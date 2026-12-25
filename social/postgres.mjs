// The pool is injected so tests cannot accidentally select a hosted database.
export function postgres(pool){
  return async fn=>{
    const c=await pool.connect();
    let discard=false;
    try{
      await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await c.query("SET LOCAL lock_timeout = '1500ms'");
      await c.query("SET LOCAL statement_timeout = '3500ms'");
      await c.query("SET LOCAL idle_in_transaction_session_timeout = '5000ms'");
      const deadline=Date.now()+8500;
      const q=async(sql,...params)=>{
        if(Date.now()>deadline)throw Error('transaction deadline');
        let i=0;
        return (await c.query(sql.replaceAll('?',()=>'$'+(++i)),params)).rows;
      };
      const result=await fn(q,' FOR UPDATE');
      await c.query('COMMIT');
      return result;
    }catch(e){
      try{await c.query('ROLLBACK')}catch{discard=true}
      throw e;
    }finally{c.release(discard)}
  };
}
