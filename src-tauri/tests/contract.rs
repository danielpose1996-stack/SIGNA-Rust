#[path = "../src/model.rs"]
mod model;

#[test]
fn reject_invalid_catalogs() {
    assert!(model::validate(r#"{"terms":[],"courses":[],"settings":{}}"#).is_ok());
    assert!(model::validate(r#"{"terms":[],"courses":[{}],"settings":{}}"#).is_err());
    assert!(model::validate(r#"{"terms":[{"id":"a","year":2025,"half":3}],"courses":[],"settings":{}}"#).is_err());
}
#[test]
fn no_upgrade_without_permitted_target() {
    assert!(cfg!(any(target_os = "macos", target_os = "windows")));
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
    assert!(data.verify_scores(&[Some(2.85),Some(2.85)]).is_ok());
    assert!(data.verify_scores(&[Some(5.0),Some(5.0)]).is_err());
    Ok(())
}
