#[path = "../src/model.rs"]
mod model;
#[path = "../src/store.rs"]
mod store;

#[test]
fn backups_rotation_restore_and_reset() -> Result<(), String> {
    let folder = tempfile::tempdir().map_err(|e| e.to_string())?;
    let mut db = store::open(&folder.path().join("test.db"))?;
    db.execute("INSERT INTO destination VALUES (1,?1)", [folder.path().to_string_lossy().as_ref()])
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
    let files = std::fs::read_dir(folder.path()).map_err(|e| e.to_string())?
        .filter_map(|e| e.ok()).filter(|e| e.path().extension().is_some_and(|ext| ext=="aulabk")).count();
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
        assert_eq!(std::fs::read_to_string(&path).map_err(|e| e.to_string())?, header);
    }
    Ok(())
}
