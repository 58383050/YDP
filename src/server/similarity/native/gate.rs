//! #83/#84/#85 new-site similarity gate bitset kernel (Windows x64 Node-API).
//! Flat TypedArray inputs only; synchronous, zero retained JS handles, no threads.
#![no_std]
extern crate alloc;

use alloc::{vec, vec::Vec};
use core::{
    alloc::{GlobalAlloc, Layout},
    ffi::c_void,
    ptr,
    slice,
};

type H = *mut c_void;
type Callback = unsafe extern "C" fn(H, H) -> H;

const NAPI_INT32: i32 = 5;
const NAPI_UINT32: i32 = 6;
const NAPI_FLOAT64: i32 = 8;
const EMPTY: u32 = u32::MAX;

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn napi_create_function(e: H, s: *const u8, n: usize, f: Callback, d: H, o: *mut H) -> i32;
    fn napi_set_named_property(e: H, obj: H, name: *const u8, v: H) -> i32;
    fn napi_get_cb_info(e: H, i: H, n: *mut usize, args: *mut H, this: *mut H, d: *mut H) -> i32;
    fn napi_get_typedarray_info(
        e: H, v: H, kind: *mut i32, len: *mut usize, data: *mut H, ab: *mut H, off: *mut usize,
    ) -> i32;
    fn napi_get_value_double(e: H, v: H, out: *mut f64) -> i32;
    fn napi_create_uint32(e: H, v: u32, out: *mut H) -> i32;
    fn napi_create_arraybuffer(e: H, bytes: usize, data: *mut H, out: *mut H) -> i32;
    fn napi_create_typedarray(e: H, kind: i32, len: usize, ab: H, off: usize, out: *mut H) -> i32;
    fn napi_throw_type_error(e: H, code: *const u8, msg: *const u8) -> i32;
}

#[link(name = "msvcrt", kind = "raw-dylib")]
extern "C" {
    pub fn memcpy(dest: *mut c_void, src: *const c_void, n: usize) -> *mut c_void;
    pub fn memset(dest: *mut c_void, byte: i32, n: usize) -> *mut c_void;
    pub fn memmove(dest: *mut c_void, src: *const c_void, n: usize) -> *mut c_void;
}

#[no_mangle]
pub static _fltused: i32 = 0;

#[link(name = "kernel32", kind = "raw-dylib")]
extern "system" {
    fn GetProcessHeap() -> H;
    fn HeapAlloc(h: H, flags: u32, n: usize) -> H;
    fn HeapFree(h: H, flags: u32, v: H) -> i32;
}

struct Heap;
unsafe impl GlobalAlloc for Heap {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        if l.align() > 16 {
            return ptr::null_mut();
        }
        HeapAlloc(GetProcessHeap(), 0, l.size()).cast()
    }
    unsafe fn dealloc(&self, p: *mut u8, _: Layout) {
        HeapFree(GetProcessHeap(), 0, p.cast());
    }
}

#[global_allocator]
static HEAP: Heap = Heap;

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { core::arch::asm!("ud2", options(noreturn)) }
}

#[inline]
fn hash_key(work: u64, page: u32) -> usize {
    let mut h = work ^ (u64::from(page)).wrapping_mul(0x9E37_79B9_7F4A_7C15);
    h ^= h >> 30;
    h = h.wrapping_mul(0xBF58_476D_1CE4_E5B9);
    h ^= h >> 27;
    h as usize
}

#[inline]
fn work_key(v: f64) -> u64 {
    (v as i64) as u64
}

fn table_cap(n: usize) -> usize {
    let mut cap = 8usize;
    let target = n.saturating_mul(2).max(8);
    while cap < target {
        cap <<= 1;
    }
    cap
}

struct PageTable {
    keys_w: Vec<u64>,
    keys_p: Vec<u32>,
    heads: Vec<u32>,
    next: Vec<u32>,
    mask: usize,
}

impl PageTable {
    fn build(works: &[f64], pages: &[u32]) -> Self {
        let n = works.len();
        let cap = table_cap(n);
        let mask = cap - 1;
        let mut keys_w = vec![0u64; cap];
        let mut keys_p = vec![0u32; cap];
        let mut heads = vec![EMPTY; cap];
        let mut next = vec![EMPTY; n];
        for i in 0..n {
            let w = work_key(works[i]);
            let p = pages[i];
            let mut slot = hash_key(w, p) & mask;
            loop {
                let head = heads[slot];
                if head == EMPTY {
                    keys_w[slot] = w;
                    keys_p[slot] = p;
                    heads[slot] = i as u32;
                    break;
                }
                if keys_w[slot] == w && keys_p[slot] == p {
                    next[i] = head;
                    heads[slot] = i as u32;
                    break;
                }
                slot = (slot + 1) & mask;
            }
        }
        Self { keys_w, keys_p, heads, next, mask }
    }

    #[inline]
    fn find_head(&self, w: u64, p: u32) -> u32 {
        let mut slot = hash_key(w, p) & self.mask;
        loop {
            let head = self.heads[slot];
            if head == EMPTY {
                return EMPTY;
            }
            if self.keys_w[slot] == w && self.keys_p[slot] == p {
                return head;
            }
            slot = (slot + 1) & self.mask;
        }
    }
}

unsafe fn typed_ro<'a, T>(e: H, v: H, expected: i32) -> Option<&'a [T]> {
    let (mut kind, mut len, mut data) = (-1, 0usize, ptr::null_mut());
    if napi_get_typedarray_info(e, v, &mut kind, &mut len, &mut data, ptr::null_mut(), ptr::null_mut()) != 0
        || kind != expected
    {
        return None;
    }
    if len == 0 {
        return Some(&[]);
    }
    if data.is_null() {
        return None;
    }
    Some(slice::from_raw_parts(data.cast::<T>(), len))
}

unsafe fn typed_rw<'a, T>(e: H, v: H, expected: i32) -> Option<&'a mut [T]> {
    let (mut kind, mut len, mut data) = (-1, 0usize, ptr::null_mut());
    if napi_get_typedarray_info(e, v, &mut kind, &mut len, &mut data, ptr::null_mut(), ptr::null_mut()) != 0
        || kind != expected
    {
        return None;
    }
    if len == 0 {
        return Some(&mut []);
    }
    if data.is_null() {
        return None;
    }
    Some(slice::from_raw_parts_mut(data.cast::<T>(), len))
}

unsafe fn num_usize(e: H, v: H) -> Option<usize> {
    let mut x = 0.0f64;
    if napi_get_value_double(e, v, &mut x) != 0 || !x.is_finite() || x < 0.0 {
        return None;
    }
    Some(x as usize)
}

unsafe fn new_u32_array(e: H, values: &[u32]) -> Option<H> {
    let mut ab = ptr::null_mut();
    let mut data = ptr::null_mut();
    let bytes = values.len().checked_mul(4)?;
    if napi_create_arraybuffer(e, bytes, &mut data, &mut ab) != 0 {
        return None;
    }
    if bytes > 0 {
        ptr::copy_nonoverlapping(values.as_ptr(), data.cast::<u32>(), values.len());
    }
    let mut ta = ptr::null_mut();
    if napi_create_typedarray(e, NAPI_UINT32, values.len(), ab, 0, &mut ta) != 0 {
        return None;
    }
    Some(ta)
}

unsafe fn new_i32_pair(e: H, a: i32, b: i32) -> Option<H> {
    let mut ab = ptr::null_mut();
    let mut data = ptr::null_mut();
    if napi_create_arraybuffer(e, 8, &mut data, &mut ab) != 0 {
        return None;
    }
    let out = slice::from_raw_parts_mut(data.cast::<i32>(), 2);
    out[0] = a;
    out[1] = b;
    let mut ta = ptr::null_mut();
    if napi_create_typedarray(e, NAPI_INT32, 2, ab, 0, &mut ta) != 0 {
        return None;
    }
    Some(ta)
}

fn words_for(m: usize) -> usize {
    (m + 31) >> 5
}

unsafe fn op_init_self(e: H, args: &[H]) -> Option<H> {
    let e_work = typed_ro::<f64>(e, args[0], NAPI_FLOAT64)?;
    let e_page = typed_ro::<u32>(e, args[1], NAPI_UINT32)?;
    let n_work = typed_ro::<f64>(e, args[2], NAPI_FLOAT64)?;
    let n_page = typed_ro::<u32>(e, args[3], NAPI_UINT32)?;
    let bitset = typed_rw::<u32>(e, args[4], NAPI_UINT32)?;
    let (m, k) = (e_work.len(), n_work.len());
    if e_page.len() != m || n_page.len() != k {
        return None;
    }
    let wpr = words_for(m);
    if bitset.len() < k.checked_mul(wpr)? {
        return None;
    }
    if m == 0 || k == 0 {
        return Some(args[4]);
    }
    let existing = PageTable::build(e_work, e_page);
    for ni in 0..k {
        let mut ei = existing.find_head(work_key(n_work[ni]), n_page[ni]);
        let row = ni * wpr;
        while ei != EMPTY {
            let idx = ei as usize;
            bitset[row + (idx >> 5)] |= 1u32 << (idx & 31);
            ei = existing.next[idx];
        }
    }
    Some(args[4])
}

unsafe fn op_mark_pairs(e: H, args: &[H]) -> Option<H> {
    let e_work = typed_ro::<f64>(e, args[0], NAPI_FLOAT64)?;
    let e_page = typed_ro::<u32>(e, args[1], NAPI_UINT32)?;
    let n_work = typed_ro::<f64>(e, args[2], NAPI_FLOAT64)?;
    let n_page = typed_ro::<u32>(e, args[3], NAPI_UINT32)?;
    let p_lw = typed_ro::<f64>(e, args[4], NAPI_FLOAT64)?;
    let p_lp = typed_ro::<u32>(e, args[5], NAPI_UINT32)?;
    let p_rw = typed_ro::<f64>(e, args[6], NAPI_FLOAT64)?;
    let p_rp = typed_ro::<u32>(e, args[7], NAPI_UINT32)?;
    let bitset = typed_rw::<u32>(e, args[8], NAPI_UINT32)?;
    let (m, k, p) = (e_work.len(), n_work.len(), p_lw.len());
    if e_page.len() != m || n_page.len() != k || p_lp.len() != p || p_rw.len() != p || p_rp.len() != p {
        return None;
    }
    let wpr = words_for(m);
    if bitset.len() < k.checked_mul(wpr)? {
        return None;
    }
    let mut marked: u32 = 0;
    if m > 0 && k > 0 && p > 0 {
        let existing = PageTable::build(e_work, e_page);
        let new_tbl = PageTable::build(n_work, n_page);
        for i in 0..p {
            let (lw, lp) = (work_key(p_lw[i]), p_lp[i]);
            let (rw, rp) = (work_key(p_rw[i]), p_rp[i]);
            let n_left = new_tbl.find_head(lw, lp);
            if n_left != EMPTY {
                let mut ei = existing.find_head(rw, rp);
                while ei != EMPTY {
                    let e_idx = ei as usize;
                    let word_off = e_idx >> 5;
                    let mask = 1u32 << (e_idx & 31);
                    let mut ni = n_left;
                    while ni != EMPTY {
                        let n_idx = ni as usize;
                        bitset[n_idx * wpr + word_off] |= mask;
                        marked = marked.wrapping_add(1);
                        ni = new_tbl.next[n_idx];
                    }
                    ei = existing.next[e_idx];
                }
            }
            let n_right = new_tbl.find_head(rw, rp);
            if n_right != EMPTY {
                let mut ei = existing.find_head(lw, lp);
                while ei != EMPTY {
                    let e_idx = ei as usize;
                    let word_off = e_idx >> 5;
                    let mask = 1u32 << (e_idx & 31);
                    let mut ni = n_right;
                    while ni != EMPTY {
                        let n_idx = ni as usize;
                        bitset[n_idx * wpr + word_off] |= mask;
                        marked = marked.wrapping_add(1);
                        ni = new_tbl.next[n_idx];
                    }
                    ei = existing.next[e_idx];
                }
            }
        }
    }
    let mut out = ptr::null_mut();
    if napi_create_uint32(e, marked, &mut out) != 0 {
        return None;
    }
    Some(out)
}

unsafe fn op_find_incomplete(e: H, args: &[H]) -> Option<H> {
    let bitset = typed_ro::<u32>(e, args[0], NAPI_UINT32)?;
    let n_ord = typed_ro::<u32>(e, args[1], NAPI_UINT32)?;
    let m = num_usize(e, args[2])?;
    let work_count = num_usize(e, args[3])?;
    let stop_at_first = num_usize(e, args[4])? != 0;
    let k = n_ord.len();
    let wpr = words_for(m);
    if bitset.len() < k.checked_mul(wpr)? {
        return None;
    }
    if m == 0 || k == 0 || work_count == 0 {
        return new_u32_array(e, &[]);
    }
    let full_words = m >> 5;
    let rem = m & 31;
    let tail_mask = if rem == 0 { 0u32 } else { (1u32 << rem) - 1 };
    let mut seen = vec![0u8; work_count];
    let mut out = Vec::new();
    for ni in 0..k {
        let ord = n_ord[ni] as usize;
        if ord >= work_count {
            return None;
        }
        if seen[ord] != 0 {
            continue;
        }
        let row = &bitset[ni * wpr..(ni + 1) * wpr];
        let mut missing = false;
        for w in 0..full_words {
            if row[w] != u32::MAX {
                missing = true;
                break;
            }
        }
        if !missing && rem > 0 && (row[full_words] & tail_mask) != tail_mask {
            missing = true;
        }
        if missing {
            seen[ord] = 1;
            out.push(ord as u32);
            if stop_at_first {
                break;
            }
        }
    }
    new_u32_array(e, &out)
}

unsafe fn op_first_missing(e: H, args: &[H]) -> Option<H> {
    let bitset = typed_ro::<u32>(e, args[0], NAPI_UINT32)?;
    let m = num_usize(e, args[1])?;
    let k = num_usize(e, args[2])?;
    let wpr = words_for(m);
    if bitset.len() < k.checked_mul(wpr)? {
        return None;
    }
    if m == 0 || k == 0 {
        return new_i32_pair(e, -1, -1);
    }
    let full_words = m >> 5;
    let rem = m & 31;
    let tail_mask = if rem == 0 { 0u32 } else { (1u32 << rem) - 1 };
    for ni in 0..k {
        let row = &bitset[ni * wpr..(ni + 1) * wpr];
        for w in 0..full_words {
            if row[w] != u32::MAX {
                let bit = (!row[w]).trailing_zeros() as usize;
                return new_i32_pair(e, ni as i32, ((w << 5) + bit) as i32);
            }
        }
        if rem > 0 {
            let missing_bits = (!row[full_words]) & tail_mask;
            if missing_bits != 0 {
                let bit = missing_bits.trailing_zeros() as usize;
                return new_i32_pair(e, ni as i32, ((full_words << 5) + bit) as i32);
            }
        }
    }
    new_i32_pair(e, -1, -1)
}

struct Export {
    name: &'static [u8],
    arity: usize,
    op: unsafe fn(H, &[H]) -> Option<H>,
}

static OPS: &[Export] = &[
    Export { name: b"initSelf\0", arity: 5, op: op_init_self },
    Export { name: b"markPairs\0", arity: 9, op: op_mark_pairs },
    Export { name: b"findIncomplete\0", arity: 5, op: op_find_incomplete },
    Export { name: b"firstMissing\0", arity: 3, op: op_first_missing },
];

unsafe extern "C" fn dispatch(e: H, info: H) -> H {
    let nil = ptr::null_mut();
    let mut raw = [nil; 10];
    let mut n = raw.len();
    let mut data = nil;
    if napi_get_cb_info(e, info, &mut n, raw.as_mut_ptr(), ptr::null_mut(), &mut data) == 0 {
        let exp = &*data.cast::<Export>();
        if n == exp.arity && n <= raw.len() {
            if let Some(out) = (exp.op)(e, &raw[..n]) {
                return out;
            }
        }
    }
    napi_throw_type_error(e, ptr::null(), b"Invalid similarity gate buffers\0".as_ptr());
    nil
}

#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env: H, exports: H) -> H {
    for exp in OPS {
        let mut func = ptr::null_mut();
        if napi_create_function(
            env,
            exp.name.as_ptr(),
            exp.name.len() - 1,
            dispatch,
            ptr::from_ref(exp).cast_mut().cast(),
            &mut func,
        ) != 0
            || napi_set_named_property(env, exports, exp.name.as_ptr(), func) != 0
        {
            return ptr::null_mut();
        }
    }
    exports
}
