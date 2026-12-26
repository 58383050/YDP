use r275_lab::{Grant, Identity, Result, SITES, Sessions, Target, Ticket, Vault};
use std::time::Instant;

pub fn targets() -> Vec<Target> {
    SITES
        .lines()
        .filter_map(|row| {
            let site = row.split('\t').next()?;
            let target = Target {
                site,
                uid: 101,
                port: (site == "Y").then_some(7911),
            };
            target.kind().ok().map(|_| target)
        })
        .collect()
}

fn fixture(target: Target) -> Result<String> {
    let value = match target.kind()? {
        "Cookie" => format!("lab_session=sample_{}", target.uid),
        "ApiKeyUid" => format!("user_id={}&api_key=sample", target.uid),
        "OAuth1Pair" => "sampleA sampleB".into(),
        "AppPassword" => "sample-application-password".into(),
        _ => format!("sample_{}", target.site),
    };
    Ok(value)
}

pub fn deliver(pending: &mut Sessions, ticket: Ticket) -> Result<Target> {
    let target = ticket.target;
    let payload = fixture(target)?;
    let grant = Grant {
        ticket,
        kind: target.kind()?,
        bytes: payload.as_bytes(),
    };
    pending.accept(
        grant,
        Instant::now(),
        &Vault("simulation.db".into()),
        |bound, bytes| {
            let accepted = bytes == fixture(bound)?.as_bytes();
            Ok(Identity {
                uid: 101,
                read_allowed: accepted,
            })
        },
    )
}

pub fn run(restore: bool) -> Result<()> {
    let mut pending = Sessions::default();
    for target in targets() {
        if !restore {
            let ticket = pending.begin(target, Instant::now())?;
            deliver(&mut pending, ticket)?;
        }
        if !Vault("simulation.db".into()).matches(&target.binding(), fixture(target)?.as_bytes())? {
            return Err("simulation could not be restored".into());
        }
        let status = if restore {
            "restored"
        } else {
            "verified committed restored"
        };
        println!("{} simulated {status}", target.site)
    }
    Ok(())
}
