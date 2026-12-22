//! Plane geometry helpers. The y axis points down, as on screen.

pub type P = (f64, f64);

pub fn dist(a: P, b: P) -> f64 {
    ((a.0 - b.0).powi(2) + (a.1 - b.1).powi(2)).sqrt()
}

pub fn closest_on_segment(p: P, a: P, b: P) -> P {
    let (vx, vy) = (b.0 - a.0, b.1 - a.1);
    let len2 = vx * vx + vy * vy;
    if len2 < 1e-12 {
        return a;
    }
    let t = (((p.0 - a.0) * vx + (p.1 - a.1) * vy) / len2).clamp(0.0, 1.0);
    (a.0 + t * vx, a.1 + t * vy)
}

pub fn dist_to_segment(p: P, a: P, b: P) -> f64 {
    dist(p, closest_on_segment(p, a, b))
}

pub fn cross(o: P, a: P, b: P) -> f64 {
    (a.0 - o.0) * (b.1 - o.1) - (a.1 - o.1) * (b.0 - o.0)
}

/// Proper crossing of segments ab and cd; returns the parameter along ab.
pub fn segment_cross(a: P, b: P, c: P, d: P) -> Option<f64> {
    let (rx, ry) = (b.0 - a.0, b.1 - a.1);
    let (sx, sy) = (d.0 - c.0, d.1 - c.1);
    let det = rx * sy - ry * sx;
    if det.abs() < 1e-10 {
        return None;
    }
    let (qx, qy) = (c.0 - a.0, c.1 - a.1);
    let t = (qx * sy - qy * sx) / det;
    let u = (qx * ry - qy * rx) / det;
    ((0.0..=1.0).contains(&t) && (0.0..=1.0).contains(&u)).then_some(t)
}

pub fn segment_distance(a: P, b: P, c: P, d: P) -> f64 {
    if segment_cross(a, b, c, d).is_some() {
        return 0.0;
    }
    dist_to_segment(a, c, d)
        .min(dist_to_segment(b, c, d))
        .min(dist_to_segment(c, a, b))
        .min(dist_to_segment(d, a, b))
}

/// Shoelace area: positive when the interior is on the right of travel (screen coordinates).
pub fn signed_area(poly: &[P]) -> f64 {
    let mut s = 0.0;
    for i in 0..poly.len() {
        let (a, b) = (poly[i], poly[(i + 1) % poly.len()]);
        s += a.0 * b.1 - b.0 * a.1;
    }
    s / 2.0
}

pub fn in_polygon(p: P, poly: &[P]) -> bool {
    let mut inside = false;
    let mut j = poly.len().wrapping_sub(1);
    for i in 0..poly.len() {
        let (a, b) = (poly[i], poly[j]);
        if (a.1 > p.1) != (b.1 > p.1) && p.0 < (b.0 - a.0) * (p.1 - a.1) / (b.1 - a.1) + a.0 {
            inside = !inside;
        }
        j = i;
    }
    inside
}

#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Rect {
    pub x0: f64,
    pub y0: f64,
    pub x1: f64,
    pub y1: f64,
}

impl Rect {
    pub fn around(p: P, hx: f64, hy: f64) -> Self {
        Rect { x0: p.0 - hx, y0: p.1 - hy, x1: p.0 + hx, y1: p.1 + hy }
    }
    pub fn of(points: &[P]) -> Self {
        let mut r = Rect { x0: f64::MAX, y0: f64::MAX, x1: f64::MIN, y1: f64::MIN };
        for p in points {
            r.x0 = r.x0.min(p.0);
            r.x1 = r.x1.max(p.0);
            r.y0 = r.y0.min(p.1);
            r.y1 = r.y1.max(p.1);
        }
        r
    }
    pub fn grow(self, m: f64) -> Self {
        Rect { x0: self.x0 - m, y0: self.y0 - m, x1: self.x1 + m, y1: self.y1 + m }
    }
    pub fn has(&self, p: P) -> bool {
        p.0 >= self.x0 && p.0 <= self.x1 && p.1 >= self.y0 && p.1 <= self.y1
    }
    pub fn hits(&self, o: &Rect) -> bool {
        self.x0 <= o.x1 && self.x1 >= o.x0 && self.y0 <= o.y1 && self.y1 >= o.y0
    }
}

/// Map outline; the numbers are the ids the client uses.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Shape {
    Square = 0,
    Hexagon = 1,
    Circle = 2,
}

#[derive(Clone, Copy, Debug)]
pub struct Bounds {
    pub w: f64,
    pub h: f64,
    pub shape: Shape,
}

impl Shape {
    pub fn from_id(id: i32) -> Self {
        match id {
            1 => Shape::Hexagon,
            2 => Shape::Circle,
            _ => Shape::Square,
        }
    }
}

impl Bounds {
    fn hexagon(&self) -> [P; 6] {
        let (w, h) = (self.w, self.h);
        [(0.0, h / 2.0), (w / 4.0, 0.0), (0.75 * w, 0.0), (w, h / 2.0), (0.75 * w, h), (w / 4.0, h)]
    }
    pub fn area(&self) -> f64 {
        match self.shape {
            Shape::Square => self.w * self.h,
            Shape::Hexagon => signed_area(&self.hexagon()).abs(),
            Shape::Circle => std::f64::consts::PI * (self.w.min(self.h) / 2.0).powi(2),
        }
    }
    pub fn center(&self) -> P {
        (self.w / 2.0, self.h / 2.0)
    }
    pub fn clamp(&self, p: P) -> P {
        let c = self.center();
        match self.shape {
            Shape::Square => {}
            Shape::Circle => {
                let r = self.w.min(self.h) / 2.0;
                let d = dist(p, c);
                if d > r {
                    return (c.0 + (p.0 - c.0) * r / d, c.1 + (p.1 - c.1) * r / d);
                }
            }
            Shape::Hexagon => {
                let hex = self.hexagon();
                if !in_polygon(p, &hex) {
                    for i in 0..6 {
                        if let Some(t) = segment_cross(c, p, hex[i], hex[(i + 1) % 6]) {
                            return (c.0 + (p.0 - c.0) * t, c.1 + (p.1 - c.1) * t);
                        }
                    }
                }
            }
        }
        (p.0.clamp(0.0, self.w), p.1.clamp(0.0, self.h))
    }
    /// Distance from `p` to the map edge, negative outside.
    pub fn margin(&self, p: P) -> f64 {
        match self.shape {
            Shape::Square => p.0.min(p.1).min(self.w - p.0).min(self.h - p.1),
            Shape::Circle => self.w.min(self.h) / 2.0 - dist(p, self.center()),
            Shape::Hexagon => {
                let hex = self.hexagon();
                let d = (0..6)
                    .map(|i| dist_to_segment(p, hex[i], hex[(i + 1) % 6]))
                    .fold(f64::MAX, f64::min);
                if in_polygon(p, &hex) { d } else { -d }
            }
        }
    }
}

/// Uniform grid of object ids, used for every proximity query.
pub struct Grid {
    cell: f64,
    cols: i32,
    rows: i32,
    cells: Vec<Vec<i32>>,
}

impl Grid {
    pub fn new(w: f64, h: f64, cell: f64) -> Self {
        let cols = (w / cell).ceil() as i32 + 1;
        let rows = (h / cell).ceil() as i32 + 1;
        Grid { cell, cols, rows, cells: vec![Vec::new(); (cols * rows) as usize] }
    }
    fn range(&self, r: &Rect) -> (i32, i32, i32, i32) {
        let c = |v: f64, n: i32| ((v / self.cell).floor() as i32).clamp(0, n - 1);
        (c(r.x0, self.cols), c(r.x1, self.cols), c(r.y0, self.rows), c(r.y1, self.rows))
    }
    pub fn insert(&mut self, id: i32, r: &Rect) {
        let (a, b, c, d) = self.range(r);
        for y in c..=d {
            for x in a..=b {
                self.cells[(y * self.cols + x) as usize].push(id);
            }
        }
    }
    pub fn remove(&mut self, id: i32, r: &Rect) {
        let (a, b, c, d) = self.range(r);
        for y in c..=d {
            for x in a..=b {
                let v = &mut self.cells[(y * self.cols + x) as usize];
                if let Some(i) = v.iter().position(|&o| o == id) {
                    v.swap_remove(i);
                }
            }
        }
    }
    /// Collects unique ids whose cells overlap `r` into `out` (cleared first).
    pub fn query(&self, r: &Rect, out: &mut Vec<i32>) {
        out.clear();
        let (a, b, c, d) = self.range(r);
        for y in c..=d {
            for x in a..=b {
                out.extend_from_slice(&self.cells[(y * self.cols + x) as usize]);
            }
        }
        if a != b || c != d {
            out.sort_unstable();
            out.dedup();
        }
    }
}
