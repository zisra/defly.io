use defly::geom::*;
use defly::territory::*;

const ME: i32 = 5;
const FOE: i32 = 6;

fn world() -> Territory {
    Territory::new(Bounds { w: 200.0, h: 200.0, shape: Shape::Square })
}
fn dot(t: &mut Territory, o: i32, x: f64, y: f64) -> i32 {
    t.add_dot(o, o, (x, y), 3, 0.2, 0)
}
fn wall(t: &mut Territory, o: i32, a: i32, b: i32) {
    t.add_line(o, o, a, b);
    t.verify();
}
fn ring(t: &mut Territory, o: i32, pts: &[P]) -> Vec<i32> {
    let d: Vec<i32> = pts.iter().map(|p| dot(t, o, p.0, p.1)).collect();
    for i in 0..d.len() {
        wall(t, o, d[i], d[(i + 1) % d.len()]);
    }
    d
}
fn square(t: &mut Territory, o: i32, x: f64, y: f64, s: f64) -> Vec<i32> {
    ring(t, o, &[(x, y), (x + s, y), (x + s, y + s), (x, y + s)])
}
fn take(t: &mut Territory) -> Vec<Event> {
    std::mem::take(&mut t.events)
}
fn score(ev: &[Event]) -> i32 {
    ev.iter().map(|e| if let Event::Points { points, .. } = e { *points } else { 0 }).sum()
}
/// (animated adds, static adds, animated removes, silent removes)
fn shape(ev: &[Event]) -> (i32, i32, i32, i32) {
    let mut r = (0, 0, 0, 0);
    for e in ev {
        match e {
            Event::ZoneAdded { animated: true, .. } => r.0 += 1,
            Event::ZoneAdded { .. } => r.1 += 1,
            Event::ZoneRemoved { silent: false, .. } => r.2 += 1,
            Event::ZoneRemoved { .. } => r.3 += 1,
            _ => {}
        }
    }
    r
}
fn areas(t: &Territory) -> Vec<i32> {
    let mut v: Vec<i32> = t.zones.values().map(|z| z.area.round() as i32).collect();
    v.sort();
    v
}

#[test]
fn closing_a_loop_captures_once() {
    let mut t = world();
    square(&mut t, ME, 10.0, 10.0, 10.0);
    let ev = take(&mut t);
    assert_eq!(shape(&ev), (1, 0, 0, 0));
    assert_eq!(score(&ev), 25);
}

#[test]
fn sides_are_geometric_in_both_directions() {
    for rev in [false, true] {
        let mut t = world();
        let mut p = vec![(10.0, 10.0), (20.0, 10.0), (20.0, 20.0), (10.0, 20.0)];
        if rev {
            p.reverse();
        }
        ring(&mut t, ME, &p);
        // Clockwise on screen: the interior is on the right.
        assert!(t.lines.values().all(|l| if rev { l.left != 0 && l.right == 0 } else { l.right != 0 && l.left == 0 }));
    }
}

#[test]
fn neighbour_only_scores_its_own_face() {
    let mut t = world();
    let d = square(&mut t, ME, 10.0, 10.0, 10.0);
    take(&mut t);
    let e = dot(&mut t, ME, 30.0, 10.0);
    let f = dot(&mut t, ME, 30.0, 20.0);
    wall(&mut t, ME, d[1], e);
    wall(&mut t, ME, e, f);
    wall(&mut t, ME, f, d[2]);
    let ev = take(&mut t);
    assert_eq!(shape(&ev), (1, 0, 0, 0));
    assert_eq!(score(&ev), 25);
    assert_eq!(areas(&t), [100, 100]);
}

#[test]
fn chord_splits_silently_with_new_ids() {
    let mut t = world();
    let d = square(&mut t, ME, 10.0, 10.0, 10.0);
    let old = *t.zones.keys().next().unwrap();
    take(&mut t);
    wall(&mut t, ME, d[0], d[2]);
    let ev = take(&mut t);
    assert_eq!(shape(&ev), (0, 2, 0, 1));
    assert_eq!(score(&ev), 0);
    assert!(!t.zones.contains_key(&old));
    assert_eq!(areas(&t), [50, 50]);
}

#[test]
fn dead_ends_do_not_change_an_area() {
    let mut t = world();
    let d = square(&mut t, ME, 10.0, 10.0, 10.0);
    take(&mut t);
    let c = dot(&mut t, ME, 15.0, 15.0);
    wall(&mut t, ME, d[0], c);
    assert_eq!(shape(&take(&mut t)), (0, 0, 0, 0));
    let spur = t.lines.values().find(|l| l.b == c).unwrap();
    assert_eq!((spur.left, spur.right), (0, 0));
    // The second wall through the middle tower completes the split.
    wall(&mut t, ME, c, d[2]);
    assert_eq!(shape(&take(&mut t)), (0, 2, 0, 1));
}

#[test]
fn boundary_tower_opens_both_neighbours() {
    let mut t = world();
    let d = square(&mut t, ME, 10.0, 10.0, 10.0);
    wall(&mut t, ME, d[0], d[2]);
    take(&mut t);
    t.destroy_dot(d[0], 0);
    t.verify();
    let ev = take(&mut t);
    assert_eq!(shape(&ev), (0, 0, 2, 0));
    assert_eq!(score(&ev), -24); // two areas of 50: floor(12.5) each
    assert!(t.zones.is_empty());
}

#[test]
fn dividing_tower_merges_without_score() {
    let mut t = world();
    let d = square(&mut t, ME, 10.0, 10.0, 10.0);
    let c = dot(&mut t, ME, 15.0, 15.0);
    wall(&mut t, ME, d[0], c);
    wall(&mut t, ME, c, d[2]);
    take(&mut t);
    t.destroy_dot(c, 0);
    t.verify();
    let ev = take(&mut t);
    assert_eq!(shape(&ev), (0, 1, 0, 2));
    assert_eq!(score(&ev), 0);
    assert_eq!(areas(&t), [100]);
}

#[test]
fn enclosing_own_area_pays_the_difference_and_returns_it() {
    let mut t = world();
    square(&mut t, ME, 20.0, 20.0, 10.0);
    take(&mut t);
    let o = square(&mut t, ME, 10.0, 10.0, 30.0);
    let ev = take(&mut t);
    assert_eq!(score(&ev), 225 - 25);
    assert_eq!(areas(&t), [900]);
    t.destroy_dot(o[0], 0);
    t.verify();
    assert_eq!(score(&take(&mut t)), -225 + 25);
    assert_eq!(areas(&t), [100]);
}

#[test]
fn bridging_an_island_brings_out_all_three_faces() {
    let mut t = world();
    let i = square(&mut t, ME, 20.0, 20.0, 10.0);
    let o = square(&mut t, ME, 10.0, 10.0, 30.0);
    take(&mut t);
    wall(&mut t, ME, o[0], i[0]);
    assert_eq!(areas(&t), [900]);
    wall(&mut t, ME, o[2], i[2]);
    let ev = take(&mut t);
    assert_eq!(score(&ev), 0);
    assert_eq!(areas(&t), [100, 400, 400]);
}

#[test]
fn splitting_a_nested_loop_leaves_the_outer_area_alone() {
    let mut t = world();
    let i = square(&mut t, ME, 20.0, 20.0, 10.0);
    let o = square(&mut t, ME, 10.0, 10.0, 30.0);
    take(&mut t);
    wall(&mut t, ME, i[0], i[2]);
    assert_eq!(shape(&take(&mut t)), (0, 0, 0, 0));
    assert_eq!(areas(&t), [900]);
    t.destroy_dot(o[0], 0);
    t.verify();
    assert_eq!(areas(&t), [50, 50]);
}

#[test]
fn captured_enemy_towers_become_weak_and_recover() {
    let mut t = world();
    let e = square(&mut t, FOE, 20.0, 20.0, 10.0);
    let o = square(&mut t, ME, 10.0, 10.0, 30.0);
    assert!(e.iter().all(|d| t.dots[d].weak && t.dots[d].hp == 1 && t.dots[d].shield == 0.0));
    assert_eq!(areas(&t), [900]);
    t.destroy_dot(o[1], 0);
    t.verify();
    assert!(e.iter().all(|d| !t.dots[d].weak && t.dots[d].hp == 3));
    assert_eq!(areas(&t), [100]);
}

#[test]
fn wipe_removes_everything_of_one_owner() {
    let mut t = world();
    square(&mut t, FOE, 20.0, 20.0, 10.0);
    square(&mut t, ME, 10.0, 10.0, 30.0);
    t.wipe(ME);
    t.verify();
    assert!(t.dots.values().all(|d| d.owner == FOE) && t.lines.len() == 4);
    assert_eq!(areas(&t), [100]);
}

#[test]
fn routes_go_through_own_towers_and_stop_at_enemies() {
    let mut t = world();
    let a = dot(&mut t, ME, 10.0, 10.0);
    let b = dot(&mut t, ME, 20.0, 10.0);
    assert_eq!(t.route(a, None, (30.0, 10.0), ME), Ok(vec![Some(b), None]));
    let c = dot(&mut t, FOE, 20.0, 40.0);
    let d = dot(&mut t, FOE, 20.0, 60.0);
    wall(&mut t, FOE, c, d);
    let s = dot(&mut t, ME, 10.0, 50.0);
    assert_eq!(t.route(s, None, (30.0, 50.0), ME), Err(BuildError::CrossesWall));
    assert_eq!(t.route(s, None, (28.0, 28.0), ME), Ok(vec![None]));
    assert_eq!(t.route(a, None, (10.0, 41.0), ME), Err(BuildError::TooLong));
}

struct Rng(u64);
impl Rng {
    fn next(&mut self, n: usize) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 % n as u64) as usize
    }
}

/// Independent oracle: a point is owned exactly when it cannot reach the map
/// edge without crossing one of the owner's walls (flood fill on a fine raster).
fn flood(t: &Territory, n: usize, step: f64) -> Vec<bool> {
    let mut out = vec![false; n * n];
    let c = |i: usize| (i as f64 + 0.5) * step;
    let lines: Vec<(P, P)> = t.lines.values().map(|l| (l.pa, l.pb)).collect();
    let mut q = vec![0usize];
    out[0] = true;
    while let Some(k) = q.pop() {
        let (x, y) = (k % n, k / n);
        let a = (c(x), c(y));
        let mut go = |nx: usize, ny: usize| {
            let k2 = ny * n + nx;
            if !out[k2] && !lines.iter().any(|l| segment_cross(a, (c(nx), c(ny)), l.0, l.1).is_some()) {
                out[k2] = true;
                q.push(k2);
            }
        };
        if x > 0 { go(x - 1, y) }
        if x + 1 < n { go(x + 1, y) }
        if y > 0 { go(x, y - 1) }
        if y + 1 < n { go(x, y + 1) }
    }
    out.iter().map(|o| !o).collect()
}

#[test]
fn fuzz_against_flood_fill() {
    let (mut captures, mut splits, mut merges) = (0, 0, 0);
    for seed in 1..=150u64 {
        let mut t = Territory::new(Bounds { w: 60.0, h: 60.0, shape: Shape::Square });
        let mut r = Rng(seed * 7919);
        let mut total = 0;
        for _ in 0..70 {
            let ids: Vec<i32> = { let mut v: Vec<i32> = t.dots.keys().copied().collect(); v.sort(); v };
            if ids.len() > 6 && r.next(9) == 0 {
                t.destroy_dot(ids[r.next(ids.len())], 0);
            } else {
                let p = (3.03 + r.next(540) as f64 / 10.0, 3.07 + r.next(540) as f64 / 10.0);
                let from = if ids.is_empty() { None } else { Some(ids[r.next(ids.len())]) };
                let snap = (ids.len() > 3 && r.next(2) == 0).then(|| ids[r.next(ids.len())]);
                let to_p = snap.map_or(p, |s| t.dots[&s].p);
                if snap.is_none() && t.can_place(p).is_err() {
                    continue;
                }
                let route = from.map(|f| t.route(f, snap, to_p, ME));
                let end = snap.unwrap_or_else(|| dot(&mut t, ME, p.0, p.1));
                if let (Some(mut at), Some(Ok(steps))) = (from, route) {
                    for s in steps {
                        let n = s.unwrap_or(end);
                        t.add_line(ME, ME, at, n);
                        at = n;
                    }
                }
            }
            t.verify();
            let ev = take(&mut t);
            let s = shape(&ev);
            captures += s.0;
            splits += (s.1 >= 2) as i32;
            merges += (s.3 >= 2 && s.1 >= 1) as i32;
            total += score(&ev);
        }
        // Rounding is per area, so the running score may drift by one per area event.
        let real = t.area_of(ME) / 4.0;
        assert!((total as f64 - real).abs() < 60.0, "seed {seed}: score {total} vs {real}");
        let n = 150;
        let step = 60.0 / n as f64;
        for (k, inside) in flood(&t, n, step).into_iter().enumerate() {
            let p = ((k % n) as f64 * step + step / 2.0, (k / n) as f64 * step + step / 2.0);
            if t.lines.values().any(|l| dist_to_segment(p, l.pa, l.pb) < step) {
                continue;
            }
            let hits = t.zones.values().filter(|z| in_polygon(p, &z.poly)).count();
            assert!(hits <= 1, "seed {seed}: overlapping areas at {p:?}");
            assert_eq!(hits == 1, inside, "seed {seed}: wrong ownership at {p:?}");
        }
    }
    println!("captures {captures}, splits {splits}, merges {merges}");
    assert!(captures > 500 && splits > 300 && merges > 30);
}

/// Towers with grey all around them have no shield, wherever they stand.
#[test]
fn only_the_outside_of_grey_areas_is_shielded() {
    let map = defly::maps::Map::parse("m", "MAP_WIDTH 100\nMAP_HEIGHT 100\n\
        d 1 20 20\nd 2 60 20\nd 3 60 60\nd 4 20 60\nl 1 2\nl 2 3\nl 3 4\nl 4 1\nz 1 2 3 4\n\
        d 5 35 35\nd 6 45 35\nd 7 40 45\nl 5 6\nl 6 7\nl 7 5\nz 5 6 7\n\
        d 8 90 20\nd 9 90 60\nl 2 8\nl 8 9\nl 9 3\nz 2 8 9 3").unwrap();
    let mut t = Territory::new(map.bounds);
    t.load(&map, (0.0, 0.0));
    let mut on: Vec<(i32, i32)> = t.dots.values().filter(|d| t.shield_active(d, 7)).map(|d| (d.p.0 as i32, d.p.1 as i32)).collect();
    on.sort();
    assert_eq!(on, [(20, 20), (20, 60), (60, 20), (60, 60), (90, 20), (90, 60)]);
}

/// Grey areas keep their shields only until somebody closes them in.
#[test]
fn surrounding_grey_switches_its_shield_off() {
    let map = defly::maps::Map::parse("m", "MAP_WIDTH 100\nMAP_HEIGHT 100\nd 1 40 40\nd 2 50 40\nd 3 50 50\nl 1 2\nl 2 3\nl 3 1\nz 1 2 3").unwrap();
    let mut t = Territory::new(map.bounds);
    t.load(&map, (0.0, 0.0));
    let shields = |t: &Territory| t.dots.values().filter(|d| d.owner == defly::consts::MAP_OWNER && t.shield_active(d, 7)).count();
    assert_eq!(shields(&t), 3);
    let r = square(&mut t, 5, 30.0, 30.0, 30.0);
    assert_eq!(shields(&t), 0);
    let told = |t: &mut Territory| take(t).iter().filter(|e| matches!(e, Event::DotChanged(i) if *i < r[0])).count();
    assert_eq!(told(&mut t), 3, "the clients hear of it");
    assert_eq!(t.zones.values().filter(|z| z.owner == defly::consts::MAP_OWNER).count(), 0, "part of the area around it");
    t.destroy_dot(r[0], 0);
    assert_eq!((shields(&t), told(&mut t)), (3, 3));
}

#[test]
fn surrounded_grey_areas_are_hidden_until_the_area_around_them_is_gone() {
    let mut t = world();
    // Two that overlap and share a wall, as in many maps, and one elsewhere.
    let map = defly::maps::Map::parse("m", "MAP_WIDTH 200\nMAP_HEIGHT 200
d 1 50 50\nd 2 60 50\nd 3 60 60\nd 4 50 60\nd 5 55 55\nd 6 120 120\nd 7 130 120\nd 8 130 130
z 1 2 3 4\nz 1 2 5\nz 6 7 8").unwrap();
    t.load(&map, (0.0, 0.0));
    let grey = |t: &Territory| t.zones.values().filter(|z| z.owner == defly::consts::MAP_OWNER).count();
    let all: f64 = t.grey_areas().map(|z| z.area).sum();
    assert_eq!((grey(&t), t.can_place((52.5, 57.0)).is_ok()), (3, false));

    let mine = square(&mut t, ME, 40.0, 40.0, 30.0);
    let ev = take(&mut t);
    assert_eq!((grey(&t), shape(&ev), score(&ev)), (1, (1, 0, 2, 0), 225), "nothing is deducted");
    assert!(t.can_place((52.5, 57.0)).is_ok(), "no longer grey");
    assert!(t.walled_in((52.5, 57.0)), "nobody teleports or appears there");
    assert!(t.route(mine[0], None, (52.5, 57.0), ME).is_err(), "the walls are still there");
    assert_eq!(t.grey_areas().map(|z| z.area).sum::<f64>(), all);

    // Splitting the area around them does not bring them back; a larger one does not matter.
    square(&mut t, FOE, 30.0, 30.0, 60.0);
    assert_eq!(grey(&t), 1);
    t.wipe(FOE);
    t.verify();
    assert_eq!(grey(&t), 1, "still inside mine");
    take(&mut t);
    t.destroy_dot(mine[0], 0);
    t.verify();
    let ev = take(&mut t);
    assert_eq!((grey(&t), shape(&ev), score(&ev)), (3, (2, 0, 1, 0), -225));
    assert!(t.can_place((52.5, 57.0)).is_err());
    assert!(t.buried.is_empty());

    // The same when everything of a player goes at once.
    square(&mut t, FOE, 30.0, 30.0, 60.0);
    assert_eq!(grey(&t), 1);
    t.wipe(FOE);
    t.verify();
    assert_eq!(grey(&t), 3);
}

/// Measured live in Defuse on 2026-12-23.
#[test]
fn building_next_to_gray_walls_and_towers() {
    const GRAY: i32 = defly::consts::MAP_OWNER;
    let mut t = world();
    let (a, b) = (dot(&mut t, GRAY, 50.0, 50.0), dot(&mut t, GRAY, 56.0, 50.0));
    wall(&mut t, GRAY, a, b);
    assert!(t.can_place((48.02, 50.0)).is_err(), "too close to the tower");
    assert!(t.can_place((47.97, 50.0)).is_ok());
    assert!(t.can_place((53.0, 50.02)).is_ok(), "there is no limit next to gray walls");
}

/// Whoever closes the wall gets the points, also for what a teammate had built inside.
#[test]
fn closing_around_a_teammate_takes_their_points() {
    let mut t = Territory::new(Bounds { shape: Shape::Square, w: 200.0, h: 200.0 });
    let mut ring = |by: i32, at: f64, size: f64| {
        let d: Vec<i32> = [(at, at), (at + size, at), (at + size, at + size), (at, at + size)].iter()
            .map(|p| t.add_dot(2, by, *p, 1, 0.0, 0)).collect();
        (0..4).for_each(|i| t.add_line(2, by, d[i], d[(i + 1) % 4]));
        let mut sum = std::collections::HashMap::new();
        for e in std::mem::take(&mut t.events) {
            if let Event::Points { creator, points, .. } = e {
                *sum.entry(creator).or_insert(0) += points;
            }
        }
        sum
    };
    let first = ring(7, 60.0, 10.0);
    assert_eq!(first[&7], 25);
    let second = ring(8, 50.0, 28.0);
    assert_eq!((second[&7], second[&8]), (-25, 196));
}
