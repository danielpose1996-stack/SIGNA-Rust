use signa_rust::{model, updater_key};

#[test]
fn reject_invalid_catalogs() {
    assert!(model::validate(r#"{"terms":[],"courses":[],"settings":{}}"#).is_ok());
    assert!(model::validate(r#"{"terms":[],"courses":[{}],"settings":{}}"#).is_err());
    assert!(model::validate(
        r#"{"terms":[{"id":"a","year":2025,"half":3}],"courses":[],"settings":{}}"#
    )
    .is_err());
}
#[test]
fn updater_needs_supported_target_and_configured_key() {
    for os in ["windows", "macos"] {
        for arch in ["x86_64", "aarch64"] {
            assert_eq!(updater_key(os, arch, Some(" test ")), Some("test"));
            assert_eq!(updater_key(os, arch, None), None);
            assert_eq!(updater_key(os, arch, Some("  ")), None);
        }
    }
    assert_eq!(updater_key("linux", "x86_64", Some("test")), None);
    assert_eq!(updater_key("windows", "x86", Some("test")), None);
    assert_eq!(updater_key("macos", "arm", Some("test")), None);
}

#[test]
fn catalog_preserves_display_preferences() -> Result<(), String> {
    let body = r##"{"terms":[],"courses":[],"settings":{"color":"#165f57","scale":false}}"##;
    let data = model::validate(body)?;
    assert_eq!(data.settings["color"], "#165f57");
    assert_eq!(data.settings["scale"].as_bool(), Some(false));
    Ok(())
}

#[test]
fn check_weighted_results() -> Result<(), String> {
    let body = r#"{"terms":[{"id":"t","year":2026,"half":1}],"settings":{},"courses":[{
      "term":"t","id":"c","school":"Prueba","name":"Curso","code":"F",
      "students":[{"name":"Ficción","id":"s","document":"","phone":"","email":""}],
      "cuts":[{"id":"k","name":"Corte","weight":100,"locked":false,"enabled":false,
        "weeks":[],"points":{"P":5,"A":0,"J":5,"T":3},
        "groups":[{"id":"g","name":"Grupo","weight":60,"weighted":true,"subs":[
        {"id":"a","name":"A","weight":75},{"id":"b","name":"B","weight":25}]},
        {"id":"d","name":"Directa","weight":40,"weighted":false,"subs":[]}],
        "grades":{"s":{"a":4,"b":2,"d":0}},"bonuses":{"s":{"a":2,"g":0.5}}}]
    }]}"#;
    let data = model::validate(body)?;
    assert!(data.verify_scores(&[Some(2.85), Some(2.85)]).is_ok());
    assert!(data.verify_scores(&[Some(5.0), Some(5.0)]).is_err());
    Ok(())
}

fn catalog_with_parts() -> serde_json::Value {
    serde_json::json!({"terms":[{"id":"t","year":2026,"half":1}],"settings":{},"courses":[{
      "term":"t","id":"c","school":"Prueba","name":"Curso","code":"F",
      "students":[{"name":"Ficción","id":"s","document":"","phone":"","email":""}],
      "cuts":[{"id":"k","name":"Corte","weight":100,"locked":true,"enabled":false,
        "weeks":[],"points":{"P":5,"A":0,"J":5,"T":3},
        "groups":[{"id":"g","name":"Grupo","weight":100,"weighted":false,"subs":[
        {"id":"a","name":"A","weight":100}]}],
        "grades":{"s":{"a":3,"g":4}},"bonuses":{}}]
    }]})
}

#[test]
fn direct_mode_keeps_parts_without_counting_them() -> Result<(), String> {
    let mut body = catalog_with_parts();
    model::validate(&body.to_string())?.verify_scores(&[Some(3.), Some(3.)])?;
    body["courses"][0]["cuts"][0]["groups"][0]["direct"] = true.into();
    model::validate(&body.to_string())?.verify_scores(&[Some(4.), Some(4.)])
}
#[test]
fn lock_protects_attendance_and_score_policy() -> Result<(), String> {
    let data = catalog_with_parts();
    let old = model::validate(&data.to_string())?;
    for (key, value) in [
        ("enabled", true.into()),
        ("points", serde_json::json!({"P":5,"A":0,"J":5,"T":4})),
        (
            "weeks",
            serde_json::json!([{"id":"w","name":"Clase","kind":"Clase","date":"","marks":{"s":"P"}}]),
        ),
        ("grades", serde_json::json!({})),
        ("groups", serde_json::json!([])),
    ] {
        let mut next = data.clone();
        next["courses"][0]["cuts"][0][key] = value;
        let parsed = model::validate(&next.to_string());
        assert!(
            parsed.is_err() || model::check_locked(&old, &parsed?).is_err(),
            "{key}"
        );
    }
    Ok(())
}

#[test]
fn edits_validate_weights_weeks_and_reopen_the_previous_revision() -> Result<(), String> {
    use signa_rust::store;
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("synthetic.db");
    let mut db = store::open(&path)?;
    let mut sample = catalog_with_parts();
    sample["courses"][0]["cuts"][0]["locked"] = false.into();
    let initial = store::write(&mut db, 0, &sample.to_string(), store::Mode::Edit)?;
    for invalid in ["weight", "internal", "weeks"] {
        let mut changed = sample.clone();
        let cut = &mut changed["courses"][0]["cuts"][0];
        match invalid {
            "weight"=>cut["groups"][0]["weight"]=90.into(),
            "internal"=>{
                cut["groups"][0]["weighted"]=true.into();
                cut["groups"][0]["subs"][0]["weight"]=50.into();
            }
            _=>cut["weeks"]=(0..10).map(|i|serde_json::json!({"id":format!("w{i}"),"name":"Clase","kind":"Clase","date":"","marks":{"s":"P"}})).collect(),
        }
        assert!(
            store::write(&mut db, 1, &changed.to_string(), store::Mode::Edit).is_err(),
            "{invalid}"
        );
        assert_eq!(store::read(&db)?.revision, 1);
    }
    drop(db);
    let mut db = store::open(&path)?;
    assert_eq!(store::read(&db)?.body, initial.body);
    sample["courses"][0]["cuts"][0]["groups"][0]["removed"] = true.into();
    store::write(&mut db, 1, &sample.to_string(), store::Mode::Edit)?;
    Ok(())
}

#[test]
fn legacy_attendance_is_readable_but_x_cannot_be_added() -> Result<(), String> {
    let mut sample = catalog_with_parts();
    let cut = &mut sample["courses"][0]["cuts"][0];
    cut["locked"] = false.into();
    cut["weeks"] =
        serde_json::json!([{"id":"w","name":"Semana","date":"","kind":"Clase","marks":{"s":"T"}}]);
    let normal = model::validate(&sample.to_string())?;
    sample["courses"][0]["cuts"][0]["weeks"][0]["marks"]["s"] = "X".into();
    let legacy = model::validate(&sample.to_string())?;
    assert!(model::check_edit(&normal, &legacy).is_err());
    model::check_edit(&legacy, &legacy)?;
    model::check_edit(&legacy, &normal)
}

#[test]
fn early_warning_normalizes_only_completed_cuts() -> Result<(), String> {
    let mut sample = catalog_with_parts();
    let cuts = &mut sample["courses"][0]["cuts"];
    let mut first = cuts[0].clone();
    first["weight"] = 20.into();
    first["grades"]["s"]["a"] = 1.into();
    let mut second = first.clone();
    second["id"] = "k2".into();
    second["weight"] = 40.into();
    second["grades"]["s"]["a"] = 3.into();
    let mut third = second.clone();
    third["id"] = "k3".into();
    third["grades"] = serde_json::json!({});
    *cuts = serde_json::json!([first, second, third]);
    model::validate(&sample.to_string())?.verify_risks(&[Some(2.33)])?;
    sample["courses"][0]["cuts"][1]["grades"] = serde_json::json!({});
    let data = model::validate(&sample.to_string())?;
    data.verify_risks(&[Some(1.)])?;
    assert!(data.verify_risks(&[None]).is_err());
    sample["courses"][0]["cuts"][0]["weight"] = 0.into();
    model::validate(&sample.to_string())?.verify_risks(&[Some(1.)])?;
    sample["courses"][0]["cuts"][1]["weight"] = 0.into();
    sample["courses"][0]["cuts"][1]["grades"] = first["grades"].clone();
    model::validate(&sample.to_string())?.verify_risks(&[None])?;
    Ok(())
}

#[test]
fn rei01_same_document_after_deletion_is_a_new_enrollment() -> Result<(), String> {
    use signa_rust::store::{self, Mode};
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("roster.sqlite");
    let mut db = store::open(&path)?;
    let mut sample = catalog_with_parts();
    let student = serde_json::json!({"id":"s","name":"PRUEBA ÑANDÚ","document":"PR-012","email":"prueba@example.invalid","phone":"0000000000"});
    let course = &mut sample["courses"][0];
    course["students"][0] = student.clone();
    let cut = &mut course["cuts"][0];
    cut["locked"] = false.into();
    cut["bonuses"] = serde_json::json!({"s":{"a":0.5}});
    cut["weeks"] = serde_json::json!([{"id":"w","name":"Semana","date":"","kind":"Clase","marks":{"s":"P"},"removed":true}]);
    store::write(&mut db, 0, &sample.to_string(), Mode::Edit)?;
    let course = &mut sample["courses"][0];
    course["students"] = serde_json::json!([]);
    let cut = &mut course["cuts"][0];
    cut["grades"] = serde_json::json!({});
    cut["bonuses"] = serde_json::json!({});
    cut["weeks"][0]["marks"] = serde_json::json!({});
    store::write(&mut db, 1, &sample.to_string(), Mode::Edit)?;
    drop(db);
    let mut db = store::open(&path)?;
    sample["courses"][0]["students"] = serde_json::json!([student]);
    sample["courses"][0]["students"][0]["id"] = "nuevo".into();
    let body = sample.to_string();
    store::write(&mut db, 2, &body, Mode::Edit)?;
    drop(db);
    assert_eq!(store::read(&store::open(&path)?)?.body, body);
    Ok(())
}

#[test]
fn rei02_document_conflicts_are_local_and_atomic() -> Result<(), String> {
    use signa_rust::store::{self, Mode};
    let mut db = store::open(std::path::Path::new(":memory:"))?;
    let mut data = catalog_with_parts();
    data["courses"][0]["students"][0]["document"] = "doc-01".into();
    let mut other = data["courses"][0].clone();
    other["id"] = "other".into();
    data["courses"].as_array_mut().unwrap().push(other);
    let saved = store::write(&mut db, 0, &data.to_string(), Mode::Edit)?;
    let mut duplicate = data["courses"][0]["students"][0].clone();
    duplicate["document"] = " DOC-01 ".into();
    duplicate["id"] = "new".into();
    data["courses"][0]["students"]
        .as_array_mut()
        .unwrap()
        .push(duplicate);
    let error = store::write(&mut db, 1, &data.to_string(), Mode::Edit)
        .err()
        .unwrap();
    assert!(
        error.contains("documento ya está registrado en esta materia"),
        "{error}"
    );
    assert!(!error.contains("DOC-01"));
    let unchanged = store::read(&db)?;
    assert_eq!(saved.revision, unchanged.revision);
    assert_eq!(saved.body, unchanged.body);
    assert_eq!(saved.pending, unchanged.pending);
    for index in 0..2 {
        data["courses"][0]["students"][index]["document"] = "".into();
    }
    store::write(&mut db, 1, &data.to_string(), Mode::Edit)?;
    Ok(())
}

#[test]
fn rei03_distinguish_bad_contact_from_invalid_relationship() {
    let reject = |data: &serde_json::Value, reason: &str| {
        let error = model::validate(&data.to_string()).err().unwrap();
        assert!(error.to_lowercase().contains(reason), "{error}");
        assert!(!error.contains("DATO_PRIVADO"));
    };
    for (key, value, reason) in [
        ("email", "DATO_PRIVADO@", "correo"),
        ("phone", "DATO_PRIVADO\t", "celular"),
        ("document", "DATO_PRIVADO\t", "documento"),
        ("name", " ", "nombre"),
        ("id", "", "identificador"),
    ] {
        let mut data = catalog_with_parts();
        data["courses"][0]["students"][0][key] = value.into();
        reject(&data, reason);
    }
    let mut data = catalog_with_parts();
    data["courses"][0]["cuts"][0]["grades"]["inexistente"] = serde_json::json!({"a":4});
    reject(&data, "corte");
    data["courses"][0]["school"] = "".into();
    reject(&data, "escuela");
}

#[test]
fn rie08_started_cut_counts_but_empty_cut_does_not() -> Result<(), String> {
    let mut data = catalog_with_parts();
    let first = &mut data["courses"][0]["cuts"][0];
    first["weight"] = 30.into();
    first["groups"][0]["subs"]
        .as_array_mut()
        .unwrap()
        .push(serde_json::json!({"id":"b","name":"B","weight":0}));
    first["grades"]["s"]["a"] = 2.3.into();
    let mut second = first.clone();
    second["id"] = "k2".into();
    second["grades"]["s"] = serde_json::json!({"a":3,"b":3});
    let mut third = second.clone();
    third["id"] = "k3".into();
    third["weight"] = 40.into();
    third["grades"] = serde_json::json!({});
    data["courses"][0]["cuts"]
        .as_array_mut()
        .unwrap()
        .extend([second, third]);
    let catalog = model::validate(&data.to_string())?;
    catalog.verify_scores(&[Some(1.15), Some(3.), Some(0.), Some(1.25)])?;
    catalog.verify_risks(&[Some(2.08)])?;
    data["courses"][0]["cuts"][0]["grades"]["s"] = serde_json::json!({"g": 1});
    model::validate(&data.to_string())?.verify_risks(&[None])?;
    data["courses"][0]["cuts"][0]["grades"]["s"]["a"] = 0.into();
    model::validate(&data.to_string())?.verify_risks(&[Some(1.5)])
}

fn weighted_catalog() -> serde_json::Value {
    let mut data = catalog_with_parts();
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["enabled"] = true.into();
    cut["locked"] = false.into();
    cut["attendanceWeight"] = 20.into();
    cut["groups"][0]["weight"] = 80.into();
    cut["weeks"] = ["P", "A", "J", "T", "", "X", "A"].iter().enumerate()
        .map(|(i,m)|serde_json::json!({"id":format!("w{i}"),"name":"Clase","date":"","kind":"Clase","removed":i==6,"marks":{"s":m}})).collect();
    data
}

#[test]
fn asi09_weighted_score_and_missing_attendance() -> Result<(), String> {
    let mut data = weighted_catalog();
    model::validate(&data.to_string())?.verify_scores(&[Some(3.05), Some(3.05)])?;
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["attendanceWeight"] = 100.into();
    cut["groups"] = serde_json::json!([]);
    cut["grades"] = serde_json::json!({});
    cut["weeks"] = serde_json::json!([]);
    let empty = model::validate(&data.to_string())?;
    empty.verify_scores(&[Some(0.), Some(0.)])?;
    empty.verify_risks(&[None])?;
    data["courses"][0]["cuts"][0]["weeks"] =
        serde_json::json!([{"id":"w","name":"Clase","date":"","kind":"Clase","marks":{"s":"A"}}]);
    model::validate(&data.to_string())?.verify_risks(&[Some(0.)])
}

#[test]
fn asi08_distribution_survives_reopen_and_rejects_invalid_writes() -> Result<(), String> {
    use signa_rust::store::{self, Mode};
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("academic.db");
    let mut db = store::open(&path)?;
    let mut data = weighted_catalog();
    data["courses"][0]["cuts"][0]["weeks"][5]["marks"] = serde_json::json!({});
    let initial = store::write(&mut db, 0, &data.to_string(), Mode::Edit)?;
    for (key, value) in [
        ("attendanceWeight", 10.into()),
        ("attendanceWeight", (-1).into()),
        ("attendanceWeight", 101.into()),
        ("enabled", false.into()),
    ] {
        let mut next = data.clone();
        next["courses"][0]["cuts"][0][key] = value;
        assert!(store::write(&mut db, 1, &next.to_string(), Mode::Edit).is_err());
        assert_eq!(store::read(&db)?.body, initial.body);
    }
    drop(db);
    let db = store::open(&path)?;
    let saved = store::read(&db)?;
    assert_eq!(saved.revision, 1);
    assert_eq!(saved.body, initial.body);
    model::validate(&saved.body)?.verify_scores(&[Some(3.05), Some(3.05)])
}

#[test]
fn cor08_last_cut_is_protected_and_empty_legacy_catalogs_are_readable() -> Result<(), String> {
    let mut data = catalog_with_parts();
    data["courses"][0]["cuts"][0]["locked"] = false.into();
    let prev = model::validate(&data.to_string())?;
    data["courses"][0]["cuts"] = serde_json::json!([]);
    let next = model::validate(&data.to_string())?;
    assert!(model::check_edit(&prev, &next).is_err());
    model::check_edit(&next, &next)
}

#[test]
fn lis08_roster_removal_keeps_other_courses_and_retired_settings() -> Result<(), String> {
    use signa_rust::store::{self, Mode};
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let path = dir.path().join("list.db");
    let mut db = store::open(&path)?;
    let mut data = catalog_with_parts();
    let mut other = data["courses"][0].clone();
    other["id"] = "other".into();
    data["courses"].as_array_mut().unwrap().push(other.clone());
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["locked"] = false.into();
    cut["groups"][0]["removed"] = true.into();
    cut["bonuses"] = serde_json::json!({"s":{"g":1}});
    cut["weeks"] = serde_json::json!([{"id":"w","kind":"Clase","date":"","name":"Clase","removed":true,"marks":{"s":"P"}}]);
    let initial = store::write(&mut db, 0, &data.to_string(), Mode::Edit)?;
    data["courses"][0]["students"] = serde_json::json!([]);
    assert!(store::write(&mut db, 1, &data.to_string(), Mode::Edit).is_err());
    assert_eq!(store::read(&db)?.body, initial.body);
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["grades"] = serde_json::json!({});
    cut["bonuses"] = serde_json::json!({});
    cut["weeks"][0]["marks"] = serde_json::json!({});
    let saved = store::write(&mut db, 1, &data.to_string(), Mode::Edit)?;
    assert_eq!(saved.revision, 2);
    drop(db);
    let body = store::read(&store::open(&path)?)?.body;
    let value: serde_json::Value = serde_json::from_str(&body).map_err(|e| e.to_string())?;
    assert_eq!(value["courses"][1], other);
    assert_eq!(value["courses"][0], data["courses"][0]);
    Ok(())
}

#[test]
fn asi08_locked_weight_and_backup_roundtrip() -> Result<(), String> {
    use signa_rust::store::{self, Mode};
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let mut db = store::open(&dir.path().join("roundtrip.db"))?;
    db.execute(
        "INSERT INTO destination VALUES (1,?1)",
        [dir.path().to_string_lossy().as_ref()],
    )
    .map_err(|e| e.to_string())?;
    let mut data = weighted_catalog();
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["weeks"][5]["marks"] = serde_json::json!({});
    cut["locked"] = true.into();
    let saved = store::write(&mut db, 0, &data.to_string(), Mode::Edit)?;
    let file = store::backup(&saved, store::Kind::Manual)?;
    let cut = &mut data["courses"][0]["cuts"][0];
    cut["attendanceWeight"] = 30.into();
    cut["groups"][0]["weight"] = 70.into();
    assert!(store::write(&mut db, 1, &data.to_string(), Mode::Edit).is_err());
    assert_eq!(store::read(&db)?.body, saved.body);
    let backup = store::verify(&dir.path().join(&file))?;
    let cleared = store::reset(&mut db, 1)?;
    assert!(cleared.folder.is_none());
    db.execute(
        "INSERT INTO destination VALUES (1,?1)",
        [dir.path().to_string_lossy().as_ref()],
    )
    .map_err(|e| e.to_string())?;
    let restored = store::write(&mut db, cleared.revision, &backup, Mode::Restore)?;
    assert_eq!(restored.body, saved.body);
    model::validate(&restored.body)?.verify_scores(&[Some(3.05), Some(3.05)])
}
