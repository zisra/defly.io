//! Puts every map into the program, as `(file name, text, generated)`: those of
//! maps/library, and those that maps/build.js at the top of the project makes.
use std::{env, fs, path::Path};

fn main() {
    let mut files = Vec::new();
    for (folder, generated) in [("maps/library", false), ("maps/generated", true)] {
        let dir = Path::new(&env::var("CARGO_MANIFEST_DIR").unwrap()).join(folder);
        println!("cargo:rerun-if-changed={}", dir.display());
        let all = fs::read_dir(&dir).into_iter().flatten().map(|f| f.unwrap().path());
        files.extend(all.filter(|p| p.extension().is_some_and(|e| e == "txt")).map(|p| (p.file_stem().unwrap().to_str().unwrap().to_owned(), p, generated)));
    }
    files.sort(); // The library searches by name.
    if let Some(w) = files.windows(2).find(|w| w[0].0 == w[1].0) {
        panic!("two maps are called {}", w[0].0);
    }
    let list: String = files.iter().map(|(name, p, generated)| format!("({name:?}, include_str!({p:?}), {generated}),\n")).collect();
    fs::write(Path::new(&env::var("OUT_DIR").unwrap()).join("library.rs"), format!("&[\n{list}]")).unwrap();
}
