use agy_custom_themes::{App, Result};
use serde::Deserialize;
use serde_json::json;
use std::collections::HashSet;
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::sync::{mpsc, Arc};
use std::time::Duration;
use tungstenite::{connect, Message};

#[derive(Clone, Deserialize)]
struct Page {
    id: String,
    #[serde(rename = "type")]
    kind: String,
    url: String,
    #[serde(rename = "webSocketDebuggerUrl", default)]
    socket: String,
}
fn pages(port: u16) -> Result<Vec<Page>> {
    let address: SocketAddr = ([127, 0, 0, 1], port).into();
    let mut stream = TcpStream::connect_timeout(&address, Duration::from_secs(2))?;
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.write_all(
        format!("GET /json/list HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n")
            .as_bytes(),
    )?;
    read_discovery(stream)
}
fn read_discovery(stream: impl Read) -> Result<Vec<Page>> {
    let mut reader = std::io::BufReader::new(stream);
    let mut bytes = Vec::new();
    while !bytes.ends_with(b"\r\n\r\n") {
        if bytes.len() >= 16384 {
            return Err("CDP headers too large".into());
        }
        let mut byte = [0];
        reader.read_exact(&mut byte)?;
        bytes.push(byte[0]);
    }
    let headers = String::from_utf8_lossy(&bytes);
    if !headers.starts_with("HTTP/1.1 200") && !headers.starts_with("HTTP/1.0 200") {
        return Err("CDP HTTP failure".into());
    }
    // Chromium's discovery endpoint sends Content-Length. Reject other encodings
    // rather than interpreting an untrusted response as instructions or a redirect.
    if headers.to_ascii_lowercase().contains("transfer-encoding:") {
        return Err("Unsupported CDP transfer encoding".into());
    }
    let length: usize = headers
        .lines()
        .filter_map(|line| line.split_once(':'))
        .find(|(name, _)| name.eq_ignore_ascii_case("content-length"))
        .ok_or("CDP Content-Length missing")?
        .1
        .trim()
        .parse()?;
    if length > 2 * 1024 * 1024 {
        return Err("CDP body too large".into());
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body)?;
    Ok(serde_json::from_slice(&body)?)
}
fn renderer(base: &str, selector: &str) -> String {
    format!(
        "{}\nAGYCustomThemes({}, {});",
        include_str!("../web/client.js"),
        serde_json::to_string(base).unwrap(),
        serde_json::to_string(selector).unwrap()
    )
}
fn attach(page: Page, port: u16, source: String) -> Result<()> {
    if !page.socket.starts_with(&format!("ws://127.0.0.1:{port}/"))
        && !page.socket.starts_with(&format!("ws://localhost:{port}/"))
    {
        return Err("Non-local CDP socket rejected".into());
    }
    let (mut ws, _) = connect(page.socket.as_str())?;
    if let tungstenite::stream::MaybeTlsStream::Plain(stream) = ws.get_mut() {
        stream.set_read_timeout(Some(Duration::from_secs(2)))?;
        stream.set_write_timeout(Some(Duration::from_secs(2)))?;
    }
    let mut id = 0u64;
    for (method, params) in [
        ("Page.enable", json!({})),
        (
            "Runtime.evaluate",
            json!({"expression":source,"awaitPromise":false}),
        ),
    ] {
        id += 1;
        ws.send(Message::text(
            json!({"id":id,"method":method,"params":params}).to_string(),
        ))?;
    }
    loop {
        match ws.read() {
            Ok(Message::Close(_)) => return Ok(()),
            Ok(Message::Text(text)) => {
                if serde_json::from_str::<serde_json::Value>(&text)
                    .ok()
                    .is_some_and(|v| v["method"] == "Page.domContentEventFired")
                {
                    id += 1;
                    ws.send(Message::text(
                        json!({"id":id,"method":"Runtime.evaluate","params":{"expression":source}})
                            .to_string(),
                    ))?;
                }
            }
            Ok(_) => {}
            Err(tungstenite::Error::Io(e))
                if matches!(
                    e.kind(),
                    std::io::ErrorKind::TimedOut | std::io::ErrorKind::WouldBlock
                ) => {}
            Err(e) => return Err(e.into()),
        }
    }
}
enum PortSource {
    Fixed(u16),
    ActiveFile(PathBuf),
}
impl PortSource {
    fn current(&self) -> Option<u16> {
        match self {
            Self::Fixed(port) => Some(*port),
            Self::ActiveFile(path) => {
                let mut text = String::new();
                std::fs::File::open(path)
                    .ok()?
                    .take(4096)
                    .read_to_string(&mut text)
                    .ok()?;
                text.lines()
                    .next()?
                    .trim()
                    .parse::<u16>()
                    .ok()
                    .filter(|port| *port > 0)
            }
        }
    }
}
fn watch(source: PortSource, base: String, selector: String) {
    let (done_tx, done_rx) = mpsc::channel();
    let mut active = HashSet::new();
    loop {
        for id in done_rx.try_iter() {
            active.remove(&id);
        }
        let Some(port) = source.current() else {
            std::thread::sleep(Duration::from_secs(3));
            continue;
        };
        if let Ok(pages) = pages(port) {
            for page in pages {
                // The user selected this local AGY endpoint. Never attach to
                // web sites, extensions, devtools, or arbitrary remote targets.
                let local = page.url.starts_with("https://127.0.0.1:")
                    || page.url.starts_with("https://localhost:");
                if page.kind != "page"
                    || !local
                    || active.len() >= 4
                    || !active.insert(page.id.clone())
                {
                    continue;
                }
                let source = renderer(&base, &selector);
                let tx = done_tx.clone();
                let id = page.id.clone();
                std::thread::spawn(move || {
                    if let Err(e) = attach(page, port, source) {
                        eprintln!("Host attachment ended: {e}");
                    }
                    let _ = tx.send(id);
                });
            }
        }
        std::thread::sleep(Duration::from_secs(3));
    }
}
fn run() -> Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() || args[0] == "--help" {
        println!("AGY Custom Themes 0.1.0\n  serve [--data DIRECTORY] [--connect-antigravity | --cdp-port PORT] [--selector CSS]\n\nUse --connect-antigravity to wait for Antigravity and follow its CDP port across restarts. Without connection options, only the independent preview/control panel runs.\nOpen the Open-AGY-Custom-Themes.url file in your data directory. Ctrl+C stops the process.");
        return Ok(());
    }
    if args[0] != "serve" {
        return Err("Unknown command; use --help".into());
    }
    let mut directory = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or(std::env::current_dir()?)
        .join("AGYCustomThemes");
    let mut cdp = None;
    let mut automatic = false;
    let mut selector = "[data-main-content-body=\"true\"]".to_string();
    let mut i = 1;
    while i < args.len() {
        if args[i] == "--connect-antigravity" {
            automatic = true;
            i += 1;
            continue;
        }
        let value = args.get(i + 1).ok_or("Option requires a value")?;
        match args[i].as_str() {
            "--data" => directory = PathBuf::from(value),
            "--cdp-port" => cdp = Some(value.parse::<u16>()?),
            "--selector" => selector = value.clone(),
            _ => return Err("Unknown option".into()),
        }
        i += 2;
    }
    if cdp == Some(0) {
        return Err("CDP port must be nonzero".into());
    }
    if automatic && cdp.is_some() {
        return Err("Use either --connect-antigravity or --cdp-port".into());
    }
    let port_source = if automatic {
        Some(PortSource::ActiveFile(
            PathBuf::from(std::env::var_os("APPDATA").ok_or("APPDATA is unavailable")?)
                .join("Antigravity")
                .join("DevToolsActivePort"),
        ))
    } else {
        cdp.map(PortSource::Fixed)
    };
    let app = Arc::new(App::open(directory)?);
    let server = tiny_http::Server::http("127.0.0.1:0")?;
    let address = server.server_addr().to_ip().ok_or("Expected IP address")?;
    let base = format!("http://127.0.0.1:{}/{}/", address.port(), app.token);
    let session =
        json!({"pid":std::process::id(),"base":base,"cdpPort":cdp,"autoConnect":automatic});
    std::fs::write(
        app.directory.join("session.json"),
        serde_json::to_vec_pretty(&session)?,
    )?;
    std::fs::write(
        app.directory.join("Open-AGY-Custom-Themes.url"),
        format!("[InternetShortcut]\r\nURL={base}\r\n"),
    )?;
    println!(
        "AGY Custom Themes ready on loopback port {}.\nControl panel shortcut: {}",
        address.port(),
        app.directory.join("Open-AGY-Custom-Themes.url").display()
    );
    let workers = agy_custom_themes::serve(server, app);
    if let Some(source) = port_source {
        std::thread::spawn(move || watch(source, base, selector));
    }
    for worker in workers {
        let _ = worker.join();
    }
    Ok(())
}
fn main() {
    if let Err(e) = run() {
        eprintln!("AGY Custom Themes: {e}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod discovery_tests {
    use super::*;
    struct NoEof(std::io::Cursor<Vec<u8>>);
    impl Read for NoEof {
        fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
            assert!(
                self.0.position() < self.0.get_ref().len() as u64,
                "Must not wait for connection EOF"
            );
            self.0.read(buffer)
        }
    }
    #[test]
    fn content_length_finishes_without_waiting_for_keepalive_close() {
        let input = b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n[]".to_vec();
        assert!(read_discovery(NoEof(std::io::Cursor::new(input)))
            .unwrap()
            .is_empty());
    }
    #[test]
    fn rejects_unbounded_and_truncated_discovery() {
        for input in [
            "HTTP/1.1 200 OK\r\nContent-Length: 9999999\r\n\r\n",
            "HTTP/1.1 200 OK\r\nContent-Length: 4\r\n\r\n[]",
            "HTTP/1.1 403 Forbidden\r\nContent-Length: 2\r\n\r\n[]",
        ] {
            assert!(read_discovery(input.as_bytes()).is_err());
        }
    }
}
