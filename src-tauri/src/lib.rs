pub mod model;
pub mod purge;
pub mod store;

/// A build without a configured public key must not register the updater.
pub fn updater_key<'a>(os: &str, arch: &str, key: Option<&'a str>) -> Option<&'a str> {
    match (os, arch) {
        ("windows" | "macos", "x86_64" | "aarch64") => key.map(str::trim).filter(|s| !s.is_empty()),
        _ => None,
    }
}
