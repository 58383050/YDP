use crate::bridge::*;
use alloc::vec::Vec;

fn digit(x:u8)->Option<u8>{
    match x { b'0'..=b'9'=>Some(x-b'0'),b'a'..=b'f'=>Some(x-b'a'+10),
        b'A'..=b'F'=>Some(x-b'A'+10),_=>None }
}
fn decode(s:&[u8])->Option<Vec<u8>> {
    if !s.contains(&b'%'){return None}
    let mut dst=Vec::with_capacity(s.len());
    let mut i=0;
    while i<s.len(){
        if s[i]==b'%' {
            dst.push(digit(*s.get(i+1)?)?*16+digit(*s.get(i+2)?)?);
            i+=3;
        }else{dst.push(s[i]);i+=1}
    }
    core::str::from_utf8(&dst).ok()?;
    Some(dst)
}
pub fn segments(a:&[Js])->R {
    let path=a[0].bytes()?;
    let out=a[0].array(0)?;
    for (i,s) in path.split(|&x|x==b'/').filter(|s|!s.is_empty()).enumerate(){
        let decoded=decode(s);
        out.put(i as u32,out.string(decoded.as_deref().unwrap_or(s))?)?;
    }
    Ok(out)
}

// Cursor and inserts share the caller's SQLite transaction. The JS adapter owns URL policy.
pub fn step(a:&[Js])->R {
    let [cursor,rows,insert,advance,resolve,limit,null]=*<&[Js;7]>::try_from(a).map_err(|_|())?;
    let after=cursor.method(b"get\0",[])?.get(b"after_id\0")?;
    if after.absent()? {return null.boolean(false)}
    let page=rows.method(b"all\0",[after,limit])?;
    let n=page.len()?;
    let bind=insert.get(b"run\0")?;
    for i in 0..n {
        let row=page.at(i)?;
        let link=resolve.invoke(resolve,[row])?;
        if !link.absent()? {
            bind.invoke(insert,[link.get(b"sourcePid\0")?,row.get(b"work_id\0")?])?;
        }
    }
    let more=n>0 && n as f64==limit.value()?;
    advance.method(b"run\0",[if more {page.at(n-1)?.get(b"id\0")?} else {null}])?;
    null.boolean(more)
}
