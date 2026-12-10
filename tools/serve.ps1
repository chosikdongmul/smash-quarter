# Smash Quarter 로컬 서버 (설치 필요 없음: Windows 기본 PowerShell만 씀)
# 게임 폴더를 http://localhost:포트/ 로 띄우고 브라우저를 연다. 창을 닫으면 서버가 꺼진다.
# 사용: powershell -ExecutionPolicy Bypass -File tools\serve.ps1 [-Port 8080] [-NoBrowser]
param([int]$Port = 8080, [switch]$NoBrowser)

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'
  '.ico' = 'image/x-icon'; '.wav' = 'audio/wav'; '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.md' = 'text/plain; charset=utf-8'
}

# 비어 있는 포트를 찾을 때까지 하나씩 올려 본다
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add("http://localhost:$p/")
  try { $l.Start(); $listener = $l; $Port = $p; break } catch { $l.Close() }
}
if (-not $listener) { Write-Host "포트 $Port~$($Port + 19)를 모두 쓰고 있어서 서버를 못 띄웠어요."; exit 1 }

$url = "http://localhost:$Port/"
Write-Host ""
Write-Host "  Smash Quarter 서버 실행 중: $url"
Write-Host "  이 창을 닫으면 서버가 꺼집니다."
Write-Host ""
if (-not $NoBrowser) { Start-Process $url }

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
      if ($rel.EndsWith('/')) { $rel += 'index.html' }
      $file = [System.IO.Path]::GetFullPath((Join-Path $root $rel.TrimStart('/')))
      if (-not $file.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $res.StatusCode = 403
      } elseif (Test-Path -LiteralPath $file -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($file)
        $ext = [System.IO.Path]::GetExtension($file).ToLower()
        $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
        $res.Headers.Add('Cache-Control', 'no-store')
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
      }
    } catch {
      $res.StatusCode = 500
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Close()
}
