//! The figures, how they move, and the fort.

use super::*;

#[derive(Clone, Copy, PartialEq, Debug)]
pub(super) enum Kind { Wave, Ahoy, Rings, Skull, Ship, Dodge, Fort, Raid, Spiral, Rum }

/// What is flown, for how many seconds, and what the captain has to say about it.
pub(super) const PROGRAM: [(Kind, f64, &str); 10] = [
    (Kind::Wave, 7.0, "Ahoy! All hands on deck!"),
    (Kind::Ahoy, 5.0, "Welcome aboard, matey!"),
    (Kind::Rings, 9.5, "Round we go... and FIRE!"),
    (Kind::Skull, 5.5, "Fear the Jolly Roger!"),
    (Kind::Ship, 6.5, "Hoist the sails!"),
    (Kind::Dodge, 11.0, "Dance, ye scurvy dogs!"),
    (Kind::Fort, 23.4, "Half the sea is mine! Watch these layers!"),
    (Kind::Raid, 8.6, "Unsinkable! Ha! ...what are ye all looking at?"),
    (Kind::Spiral, 7.5, "Into the maelstrom!"),
    (Kind::Rum, 5.0, "Why is it always gone?"),
];

pub(super) const SKULL: [&str; 16] = [
    "..........#########..........",
    "###.....#############.....###",
    ".###...###############...###.",
    "..###.#################.###..",
    "...##.###....###....###.##...",
    "......##.....#.#.....##......",
    "......###...#...#...###......",
    "......######.....######......",
    ".......#####.....#####.......",
    ".........####...####.........",
    "....#...................#....",
    "...##....#.#.#.#.#.#....##...",
    "..##.....#.#.#.#.#.#.....##..",
    ".##......###########......##.",
    "##.........................##",
    ".............................",
];
pub(super) const SHIP: [&str; 16] = [
    "..............####...........",
    "..............###............",
    "..............#..............",
    ".......#####..#..#####.......",
    "......######..#..######......",
    ".....#######.....#######.....",
    ".....#######.....#######.....",
    "......######.....######......",
    "........#...........#........",
    "##......#.....#.....#......##",
    "#############################",
    ".###.###.###.###.###.###.###.",
    "..#########################..",
    ".............................",
    "~.~.~.~.~.~.~.~.~.~.~.~.~.~.~",
    ".............................",
];
pub(super) fn letter(c: char) -> [&'static str; 7] {
    match c {
        'A' => [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
        'H' => ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
        'O' => [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
        'Y' => ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
        'M' => ["#...#", "##.##", "#.#.#", "#...#", "#...#", "#...#", "#...#"],
        'T' => ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
        'E' => ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
        'R' => ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
        'U' => ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
        _ => ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
    }
}

pub(super) fn about(c: P, r: f64, a: f64) -> P {
    (c.0 + r * a.cos(), c.1 + r * a.sin())
}
pub(super) fn ring(out: &mut Vec<P>, c: P, r: f64, n: usize) {
    out.extend((0..n).map(|i| about(c, r, i as f64 / n as f64 * TAU)));
}
pub(super) fn text(out: &mut Vec<P>, word: &str, top: f64) {
    let (n, step) = (word.len() as f64, 12.0);
    let left = MIDDLE.0 - ((n - 1.0) * step + 8.0) / 2.0;
    for (i, c) in word.chars().enumerate() {
        for (y, row) in letter(c).iter().enumerate() {
            let xs = row.bytes().enumerate().filter(|b| b.1 == b'#').map(|b| b.0 as f64);
            out.extend(xs.map(|x| (left + i as f64 * step + x * 2.0, top + y as f64 * 2.0)));
        }
    }
}
pub(super) fn picture(out: &mut Vec<P>, rows: &[&str; 16]) {
    for (y, row) in rows.iter().enumerate() {
        let xs = row.bytes().enumerate().filter(|b| b.1 != b'.').map(|b| b.0 as f64);
        out.extend(xs.map(|x| (2.0 + x * 2.0, 2.5 + y as f64 * 2.0)).filter(|p| dist(*p, MIDDLE) >= HOLE));
    }
}
/// The middle of a column of dodgers: seven on the left, the same mirrored on the right.
pub(super) fn column(i: usize) -> f64 {
    if i < COLUMNS / 2 { 2.6 + 3.5 * i as f64 } else { 36.4 + 3.5 * (i - COLUMNS / 2) as f64 }
}

/// Where everybody stands at the beginning, before it moves. Slot 0 is the captain's.
pub(super) fn base(kind: Kind) -> Vec<P> {
    let mut o = Vec::new();
    match kind {
        Kind::Wave => {
            for y in 0..10 {
                o.extend((0..17).map(|x| (2.8 + x as f64 * 3.4, 2.65 + y as f64 * 3.3)).filter(|p| dist(*p, MIDDLE) > 5.6));
            }
            // The captain's place, close to where the last formation leaves him.
            let near = (0..o.len()).min_by(|a, b| dist(o[*a], (48.0, 25.0)).total_cmp(&dist(o[*b], (48.0, 25.0)))).unwrap();
            o.swap(0, near);
        }
        Kind::Ahoy => {
            text(&mut o, "AHOY", 2.1);
            text(&mut o, "MATEY", 20.9);
        }
        Kind::Rum => {
            text(&mut o, "MORE", 2.1);
            text(&mut o, "RUM!", 20.9);
        }
        Kind::Rings => [(6.4, 20), (8.6, 27), (10.8, 34), (13.0, 41), (15.2, 48)].iter().for_each(|r| ring(&mut o, MIDDLE, r.0, r.1)),
        Kind::Skull => picture(&mut o, &SKULL),
        Kind::Ship => picture(&mut o, &SHIP),
        Kind::Dodge => {
            o.extend((0..GUNS).map(|g| {
                let back = (g % 2) as f64;
                let y = GUNS_Y - 2.0 * back;
                (column(g / 4) + side(g / 4) * LANE * (2.0 * back - 1.0), if g % 4 < 2 { y } else { SIZE.1 - y })
            }));
            o.extend((0..DODGERS).map(|i| (column(i % COLUMNS), MIDDLE.1 + (i / COLUMNS) as f64 * 3.75 - 11.25)));
            // The others watch from between the two halves, away from the bullets.
            for i in 0..CREW - GUNS - DODGERS {
                let y = 1.2 + 2.0 * (i / 6) as f64;
                o.push((28.0 + 2.0 * (i % 3) as f64, if i % 6 < 3 { y } else { SIZE.1 - y }));
            }
        }
        Kind::Fort => {
            o.push(tower(1, COLS - 2));
            for k in 0..BELTS.len() {
                o.extend((0..BELTS[k]).map(|i| belt(k, i as f64 / BELTS[k] as f64)));
            }
            ring(&mut o, HUB, 2.6, CREW - 1 - BELTS.iter().sum::<usize>());
        }
        Kind::Raid => {
            o.push((0.9, tower(LAST_STAND, 0).1));
            o.extend((0..ROWS).map(front));
            // The others follow in the same rows; next to the person they stay behind.
            let mut rest: Vec<P> = (0..ROWS).flat_map(|row| {
                let from = if row % 2 == 0 { 25.6 } else { 27.4 };
                (1..10).map(move |m| (from + 3.6 * m as f64, tower(row, 0).1)).filter(move |p| p.0 < 59.3 && (!beside(row) || p.0 > 34.0))
            }).collect();
            rest.sort_by(|a, b| a.0.total_cmp(&b.0));
            o.extend(rest.into_iter().take(CREW - 1 - ROWS));
        }
        Kind::Spiral => {
            for arm in 0..5 {
                let (mut r, mut a): (f64, f64) = (3.9, arm as f64 / 5.0 * TAU);
                while r < 16.3 {
                    o.push(about(MIDDLE, r, a));
                    let turn = 2.15 / r.hypot(2.0);
                    (r, a) = (r + 2.0 * turn, a + turn);
                }
            }
        }
    }
    o
}
/// Conveyor belts around each other on the right half, and how many are on each.
pub(super) const HUB: P = (46.55, 17.5);
pub(super) const BELTS: [usize; 4] = [51, 44, 38, 31];
/// A place on a belt, a rectangle with round corners; `f` goes from 0 to 1.
pub(super) fn belt(k: usize, f: f64) -> P {
    let inset = 2.1 * k as f64;
    let (w, h, r) = (25.2 / 2.0 - inset, 33.6 / 2.0 - inset, 8.0 - inset);
    let sides = [2.0 * (h - r), 2.0 * (w - r), 2.0 * (h - r), 2.0 * (w - r)];
    let mut left = f.rem_euclid(1.0) * length(k);
    for (i, side) in sides.into_iter().enumerate() {
        let a = i as f64 * PI / 2.0;
        // Along a side, then around the corner after it.
        let (out, along) = ((a.cos(), a.sin()), (-a.sin(), a.cos()));
        let far = if i % 2 == 0 { w } else { h };
        if left < side {
            let q = left - side / 2.0;
            return (HUB.0 + out.0 * far + along.0 * q, HUB.1 + out.1 * far + along.1 * q);
        }
        left -= side;
        let corner = (HUB.0 + out.0 * (far - r) + along.0 * side / 2.0, HUB.1 + out.1 * (far - r) + along.1 * side / 2.0);
        if left < r * PI / 2.0 {
            return about(corner, r, a + left / r);
        }
        left -= r * PI / 2.0;
    }
    belt(k, 0.0)
}
pub(super) fn length(k: usize) -> f64 {
    let inset = 2.1 * k as f64;
    2.0 * (25.2 + 33.6) - 8.0 * inset - (8.0 - TAU) * (8.0 - inset)
}

/// The rows in which somebody would fly into the person.
pub(super) fn beside(row: usize) -> bool {
    (tower(row, 0).1 - MIDDLE.1).abs() < HOLE + 0.2
}
/// Where the gunner of a row stands before the advance.
pub(super) fn front(row: usize) -> P {
    let x = if row % 2 == 0 { 25.6 } else if (tower(row, 0).1 - MIDDLE.1).abs() < 2.0 { 26.7 } else { 27.4 };
    (x, tower(row, 0).1)
}
/// How far they have advanced. The front keeps its distance to what is left of the fort.
pub(super) fn advance(t: f64) -> f64 {
    let v = TIGHT / LAYER;
    let t = (t - FIRST).max(0.0);
    (v * if t < 0.3 { t * t / 0.6 } else { t - 0.15 }).min(21.4)
}

/// Time that starts slowly.
pub(super) fn soft(t: f64) -> f64 {
    if t < 1.0 { t * t / 2.0 } else { t - 0.5 }
}
pub(super) fn smooth(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    t * t * t * (t * (6.0 * t - 15.0) + 10.0)
}
pub(super) fn turned(p: P, c: P, a: f64) -> P {
    about(c, dist(p, c), (p.1 - c.1).atan2(p.0 - c.0) + a)
}

/// Where a slot that began at `p` is after `t` seconds of the formation.
pub(super) fn moved(kind: Kind, slot: usize, p: P, t: f64) -> P {
    let s = soft(t);
    let grow = smooth(t / 1.2);
    match kind {
        Kind::Wave => {
            let d = dist(p, MIDDLE);
            (p.0, p.1 + grow * 0.95 * (if t < 4.0 { p.0 * 0.21 } else { d * 0.3 } - s * 4.2).sin() * smooth((t - 4.0).abs() * 1.5))
        }
        Kind::Rings => {
            let r = dist(p, MIDDLE);
            let turn = if ((r - 6.4) / 2.2).round() as i32 % 2 == 0 { 1.0 } else { -1.0 };
            turned(p, MIDDLE, turn * 7.2 / r * s)
        }
        Kind::Skull if p.1 > 24.0 && (18.0..42.0).contains(&p.0) => (p.0, p.1 + 0.45 * grow * (1.0 - (t * 7.0).cos())),
        Kind::Ship if p.1 > 29.5 => (p.0, p.1 + grow * 0.8 * (p.0 * 0.5 - s * 5.0).sin()),
        Kind::Ship => {
            let q = turned(p, MIDDLE, grow * 0.035 * (s * 2.6).sin());
            (q.0, q.1 + grow * 0.3 * (s * 2.6 + 1.0).sin())
        }
        Kind::Dodge if (GUNS..GUNS + DODGERS).contains(&slot) => {
            (p.0 + grow * SIDESTEP * side((slot - GUNS) % COLUMNS) * (PI * (t - passes(p.1)) / VOLLEY).cos(), p.1)
        }
        Kind::Fort if slot > BELTS.iter().sum() => turned(p, HUB, 1.6 * s),
        Kind::Fort if slot > 0 => {
            let (mut k, mut i) = (0, slot - 1);
            while i >= BELTS[k] {
                i -= BELTS[k];
                k += 1;
            }
            belt(k, i as f64 / BELTS[k] as f64 + if k % 2 == 0 { 7.0 } else { -7.0 } * s / length(k))
        }
        Kind::Raid if slot > 0 && slot <= ROWS || slot > ROWS && !beside(row_of(p.1)) => (p.0 - advance(t), p.1),
        Kind::Spiral => turned(p, MIDDLE, -7.6 / 16.3 * s),
        _ => p,
    }
}
/// From 0 to 1 at an even speed, except for the beginning and the end.
pub(super) fn glide(t: f64) -> f64 {
    let (t, e) = (t.clamp(0.0, 1.0), 0.14);
    let raw = |t: f64| if t < e { t * t / (2.0 * e) } else if t > 1.0 - e { 1.0 - e - (1.0 - t).powi(2) / (2.0 * e) } else { t - e / 2.0 };
    raw(t) / (1.0 - e)
}
/// To which side the first bullet has to be dodged.
pub(super) fn side(column: usize) -> f64 {
    if column % 2 == 0 { 1.0 } else { -1.0 }
}
/// When the first volley gets to a row.
pub(super) fn passes(y: f64) -> f64 {
    START + (y - GUNS_Y - BULLET_SPAWN_OFFSET) / bullet_speed(10.0, 8)
}

/// A tower of the fort. Columns are the layers that break one after the other.
pub(super) fn tower(row: usize, col: usize) -> P {
    let high = TIGHT * 3f64.sqrt() / 2.0;
    let top = (SIZE.1 - (ROWS - 1) as f64 * high) / 2.0;
    (0.76 + TIGHT * (col as f64 + if row % 2 == 0 { 0.0 } else { 0.5 }), top + row as f64 * high)
}
pub(super) fn row_of(y: f64) -> usize {
    (0..ROWS).min_by(|a, b| (tower(*a, 0).1 - y).abs().total_cmp(&(tower(*b, 0).1 - y).abs())).unwrap()
}

pub(super) const STRIP: usize = 3;
/// He flies towards the middle of this many of the next steps.
pub(super) const AHEAD: usize = 12;

/// What the captain's cursor does, one step per tick: `true` builds a tower, `false`
/// only touches one, which is enough to connect it. He flies along strips of three
/// towers and uses the build range to reach all of a strip without leaving its middle.
pub(super) static CURSOR: LazyLock<Vec<(P, bool)>> = LazyLock::new(|| {
    let mut order: Vec<P> = Vec::new();
    for strip in 0..COLS / STRIP {
        for i in 0..ROWS {
            let row = if strip % 2 == 0 { i } else { ROWS - 1 - i };
            let col = |k: usize| COLS - STRIP * (strip + 1) + if i % 2 == 0 { STRIP - 1 - k } else { k };
            order.extend((0..STRIP).map(|k| tower(row, col(k))));
        }
    }
    let close = |a: usize, b: usize| dist(order[a], order[b]) < TIGHT * 1.01;
    let (mut o, mut at) = (vec![(order[0], true)], 0);
    for new in 1..order.len() {
        // Over towers that are connected already, to one next to the new tower.
        while !close(at, new) {
            at = (0..new).filter(|&d| d != at && close(d, at)).min_by(|a, b| dist(order[*a], order[new]).total_cmp(&dist(order[*b], order[new]))).unwrap();
            o.push((order[at], false));
        }
        o.push((order[new], true));
        let mut open: Vec<usize> = (0..new).filter(|&d| d != at && close(d, new)).collect();
        at = new;
        while let Some(&first) = open.first() {
            // To one neighbor, on to a second one next to it, and back: two walls.
            let pair = open.iter().copied().find(|&a| open.iter().any(|&b| b != a && close(a, b)));
            let a = pair.unwrap_or(first);
            open.retain(|&d| d != a);
            o.push((order[a], false));
            at = a;
            if let Some(b) = open.iter().copied().find(|&b| close(a, b)) {
                open.retain(|&d| d != b);
                o.push((order[b], false));
                o.push((order[new], false));
                at = new;
            } else if !open.is_empty() {
                o.push((order[new], false));
                at = new;
            }
        }
    }
    o
});
