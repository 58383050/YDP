use super::*;
use r275_lab::{Result, storage::Writer};
use std::{sync::mpsc, time::Duration};

const WAIT: Duration = Duration::from_secs(10);

fn open() -> (TempDir, Writer) {
    let dir = sample();
    let writer = Writer::open(&dir.path().join("sample.db")).unwrap();
    (dir, writer)
}

fn block(writer: &Writer, import: bool) -> Result<mpsc::Sender<()>> {
    let (entered, ready) = mpsc::channel();
    let (release, wait) = mpsc::channel();
    let job = move |_: &Connection| -> Result<()> {
        entered.send(())?;
        wait.recv_timeout(WAIT)?;
        Ok(())
    };
    let _receipt = if import {
        writer.import(job)?
    } else {
        writer.submit(false, job)?
    };
    ready.recv_timeout(WAIT)?;
    Ok(release)
}

#[test]
fn confirmed_import_waits_for_current_work_and_gates_even_a_new_foreground_write() -> Result<()> {
    let (_dir, writer) = open();
    let resume = block(&writer, false)?;
    let (send, events) = mpsc::channel();
    let log = send.clone();
    let merge = writer.import(move |_| {
        log.send("merge")?;
        Ok(())
    })?;
    let foreground = writer.submit(true, move |_| {
        send.send("selection")?;
        Ok(())
    })?;
    assert!(events.try_recv().is_err());
    resume.send(())?;
    merge.recv_timeout(WAIT)??;
    foreground.recv_timeout(WAIT)??;
    assert_eq!(
        events.into_iter().collect::<Vec<_>>(),
        ["merge", "selection"]
    );
    writer.shutdown()
}

#[test]
fn background_callbacks_submitted_during_import_resume_in_fifo_order() -> Result<()> {
    let (_dir, writer) = open();
    let release = block(&writer, true)?;
    let (send, events) = mpsc::channel();
    let mut receipts = vec![];
    for action in [1, 2, 3, 4] {
        let log = send.clone();
        receipts.push(writer.submit(false, move |_| {
            log.send(action)?;
            Ok(())
        })?);
    }
    drop(send);
    assert!(events.try_recv().is_err());
    release.send(())?;
    for receipt in receipts {
        receipt.recv_timeout(WAIT)??;
    }
    assert_eq!(events.into_iter().collect::<Vec<_>>(), [1, 2, 3, 4]);
    writer.shutdown()
}

#[test]
fn a_failed_merge_rolls_back_before_the_following_writer_observes_it() -> Result<()> {
    let (_dir, writer) = open();
    let failed = writer.import(|db| {
        db.execute("UPDATE artist_name SET name='Uncommitted'", [])?;
        Err("bad record".into())
    })?;
    let (send, observed) = mpsc::channel();
    let next = writer.submit(false, move |db| {
        send.send(
            db.query_row("SELECT name FROM artist_name WHERE id=1", [], |r| {
                r.get::<_, String>(0)
            })?,
        )?;
        Ok(())
    })?;
    assert_eq!(
        failed.recv_timeout(WAIT)?.unwrap_err().to_string(),
        "bad record"
    );
    next.recv_timeout(WAIT)??;
    assert_eq!(observed.recv_timeout(WAIT)?, "Studio 01");
    writer.shutdown()
}

#[test]
fn exit_cancels_unstarted_import_without_dropping_accepted_background_work() -> Result<()> {
    let (dir, writer) = open();
    let resume = block(&writer, false)?;
    let pending = writer.import(|db| {
        db.execute("UPDATE artist_name SET name='Never run'", [])?;
        Ok(())
    })?;
    let later = writer.submit(false, |db| {
        db.execute(
            "INSERT INTO ui_pref(key,value) VALUES('waterfall_full_img_preload','true')",
            [],
        )?;
        Ok(())
    })?;
    writer.close_imports();
    assert!(
        pending
            .recv_timeout(WAIT)?
            .unwrap_err()
            .to_string()
            .contains("cancelled")
    );
    resume.send(())?;
    later.recv_timeout(WAIT)??;
    writer.drain(WAIT)?;
    writer.shutdown()?;
    let preload: String = Connection::open(dir.path().join("sample.db"))?.query_row(
        "SELECT value FROM ui_pref WHERE key='waterfall_full_img_preload'",
        [],
        |row| row.get(0),
    )?;
    assert_eq!(preload, "true");
    frame(
        dir.path(),
        &["open", "visible=Studio 01", "absent=Never run"],
        &["artist=Studio 01 "],
    );
    Ok(())
}

#[test]
fn two_queued_imports_are_dropped_and_an_intervening_write_still_commits() -> Result<()> {
    let (dir, writer) = open();
    let release = block(&writer, false)?;
    let first = writer.import(|_| panic!("first import started"))?;
    let retained = writer.submit(true, |db| {
        db.execute("UPDATE artist_name SET name='Kept'", [])?;
        Ok(())
    })?;
    let second = writer.import(|_| panic!("second import started"))?;
    writer.close_imports();
    writer.close_imports();
    for item in [first, second] {
        assert!(
            item.recv_timeout(WAIT)?
                .unwrap_err()
                .to_string()
                .contains("cancelled")
        );
    }
    release.send(())?;
    retained.recv_timeout(WAIT)??;
    writer.shutdown()?;
    frame(dir.path(), &["open", "visible=Kept"], &["artist=Kept "]);
    Ok(())
}

#[test]
fn an_import_that_already_started_finishes_atomically_on_exit() -> Result<()> {
    let (dir, writer) = open();
    let (entered, ready) = mpsc::channel();
    let (release, wait) = mpsc::channel();
    let running = writer.import(move |db| {
        db.execute("UPDATE artist_name SET name='First step'", [])?;
        entered.send(())?;
        wait.recv_timeout(WAIT)?;
        db.execute("UPDATE artist_name SET name='Finished'", [])?;
        Ok(())
    })?;
    ready.recv_timeout(WAIT)?;
    writer.close_imports();
    assert!(running.try_recv().is_err());
    release.send(())?;
    running.recv_timeout(WAIT)??;
    writer.shutdown()?;
    frame(
        dir.path(),
        &["open", "visible=Finished"],
        &["artist=Finished "],
    );
    Ok(())
}

#[test]
fn a_late_confirmation_is_refused_until_a_new_session_explicitly_submits_it() -> Result<()> {
    let (dir, writer) = open();
    writer.close_imports();
    assert!(writer.import(|_| panic!("late import ran")).is_err());
    writer.shutdown()?;
    let reopened = Writer::open(&dir.path().join("sample.db"))?;
    reopened
        .import(|db| {
            db.execute("UPDATE artist_name SET name='Reselected'", [])?;
            Ok(())
        })?
        .recv_timeout(WAIT)??;
    reopened.shutdown()?;
    frame(
        dir.path(),
        &["open", "visible=Reselected"],
        &["artist=Reselected "],
    );
    Ok(())
}

#[test]
fn a_preview_without_confirmation_is_not_resumed_by_the_next_desktop_session() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage", "export", "selected.db"]);
    frame(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "label=源路径",
            "paste=selected.db",
            "label=预览导入",
            "visible=安全副本路径",
            "visible=确认合并",
        ],
        &["panel=Some(Settings)"],
    );
    frame(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "absent=确认合并",
            "absent=安全副本路径",
            "visible=源路径",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn cancelling_management_admission_rejects_a_real_confirmed_package_before_safety_copy()
-> Result<()> {
    let source =
        seeded("INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','remote');");
    let dir = sample();
    let root = dir.path();
    let package = root.join("import.db");
    run(
        source.path(),
        &["storage", "export", package.to_str().unwrap()],
    );
    let plan = json(root, &["storage", "preview", "import.db"]);
    let writer = Writer::open(&root.join("sample.db"))?;
    writer.close_imports();
    let safety = root.join("safety.db");
    let result = r275_lab::storage::import_package(
        &writer,
        &package,
        plan["token"].as_str().unwrap(),
        &safety,
    );
    assert!(result.unwrap_err().to_string().contains("cancelled"));
    writer.shutdown()?;
    assert!(!safety.exists());
    assert_eq!(json(root, &["storage", "preview", "import.db"]), plan);
    Ok(())
}
