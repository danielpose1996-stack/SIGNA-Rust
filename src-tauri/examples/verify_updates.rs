//! Valida los paquetes de entrega antes de publicar el manifiesto del actualizador.
use base64::{engine::general_purpose::STANDARD, Engine as _};
use minisign_verify::{PublicKey, Signature};
use serde::Deserialize;
use std::{collections::BTreeMap, env, error::Error, fs, io, path::PathBuf};

type Result<T> = std::result::Result<T, Box<dyn Error>>;

#[derive(Deserialize)]
struct Release {
    version: String,
    platforms: BTreeMap<String, Artifact>,
}

#[derive(Deserialize)]
struct Artifact {
    signature: String,
    url: String,
}

fn decode(encoded: &str) -> Result<String> {
    Ok(String::from_utf8(STANDARD.decode(encoded.trim())?)?)
}

fn public_key() -> Result<PublicKey> {
    Ok(PublicKey::decode(&decode(include_str!("../updater.pub"))?)?)
}

fn version_matches(comment: &str, version: &str) -> bool {
    let mut fields = comment
        .split('\t')
        .filter_map(|s| s.strip_prefix("version:"));
    fields.next() == Some(version) && fields.next().is_none()
}

fn verify(key: &PublicKey, bytes: &[u8], encoded: &str, version: &str) -> Result<()> {
    let signature = Signature::decode(&decode(encoded)?)?;
    key.verify(bytes, &signature, true)?;
    if !version_matches(signature.trusted_comment(), version) {
        return Err("La versión firmada no coincide con la anunciada".into());
    }
    Ok(())
}

fn main() -> Result<()> {
    let folder = PathBuf::from(env::args_os().nth(1).ok_or("Falta la carpeta de entrega")?);
    let release: Release = serde_json::from_reader(io::stdin().lock())?;
    if release.version != env!("CARGO_PKG_VERSION") || release.platforms.len() != 4 {
        return Err("Versión o conjunto de destinos incorrecto".into());
    }
    let key = public_key()?;
    for target in [
        "windows-x86_64",
        "windows-aarch64",
        "darwin-x86_64",
        "darwin-aarch64",
    ] {
        let package = release.platforms.get(target).ok_or("Destino ausente")?;
        let suffix = if target.starts_with("windows") {
            ".exe"
        } else {
            ".app.tar.gz"
        };
        let name = format!("{target}{suffix}");
        let expected = format!(
            "https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v{}/{name}",
            release.version
        );
        let path = folder.join(name);
        if package.url != expected || !fs::symlink_metadata(&path)?.is_file() {
            return Err("Ubicación o tipo de archivo incorrecto".into());
        }
        verify(&key, &fs::read(path)?, &package.signature, &release.version)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_must_be_exact_and_unique() {
        assert!(version_matches("timestamp:1\tversion:1.2.3", "1.2.3"));
        for comment in [
            "",
            "version:1.2.30",
            "version:1.2.3\tversion:1.2.3",
            "file:version:1.2.3",
        ] {
            assert!(!version_matches(comment, "1.2.3"));
        }
    }

    #[test]
    fn pinned_public_key_rejects_a_fabricated_signature() -> Result<()> {
        let key = public_key()?;
        let sig = STANDARD.encode(
            "untrusted comment: prueba\ninvalida\ntrusted comment: version:1.2.3\ninvalida",
        );
        assert!(verify(&key, b"prueba", &sig, "1.2.3").is_err());
        Ok(())
    }
}
