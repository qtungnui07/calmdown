use serde::Serialize;
use serde_json::Value;
use std::{env, fs, path::PathBuf};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const LEGACY_PROFILE: &str = "nhip-personal-planner";
const EXPORT_FILE: &str = "cove-legacy-export.json";
const MAX_IMPORT_BYTES: usize = 8 * 1024 * 1024;

fn profile_override() -> Option<PathBuf> {
    env::var_os("COVE_TEST_DATA_DIR")
        .map(PathBuf::from)
        .map(|root| {
            fs::create_dir_all(&root).ok();
            root
        })
}

fn old_profile_dir(app: &AppHandle) -> Option<PathBuf> {
    if let Some(root) = profile_override() {
        return Some(root.join("legacy"));
    }
    app.path()
        .app_data_dir()
        .ok()?
        .parent()
        .map(|p| p.join(LEGACY_PROFILE))
}

fn validated_planner_json(raw: &str) -> Option<String> {
    if raw.len() > MAX_IMPORT_BYTES {
        return None;
    }
    let value: Value = serde_json::from_str(raw).ok()?;
    let object = value.as_object()?;
    if object.get("version")?.as_u64() != Some(1) {
        return None;
    }
    if !object.get("tasks")?.is_array() || !object.get("notes")?.is_array() {
        return None;
    }
    Some(raw.to_owned())
}

#[tauri::command]
fn read_initial_data(app: AppHandle) -> Option<String> {
    let path = old_profile_dir(&app)?.join(EXPORT_FILE);
    let raw = fs::read_to_string(path).ok()?;
    validated_planner_json(&raw)
}

#[derive(Serialize)]
struct RuntimeInfo {
    platform: String,
    version: String,
    engine: String,
}

#[tauri::command]
fn get_runtime_info() -> RuntimeInfo {
    RuntimeInfo {
        platform: env::consts::OS.to_owned(),
        version: env!("CARGO_PKG_VERSION").to_owned(),
        engine: "Rust + WebView2".to_owned(),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_runtime_info, read_initial_data])
        .setup(|app| {
            let init = r#"Object.defineProperty(window, 'coveDesktop', { configurable: false, enumerable: false, writable: false, value: Object.freeze({
                isDesktop: true,
                getRuntimeInfo: () => window.__TAURI__.core.invoke('get_runtime_info'),
                readInitialData: () => window.__TAURI__.core.invoke('read_initial_data')
            }) });"#;
            let mut builder = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Cove")
                .inner_size(1360.0, 900.0)
                .min_inner_size(360.0, 650.0)
                .center()
                .initialization_script(init);
            if cfg!(windows) {
                // Cove's web titlebar replaces the native caption only on Windows.
                builder = builder.decorations(false);
            }
            if let Some(root) = profile_override() {
                builder = builder.data_directory(root.join("webview2"));
            }
            builder.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Unable to start Cove");
}

#[cfg(test)]
mod tests {
    use super::validated_planner_json;
    #[test]
    fn accepts_only_a_bounded_versioned_planner_payload() {
        let raw = r#"{"version":1,"tasks":[],"notes":[]}"#;
        assert_eq!(validated_planner_json(raw), Some(raw.to_owned()));
        for invalid in [
            "not json",
            "null",
            "[]",
            r#"{"version":2,"tasks":[],"notes":[]}"#,
            r#"{"tasks":[],"notes":[]}"#,
            r#"{"version":1,"tasks":{},"notes":[]}"#,
        ] {
            assert_eq!(validated_planner_json(invalid), None);
        }
    }
}
