//! Eliminación selectiva sobre la revisión persistida, sin aceptar un catálogo del cliente.
use crate::store::{self, Mode, Result, Snapshot};
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;

const INVALID: &str = "La selección de retirados no es válida. Actualiza la materia.";
const STALE: &str = "La materia cambió. Cierra la revisión y pulsa Actualizar.";

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Selection {
    pub course: String,
    pub cut: String,
    pub items: Vec<String>,
    pub weeks: Vec<String>,
}

pub struct Plan {
    revision: i64,
    body: String,
    pub message: String,
}

#[derive(Serialize)]
pub struct Receipt {
    pub snapshot: Snapshot,
    pub space_pending: bool,
}

fn unique(ids: &[String]) -> Result<HashSet<&str>> {
    let set: HashSet<_> = ids.iter().map(String::as_str).collect();
    if set.len() != ids.len() {
        return Err(INVALID.into());
    }
    Ok(set)
}

fn find<'a>(list: &'a mut Value, id: &str) -> Result<&'a mut Value> {
    list.as_array_mut()
        .and_then(|a| a.iter_mut().find(|v| v["id"] == id))
        .ok_or_else(|| STALE.into())
}

// El catálogo ya pasó la validación tipada de store::read. Conservar también los
// campos de interfaz y extensiones que el modelo de cálculo no deserializa.
fn remove_items(cut: &mut Value, mut selected: HashSet<&str>) -> Result<HashSet<String>> {
    let groups = cut["groups"].as_array_mut().ok_or(INVALID)?;
    let mut keys = HashSet::new();
    for group in groups.iter_mut() {
        let id = group["id"].as_str().ok_or(INVALID)?;
        if group["removed"] == true {
            if selected.remove(id) {
                keys.insert(id.to_owned());
                for sub in group["subs"].as_array().ok_or(INVALID)? {
                    keys.insert(sub["id"].as_str().ok_or(INVALID)?.to_owned());
                }
            }
            continue;
        }
        let direct = group["direct"] == true;
        let subs = group["subs"].as_array_mut().ok_or(INVALID)?;
        let had_parts = !subs.is_empty();
        subs.retain(|sub| {
            let Some(id) = sub["id"].as_str() else {
                return true;
            };
            if sub["removed"] == true && selected.remove(id) {
                keys.insert(id.to_owned());
                return false;
            }
            true
        });
        if !direct && had_parts && subs.is_empty() {
            return Err(
                "Revisa el método de calificación antes de eliminar la última subactividad.".into(),
            );
        }
    }
    if !selected.is_empty() {
        return Err(INVALID.into());
    }
    groups.retain(|g| !g["id"].as_str().is_some_and(|id| keys.contains(id)));
    Ok(keys)
}

fn remove_scores(scores: &mut Value, keys: &HashSet<String>) -> Result<usize> {
    let mut count = 0;
    let rows = scores.as_object_mut().ok_or(INVALID)?;
    rows.retain(|_, row| {
        let Some(entries) = row.as_object_mut() else {
            return true;
        };
        let before = entries.len();
        entries.retain(|id, _| !keys.contains(id));
        count += before - entries.len();
        before == 0 || !entries.is_empty()
    });
    Ok(count)
}

fn remove_weeks(cut: &mut Value, mut selected: HashSet<&str>) -> Result<usize> {
    let mut marks = 0;
    cut["weeks"].as_array_mut().ok_or(INVALID)?.retain(|week| {
        if week["removed"] == true && week["id"].as_str().is_some_and(|id| selected.remove(id)) {
            if let Some(row) = week["marks"].as_object() {
                marks += row.values().filter(|mark| *mark != "").count();
            }
            return false;
        }
        true
    });
    if !selected.is_empty() {
        return Err(INVALID.into());
    }
    Ok(marks)
}

impl Plan {
    pub fn prepare(db: &Connection, revision: i64, req: Selection) -> Result<Self> {
        if req.items.is_empty() && req.weeks.is_empty() {
            return Err(INVALID.into());
        }
        let saved = store::read(db)?;
        if saved.revision != revision {
            return Err(STALE.into());
        }
        let mut data: Value = serde_json::from_str(&saved.body).map_err(|_| INVALID)?;
        let course = find(&mut data["courses"], &req.course)?;
        let name = course["name"].as_str().ok_or(INVALID)?.to_owned();
        let cut = find(&mut course["cuts"], &req.cut)?;
        if cut["locked"] != false {
            return Err("Desbloquea el corte antes de limpiar retirados.".into());
        }

        let keys = remove_items(cut, unique(&req.items)?)?;
        let grades = remove_scores(&mut cut["grades"], &keys)?;
        let bonuses = remove_scores(&mut cut["bonuses"], &keys)?;
        let marks = remove_weeks(cut, unique(&req.weeks)?)?;
        let title = cut["name"].as_str().ok_or(INVALID)?;
        let message = format!(
            "{name} · {title}\n\n¿Eliminar definitivamente la selección?\nActividades y subactividades: {} · Semanas: {}\nNotas: {grades} · Bonificaciones: {bonuses} · Asistencias registradas: {marks}\n\nYa no podrás recuperar estos elementos desde la materia. Los respaldos existentes se conservan.",
            keys.len(),req.weeks.len()
        );
        Ok(Self {
            revision,
            body: data.to_string(),
            message,
        })
    }

    pub fn commit(self, db: &mut Connection) -> Result<Receipt> {
        let snapshot = store::write(db, self.revision, &self.body, Mode::Edit)?;
        // La eliminación ya está confirmada. Un lector abierto o poco espacio
        // temporal pueden impedir compactar sin invalidar la operación.
        let space_pending = !matches!(compact(db), Ok(true));
        Ok(Receipt {
            snapshot,
            space_pending,
        })
    }
}

fn compact(db: &Connection) -> rusqlite::Result<bool> {
    let free: i64 = db.query_row("PRAGMA freelist_count", [], |r| r.get(0))?;
    if free == 0 {
        return Ok(true);
    }
    db.execute_batch("VACUUM")?;
    let busy: i64 = db.query_row("PRAGMA wal_checkpoint(TRUNCATE)", [], |r| r.get(0))?;
    Ok(busy == 0)
}
