//! Authoritative game server for the defly client.
//!
//! `territory` and `room` hold the simulation and know nothing about sockets;
//! `modes` adds the per-mode rules, `hub` runs rooms and tournaments.

pub mod ffa_bots;
pub use ffa_bots as bots;
pub mod consts;
pub mod duel_bot;
pub use duel_bot as duelist;
pub mod geom;
pub mod hub;
pub mod library;
pub mod maps;
pub mod modes;
pub mod pirates;
pub mod proto;
pub mod room;
pub mod settings;
pub mod spawn;
pub mod stats;
pub mod territory;
