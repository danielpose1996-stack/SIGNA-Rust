use crate::model;
use rusqlite::{params, Connection, OpenFlags};
use serde::Serialize;
use std::io::Read;
use std::path::{Path, PathBuf};

pub type Result<T> = std::result::Result<T, String>;
const ERROR: &str = "No se pudo acceder al catálogo. Revisa espacio y permisos.";
const EMPTY: &str = r#"{"terms":[],"courses":[],"settings":{}}"#;

#[derive(Serialize)]
pub struct Snapshot {
    pub revision: i64,
    pub body: String,
    pub folder: Option<String>,
    pub pending: bool,
    #[serde(skip)]
    owner: String,
}

pub fn open(path: &Path) -> Result<Connection> {
    let db = Connection::open(path).map_err(|_| ERROR)?;
    let version: i64 = db
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(|_| ERROR)?;
    if version > 1 {
        return Err("Actualiza SIGNA antes de abrir este catálogo.".into());
    }
    db.execute_batch(include_str!("schema.sql"))
        .map_err(|_| ERROR)?;
    db.execute_batch("CREATE TABLE IF NOT EXISTS auto_pending(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS destination(id INTEGER PRIMARY KEY CHECK(id=1), folder TEXT NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS catalog_owner(id INTEGER PRIMARY KEY CHECK(id=1), owner TEXT NOT NULL) STRICT;
        INSERT OR IGNORE INTO catalog_owner VALUES (1,lower(hex(randomblob(16))));")
        .map_err(|_| ERROR)?;
    read(&db)?;
    Ok(db)
}

pub fn read(db: &Connection) -> Result<Snapshot> {
    let state = db.query_row(
        "SELECT revision, body, (SELECT folder FROM destination WHERE id=1), (SELECT owner FROM catalog_owner WHERE id=1), EXISTS(SELECT 1 FROM auto_pending) FROM catalog WHERE id=1",
        [], |r| Ok(Snapshot { revision:r.get(0)?, body:r.get(1)?, folder:r.get(2)?, owner:r.get(3)?, pending:r.get(4)? })
    ).map_err(|_| ERROR)?;
    model::validate(&state.body)?;
    Ok(state)
}

pub fn write(db: &mut Connection, revision: i64, body: &str, mode: Mode) -> Result<Snapshot> {
    let next = model::validate(body)?;
    let tx = db
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(|_| ERROR)?;
    let old = read(&tx)?;
    if old.revision != revision {
        return Err("Otra instancia modificó la materia. Pulsa Actualizar.".into());
    }
    if matches!(mode, Mode::Edit) && old.body == body {
        return Ok(old);
    }
    match mode {
        Mode::Edit => model::check_edit(&model::validate(&old.body)?, &next)?,
        Mode::Reset => {
            tx.execute("DELETE FROM destination", [])
                .map_err(|_| ERROR)?;
        }
        Mode::Restore => {
            backup(&old, Kind::Preventive)?;
        }
    }
    let changed = tx
        .execute(include_str!("save.sql"), params![body, revision])
        .map_err(|_| ERROR)?;
    if changed != 1 {
        return Err("Conflicto de escritura.".into());
    }
    if matches!(mode, Mode::Reset) {
        tx.execute("DELETE FROM auto_pending", [])
            .map_err(|_| ERROR)?;
    } else {
        tx.execute(
            "INSERT OR REPLACE INTO auto_pending SELECT id, revision FROM catalog WHERE id=1",
            [],
        )
        .map_err(|_| ERROR)?;
    }
    let result = read(&tx)?;
    tx.commit().map_err(|_| ERROR)?;
    Ok(result)
}

pub enum Mode {
    Edit,
    Reset,
    Restore,
}
pub enum Kind {
    Manual,
    Automatic,
    Preventive,
}

pub fn reset(db: &mut Connection, revision: i64) -> Result<Snapshot> {
    write(db, revision, EMPTY, Mode::Reset)
}

pub fn verify(path: &Path) -> Result<String> {
    inspect(path, None)
}

fn inspect(path: &Path, automatic_owner: Option<&str>) -> Result<String> {
    let fail = "Respaldo incompatible o dañado. Conserva el archivo original.";
    let mut header = [0; 8];
    std::fs::File::open(path)
        .and_then(|mut f| f.read_exact(&mut header))
        .map_err(|_| fail)?;
    match &header {
        b"AULABK01" => return Err(
            "Copia cifrada del SIGNA original. Se requiere la versión original y su contraseña."
                .into(),
        ),
        b"AULABK02" => {
            return Err("Copia del SIGNA original. La conversión a Rust aún está pendiente.".into())
        }
        b"SQLite f" => {}
        _ => return Err(fail.into()),
    }
    let db =
        Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(|_| fail)?;
    db.execute_batch("PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; BEGIN;")
        .map_err(|_| fail)?;
    let ok: String = db
        .query_row("PRAGMA integrity_check", [], |r| r.get(0))
        .map_err(|_| fail)?;
    let invalid: i64 = db
        .query_row("SELECT count(*) FROM pragma_foreign_key_check", [], |r| {
            r.get(0)
        })
        .map_err(|_| fail)?;
    let version: i64 = db
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(|_| fail)?;
    if ok != "ok" || invalid != 0 || version != 1 {
        return Err(fail.into());
    }
    let (owner, kind): (String, String) = db
        .query_row("SELECT owner,kind FROM backup_origin WHERE id=1", [], |r| {
            Ok((r.get(0)?, r.get(1)?))
        })
        .map_err(|_| fail)?;
    if automatic_owner.is_some_and(|expected| owner != expected || kind != "auto") {
        return Err(fail.into());
    }
    let body: String = db
        .query_row("SELECT body FROM catalog WHERE id=1", [], |r| r.get(0))
        .map_err(|_| fail)?;
    model::validate(&body)?;
    Ok(body)
}

fn snapshot(path: &Path, state: &Snapshot, kind: &str) -> Result<()> {
    let db = Connection::open(path).map_err(|_| ERROR)?;
    db.execute_batch(include_str!("schema.sql"))
        .map_err(|_| ERROR)?;
    db.execute_batch("CREATE TABLE backup_origin(id INTEGER PRIMARY KEY,owner TEXT NOT NULL,kind TEXT NOT NULL) STRICT;")
        .map_err(|_| ERROR)?;
    db.execute(
        "INSERT INTO backup_origin VALUES(1,?1,?2)",
        params![state.owner, kind],
    )
    .map_err(|_| ERROR)?;
    db.execute(
        "UPDATE catalog SET body=?1,revision=?2 WHERE id=1",
        params![state.body, state.revision],
    )
    .map_err(|_| ERROR)?;
    db.execute_batch("PRAGMA journal_mode=DELETE;")
        .map_err(|_| ERROR)?;
    drop(db);
    if verify(path)? != state.body {
        return Err("No se pudo validar el respaldo.".into());
    }
    Ok(())
}

// El mutex del cliente serializa esta operación con guardados y restauraciones.
// Solo se reconoce la revisión exacta tras verificar la copia y completar la rotación.
pub fn backup_pending(db: &Connection) -> Result<Option<String>> {
    let state = read(db)?;
    if !state.pending || state.folder.is_none() {
        return Ok(None);
    }
    let name = backup(&state, Kind::Automatic)?;
    db.execute(
        "DELETE FROM auto_pending WHERE revision=?1",
        [state.revision],
    )
    .map_err(|_| ERROR)?;
    Ok(Some(name))
}

pub fn backup(state: &Snapshot, kind: Kind) -> Result<String> {
    let root = PathBuf::from(
        state
            .folder
            .as_ref()
            .ok_or("Elige la carpeta de respaldos.")?,
    );
    let prefix = match kind {
        Kind::Manual => "manual",
        Kind::Automatic => "auto",
        Kind::Preventive => "preventiva",
    };
    let name = format!(
        "signa-rust-{prefix}-{}.aulabk",
        chrono::Utc::now().format("%Y%m%d-%H%M%S-%9f")
    );
    let path = root.join(&name);
    std::fs::File::create_new(&path)
        .map_err(|_| "No se pudo crear la copia. Revisa la carpeta y los permisos.")?;
    if let Err(e) = snapshot(&path, state, prefix) {
        let _ = std::fs::remove_file(&path);
        return Err(e);
    }
    if matches!(kind, Kind::Automatic) {
        rotate(&root, &state.owner)?;
    }
    Ok(name)
}

fn rotate(folder: &Path, owner: &str) -> Result<()> {
    let mut copies = Vec::new();
    for item in std::fs::read_dir(folder).map_err(|_| ERROR)? {
        let item = item.map_err(|_| ERROR)?;
        let name = item.file_name();
        let Some(stamp) = name
            .to_str()
            .and_then(|s| s.strip_prefix("signa-rust-auto-"))
            .and_then(|s| s.strip_suffix(".aulabk"))
        else {
            continue;
        };
        if item.file_type().map_err(|_| ERROR)?.is_file()
            && chrono::NaiveDateTime::parse_from_str(stamp, "%Y%m%d-%H%M%S-%9f").is_ok()
            && inspect(&item.path(), Some(owner)).is_ok()
        {
            copies.push(item.path());
        }
    }
    copies.sort();
    for path in copies.iter().rev().skip(5) {
        std::fs::remove_file(path).map_err(|_| "Falló la rotación de respaldos.")?;
    }
    Ok(())
}
