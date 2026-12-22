//! Puts every file of maps/library into the program, as `(file name, text)`.
use std::{env, fs, path::Path};

fn main() {
    let dir = Path::new(&env::var("CARGO_MANIFEST_DIR").unwrap()).join("maps/library");
    println!("cargo:rerun-if-changed={}", dir.display());
    let mut files: Vec<_> = fs::read_dir(&dir).unwrap().map(|f| f.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "txt")).collect();
    files.sort_by_key(|p| p.file_stem().unwrap().to_owned()); // The library searches by name.
    let list: String = files.iter().map(|p| format!("({:?}, include_str!({:?})),\n", p.file_stem().unwrap().to_str().unwrap(), p)).collect();
    fs::write(Path::new(&env::var("OUT_DIR").unwrap()).join("library.rs"), format!("&[\n{list}]")).unwrap();
}
