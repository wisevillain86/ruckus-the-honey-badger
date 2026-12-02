@echo off
setlocal
cd /d "%~dp0"
set "PORT=8765"
set "URL=http://127.0.0.1:%PORT%"

echo ============================================================
echo   RUCKUS THE HONEY BADGER - Commercial 2D Arcade Edition
echo ============================================================
echo Starting local server on %URL% (CORS-free asset loading)...

where python >nul 2>nul
if %errorlevel%==0 (
  start "" "%URL%"
  echo [Launcher] Using Python HTTP server. Press Ctrl+C to stop.
  python -m http.server %PORT% --bind 127.0.0.1
  goto :eof
)

where node >nul 2>nul
if %errorlevel%==0 (
  start "" "%URL%"
  echo [Launcher] Using Node.js static server. Press Ctrl+C to stop.
  node -e "const http=require('http'),fs=require('fs'),path=require('path');const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4'};http.createServer((req,res)=>{let u=(req.url||'/').split('?')[0];if(u==='/')u='/index.html';const fp=path.join(process.cwd(),decodeURIComponent(u));fs.readFile(fp,(e,d)=>{if(e){res.writeHead(404);res.end('Not Found');return;}res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'application/octet-stream'});res.end(d);});}).listen(%PORT%,'127.0.0.1',()=>console.log('Serving on %URL%'));"
  goto :eof
)

echo [Launcher] Using built-in Windows PowerShell HTTP server. Press Ctrl+C to stop.
start "" "%URL%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$l = New-Object System.Net.HttpListener; $l.Prefixes.Add('http://127.0.0.1:%PORT%/'); $l.Start(); $mime = @{'.html'='text/html';'.js'='application/javascript';'.css'='text/css';'.png'='image/png';'.json'='application/json';'.jpg'='image/jpeg';'.mp3'='audio/mpeg';'.mp4'='video/mp4'}; while ($l.IsListening) { $c = $l.GetContext(); $u = $c.Request.Url.AbsolutePath; if ($u -eq '/') { $u = '/index.html' }; $f = Join-Path (Get-Location) ($u.TrimStart('/').Replace('/','\')); if (Test-Path $f -PathType Leaf) { $ext = [IO.Path]::GetExtension($f).ToLower(); $c.Response.ContentType = if ($mime[$ext]) { $mime[$ext] } else { 'application/octet-stream' }; $b = [IO.File]::ReadAllBytes($f); $c.Response.ContentLength64 = $b.Length; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }; $c.Response.OutputStream.Close() }"
