use signa_rust::store;

#[test]
fn backups_rotation_restore_and_reset() -> Result<(), String> {
    let folder = tempfile::tempdir().map_err(|e| e.to_string())?;
    let mut db = store::open(&folder.path().join("test.db"))?;
    db.execute(
        "INSERT INTO destination VALUES (1,?1)",
        [folder.path().to_string_lossy().as_ref()],
    )
    .map_err(|e| e.to_string())?;
    let body = r#"{"terms":[],"courses":[],"settings":{"color":"blue"}}"#;
    let state = store::write(&mut db, 0, body, store::Mode::Edit)?;
    assert!(store::write(&mut db, 0, body, store::Mode::Edit).is_err());
    let first = store::backup(&state, store::Kind::Manual)?;
    let second = store::backup(&state, store::Kind::Manual)?;
    assert_ne!(first, second);
    for _ in 0..7 {
        store::backup(&state, store::Kind::Automatic)?;
    }
    let old = store::verify(&folder.path().join(&first))?;
    store::write(&mut db, 1, &old, store::Mode::Restore)?;
    let clean = store::reset(&mut db, 2)?;
    assert!(clean.folder.is_none());
    assert_ne!(clean.body, body);
    assert_eq!(store::verify(&folder.path().join(&second))?, body);
    let files = std::fs::read_dir(folder.path())
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok())
        .filter(|e| e.path().extension().is_some_and(|ext| ext == "aulabk"))
        .count();
    assert_eq!(files, 8);
    Ok(())
}

#[test]
fn legacy_files_are_untouched() -> Result<(), String> {
    let temp = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = temp.path().join("legacy.aulabk");
    for header in ["AULABK01", "AULABK02"] {
        std::fs::write(&path, header).map_err(|e| e.to_string())?;
        assert!(store::verify(&path).unwrap_err().contains("original"));
        assert_eq!(
            std::fs::read_to_string(&path).map_err(|e| e.to_string())?,
            header
        );
    }
    Ok(())
}

#[test]
fn pending_changes_are_durable_and_reset_is_clean() -> Result<(), String> {
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("test.db");
    let mut db = store::open(&path)?;
    let body = r#"{"terms":[],"courses":[],"settings":{"teacher":"Ficción"}}"#;
    let state = store::write(&mut db, 0, body, store::Mode::Edit)?;
    let same = store::write(&mut db, state.revision, body, store::Mode::Edit)?;
    assert_eq!(
        state.revision, same.revision,
        "una escritura idéntica no marca cambios"
    );
    drop(db);
    let mut db = store::open(&path)?;
    let pending = |conn: &rusqlite::Connection| {
        conn.query_row("SELECT count(*) FROM auto_pending", [], |r| {
            r.get::<_, i64>(0)
        })
        .map_err(|e| e.to_string())
    };
    assert_eq!(pending(&db)?, 1);
    store::reset(&mut db, state.revision)?;
    assert_eq!(pending(&db)?, 0);
    Ok(())
}

#[test]
fn automatic_rotation_and_recovery_after_io_failure() -> Result<(), String> {
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("synthetic.sqlite");
    let folder = dir.path().join("copias");
    let mut db = store::open(&path)?;
    db.execute(
        "INSERT INTO destination VALUES(1,?1)",
        [folder.to_string_lossy().as_ref()],
    )
    .map_err(|e| e.to_string())?;
    assert!(store::backup_pending(&db)?.is_none());
    for rev in 0..7 {
        let body = serde_json::json!({"terms":[],"courses":[],"settings":{"test":rev}}).to_string();
        store::write(&mut db, rev, &body, store::Mode::Edit)?;
        if rev == 0 {
            assert!(store::backup_pending(&db).is_err());
            drop(db);
            db = store::open(&path)?;
            assert!(store::read(&db)?.pending);
            std::fs::create_dir(&folder).map_err(|e| e.to_string())?;
        }
        let name = store::backup_pending(&db)?.ok_or("No se generó respaldo")?;
        assert_eq!(store::verify(&folder.join(name))?, body);
        assert!(store::backup_pending(&db)?.is_none());
    }
    assert_eq!(
        std::fs::read_dir(&folder)
            .map_err(|e| e.to_string())?
            .count(),
        5
    );
    Ok(())
}

#[test]
fn catalog_is_durable_between_processes() -> Result<(), Box<dyn std::error::Error>> {
    const BODY: &str = r##"{"terms":[{"id":"t","year":2026,"half":1}],"courses":[],"settings":{"color":"#CF338E"}}"##;
    const NAME: &str = "catalog-test-17.sqlite";
    if let Some(chosen) = std::env::var_os("SIGNA_VERIFY_FIXTURE") {
        let path = std::env::current_dir()?.join(NAME);
        assert!(path.is_file());
        let db = store::open(&path)?;
        let state = store::read(&db)?;
        assert_eq!(state.revision, 1);
        assert_eq!(state.body, BODY);
        let stored = state.folder.as_deref().ok_or("Falta la carpeta guardada")?;
        assert_eq!(std::ffi::OsStr::new(stored), chosen);
        assert_eq!(
            std::fs::canonicalize(stored)?,
            std::env::current_dir()?.canonicalize()?
        );
        assert!(!state.pending);
        assert!(store::backup_pending(&db)?.is_none());
        return Ok(());
    }
    let folder = tempfile::tempdir()?;
    let alias = folder.path().join("alias");
    std::fs::create_dir(&alias)?;
    let chosen = alias.join("..");
    let mut db = store::open(&folder.path().join(NAME))?;
    db.execute(
        "INSERT INTO destination VALUES(1,?1)",
        [chosen.to_str().ok_or("Ruta de prueba no válida")?],
    )?;
    store::write(&mut db, 0, BODY, store::Mode::Edit)?;
    let copy = store::backup_pending(&db)?.ok_or("Falta la copia inicial")?;
    drop(db);
    let child = std::process::Command::new(std::env::current_exe()?)
        .args(["--exact", "catalog_is_durable_between_processes"])
        .current_dir(folder.path())
        .env("SIGNA_VERIFY_FIXTURE", &chosen)
        .status()?;
    assert!(child.success());
    assert_eq!(store::verify(&folder.path().join(copy))?, BODY);
    Ok(())
}
