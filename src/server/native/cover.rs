use crate::bridge::*;
use alloc::vec::Vec;

// Stable partition once per pump. Consume the remaining per-site budget in order.
// A task that cannot run keeps its relative position in the same queue.
pub fn schedule(a:&[Js])->R {
    let [queue,selected,site_of,slots,skip]=*<&[Js;5]>::try_from(a).map_err(|_|())?;
    let n=queue.len()?;
    let mut tasks=Vec::with_capacity(n as usize);
    for i in 0..n {
        let item=queue.at(i)?;
        let site=site_of.invoke(site_of,[item])?;
        let first=selected.method(b"has\0",[item.get(b"artistId\0")?])?.flag()?;
        tasks.push((item,site,first,false));
    }
    let ready=queue.array(0)?;
    let waiting=queue.array(0)?;
    let mut budgets:Vec<(Js,f64)>=Vec::new();
    for priority in [true,false] {
        for (item,site,first,taken) in &mut tasks {
            if *first!=priority {continue}
            let mut index=0;
            while index<budgets.len() && !budgets[index].0.same(*site)? {index+=1}
            if index==budgets.len(){
                budgets.push((*site,slots.invoke(slots,[*site])?.value()?));
            }
            if budgets[index].1<=0. {continue}
            *taken=true;
            if !skip.invoke(skip,[*item])?.flag()? {
                budgets[index].1-=1.;
                ready.put(ready.len()?,*item)?;
            }
        }
    }
    for (item,_,_,taken) in tasks {
        if !taken {waiting.put(waiting.len()?,item)?}
    }
    let out=queue.array(2)?;
    out.put(0,ready)?;
    out.put(1,waiting)?;
    Ok(out)
}

// Index hits avoid any filesystem call. Do not cache a miss or malformed metadata.
pub fn lookup(a:&[Js])->R {
    let [index,key,load]=*<&[Js;3]>::try_from(a).map_err(|_|())?;
    let cached=index.method(b"get\0",[key])?;
    if !cached.absent()? {return Ok(cached)}
    let value=load.invoke(load,[key])?;
    if !value.absent()? {index.method(b"set\0",[key,value])?;}
    Ok(value)
}

pub fn admit(a:&[Js])->R {
    let [pending,cache,retries,queue,budget]=*<&[Js;5]>::try_from(a).map_err(|_|())?;
    let iter=pending.method(b"entries\0",[])?;
    for _ in 0..budget.value()? as usize {
        let next=iter.method(b"next\0",[])?;
        if next.get(b"done\0")?.flag()? {break}
        let pair=next.get(b"value\0")?;
        let (key,item)=(pair.at(0)?,pair.at(1)?);
        pending.method(b"delete\0",[key])?;
        if !cache.method(b"has\0",[item.get(b"workId\0")?,item.get(b"pageKey\0")?,item.get(b"variant\0")?])?.flag()?
            && !retries.method(b"has\0",[key])?.flag()? {
            queue.put(queue.len()?,item)?;
        }
    }
    Ok(queue)
}
