use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use tiny_http::{Header, Method, Request, Response, Server, StatusCode};

pub type Error = Box<dyn std::error::Error + Send + Sync>;
pub type Result<T> = std::result::Result<T, Error>;
pub const MAX_UPLOAD: u64 = 150 * 1024 * 1024;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default, deny_unknown_fields)]
pub struct Settings {
    pub enabled: bool,
    pub dim: u8,
    pub fit: String,
    pub selected: Option<String>,
    pub gradient: String,
    pub tint_start: String,
    pub tint_end: String,
    pub tint_opacity: u8,
    pub readability: bool,
    pub glass: bool,
    pub chat_surface: String,
    pub chat_follow_wallpaper: bool,
    pub chat_tint_start: String,
    pub chat_tint_end: String,
    pub chat_opacity: u8,
    pub chat_blur: u8,
    pub sidebar_blur: u8,
    pub pixel_pets: bool,
    pub pet_skin: String,
    pub wallpaper_fps: u16,
    pub ui_language: String,
}
impl Default for Settings {
    fn default() -> Self {
        Self {
            enabled: true,
            dim: 55,
            fit: "cover".into(),
            selected: None,
            gradient: "vertical".into(),
            tint_start: "#182031".into(),
            tint_end: "#090c14".into(),
            tint_opacity: 25,
            readability: true,
            glass: true,
            chat_surface: "glass".into(),
            chat_follow_wallpaper: true,
            chat_tint_start: "#182031".into(),
            chat_tint_end: "#090c14".into(),
            chat_opacity: 35,
            chat_blur: 18,
            sidebar_blur: 9,
            pixel_pets: true,
            pet_skin: "natural".into(),
            wallpaper_fps: 60,
            ui_language: "vi".into(),
        }
    }
}
impl Settings {
    pub fn validate(&self) -> Result<()> {
        if self.dim > 90 || !["cover", "contain"].contains(&self.fit.as_str()) {
            return Err("Invalid dim/fit setting".into());
        }
        let valid_color = |s: &str| {
            s.len() == 7
                && s.starts_with('#')
                && s.as_bytes()[1..].iter().all(|b| b.is_ascii_hexdigit())
        };
        if self.tint_opacity > 80
            || !["none", "solid", "vertical", "radial"].contains(&self.gradient.as_str())
            || !valid_color(&self.tint_start)
            || !valid_color(&self.tint_end)
        {
            return Err("Invalid gradient/color setting".into());
        }
        if !["glass", "gradient", "solid"].contains(&self.chat_surface.as_str())
            || self.chat_opacity > 100
            || self.chat_blur > 40
            || self.sidebar_blur > 40
            || !["natural", "jersey", "natural-v1"].contains(&self.pet_skin.as_str())
            || ![0, 30, 60, 120].contains(&self.wallpaper_fps)
            || !["vi", "en", "ja", "ko", "zh"].contains(&self.ui_language.as_str())
            || !valid_color(&self.chat_tint_start)
            || !valid_color(&self.chat_tint_end)
        {
            return Err("Invalid chat surface setting".into());
        }
        if self
            .selected
            .as_deref()
            .is_some_and(|s| !valid_media_name(s))
        {
            return Err("Invalid media selection".into());
        }
        Ok(())
    }
}

pub fn random_id() -> Result<String> {
    let mut bytes = [0_u8; 24];
    getrandom::getrandom(&mut bytes).map_err(|e| e.to_string())?;
    Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
}
pub fn media_type(name: &str) -> Option<&'static str> {
    match name.rsplit('.').next()?.to_ascii_lowercase().as_str() {
        "mp4" => Some("video/mp4"),
        "webm" => Some("video/webm"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "png" => Some("image/png"),
        "webp" => Some("image/webp"),
        "gif" => Some("image/gif"),
        _ => None,
    }
}
pub fn valid_media_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 160
        && !name.starts_with('.')
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))
        && !name.contains("..")
        && media_type(name).is_some()
}
pub fn byte_range(header: Option<&str>, size: u64) -> Result<(u64, u64)> {
    if size == 0 {
        return Err("Empty media".into());
    }
    let Some(value) = header else {
        return Ok((0, size - 1));
    };
    let value = value
        .strip_prefix("bytes=")
        .ok_or("Unsupported range unit")?;
    if value.contains(',') {
        return Err("Multiple ranges not supported".into());
    }
    let (a, b) = value.split_once('-').ok_or("Malformed range")?;
    if a.is_empty() {
        let length: u64 = b.parse()?;
        if length == 0 {
            return Err("Zero suffix range".into());
        }
        return Ok((size.saturating_sub(length), size - 1));
    }
    let start: u64 = a.parse()?;
    let end = if b.is_empty() {
        size - 1
    } else {
        b.parse::<u64>()?.min(size - 1)
    };
    if start >= size || end < start {
        return Err("Range not satisfiable".into());
    }
    Ok((start, end))
}

pub struct App {
    pub directory: PathBuf,
    pub token: String,
    pub settings: Mutex<Settings>,
}
impl App {
    pub fn open(directory: PathBuf) -> Result<Self> {
        fs::create_dir_all(directory.join("media"))?;
        let path = directory.join("settings.json");
        let settings: Settings = if path.exists() {
            let mut value: serde_json::Value = serde_json::from_slice(&fs::read(path)?)?;
            if let Some(object) = value.as_object_mut() {
                object.remove("chat_backdrop");
            }
            serde_json::from_value(value)?
        } else {
            Settings::default()
        };
        settings.validate()?;
        Ok(Self {
            directory,
            token: random_id()?,
            settings: Mutex::new(settings),
        })
    }
    fn save(&self, settings: &Settings) -> Result<()> {
        settings.validate()?;
        if let Some(name) = &settings.selected {
            if !self.directory.join("media").join(name).is_file() {
                return Err("Selected file does not exist".into());
            }
        }
        let temp = self.directory.join("settings.tmp");
        fs::write(&temp, serde_json::to_vec_pretty(settings)?)?;
        fs::rename(temp, self.directory.join("settings.json"))?;
        Ok(())
    }
}
fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name, value).expect("valid header")
}
fn cors(request: &Request) -> Vec<Header> {
    let mut headers = vec![
        header("Cache-Control", "no-store"),
        header("X-Content-Type-Options", "nosniff"),
    ];
    if let Some(origin) = request.headers().iter().find(|h| h.field.equiv("Origin")) {
        let value = origin.value.as_str();
        if loopback_origin(value) {
            headers.push(header("Access-Control-Allow-Origin", value));
            headers.push(header("Vary", "Origin"));
            headers.push(header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"));
            headers.push(header("Access-Control-Allow-Headers", "Content-Type"));
        }
    }
    headers
}
pub fn loopback_origin(value: &str) -> bool {
    let Some(authority) = value
        .strip_prefix("http://")
        .or_else(|| value.strip_prefix("https://"))
    else {
        return false;
    };
    let Some((host, port)) = authority.rsplit_once(':') else {
        return false;
    };
    ["127.0.0.1", "localhost"].contains(&host) && port.parse::<u16>().is_ok_and(|p| p > 0)
}
#[cfg(windows)]
fn host_activity() -> Option<bool> {
    use std::ffi::c_void;
    #[link(name = "user32")]
    unsafe extern "system" {
        fn GetForegroundWindow() -> *mut c_void;
        fn GetWindowThreadProcessId(window: *mut c_void, pid: *mut u32) -> u32;
        fn IsIconic(window: *mut c_void) -> i32;
    }
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn OpenProcess(access: u32, inherit: i32, pid: u32) -> *mut c_void;
        fn QueryFullProcessImageNameW(
            process: *mut c_void,
            flags: u32,
            name: *mut u16,
            length: *mut u32,
        ) -> i32;
        fn CloseHandle(handle: *mut c_void) -> i32;
    }
    // Read only the foreground executable identity; no window titles or input are collected.
    unsafe {
        let window = GetForegroundWindow();
        if window.is_null() {
            return Some(false);
        }
        if IsIconic(window) != 0 {
            return Some(false);
        }
        let mut pid = 0;
        GetWindowThreadProcessId(window, &mut pid);
        let process = OpenProcess(0x1000, 0, pid);
        if process.is_null() {
            return Some(false);
        }
        let mut name = [0u16; 32768];
        let mut length = name.len() as u32;
        let ok = QueryFullProcessImageNameW(process, 0, name.as_mut_ptr(), &mut length);
        CloseHandle(process);
        if ok == 0 {
            return Some(false);
        }
        let executable = String::from_utf16_lossy(&name[..length as usize]);
        Some(
            Path::new(&executable)
                .file_name()
                .is_some_and(|n| n.to_string_lossy().eq_ignore_ascii_case("Antigravity.exe")),
        )
    }
}
#[cfg(not(windows))]
fn host_activity() -> Option<bool> {
    None
}

fn reply(request: Request, status: u16, mime: &str, body: impl Into<Vec<u8>>) {
    let mut response = Response::from_data(body)
        .with_status_code(status)
        .with_header(header("Content-Type", mime));
    for h in cors(&request) {
        response.add_header(h);
    }
    let _ = request.respond(response);
}
fn safe_file(directory: &Path, name: &str) -> Result<fs::File> {
    if !valid_media_name(name) {
        return Err("Invalid filename".into());
    }
    let path = directory.join("media").join(name);
    if fs::symlink_metadata(&path)?.file_type().is_symlink() {
        return Err("Symlinks not allowed".into());
    }
    Ok(fs::File::open(path)?)
}
pub fn handle(mut request: Request, app: &App) {
    let prefix = format!("/{}/", app.token);
    let url = request.url().to_string();
    let Some(route) = url.strip_prefix(&prefix) else {
        reply(request, 404, "text/plain", "Not found");
        return;
    };
    if let Some(origin) = request.headers().iter().find(|h| h.field.equiv("Origin")) {
        if !loopback_origin(origin.value.as_str()) {
            reply(request, 403, "text/plain", "Origin not allowed");
            return;
        }
    }
    if request.method() == &Method::Options {
        reply(request, 204, "text/plain", Vec::new());
        return;
    }
    match (request.method(), route) {
        (&Method::Get, "") => reply(
            request,
            200,
            "text/html; charset=utf-8",
            include_str!("../web/index.html"),
        ),
        (&Method::Get, "client.js") => reply(
            request,
            200,
            "text/javascript; charset=utf-8",
            include_str!("../web/client.js"),
        ),
        (
            &Method::Get,
            route @ ("pets/natural.png" | "pets/jersey.png" | "pets/natural-v1.png"),
        ) => match fs::read(app.directory.join(route)) {
            Ok(bytes) => reply(request, 200, "image/png", bytes),
            Err(_) => reply(request, 404, "text/plain", "Pet sprite not installed"),
        },
        (&Method::Get, "activity") => reply(
            request,
            200,
            "application/json",
            serde_json::json!({"active":host_activity()}).to_string(),
        ),
        (&Method::Get, "state") => {
            let settings = app.settings.lock().unwrap().clone();
            let mut library = Vec::new();
            if let Ok(entries) = fs::read_dir(app.directory.join("media")) {
                for e in entries.flatten() {
                    let name = e.file_name().to_string_lossy().into_owned();
                    if valid_media_name(&name) && e.file_type().is_ok_and(|t| t.is_file()) {
                        library.push(serde_json::json!({"name":name,"bytes":e.metadata().map(|m|m.len()).unwrap_or(0),"kind":media_type(&name).unwrap()}));
                    }
                }
            }
            library.sort_by(|a, b| a["name"].as_str().cmp(&b["name"].as_str()));
            reply(
                request,
                200,
                "application/json",
                serde_json::json!({"settings":settings,"library":library}).to_string(),
            );
        }
        (&Method::Post, "settings") => {
            let mut body = Vec::new();
            let result = request
                .as_reader()
                .take(16385)
                .read_to_end(&mut body)
                .map_err(|e| e.to_string())
                .and_then(|_| {
                    if body.len() > 16384 {
                        Err("Settings too large".into())
                    } else {
                        Ok(())
                    }
                })
                .and_then(|_| serde_json::from_slice::<Settings>(&body).map_err(|e| e.to_string()));
            match result {
                Ok(settings) => {
                    let mut guard = app.settings.lock().unwrap();
                    if app.save(&settings).is_ok() {
                        *guard = settings;
                        reply(request, 200, "application/json", "{\"ok\":true}");
                    } else {
                        reply(request, 400, "text/plain", "Invalid settings");
                    }
                }
                Err(_) => reply(request, 400, "text/plain", "Invalid settings"),
            }
        }
        (&Method::Post, route) if route.starts_with("delete/") => {
            let name = route.trim_start_matches("delete/");
            if safe_file(&app.directory, name).is_err() {
                reply(request, 404, "text/plain", "Media not found");
                return;
            }
            let mut settings = app.settings.lock().unwrap();
            let path = app.directory.join("media").join(name);
            let backup = match random_id() {
                Ok(id) => app.directory.join("media").join(format!("{id}.deleting")),
                Err(_) => {
                    reply(request, 500, "text/plain", "Cannot delete media");
                    return;
                }
            };
            let original = settings.clone();
            let result = (|| -> Result<()> {
                fs::rename(&path, &backup)?;
                if settings.selected.as_deref() == Some(name) {
                    settings.selected = None;
                    if let Err(error) = app.save(&settings) {
                        *settings = original.clone();
                        let _ = fs::rename(&backup, &path);
                        return Err(error);
                    }
                }
                if let Err(error) = fs::remove_file(&backup) {
                    let _ = fs::rename(&backup, &path);
                    *settings = original.clone();
                    let _ = app.save(&settings);
                    return Err(error.into());
                }
                Ok(())
            })();
            if result.is_ok() {
                reply(request, 200, "application/json", "{\"ok\":true}");
            } else {
                reply(request, 409, "text/plain", "Media is busy; try again");
            }
        }
        (&Method::Post, route) if route.starts_with("upload/") => {
            let name = route.trim_start_matches("upload/");
            if !valid_media_name(name) {
                reply(request, 400, "text/plain", "Unsupported filename");
                return;
            }
            if request.body_length().is_none_or(|n| n as u64 > MAX_UPLOAD) {
                reply(
                    request,
                    413,
                    "text/plain",
                    "File too large or missing length",
                );
                return;
            }
            let id = match random_id() {
                Ok(v) => v,
                Err(_) => {
                    reply(request, 500, "text/plain", "Random source unavailable");
                    return;
                }
            };
            let stored = format!("{}_{}", &id[..16], name);
            if !valid_media_name(&stored) {
                reply(request, 400, "text/plain", "Filename too long");
                return;
            }
            let temp = app.directory.join("media").join(format!("{id}.part"));
            let result = (|| -> Result<()> {
                let mut out = fs::OpenOptions::new()
                    .write(true)
                    .create_new(true)
                    .open(&temp)?;
                let size = std::io::copy(&mut request.as_reader().take(MAX_UPLOAD + 1), &mut out)?;
                if size == 0 || size > MAX_UPLOAD {
                    return Err("Invalid upload size".into());
                }
                out.sync_all()?;
                drop(out);
                fs::rename(&temp, app.directory.join("media").join(&stored))?;
                Ok(())
            })();
            if result.is_ok() {
                reply(
                    request,
                    200,
                    "application/json",
                    serde_json::json!({"name":stored}).to_string(),
                );
            } else {
                let _ = fs::remove_file(temp);
                reply(request, 400, "text/plain", "Upload failed");
            }
        }
        (&Method::Get, route) if route.starts_with("media/") => {
            let name = route.trim_start_matches("media/");
            let Ok(mut file) = safe_file(&app.directory, name) else {
                reply(request, 404, "text/plain", "Media not found");
                return;
            };
            let Ok(meta) = file.metadata() else {
                reply(request, 500, "text/plain", "Media unavailable");
                return;
            };
            let size = meta.len();
            let range = request
                .headers()
                .iter()
                .find(|h| h.field.equiv("Range"))
                .map(|h| h.value.as_str());
            let Ok((start, end)) = byte_range(range, size) else {
                let response = Response::empty(416)
                    .with_header(header("Content-Range", &format!("bytes */{size}")));
                let _ = request.respond(response);
                return;
            };
            let status = if range.is_some() { 206 } else { 200 };
            if file.seek(SeekFrom::Start(start)).is_err() {
                reply(request, 500, "text/plain", "Read failed");
                return;
            }
            let length = end - start + 1;
            let mut headers = cors(&request);
            headers.push(header("Content-Type", media_type(name).unwrap()));
            headers.push(header("Accept-Ranges", "bytes"));
            if status == 206 {
                headers.push(header(
                    "Content-Range",
                    &format!("bytes {start}-{end}/{size}"),
                ));
            }
            let response = Response::new(
                StatusCode(status),
                headers,
                file.take(length),
                Some(length as usize),
                None,
            );
            let _ = request.respond(response);
        }
        _ => reply(request, 404, "text/plain", "Not found"),
    }
}
pub fn serve(server: Server, app: Arc<App>) -> Vec<std::thread::JoinHandle<()>> {
    let server = Arc::new(server);
    (0..4)
        .map(|_| {
            let server = server.clone();
            let app = app.clone();
            std::thread::spawn(move || {
                while let Ok(request) = server.recv() {
                    handle(request, &app);
                }
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ranges() {
        assert_eq!(byte_range(Some("bytes=4-8"), 10).unwrap(), (4, 8));
        assert_eq!(byte_range(Some("bytes=-3"), 10).unwrap(), (7, 9));
        assert_eq!(byte_range(Some("bytes=8-"), 10).unwrap(), (8, 9));
        assert_eq!(byte_range(Some("bytes=0-99"), 10).unwrap(), (0, 9));
        for s in [
            "bytes=10-",
            "bytes=-0",
            "bytes=9-1",
            "bytes=0-1,3-4",
            "foo=0-1",
        ] {
            assert!(byte_range(Some(s), 10).is_err());
        }
        assert!(byte_range(None, 0).is_err());
    }
    #[test]
    fn paths_and_origins() {
        for s in [
            "../x.mp4",
            "a/one.mp4",
            "a\\x.mp4",
            ".x.mp4",
            "x.svg",
            "x..mp4",
        ] {
            assert!(!valid_media_name(s));
        }
        assert!(valid_media_name("abc_video.mp4"));
        for o in [
            "https://evil.test:123",
            "http://127.0.0.1.evil:12",
            "null",
            "http://localhost:0",
            "http://localhost:4/path",
        ] {
            assert!(!loopback_origin(o));
        }
        assert!(loopback_origin("https://127.0.0.1:1234"));
    }
    #[test]
    fn settings_and_entropy() {
        assert!(Settings::default().validate().is_ok());
        assert!(Settings {
            dim: 100,
            ..Settings::default()
        }
        .validate()
        .is_err());
        let a = random_id().unwrap();
        assert_eq!(a.len(), 48);
        assert_ne!(a, random_id().unwrap());
    }
    #[test]
    fn legacy_settings_gain_safe_gradient_defaults_and_reject_css_payloads() {
        let settings: Settings =
            serde_json::from_str(r#"{"enabled":true,"dim":45,"fit":"cover","selected":null}"#)
                .unwrap();
        assert_eq!(settings.gradient, "vertical");
        assert_eq!(settings.chat_surface, "glass");
        assert_eq!(settings.wallpaper_fps, 60);
        assert_eq!(settings.ui_language, "vi");
        assert!(settings.pixel_pets);
        assert!(settings.chat_follow_wallpaper);
        assert!(settings.readability);
        assert!(settings.validate().is_ok());
        for color in ["url(x)", "#12345g", "#fff", "red;display:none"] {
            assert!(Settings {
                tint_start: color.into(),
                ..Settings::default()
            }
            .validate()
            .is_err());
        }
        assert!(Settings {
            gradient: "url(x)".into(),
            ..Settings::default()
        }
        .validate()
        .is_err());
    }
}
