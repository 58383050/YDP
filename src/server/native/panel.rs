use crate::bridge::*;

// Stable artist buckets. All handles belong to this request's Node scope.
pub fn group(a:&[Js])->R {
    let [accounts,groups]=*<&[Js;2]>::try_from(a).map_err(|_|())?;
    for i in 0..accounts.len()? {
        let row=accounts.at(i)?;
        let id=row.get(b"artist_id\0")?;
        let mut list=groups.method(b"get\0",[id])?;
        if list.absent()? {
            list=groups.array(0)?;
            groups.method(b"set\0",[id,list])?;
        }
        list.put(list.len()?,row)?;
    }
    Ok(groups)
}

// Only failures after the last recovery are open. Preserve event order.
pub fn failures(a:&[Js])->R {
    let events=a[0];
    let recovery=events.string(b"recovery")?;
    let failure=events.string(b"failure")?;
    let mut out=events.array(0)?;
    for i in 0..events.len()? {
        let event=events.at(i)?;
        let kind=event.get(b"kind\0")?;
        if kind.same(recovery)? {out=events.array(0)?}
        else if kind.same(failure)? {out.put(out.len()?,event)?}
    }
    Ok(out)
}
