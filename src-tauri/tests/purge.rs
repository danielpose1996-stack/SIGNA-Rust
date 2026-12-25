use rusqlite::Connection;
use serde_json::{json, Value};
use signa_rust::{
    purge::{Plan, Selection},
    store::{self, Kind, Mode},
};

fn fixture(locked: bool) -> Value {
    let cut = json!({
        "id":"k","name":"Corte de prueba","locked":locked,"weight":50,"enabled":false,
        "points":{"P":5,"J":5,"A":0,"T":3},
        "groups":[
            {"id":"live","name":"Proyecto","weight":100,"weighted":false,"direct":true,"subs":[
                {"id":"hidden","name":"Borrador","weight":20},
                {"id":"old","name":"Retirada","weight":80,"removed":true}]},
            {"id":"gone","name":"Examen","weight":20,"weighted":false,"removed":true,"subs":[
                {"id":"part","name":"Oral","weight":100}]}],
        "grades":{"s":{"live":4,"hidden":2,"old":0,"gone":1,"part":3}},
        "bonuses":{"s":{"old":0.2,"part":0.4}},
        "weeks":[
            {"id":"a","name":"Actual","kind":"Clase","date":"","marks":{"s":"A"}},
            {"id":"gone","name":"Semana anterior","kind":"Clase","date":"","removed":true,"marks":{"s":"P"}}]
    });
    let mut next = cut.clone();
    next["id"] = json!("other");
    let course = json!({"id":"m","code":"00","term":"t","name":"Ejemplo","section":"Z","school":"Prueba",
        "cuts":[cut,next],"students":[{"id":"s","name":"Ejemplo","email":"","document":"","phone":""}]});
    let mut another = course.clone();
    another["id"] = json!("n");
    json!({"terms":[{"id":"t","year":2026,"half":1}],"courses":[course,another],"settings":{"teacher":"Prueba"}})
}
fn setup(data: &Value) -> (tempfile::TempDir, Connection) {
    let dir = tempfile::tempdir().unwrap();
    let mut db = store::open(&dir.path().join("temp.db")).unwrap();
    db.execute(
        "INSERT INTO destination VALUES(1,?1)",
        [dir.path().to_str().unwrap()],
    )
    .unwrap();
    store::write(&mut db, 0, &data.to_string(), Mode::Edit).unwrap();
    (dir, db)
}
fn request(items: &[&str], weeks: &[&str]) -> Selection {
    Selection {
        course: "m".into(),
        cut: "k".into(),
        items: items.iter().map(|s| s.to_string()).collect(),
        weeks: weeks.iter().map(|s| s.to_string()).collect(),
    }
}
#[test]
fn selected_only_and_backups() {
    let mut expected = fixture(false);
    let (dir, mut db) = setup(&expected);
    let backup = dir
        .path()
        .join(store::backup(&store::read(&db).unwrap(), Kind::Manual).unwrap());
    let original = std::fs::read(&backup).unwrap();
    store::backup_pending(&db).unwrap();
    let plan = Plan::prepare(&db, 1, request(&["gone"], &[])).unwrap();
    assert!(plan.message.contains("Corte de prueba") && plan.message.contains("Ejemplo"));
    assert!(!store::read(&db).unwrap().pending);
    let result = plan.commit(&mut db).unwrap();
    assert!(result.snapshot.pending);
    let k = &mut expected["courses"][0]["cuts"][0];
    k["groups"].as_array_mut().unwrap().pop();
    k["grades"]["s"] = json!({"live":4,"hidden":2,"old":0});
    k["bonuses"]["s"] = json!({"old":0.2});
    assert_eq!(
        serde_json::from_str::<Value>(&result.snapshot.body).unwrap(),
        expected
    );
    let result = Plan::prepare(&db, 2, request(&["old"], &["gone"]))
        .unwrap()
        .commit(&mut db)
        .unwrap();
    let k = &mut expected["courses"][0]["cuts"][0];
    k["groups"][0]["subs"].as_array_mut().unwrap().pop();
    k["grades"]["s"] = json!({"live":4,"hidden":2});
    k["bonuses"] = json!({});
    k["weeks"].as_array_mut().unwrap().pop();
    assert_eq!(
        serde_json::from_str::<Value>(&result.snapshot.body).unwrap(),
        expected
    );
    assert_eq!(std::fs::read(&backup).unwrap(), original);
    assert_eq!(store::verify(&backup).unwrap(), fixture(false).to_string());
}
#[test]
fn cancelled_invalid_locked_or_stale() {
    let (_dir, mut db) = setup(&fixture(false));
    let before = store::read(&db).unwrap();
    drop(Plan::prepare(&db, 1, request(&["gone"], &["gone"])).unwrap());
    for r in [
        request(&[], &[]),
        request(&["gone", "live"], &[]),
        request(&["hidden"], &[]),
        request(&["part"], &[]),
        request(&["old", "old"], &[]),
        request(&[], &["gone", "gone"]),
        request(&["old"], &["a"]),
        request(&[], &["unknown"]),
    ] {
        assert!(Plan::prepare(&db, 1, r).is_err());
    }
    assert!(Plan::prepare(&db, 0, request(&["old"], &[])).is_err());
    assert_eq!(before.body, store::read(&db).unwrap().body);
    let plan = Plan::prepare(&db, 1, request(&["old"], &[])).unwrap();
    let lock = fixture(true).to_string();
    store::write(&mut db, 1, &lock, Mode::Edit).unwrap();
    assert!(plan.commit(&mut db).is_err());
    assert!(Plan::prepare(&db, 2, request(&["old"], &[])).is_err());
    assert_eq!(store::read(&db).unwrap().body, lock);
}
fn large_fixture() -> (Value, Selection) {
    let mut data = fixture(false);
    let weeks = data["courses"][0]["cuts"][0]["weeks"]
        .as_array_mut()
        .unwrap();
    let mut req = request(&[], &[]);
    for i in 0..500 {
        let mut week = weeks[1].clone();
        let id = format!("w{i}");
        week["id"] = json!(id);
        weeks.push(week);
        req.weeks.push(id);
    }
    (data, req)
}

#[test]
fn reader_during_compaction_keeps_committed_changes() {
    let (data, req) = large_fixture();
    let (dir, mut db) = setup(&data);
    db.busy_timeout(std::time::Duration::from_millis(30))
        .unwrap();
    let reader = Connection::open(dir.path().join("temp.db")).unwrap();
    reader.execute_batch("BEGIN").unwrap();
    assert_eq!(store::read(&reader).unwrap().revision, 1);
    let result = Plan::prepare(&db, 1, req).unwrap().commit(&mut db).unwrap();
    assert!(result.space_pending);
    assert_eq!(result.snapshot.revision, 2);
    reader.execute_batch("ROLLBACK").unwrap();
    assert_eq!(
        store::read(&reader).unwrap().body,
        fixture(false).to_string()
    );
}

#[test]
fn rollback_and_compaction() {
    let (data, req) = large_fixture();
    let (_dir, mut db) = setup(&data);
    let pages = |db: &Connection| {
        db.query_row("PRAGMA page_count", [], |r| r.get::<_, i64>(0))
            .unwrap()
    };
    let before = pages(&db);
    db.execute_batch(
        "CREATE TRIGGER stop BEFORE INSERT ON auto_pending BEGIN SELECT RAISE(ABORT,'stop'); END;",
    )
    .unwrap();
    assert!(Plan::prepare(&db, 1, request(&["old"], &[]))
        .unwrap()
        .commit(&mut db)
        .is_err());
    assert_eq!(store::read(&db).unwrap().body, data.to_string());
    db.execute_batch("DROP TRIGGER stop").unwrap();
    let result = Plan::prepare(&db, 1, req).unwrap().commit(&mut db).unwrap();
    assert!(!result.space_pending);
    println!(
        "bytes {} -> {}, pages {} -> {}",
        data.to_string().len(),
        result.snapshot.body.len(),
        before,
        pages(&db)
    );
    assert!(result.snapshot.body.len() < data.to_string().len());
    assert!(pages(&db) < before);
    signa_rust::model::validate(&result.snapshot.body)
        .unwrap()
        .verify_scores(&[Some(4.0); 6])
        .unwrap();
    assert_eq!(
        db.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))
            .unwrap(),
        "ok"
    );
}
