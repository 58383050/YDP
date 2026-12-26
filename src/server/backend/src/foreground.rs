use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

// @state-holder The listener observes interaction before the domain event loop
// is scheduled. A cancelled response releases its lease just like a full read.
#[derive(Default, Clone)]
pub struct Foreground(Arc<Mutex<Activity>>);

#[derive(Default)]
struct Activity {
    active: usize,
    last: Option<Instant>,
}

pub struct Lease(Arc<Mutex<Activity>>);

impl Foreground {
    pub fn enter(&self, path: &str) -> Option<Lease> {
        let route = path.strip_prefix("/api/")?;
        let mut parts = route.split('/');
        let interactive = match parts.next()? {
            "artist-panel" => parts.next().is_none(),
            "artists" => parts.nth(1) == Some("selection") && parts.next().is_none(),
            "waterfall" | "cover" | "preview" | "similarity" => true,
            _ => false,
        };
        interactive.then(|| {
            self.0.lock().unwrap().active += 1;
            Lease(self.0.clone())
        })
    }

    pub fn busy(&self) -> bool {
        let activity = self.0.lock().unwrap();
        activity.active > 0
            || activity
                .last
                .is_some_and(|t| t.elapsed() < Duration::from_millis(16))
    }
}

impl Drop for Lease {
    fn drop(&mut self) {
        let mut activity = self.0.lock().unwrap();
        activity.active -= 1;
        activity.last = Some(Instant::now());
    }
}
