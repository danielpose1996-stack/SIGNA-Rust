fn main() {
    println!("cargo:rerun-if-env-changed=SIGNA_UPDATER_PUBLIC_KEY");
    tauri_build::build()
}
