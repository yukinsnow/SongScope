#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use percent_encoding::percent_decode_str;
use std::{
    io::{Read, Write},
    path::Path,
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    webview::NewWindowResponse,
    WebviewWindow, WebviewWindowBuilder,
};
use tauri_plugin_dialog::DialogExt;

// File paths are never supplied by JavaScript. Only native pickers select paths.
fn extension_is(path: &Path, ext: &str) -> bool {
    path.extension()
        .is_some_and(|s| s.eq_ignore_ascii_case(ext))
}

// A raw IPC reply avoids expanding a potentially large project into JSON numbers.
// Empty reply = cancel. Otherwise: u32 LE name length, UTF-8 basename, project bytes.
fn song_packet(path: &Path) -> Result<Vec<u8>, &'static str> {
    if !extension_is(path, "song") || !path.is_file() {
        return Err("invalid-song");
    }
    let name = path.file_name().ok_or("invalid-song")?.to_string_lossy();
    let mut file = std::fs::File::open(path).map_err(|_| "read-failed")?;
    let mut data = Vec::new();
    data.extend_from_slice(&(name.len() as u32).to_le_bytes());
    data.extend_from_slice(name.as_bytes());
    file.read_to_end(&mut data).map_err(|_| "read-failed")?;
    Ok(data)
}

#[tauri::command]
async fn open_song(window: WebviewWindow) -> Result<Response, &'static str> {
    let path = window
        .dialog()
        .file()
        .set_parent(&window)
        .add_filter("Studio One / Fender Studio Pro", &["song", "SONG"])
        .blocking_pick_file();
    let Some(selected) = path else {
        return Ok(Response::new(Vec::<u8>::new()));
    };
    let path = selected.into_path().map_err(|_| "invalid-song")?;
    song_packet(&path).map(Response::new)
}

fn export_kind(name: &str, bytes: &[u8]) -> Result<&'static str, &'static str> {
    if name.trim().is_empty()
        || name
            .chars()
            .any(|c| c.is_control() || "/\\:*?\"<>|".contains(c))
    {
        return Err("invalid-export");
    }
    let path = Path::new(name);
    if extension_is(path, "mid") && bytes.starts_with(b"MThd") {
        Ok("mid")
    } else if extension_is(path, "song") && bytes.starts_with(b"PK\x03\x04") {
        Ok("song")
    } else {
        Err("invalid-export")
    }
}

fn save_copy(path: &Path, ext: &str, data: &[u8]) -> Result<(), &'static str> {
    if !extension_is(path, ext) {
        return Err("wrong-extension");
    }
    let parent = path.parent().ok_or("write-failed")?;
    let mut temp = tempfile::NamedTempFile::new_in(parent).map_err(|_| "write-failed")?;
    temp.write_all(data).map_err(|_| "write-failed")?;
    temp.as_file().sync_all().map_err(|_| "write-failed")?;
    // Also protects originals opened by HTML drag-and-drop (no source path in JS).
    temp.persist_noclobber(path)
        .map_err(|e| match e.error.kind() {
            std::io::ErrorKind::AlreadyExists => "already-exists",
            _ => "write-failed",
        })?;
    Ok(())
}

#[tauri::command]
async fn save_export(window: WebviewWindow, request: Request<'_>) -> Result<bool, &'static str> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("invalid-export");
    };
    let header = request
        .headers()
        .get("x-songscope-name")
        .and_then(|s| s.to_str().ok())
        .ok_or("invalid-export")?;
    let name = percent_decode_str(header)
        .decode_utf8()
        .map_err(|_| "invalid-export")?;
    let ext = export_kind(&name, bytes)?;
    let selected = window
        .dialog()
        .file()
        .set_parent(&window)
        .add_filter(
            if ext == "mid" {
                "MIDI"
            } else {
                "Studio One / Fender Studio Pro"
            },
            &[ext],
        )
        .set_file_name(name.into_owned())
        .blocking_save_file();
    let Some(selected) = selected else {
        return Ok(false);
    };
    let mut path = selected.into_path().map_err(|_| "write-failed")?;
    if path.extension().is_none() {
        path.set_extension(ext);
    }
    save_copy(&path, ext, bytes)?;
    Ok(true)
}

#[tauri::command]
fn open_credit(url: String) -> Result<(), &'static str> {
    match url.as_str() {
        "https://github.com/yukinsnow" | "https://space.bilibili.com/123372" => {
            open::that_detached(url).map_err(|_| "open-failed")
        }
        _ => Err("unknown-link"),
    }
}

fn local_page(url: &tauri::Url) -> bool {
    let local = matches!(
        (url.scheme(), url.host_str()),
        ("tauri", Some("localhost")) | ("http" | "https", Some("tauri.localhost"))
    );
    local
        || (cfg!(debug_assertions) && url.origin().ascii_serialization() == "http://127.0.0.1:5199")
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            open_song,
            save_export,
            open_credit
        ])
        .setup(|app| {
            let config = &app.config().app.windows[0];
            WebviewWindowBuilder::from_config(app, config)?
                .on_navigation(local_page)
                .on_document_title_changed(|window, title| {
                    let _ = window.set_title(&title);
                })
                .on_new_window(|_, _| NewWindowResponse::Deny)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("could not start SongScope");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn open_only_songs_and_send_basename_not_path() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("测试.SONG");
        std::fs::write(&file, [0, 255, 42]).unwrap();
        let packet = song_packet(&file).unwrap();
        let len = u32::from_le_bytes(packet[..4].try_into().unwrap()) as usize;
        assert_eq!(&packet[4..4 + len], "测试.SONG".as_bytes());
        assert_eq!(&packet[4 + len..], &[0, 255, 42]);
        assert_eq!(
            song_packet(&file.with_extension("txt")),
            Err("invalid-song")
        );
    }
    #[test]
    fn export_must_have_a_safe_basename_and_matching_format() {
        for invalid in [
            "../a.mid",
            "X:\\a.mid",
            "a.txt",
            "a.song",
            "b\0.mid",
            "a.mid:alt.mid",
        ] {
            assert!(export_kind(invalid, b"MThd").is_err());
        }
        assert_eq!(export_kind("钢琴.mid", b"MThd"), Ok("mid"));
        assert_eq!(export_kind("测试.song", b"PK\x03\x04"), Ok("song"));
    }
    #[test]
    fn never_overwrite_existing_files_or_change_extension() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("example.song");
        assert_eq!(save_copy(&path, "mid", b"midi"), Err("wrong-extension"));
        assert_eq!(save_copy(&path, "song", b"original"), Ok(()));
        assert_eq!(
            save_copy(&path, "song", b"replacement"),
            Err("already-exists")
        );
        assert_eq!(std::fs::read(&path).unwrap(), b"original");
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 1);
    }
    #[test]
    fn restrict_external_links_and_main_window_navigation() {
        assert!(open_credit("https://github.com/other".into()).is_err());
        for url in [
            "https://github.com/",
            "file:///tmp/a",
            "https://tauri.localhost.invalid/",
        ] {
            assert!(!local_page(&url.parse().unwrap()));
        }
        for url in ["tauri://localhost/", "http://tauri.localhost/"] {
            assert!(local_page(&url.parse().unwrap()));
        }
    }
}
