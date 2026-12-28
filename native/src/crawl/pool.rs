use std::{collections::HashMap, sync::{Arc, LazyLock, Mutex, Weak}};
use tokio::sync::Semaphore;

type Key = (String, Option<u16>);
// @state-holder Capacity belongs to an endpoint across concurrent desktop drains.
// A loopback fixture never consumes a public permit.
static POOLS: LazyLock<Mutex<HashMap<Key, Weak<Semaphore>>>> = LazyLock::new(Default::default);


pub(crate) fn pool(lane: String, fixture: Option<u16>, capacity: usize) -> Arc<Semaphore> {
    let mut pools = POOLS.lock().unwrap();
    pools.retain(|_, weak| weak.strong_count() != 0);
    let weak = pools.entry((lane, fixture)).or_default();
    weak.upgrade().unwrap_or_else(|| {
        let pool = Arc::new(Semaphore::new(capacity));
        *weak = Arc::downgrade(&pool);
        pool
    })
}

// Wait for the first saturated lane without polling timers. The scheduler
// re-evaluates foreground priority before actually taking the released slot.
pub(super) async fn available(pools: Vec<Arc<Semaphore>>) {
    use std::task::Poll;
    let mut waits: Vec<_> = pools.into_iter()
        .map(|p| Box::pin(p.acquire_owned())).collect();
    std::future::poll_fn(|cx| {
        if waits.iter_mut().any(|wait| wait.as_mut().poll(cx).is_ready()) {
            Poll::Ready(())
        } else {
            Poll::Pending
        }
    }).await
}
