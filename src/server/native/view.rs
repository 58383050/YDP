use crate::bridge::*;

// Cluster members cannot straddle a logical page. Preserve the empty first page.
pub fn pages(a:&[Js])->R {
    let cards=a[0];
    let capacity=a[1].value()? as u64;
    let n=cards.len()? as u64;
    let out=cards.array(1)?;
    out.put(0,cards.number(0.)?)?;
    let (mut i,mut start,mut count)=(0u64,0u64,1);
    while i<n {
        let raw=cards.at(i as u32)?.get(b"clusterSize\0")?;
        let size=if raw.absent()? {1} else {raw.value()? as u32 as u64};
        if size==0{return Err(())}
        if i>start && i-start+size>capacity {
            start=i;
            out.put(count,cards.number(i as f64)?)?;
            count+=1;
        }
        i+=size;
    }
    Ok(out)
}
// An ambiguous tag has no unique owner. Archive status and the catalog tag
// precedence are resolved while building the index, never per card.
pub fn bindings(a:&[Js])->R {
    let [accounts,map,null]=*<&[Js;3]>::try_from(a).map_err(|_|())?;
    let archived=map.string(b"archived")?;
    for i in 0..accounts.len()? {
        let account=accounts.at(i)?;
        if account.get(b"status\0")?.same(archived)? {continue}
        let mut tag=account.get(b"catalogTag\0")?;
        if tag.absent()? || tag.bytes()?.is_empty() {tag=account.get(b"display_name\0")?}
        if tag.absent()? {continue}
        let suffix=tag.bytes()?;
        if suffix.is_empty(){continue}
        let mut key=account.get(b"platform\0")?.bytes()?;
        key.push(b':');
        key.extend_from_slice(&suffix);
        let id=map.string(&key)?;
        let duplicate=map.method(b"has\0",[id])?.flag()?;
        map.method(b"set\0",[id,if duplicate {null} else {account}])?;
    }
    Ok(map)
}

pub fn participants(a:&[Js])->R {
    let [existing,groups,collaborators,released,main]=*<&[Js;5]>::try_from(a).map_err(|_|())?;
    let mut ids=Vec::new();
    let out=main.array(0)?;
    let mut include=|v:Js|->R<()> {
        let id=v.value()?;
        if !main.same(v)? && !ids.contains(&id) {
            out.put(ids.len() as u32,v)?;
            ids.push(id);
        }
        Ok(())
    };
    for list in [existing,groups,collaborators] {
        for i in 0..list.len()? {include(list.at(i)?)?}
    }
    include(released)?;
    Ok(out)
}
use alloc::vec::Vec;

// Build one inverted index for all requested artists. Rows are kept in original order.
// An artist's society PID can promote an association into a normal card.
fn append(map:Js,id:Js,row:Js)->R<()> {
    let mut bucket=map.method(b"get\0",[id])?;
    if bucket.absent()? {
        bucket=map.array(0)?;
        map.method(b"set\0",[id,bucket])?;
    }
    bucket.put(bucket.len()?,row)
}

pub fn inventory(a:&[Js])->R {
    let [released,filter,resolve,by_artist,by_pid]=*<&[Js;5]>::try_from(a).map_err(|_|())?;
    let limited=!filter.absent()?;
    for i in 0..released.len()? {
        let source=released.at(i)?;
        if limited && !filter.method(b"has\0",[source.get(b"workId\0")?])?.flag()? {continue}
        let entry=resolve.invoke(resolve,[source,released.number(i as f64)?])?;
        let row=entry.get(b"row\0")?;
        let owner=row.get(b"artistId\0")?;
        append(by_artist,owner,entry)?;
        let facts=row.get(b"facts\0")?;
        if facts.absent()? {continue}
        let pid=facts.get(b"pid\0")?;
        if !pid.absent()? {append(by_pid,pid,entry)?}
        if facts.get(b"mainArtistId\0")?.absent()? {continue}
        let participants=facts.get(b"participants\0")?;
        for j in 0..participants.len()? {
            let id=participants.at(j)?;
            if !owner.same(id)? {append(by_artist,id,entry)?}
        }
    }
    Ok(by_artist)
}

pub fn candidates(a:&[Js])->R {
    let [artist,associated,own,pids,by_pid]=*<&[Js;5]>::try_from(a).map_err(|_|())?;
    let mut rows:Vec<(u32,Js)>=Vec::with_capacity(own.len()? as usize);
    let mut collect=|list:Js|->R<()> {
        if list.absent()? {return Ok(())}
        for i in 0..list.len()? {
            let entry=list.at(i)?;
            let row=entry.get(b"row\0")?;
            let facts=row.get(b"facts\0")?;
            let related=!row.get(b"artistId\0")?.same(artist)?
                && (facts.absent()? || !pids.method(b"has\0",[facts.get(b"pid\0")?])?.flag()?);
            if related==associated.flag()? {
                rows.push((entry.get(b"position\0")?.value()? as u32,entry));
            }
        }
        Ok(())
    };
    collect(own)?;
    let extra=pids.method(b"values\0",[])?;
    loop {
        let next=extra.method(b"next\0",[])?;
        if next.get(b"done\0")?.flag()? {break}
        collect(by_pid.method(b"get\0",[next.get(b"value\0")?])?)?;
    }
    rows.sort_unstable_by_key(|x|x.0);
    rows.dedup_by_key(|x|x.0);
    let out=own.array(rows.len() as u32)?;
    for (i,(_,entry)) in rows.into_iter().enumerate(){out.put(i as u32,entry)?}
    Ok(out)
}

// Resolve the presentation origin for every source without mutating stored cards.
pub fn materialize(a:&[Js])->R {
    let [ordered,origin,copy,copy_source]=*<&[Js;4]>::try_from(a).map_err(|_|())?;
    let n=ordered.len()?;
    let cards=ordered.array(n)?;
    for i in 0..n {
        let card=ordered.at(i)?.get(b"card\0")?;
        let tag=card.get(b"tagSource\0")?;
        let rows=card.get(b"sources\0")?;
        let sources=rows.array(rows.len()?)?;
        for j in 0..rows.len()? {
            let row=rows.at(j)?;
            let site=origin.invoke(origin,[row.get(b"source\0")?])?;
            sources.put(j,copy_source.invoke(copy_source,[row,site])?)?;
        }
        let show=!tag.absent()? && !tag.bytes()?.is_empty() && !tag.same(card.get(b"displaySource\0")?)?;
        let tag_origin=if show {origin.invoke(origin,[tag])?} else {tag};
        cards.put(i,copy.invoke(copy,[card,sources,ordered.boolean(show)?,tag_origin])?)?;
    }
    Ok(cards)
}
