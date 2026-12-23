//! The same towers and walls as in a session on the live game (Team, 2026-12-23),
//! with the areas that it reported.
use defly::geom::Bounds;
use defly::territory::Territory;

const DOTS: &[(i32, f64, f64)] = &[
    (351, 163.936, 492.703), (352, 186.107, 492.703), (353, 208.732, 492.703), (354, 231.054, 492.703), (355, 253.83, 492.703),
    (356, 276.152, 492.703), (357, 275.934, 470.077), (358, 275.936, 447.907), (359, 275.936, 425.282), (360, 275.936, 402.809),
    (361, 275.936, 381.093), (362, 253.619, 380.704), (363, 230.994, 380.703), (364, 208.824, 380.703), (365, 186.047, 380.703),
    (366, 164.028, 380.703), (367, 163.937, 403.024), (368, 163.936, 425.801), (369, 163.936, 448.123), (370, 163.936, 470.597),
    (371, 231.048, 469.772), (372, 231.05, 448.208), (373, 231.05, 424.825), (374, 231.05, 403.11), (375, 247.091, 440.324),
    (376, 258.85, 440.007), (377, 253.09, 449.846), (378, 292.419, 424.992), (379, 291.994, 447.309), (380, 175.209, 470.599),
];
const OWNER: i32 = 6;

struct Live(Territory, std::collections::HashMap<i32, i32>);
impl Live {
    fn dot(&mut self, id: i32) -> i32 {
        *self.1.entry(id).or_insert_with(|| {
            let d = DOTS.iter().find(|d| d.0 == id).unwrap();
            self.0.add_dot(OWNER, 1, (d.1, d.2), 1, 0.0, 0)
        })
    }
    fn path(&mut self, ids: &[i32]) {
        let ids: Vec<i32> = ids.iter().map(|&i| self.dot(i)).collect();
        ids.windows(2).for_each(|w| self.0.add_line(OWNER, 1, w[0], w[1]));
    }
    fn hit(&mut self, id: i32) {
        self.0.destroy_dot(self.1[&id], 0);
    }
    fn is(&self, live: &[f64]) {
        let mut a: Vec<f64> = self.0.zones.values().map(|z| z.area).collect();
        a.sort_by(f64::total_cmp);
        assert!(a.len() == live.len() && a.iter().zip(live).all(|(a, b)| (a - b).abs() < 0.1), "{a:?} instead of {live:?}");
    }
}

#[test]
fn areas_are_the_same_as_in_the_live_game() {
    let map = defly::maps::Map::empty("m", 800.0, 800.0);
    let mut t = Territory::new(Bounds { w: 800.0, h: 800.0, shape: defly::geom::Shape::from_id(0) });
    t.load(&map, (0.0, 0.0));
    let mut l = Live(t, Default::default());
    let ring: Vec<i32> = (351..=370).chain([351]).collect();
    l.path(&ring);
    l.is(&[12541.0]);
    l.path(&[354, 371, 372, 373, 374, 363]);
    l.is(&[5025.9, 7515.1]);
    l.path(&[375, 376, 377, 375]);
    l.is(&[5025.9, 7515.1]);
    l.path(&[376, 358]);
    l.is(&[5025.9, 7515.1]);
    l.path(&[375, 372]);
    l.is(&[56.9, 2173.1, 2795.8, 7515.1]);
    l.path(&[359, 378, 379, 358]);
    l.is(&[56.9, 365.5, 2173.1, 2795.8, 7515.1]);
    l.path(&[370, 380]);
    l.is(&[56.9, 365.5, 2173.1, 2795.8, 7515.1]);
    let left: [(i32, &[f64]); 5] = [
        (378, &[56.9, 2173.1, 2795.8, 7515.1]), (359, &[56.9, 2173.1, 7515.1]), (372, &[56.9]), (377, &[]), (373, &[]),
    ];
    for (id, areas) in left {
        l.hit(id);
        l.is(areas);
    }
}

/// An enemy square inside a larger one disappears, the whole area counts, and the
/// square comes back with its old id once the area around it is open.
#[test]
fn enclosing_an_enemy() {
    let mut t = Territory::new(Bounds { w: 800.0, h: 800.0, shape: defly::geom::Shape::from_id(0) });
    let ring = |t: &mut Territory, owner: i32, a: f64, b: f64| -> i32 {
        let ids: Vec<i32> = [(a, a), (b, a), (b, b), (a, b)].iter().map(|&p| t.add_dot(owner, owner, p, 1, 0.0, 0)).collect();
        (0..4).for_each(|i| t.add_line(owner, owner, ids[i], ids[(i + 1) % 4]));
        ids[0]
    };
    let zones = |t: &Territory| -> Vec<(i32, i32, f64)> { t.zones.values().map(|z| (z.id, z.owner, z.area)).collect() };
    ring(&mut t, 6, 110.0, 130.0);
    let inner = zones(&t);
    t.events.clear();
    let corner = ring(&mut t, 5, 100.0, 140.0);
    let around = zones(&t);
    assert_eq!((around.len(), around[0].1, around[0].2), (1, 5, 1600.0));
    let counted: f64 = t.events.iter().filter_map(|e| match e {
        defly::territory::Event::Points { creator: 5, area, .. } => Some(*area),
        _ => None,
    }).sum();
    assert_eq!(counted, 1600.0);
    t.destroy_dot(corner, 0);
    assert_eq!(zones(&t), inner);
}
