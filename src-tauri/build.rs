fn main() {
    println!("cargo:rerun-if-changed=updater.pub");
    tauri_build::build()
}
