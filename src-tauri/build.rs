fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&["open_song", "save_export", "open_credit"]),
    ))
    .expect("failed to generate SongScope desktop permissions");
}
