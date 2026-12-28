//! Binary wire format: big-endian, first byte is the opcode, strings are UTF-16 with a u8 length.

use bytes::Bytes;

#[derive(Default)]
pub struct W(Vec<u8>);

pub fn hello(name: &str, skin: i32) -> Vec<u8> {
    let u: Vec<u16> = name.encode_utf16().collect();
    let mut m = vec![1u8, u.len() as u8];
    u.iter().for_each(|c| m.extend(c.to_be_bytes()));
    m.push(0);
    m.extend(skin.to_be_bytes());
    m.extend(0i32.to_be_bytes());
    m.push(0);
    m
}

impl W {
    pub fn op(op: u8) -> Self {
        let mut v = Vec::with_capacity(64);
        v.push(op);
        W(v)
    }
    pub fn u8(mut self, v: u8) -> Self {
        self.0.push(v);
        self
    }
    pub fn i16(mut self, v: i16) -> Self {
        self.0.extend_from_slice(&v.to_be_bytes());
        self
    }
    pub fn i32(mut self, v: i32) -> Self {
        self.0.extend_from_slice(&v.to_be_bytes());
        self
    }
    pub fn f32(mut self, v: f64) -> Self {
        self.0.extend_from_slice(&(v as f32).to_be_bytes());
        self
    }
    pub fn str(mut self, s: &str) -> Self {
        let u: Vec<u16> = s.encode_utf16().take(255).collect();
        self.0.push(u.len() as u8);
        for c in u {
            self.0.extend_from_slice(&c.to_be_bytes());
        }
        self
    }
    pub fn raw(mut self, b: &[u8]) -> Self {
        self.0.extend_from_slice(b);
        self
    }
    pub fn into_vec(self) -> Vec<u8> {
        self.0
    }
    pub fn len(&self) -> usize {
        self.0.len()
    }
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
    pub fn done(self) -> Bytes {
        Bytes::from(self.0)
    }
}

/// Bounds-checked reader; every getter returns `None` past the end.
pub struct R<'a>(pub &'a [u8]);

impl R<'_> {
    fn take<const N: usize>(&mut self) -> Option<[u8; N]> {
        let (a, b) = self.0.split_first_chunk::<N>()?;
        self.0 = b;
        Some(*a)
    }
    pub fn u8(&mut self) -> Option<u8> {
        self.take::<1>().map(|b| b[0])
    }
    pub fn i16(&mut self) -> Option<i16> {
        self.take().map(i16::from_be_bytes)
    }
    pub fn i32(&mut self) -> Option<i32> {
        self.take().map(i32::from_be_bytes)
    }
    /// Rejects NaN and infinity so that they can never enter the simulation.
    pub fn f32(&mut self) -> Option<f64> {
        self.take().map(f32::from_be_bytes).filter(|v| v.is_finite()).map(f64::from)
    }
    /// A cursor distance: 0 when the client has no cursor, which it sends as NaN.
    pub fn distance(&mut self) -> Option<f64> {
        self.take().map(f32::from_be_bytes).map(|v| if v.is_finite() { v.into() } else { 0.0 })
    }
    pub fn str(&mut self) -> Option<String> {
        let n = self.u8()? as usize;
        let mut u = Vec::with_capacity(n);
        for _ in 0..n {
            u.push(u16::from_be_bytes(self.take()?));
        }
        Some(String::from_utf16_lossy(&u))
    }
}

/// Strips control characters and limits the length.
pub fn clean(s: &str, max: usize) -> String {
    s.chars().filter(|c| !c.is_control()).take(max).collect::<String>().trim().to_string()
}
