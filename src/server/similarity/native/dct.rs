//! GM-085. SIMD lanes follow independent frequencies, never reassociate sums.
use core::arch::x86_64::*;

unsafe fn accumulate(sums: &mut [f64; 8], factors: *const f64, value: f64) {
    let x = _mm_set1_pd(value);
    for i in (0..8).step_by(2) {
        let p = sums.as_mut_ptr().add(i);
        _mm_storeu_pd(p, _mm_add_pd(_mm_loadu_pd(p), _mm_mul_pd(x, _mm_loadu_pd(factors.add(i)))));
    }
}

// Output has 2064 sample bytes, 8 hash bytes and two f64 statistics.
pub unsafe fn finish(out: *mut u8, cos: *const f64) {
    let mut coeff = [[0.0; 8]; 7];
    let (mut total, mut square) = (0u32, 0u32);
    for y in 0..32 {
        let mut row = [0.0; 8];
        for x in 0..32 {
            let n = *out.add(y * 32 + x) as u32;
            total += n;
            square += n * n;
            accumulate(&mut row, cos.add(x * 8), n as f64);
        }
        for (u, sums) in coeff.iter_mut().enumerate() {
            accumulate(sums, row.as_ptr(), *cos.add(y * 8 + u + 1));
        }
    }
    // Legacy DCT excludes the entire u=0 row. Order statistic 31 of 56.
    let mut sorted = [0.0; 56];
    for (i, &v) in coeff.iter().flatten().enumerate() {
        let mut j = i;
        while j > 0 && sorted[j - 1] > v {
            sorted[j] = sorted[j - 1];
            j -= 1;
        }
        sorted[j] = v;
    }
    let mut hash = 0u64;
    for (i, &v) in coeff.iter().flatten().enumerate() {
        hash |= ((v > sorted[31]) as u64) << i;
    }
    let mean = total as f64 / 1024.0;
    out.add(2064).cast::<u64>().write_unaligned(hash);
    out.add(2072).cast::<f64>().write_unaligned(mean);
    out.add(2080).cast::<f64>().write_unaligned(square as f64 / 1024.0 - mean * mean);
}
