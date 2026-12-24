use serde::Deserialize;
use std::collections::{HashMap, HashSet};

type Scores = HashMap<String, HashMap<String, f64>>;

#[derive(Deserialize)]
pub struct Catalog {
    pub terms: Vec<Term>,
    pub courses: Vec<Course>,
    pub settings: serde_json::Map<String, serde_json::Value>,
}

#[derive(Deserialize)]
pub struct Term {
    id: String,
    year: u16,
    half: u8,
}

#[derive(Deserialize)]
pub struct Course {
    pub id: String,
    term: String,
    code: String,
    name: String,
    school: String,
    students: Vec<Student>,
    pub cuts: Vec<Cut>,
}

#[derive(Deserialize)]
struct Student {
    id: String,
    name: String,
    document: String,
    email: String,
    phone: String,
}

#[derive(Deserialize, PartialEq)]
pub struct Cut {
    pub id: String,
    name: String,
    weight: f64,
    pub locked: bool,
    groups: Vec<Group>,
    grades: Scores,
    bonuses: Scores,
    points: HashMap<String, f64>,
    weeks: Vec<Week>,
    enabled: bool,
    #[serde(default, rename = "attendanceWeight")]
    attendance_weight: f64,
}

#[derive(Deserialize, PartialEq)]
struct Group {
    id: String,
    name: String,
    weight: f64,
    weighted: bool,
    #[serde(default)]
    direct: bool,
    subs: Vec<Sub>,
    #[serde(default)]
    removed: bool,
}

#[derive(Deserialize, PartialEq)]
struct Sub {
    id: String,
    name: String,
    weight: f64,
    #[serde(default)]
    removed: bool,
}

#[derive(Deserialize, PartialEq)]
struct Week {
    id: String,
    name: String,
    date: String,
    kind: String,
    marks: HashMap<String, String>,
    #[serde(default)]
    removed: bool,
}

fn text(s: &str, max: usize) -> bool {
    s.chars().count() <= max && !s.chars().any(char::is_control)
}

fn required(s: &str) -> bool {
    !s.trim().is_empty() && text(s, 240)
}

fn unique(set: &mut HashSet<String>, id: &str) -> bool {
    required(id)
        && !matches!(id, "__proto__" | "constructor" | "prototype")
        && set.insert(id.to_owned())
}

fn valid_score(x: &f64) -> bool {
    (0.0..=5.0).contains(x)
}

impl Cut {
    fn valid(&self, ids: &HashSet<String>) -> bool {
        let mut keys = HashSet::new();
        let mut weeks = HashSet::new();
        let weight = |w: f64| (0.0..=100.0).contains(&w);
        required(&self.name)
            && weight(self.weight)
            && weight(self.attendance_weight)
            && (self.attendance_weight == 0.0
                || (self.enabled && self.check_distribution().is_ok()))
            && ["P", "T", "A", "J"]
                .iter()
                .all(|k| self.points.get(*k).is_some_and(valid_score))
            && self.groups.iter().all(|g| {
                unique(&mut keys, &g.id)
                    && required(&g.name)
                    && weight(g.weight)
                    && g.subs
                        .iter()
                        .all(|s| unique(&mut keys, &s.id) && required(&s.name) && weight(s.weight))
            })
            && [&self.grades, &self.bonuses].iter().all(|scores| {
                scores.iter().all(|(id, row)| {
                    ids.contains(id)
                        && row
                            .iter()
                            .all(|(k, value)| keys.contains(k) && valid_score(value))
                })
            })
            && self.weeks.iter().all(|w| {
                unique(&mut weeks, &w.id)
                    && required(&w.name)
                    && matches!(w.kind.as_str(), "Clase" | "Actividad")
                    && (w.date.is_empty()
                        || chrono::NaiveDate::parse_from_str(&w.date, "%Y-%m-%d").is_ok())
                    && w.marks.iter().all(|(id, m)| {
                        ids.contains(id) && matches!(m.as_str(), "P" | "A" | "T" | "J" | "" | "X")
                    })
            })
    }
}

fn validate_student(s: &Student) -> Result<(), String> {
    if !required(&s.name) {
        return Err(
            "Escribe un nombre de hasta 240 caracteres sin tabulaciones ni saltos de línea.".into(),
        );
    }
    if !text(&s.document, 80) {
        return Err(
            "Revisa el documento. Admite hasta 80 caracteres sin tabulaciones ni saltos de línea."
                .into(),
        );
    }
    if !text(&s.phone, 40) {
        return Err(
            "Revisa el celular. Admite hasta 40 caracteres sin tabulaciones ni saltos de línea."
                .into(),
        );
    }
    if !s.email.is_empty()
        && (!text(&s.email, 254)
            || s.email.contains(char::is_whitespace)
            || !s.email.split_once('@').is_some_and(|(user, domain)| {
                !user.is_empty() && domain.contains('.') && !domain.contains('@')
            }))
    {
        return Err(
            "Escribe un correo electrónico válido sin espacios o deja el campo vacío.".into(),
        );
    }
    Ok(())
}

fn validate_roster(roster: &[Student]) -> Result<HashSet<String>, String> {
    let mut ids = HashSet::new();
    let mut documents = HashSet::new();
    for student in roster {
        validate_student(student)?;
        if !unique(&mut ids, &student.id) {
            return Err("El identificador interno de un estudiante es inválido o está repetido. Actualiza la materia.".into());
        }
        let document = student.document.trim();
        if !document.is_empty() && !documents.insert(document.to_uppercase()) {
            return Err("Este documento ya está registrado en esta materia. Revisa la ficha existente en Estudiantes.".into());
        }
    }
    Ok(ids)
}

pub fn validate(body: &str) -> Result<Catalog, String> {
    let catalog: Catalog =
        serde_json::from_str(body).map_err(|_| "Estructura de catálogo incompatible.")?;
    let mut terms = HashSet::new();
    let mut years = HashSet::new();
    let mut courses = HashSet::new();
    if !catalog.terms.iter().all(|t| {
        unique(&mut terms, &t.id)
            && (1..=2).contains(&t.half)
            && (1..=9999).contains(&t.year)
            && years.insert((t.year, t.half))
    }) {
        return Err("Período inválido o repetido.".into());
    }
    for course in &catalog.courses {
        if !terms.contains(&course.term)
            || !unique(&mut courses, &course.id)
            || !required(&course.name)
            || !required(&course.code)
            || !required(&course.school)
        {
            return Err(
                "Revisa el período, el código, el nombre y la escuela de la materia.".into(),
            );
        }
        let students = validate_roster(&course.students)?;
        let mut cuts = HashSet::new();
        for (index, cut) in course.cuts.iter().enumerate() {
            if !unique(&mut cuts, &cut.id) || !cut.valid(&students) {
                return Err(format!("Revisa la configuración del corte {}, sus actividades y los registros de notas y asistencia.", index + 1));
            }
        }
    }
    Ok(catalog)
}

pub fn check_locked(old: &Catalog, next: &Catalog) -> Result<(), String> {
    for course in &old.courses {
        if let Some(new) = next.courses.iter().find(|n| n.id == course.id) {
            for previous in course.cuts.iter().filter(|c| c.locked) {
                let current = new
                    .cuts
                    .iter()
                    .find(|c| c.id == previous.id)
                    .ok_or("Desbloquea el corte antes de eliminarlo.")?;
                if previous.grades != current.grades
                    || previous.bonuses != current.bonuses
                    || previous.enabled != current.enabled
                    || previous.attendance_weight != current.attendance_weight
                    || previous.points != current.points
                    || previous.weeks != current.weeks
                    || previous.groups != current.groups
                {
                    return Err("Desbloquea el corte antes de editarlo.".into());
                }
            }
        }
    }
    Ok(())
}

// El catálogo se puede leer con configuraciones antiguas. Solo se exige el
// nuevo contrato al modificar la distribución o ampliar el número de semanas.
pub fn check_edit(old: &Catalog, next: &Catalog) -> Result<(), String> {
    check_locked(old, next)?;
    for course in &next.courses {
        let earlier = old.courses.iter().find(|c| c.id == course.id);
        if course.cuts.is_empty() && earlier.is_some_and(|c| !c.cuts.is_empty()) {
            return Err("Conserva al menos un corte en la materia.".into());
        }
        for cut in &course.cuts {
            let prior = earlier.and_then(|c| c.cuts.iter().find(|k| k.id == cut.id));
            for week in &cut.weeks {
                for (id, mark) in &week.marks {
                    if mark == "X"
                        && prior
                            .and_then(|k| k.weeks.iter().find(|w| w.id == week.id))
                            .and_then(|w| w.marks.get(id))
                            != Some(mark)
                    {
                        return Err("Usa presente, ausente, justificada, tarde o pendiente.".into());
                    }
                }
            }
            if cut.active_weeks() > prior.map_or(9, |k| k.active_weeks().max(9)) {
                return Err("Solo se permiten nueve semanas activas por corte.".into());
            }
            if prior.is_none_or(|k| {
                k.groups != cut.groups || k.attendance_weight != cut.attendance_weight
            }) {
                cut.check_distribution()?;
            }
        }
    }
    Ok(())
}

fn complete_weights(values: impl Iterator<Item = f64>) -> bool {
    (values.sum::<f64>() - 100.0).abs() < 1e-8
}

struct Progress {
    score: f64,
    started: bool,
    complete: bool,
}

impl Cut {
    fn active_weeks(&self) -> usize {
        self.weeks.iter().filter(|w| !w.removed).count()
    }

    fn check_distribution(&self) -> Result<(), String> {
        let mut groups = self.groups.iter().filter(|g| !g.removed).peekable();
        if groups.peek().is_none() && self.attendance_weight == 0.0 {
            return Ok(());
        }
        if !complete_weights(
            groups
                .clone()
                .map(|g| g.weight)
                .chain([self.attendance_weight]),
        ) {
            return Err("La distribución del corte debe sumar 100 %.".into());
        }
        for group in groups.filter(|g| !g.direct && !g.subs.is_empty()) {
            let mut parts = group.subs.iter().filter(|s| !s.removed).peekable();
            if parts.peek().is_none()
                || (group.weighted && !complete_weights(parts.map(|s| s.weight)))
            {
                return Err("Comprueba las subactividades y sus porcentajes internos.".into());
            }
        }
        Ok(())
    }

    fn attendance_score(&self, student: &str) -> Option<f64> {
        if self.attendance_weight == 0.0 || !self.enabled {
            return None;
        }
        let mut sum = 0.0;
        let mut count = 0_u32;
        for week in self.weeks.iter().filter(|w| !w.removed) {
            if let Some(mark @ ("P" | "A" | "J" | "T")) =
                week.marks.get(student).map(String::as_str)
            {
                sum += self.points.get(mark)?;
                count += 1;
            }
        }
        (count > 0).then(|| sum / f64::from(count))
    }

    fn progress(&self, student: &str) -> Option<Progress> {
        let groups = || self.groups.iter().filter(|g| !g.removed);
        if !complete_weights(groups().map(|g| g.weight).chain([self.attendance_weight])) {
            return None;
        }
        let points = |id: &str| {
            self.bonuses
                .get(student)
                .and_then(|m| m.get(id))
                .copied()
                .unwrap_or(0.0)
        };
        let attendance = self.attendance_score(student);
        let mut result = Progress {
            score: attendance.unwrap_or_default() * self.attendance_weight / 100.0,
            started: attendance.is_some(),
            complete: self.attendance_weight == 0.0 || attendance.is_some(),
        };
        let mut raw = |id: &str| {
            let grade = self.grades.get(student).and_then(|m| m.get(id)).copied();
            result.started |= grade.is_some();
            result.complete &= grade.is_some();
            grade
        };
        for group in groups() {
            let mut score = 0.0;
            if group.direct || group.subs.is_empty() {
                score = raw(&group.id).unwrap_or(0.0);
            } else {
                let subs = || group.subs.iter().filter(|s| !s.removed);
                let count = subs().count();
                if count == 0 || (group.weighted && !complete_weights(subs().map(|s| s.weight))) {
                    return None;
                }
                for sub in subs() {
                    if let Some(value) = raw(&sub.id) {
                        let fraction = if group.weighted {
                            sub.weight / 100.0
                        } else {
                            1.0 / count as f64
                        };
                        score += (value + points(&sub.id)).min(5.0) * fraction;
                    }
                }
            }
            result.score += (score + points(&group.id)).min(5.0) * group.weight / 100.0;
        }
        Some(result)
    }
}

impl Catalog {
    pub fn verify_scores(&self, expected: &[Option<f64>]) -> Result<(), String> {
        let mut inputs = expected.iter();
        let mismatch =
            "La nota calculada difiere de la vista previa. Actualiza antes de continuar.";
        let mut check = |value: Option<f64>| -> Result<(), String> {
            match (inputs.next(), value) {
                (Some(Some(a)), Some(b)) if (*a - b).abs() < 1e-8 => Ok(()),
                (Some(None), None) => Ok(()),
                _ => Err(mismatch.into()),
            }
        };
        for course in &self.courses {
            let valid = complete_weights(course.cuts.iter().map(|c| c.weight));
            for student in &course.students {
                let mut total = 0.0;
                for cut in &course.cuts {
                    let score = cut.progress(&student.id).map(|p| p.score);
                    check(score)?;
                    total += score.unwrap_or(0.0) * cut.weight / 100.0;
                }
                check(valid.then(|| ((total + 1e-10) * 100.0).round() / 100.0))?;
            }
        }
        if inputs.next().is_some() {
            return Err(mismatch.into());
        }
        Ok(())
    }
}

// El seguimiento preventivo no modifica la nota oficial ni la mínima.
impl Course {
    fn early_warning(&self, student: &str) -> Option<f64> {
        let first = self.cuts.first()?;
        let a = first.progress(student).filter(|p| p.started)?.score;
        if self
            .cuts
            .iter()
            .skip(2)
            .any(|c| c.progress(student).is_some_and(|p| p.complete))
        {
            return None;
        }
        let (average, limit) = match self.cuts.get(1).and_then(|c| {
            c.progress(student)
                .filter(|p| p.started)
                .map(|p| (p.score, c.weight))
        }) {
            Some((b, w)) if first.weight + w > 0. => {
                ((a * first.weight + b * w) / (first.weight + w), 3.)
            }
            None => (a, 2.),
            _ => return None,
        };
        (average + 1e-10 < limit).then(|| ((average + 1e-10) * 100.).round() / 100.)
    }
}

impl Catalog {
    pub fn verify_risks(&self, expected: &[Option<f64>]) -> Result<(), String> {
        let calculated = self
            .courses
            .iter()
            .flat_map(|course| course.students.iter().map(|s| course.early_warning(&s.id)));
        if calculated.eq(expected.iter().copied()) {
            Ok(())
        } else {
            Err("Revisa las alertas de rendimiento. No se guardaron los cambios.".into())
        }
    }
}
