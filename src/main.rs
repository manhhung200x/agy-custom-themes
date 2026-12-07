use hung_wallpaper::{App, Result};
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
    let mut bytes = Vec::new();
    stream.take(2 * 1024 * 1024).read_to_end(&mut bytes)?;
    let split = bytes
        .windows(4)
        .position(|w| w == b"\r\n\r\n")
        .ok_or("Invalid CDP response")?;
    let headers = String::from_utf8_lossy(&bytes[..split]);
    if !headers.starts_with("HTTP/1.1 200") && !headers.starts_with("HTTP/1.0 200") {
        return Err("CDP HTTP failure".into());
    }
    let body = &bytes[split + 4..];
    // Chromium's discovery endpoint sends Content-Length. Reject other encodings
    // rather than interpreting an untrusted response as instructions or a redirect.
    if headers.to_ascii_lowercase().contains("transfer-encoding:") {
        return Err("Unsupported CDP transfer encoding".into());
    }
    Ok(serde_json::from_slice(body)?)
}
fn renderer(base: &str, selector: &str) -> String {
    format!(
        "{}\nHungWallpaper({}, {});",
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
fn watch(port: u16, base: String, selector: String) {
    let (done_tx, done_rx) = mpsc::channel();
    let mut active = HashSet::new();
    loop {
        for id in done_rx.try_iter() {
            active.remove(&id);
        }
        if let Ok(pages) = pages(port) {
            for page in pages {
                // This port is explicitly supplied by the user. Never attach to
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
        println!("redRum-wallpaper 0.1.0\n  serve [--data DIRECTORY] [--cdp-port PORT] [--selector CSS]\n\nWithout --cdp-port, only the independent preview/control panel runs.\nOpen the Open-Hung-Wallpaper.url file in your data directory. Ctrl+C stops the process.");
        return Ok(());
    }
    if args[0] != "serve" {
        return Err("Unknown command; use --help".into());
    }
    let mut directory = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or(std::env::current_dir()?)
        .join("HungWallpaper");
    let mut cdp = None;
    let mut selector = "[data-main-content-body=\"true\"]".to_string();
    let mut i = 1;
    while i < args.len() {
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
    let app = Arc::new(App::open(directory)?);
    let server = tiny_http::Server::http("127.0.0.1:0")?;
    let address = server.server_addr().to_ip().ok_or("Expected IP address")?;
    let base = format!("http://127.0.0.1:{}/{}/", address.port(), app.token);
    let session = json!({"pid":std::process::id(),"base":base,"cdpPort":cdp});
    std::fs::write(
        app.directory.join("session.json"),
        serde_json::to_vec_pretty(&session)?,
    )?;
    std::fs::write(
        app.directory.join("Open-Hung-Wallpaper.url"),
        format!("[InternetShortcut]\r\nURL={base}\r\n"),
    )?;
    println!(
        "redRum-wallpaper ready on loopback port {}.\nControl panel shortcut: {}",
        address.port(),
        app.directory.join("Open-Hung-Wallpaper.url").display()
    );
    let workers = hung_wallpaper::serve(server, app);
    if let Some(port) = cdp {
        std::thread::spawn(move || watch(port, base, selector));
    }
    for worker in workers {
        let _ = worker.join();
    }
    Ok(())
}
fn main() {
    if let Err(e) = run() {
        eprintln!("redRum-wallpaper: {e}");
        std::process::exit(1);
    }
}
