// levelc — MELTDOWN level compiler + static server
//
// Usage:
//   levelc build          compile levels/src/*.json -> levels/special.json
//   levelc serve [port]   serve the workspace root (default 5173, no-cache)

use serde_json::{json, Value};
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::thread;

const FIRST_SPECIAL_ID: i64 = 101;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let cmd = args.get(1).map(|s| s.as_str()).unwrap_or("help");

    let result = match cmd {
        "build" => cmd_build(),
        "serve" => {
            let port: u16 = args
                .get(2)
                .and_then(|p| p.parse().ok())
                .unwrap_or(5173);
            cmd_serve(port)
        }
        _ => {
            println!("levelc — MELTDOWN level pipeline");
            println!("  levelc build          compile levels/src/*.json -> levels/special.json");
            println!("  levelc serve [port]   static server for this folder (default 5173)");
            Ok(())
        }
    };

    if let Err(e) = result {
        eprintln!("error: {e}");
        std::process::exit(1);
    }
}

// ────────────────────────────────────────────────────────────
// build
// ────────────────────────────────────────────────────────────
fn cmd_build() -> Result<(), String> {
    let src = Path::new("levels/src");
    let out = Path::new("levels/special.json");

    let mut files: Vec<PathBuf> = fs::read_dir(src)
        .map_err(|e| format!("cannot read {}: {e}", src.display()))?
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.extension().map(|x| x == "json").unwrap_or(false))
        .collect();
    files.sort();

    if files.is_empty() {
        return Err(format!("no .json levels found in {}", src.display()));
    }

    let mut levels: Vec<Value> = Vec::new();

    for (i, path) in files.iter().enumerate() {
        let text = fs::read_to_string(path)
            .map_err(|e| format!("{}: {e}", path.display()))?;
        let mut v: Value = serde_json::from_str(&text)
            .map_err(|e| format!("{}: invalid json: {e}", path.display()))?;

        // ── validation ──
        let plat_count = v
            .get("platforms")
            .and_then(|x| x.as_array())
            .ok_or_else(|| format!("{}: missing 'platforms' array", path.display()))?
            .len();
        if plat_count == 0 {
            return Err(format!("{}: level has no platforms", path.display()));
        }

        let len = v
            .get("len")
            .and_then(|x| x.as_f64())
            .ok_or_else(|| format!("{}: missing numeric 'len'", path.display()))?;
        if len < 1000.0 {
            return Err(format!("{}: 'len' too short ({len})", path.display()));
        }

        if v.get("theme").and_then(|t| t.as_object()).is_none() {
            return Err(format!("{}: missing 'theme' object", path.display()));
        }

        for key in ["traps", "gems", "checkpoints", "zones", "projectiles"] {
            if v.get(key).is_none() {
                v[key] = json!([]);
            }
        }

        // platform sanity: x/y/w/h numeric, y within screen band
        for (pi, p) in v["platforms"].as_array().unwrap().iter().enumerate() {
            let ok = p.get("x").and_then(|n| n.as_f64()).is_some()
                && p.get("y").and_then(|n| n.as_f64()).is_some()
                && p.get("w").and_then(|n| n.as_f64()).is_some()
                && p.get("h").and_then(|n| n.as_f64()).is_some();
            if !ok {
                return Err(format!("{}: platform #{pi} missing x/y/w/h", path.display()));
            }
            let y = p["y"].as_f64().unwrap();
            if !(100.0..=560.0).contains(&y) {
                return Err(format!(
                    "{}: platform #{pi} y={y} outside playable band 100..560",
                    path.display()
                ));
            }
        }

        let slug = path
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| format!("level_{i}"));
        let name = v
            .get("name")
            .and_then(|n| n.as_str())
            .unwrap_or(&slug)
            .to_string();

        let id = FIRST_SPECIAL_ID + i as i64;
        println!(
            "  + #{id} {name:<16} {len:>5.0}u  {plat_count:>2} platforms  {:>2} traps  {:>3} gems",
            v["traps"].as_array().map(|a| a.len()).unwrap_or(0),
            v["gems"].as_array().map(|a| a.len()).unwrap_or(0),
        );

        levels.push(json!({
            "id": id,
            "slug": slug,
            "name": name,
            "level": v,
        }));
    }

    let doc = json!({ "generated_by": "levelc", "levels": levels });
    let pretty = serde_json::to_string_pretty(&doc).map_err(|e| e.to_string())?;
    fs::write(out, pretty).map_err(|e| format!("cannot write {}: {e}", out.display()))?;

    println!("built {} ({} special levels)", out.display(), levels.len());
    Ok(())
}

// ────────────────────────────────────────────────────────────
// serve
// ────────────────────────────────────────────────────────────
fn cmd_serve(port: u16) -> Result<(), String> {
    let addr = format!("127.0.0.1:{port}");
    let listener = TcpListener::bind(&addr).map_err(|e| format!("bind {addr}: {e}"))?;
    let root = std::env::current_dir().map_err(|e| e.to_string())?;

    println!("levelc serving {} at http://{addr}/", root.display());
    println!("  (no-cache headers enabled — hard refresh not required)");

    for stream in listener.incoming() {
        match stream {
            Ok(s) => {
                let root = root.clone();
                thread::spawn(move || {
                    let _ = handle_client(s, &root);
                });
            }
            Err(_) => continue,
        }
    }
    Ok(())
}

fn handle_client(mut stream: TcpStream, root: &Path) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut request_line = String::new();
    if reader.read_line(&mut request_line)? == 0 {
        return Ok(());
    }

    // drain headers
    let mut header = String::new();
    loop {
        header.clear();
        if reader.read_line(&mut header)? == 0 || header == "\r\n" || header == "\n" {
            break;
        }
    }

    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let raw_path = parts.next().unwrap_or("/");

    if method != "GET" && method != "HEAD" {
        return respond(&mut stream, 405, "text/plain", b"method not allowed");
    }

    // strip query string
    let path = raw_path.split('?').next().unwrap_or("/");
    let rel = if path == "/" { "index.html" } else { &path[1..] };

    // block traversal
    if rel.contains("..") {
        return respond(&mut stream, 403, "text/plain", b"forbidden");
    }

    let full = root.join(rel);
    if !full.starts_with(root) || !full.is_file() {
        return respond(&mut stream, 404, "text/plain", b"not found");
    }

    let body = fs::read(&full)?;
    let mime = mime_for(&full);
    respond(&mut stream, 200, mime, &body)
}

fn respond(
    stream: &mut TcpStream,
    status: u16,
    mime: &str,
    body: &[u8],
) -> std::io::Result<()> {
    let reason = match status {
        200 => "OK",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        _ => "Error",
    };
    let head = format!(
        "HTTP/1.1 {status} {reason}\r\n\
         Content-Type: {mime}\r\n\
         Content-Length: {}\r\n\
         Cache-Control: no-store\r\n\
         Connection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(head.as_bytes())?;
    stream.write_all(body)?;
    stream.flush()
}

fn mime_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "wasm" => "application/wasm",
        "woff2" => "font/woff2",
        "txt" | "md" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}
