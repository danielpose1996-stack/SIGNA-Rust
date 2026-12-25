#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(not(all(
    any(windows, target_os = "macos"),
    any(target_arch = "aarch64", target_arch = "x86_64")
)))]
compile_error!("SIGNA requiere Windows 11 o macOS de 64 bits.");

use rusqlite::Connection;
use signa_rust::store::{self, Kind, Mode, Snapshot};
use signa_rust::{model, purge, updater_key};
use std::sync::{Mutex, MutexGuard};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};

struct Database(Mutex<Connection>);
impl Database {
    fn lock(&self) -> store::Result<MutexGuard<'_, Connection>> {
        self.0
            .lock()
            .map_err(|_| "Reinicia SIGNA para abrir el catálogo.".into())
    }
}

fn public_key() -> Option<&'static str> {
    updater_key(
        std::env::consts::OS,
        std::env::consts::ARCH,
        Some(include_str!("../updater.pub")),
    )
}

#[tauri::command]
fn updates_enabled() -> bool {
    public_key().is_some()
}

#[tauri::command]
fn load(db: State<'_, Database>) -> store::Result<Snapshot> {
    store::read(&*db.lock()?)
}

#[tauri::command]
fn save(
    db: State<'_, Database>,
    revision: i64,
    body: String,
    scores: Vec<Option<f64>>,
    risks: Vec<Option<f64>>,
) -> store::Result<Snapshot> {
    let catalog = model::validate(&body)?;
    catalog.verify_scores(&scores)?;
    catalog.verify_risks(&risks)?;
    store::write(&mut *db.lock()?, revision, &body, Mode::Edit)
}

#[tauri::command]
async fn choose_folder(app: AppHandle, db: State<'_, Database>) -> store::Result<Snapshot> {
    let folder = app.dialog().file().blocking_pick_folder();
    let guard = db.lock()?;
    if let Some(selected) = folder {
        let path = selected
            .into_path()
            .map_err(|_| "Selecciona una carpeta local.")?;
        if !path.is_dir() {
            return Err("Carpeta inaccesible.".into());
        }
        guard.execute("INSERT INTO destination VALUES(1,?1) ON CONFLICT(id) DO UPDATE SET folder=excluded.folder",
            [path.to_str().ok_or("Ruta no válida.")?]).map_err(|_| "No se pudo guardar la carpeta.")?;
    }
    store::read(&guard)
}

#[tauri::command]
async fn backup(db: State<'_, Database>, automatic: bool) -> store::Result<String> {
    let guard = db.lock()?;
    if automatic {
        return Ok(store::backup_pending(&guard)?.unwrap_or_default());
    }
    store::backup(&store::read(&guard)?, Kind::Manual)
}

fn confirmed(app: &AppHandle, message: &str) -> bool {
    app.dialog()
        .message(message.to_owned())
        .title("SIGNA")
        .buttons(MessageDialogButtons::OkCancel)
        .blocking_show()
}

#[tauri::command]
async fn restore(
    app: AppHandle,
    db: State<'_, Database>,
    revision: i64,
) -> store::Result<Snapshot> {
    let selected = app
        .dialog()
        .file()
        .add_filter("SIGNA Rust", &["aulabk"])
        .blocking_pick_file();
    if let Some(file) = selected {
        let path = file
            .into_path()
            .map_err(|_| "Selecciona un archivo local.")?;
        let body = store::verify(&path)?;
        if confirmed(&app, "Cierra otras instancias. Se creará una copia preventiva y se reemplazarán los datos locales. ¿Continuar?") {
            return store::write(&mut *db.lock()?, revision, &body, Mode::Restore);
        }
    }
    load(db)
}

#[tauri::command]
async fn purge_retired(
    app: AppHandle,
    db: State<'_, Database>,
    revision: i64,
    request: purge::Selection,
) -> store::Result<Option<purge::Receipt>> {
    let plan = purge::Plan::prepare(&*db.lock()?, revision, request)?;
    if !confirmed(&app, &plan.message) {
        return Ok(None);
    }
    plan.commit(&mut *db.lock()?).map(Some)
}

#[tauri::command]
async fn clear_local(
    app: AppHandle,
    db: State<'_, Database>,
    revision: i64,
) -> store::Result<Snapshot> {
    if confirmed(&app, "¿Limpiar datos de este equipo? Se eliminarán el catálogo y los ajustes locales. Se conservarán los respaldos y el actualizador.") {
        return store::reset(&mut *db.lock()?, revision);
    }
    load(db)
}

fn main() {
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init());
    if let Some(key) = public_key() {
        builder = builder.plugin(
            tauri_plugin_updater::Builder::new()
                .pubkey(key.to_owned())
                .build(),
        );
    }
    let result = builder
        .setup(|app| {
            #[cfg(target_os = "windows")]
            if let Some(window) = app.get_webview_window("main") {
                window.set_icon(tauri::include_image!("icons/128x128@2x.png"))?;
            }
            let folder = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&folder)?;
            let connection =
                store::open(&folder.join("catalog.sqlite")).map_err(std::io::Error::other)?;
            app.manage(Database(Mutex::new(connection)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load,
            save,
            choose_folder,
            backup,
            restore,
            purge_retired,
            clear_local,
            updates_enabled
        ])
        .run(tauri::generate_context!());
    if result.is_err() {
        eprintln!("No se pudo iniciar SIGNA. Revisa permisos y versión del catálogo.");
        std::process::exit(1);
    }
}
