param(
  [int]$Port = 8080,
  [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$MimeTypes = @{
  ".html"        = "text/html; charset=utf-8"
  ".css"         = "text/css; charset=utf-8"
  ".js"          = "application/javascript; charset=utf-8"
  ".json"        = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg"         = "image/svg+xml"
  ".png"         = "image/png"
  ".jpg"         = "image/jpeg"
  ".jpeg"        = "image/jpeg"
  ".webp"        = "image/webp"
  ".pdf"         = "application/pdf"
  ".ico"         = "image/x-icon"
}

$Listener = $null
$SelectedPort = $Port
for ($tryPort = $Port; $tryPort -lt ($Port + 20); $tryPort++) {
  try {
    $Endpoint = New-Object System.Net.IPEndPoint([System.Net.IPAddress]::Loopback, $tryPort)
    $Candidate = New-Object System.Net.Sockets.TcpListener($Endpoint)
    $Candidate.Start()
    $Listener = $Candidate
    $SelectedPort = $tryPort
    break
  } catch {
    # Port already in use; try next one
  }
}

if (-not $Listener) {
  Write-Host "Could not find an open local port between $Port and $($Port + 19)." -ForegroundColor Red
  exit 1
}

$Url = "http://127.0.0.1:$SelectedPort/"
Write-Host ""
Write-Host "  WagnerWay Seasonal Planner is running at $Url" -ForegroundColor Green
Write-Host "  Keep this window open while using the app. Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host ""

if (-not $NoOpen) {
  try {
    Start-Process $Url
  } catch {
    # Ignore if browser auto-launch is unavailable
  }
}

try {
  while ($true) {
    if (-not $Listener.Pending()) {
      Start-Sleep -Milliseconds 25
      continue
    }

    $Client = $Listener.AcceptTcpClient()
    try {
      $Stream = $Client.GetStream()
      $Stream.ReadTimeout = 3000
      $Reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $RequestLine = $Reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($RequestLine)) { continue }

      while ($true) {
        $HeaderLine = $Reader.ReadLine()
        if ([string]::IsNullOrEmpty($HeaderLine)) { break }
      }

      $Parts = $RequestLine.Split(' ')
      $RawPath = if ($Parts.Length -ge 2) { $Parts[1] } else { "/" }
      $PathOnly = ($RawPath -split '\?')[0]
      $DecodedPath = [System.Uri]::UnescapeDataString($PathOnly)
      if ($DecodedPath -eq "/" -or [string]::IsNullOrWhiteSpace($DecodedPath)) {
        $DecodedPath = "/index.html"
      }

      $Relative = $DecodedPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $FullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $Relative))

      if (-not $FullPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $FullPath -PathType Leaf)) {
        $Body = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        $Head = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($Body.Length)`r`nConnection: close`r`n`r`n"
        $HeadBytes = [System.Text.Encoding]::ASCII.GetBytes($Head)
        $Stream.Write($HeadBytes, 0, $HeadBytes.Length)
        $Stream.Write($Body, 0, $Body.Length)
      } else {
        $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
        $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
        $Body = [System.IO.File]::ReadAllBytes($FullPath)
        $Head = "HTTP/1.1 200 OK`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
        $HeadBytes = [System.Text.Encoding]::ASCII.GetBytes($Head)
        $Stream.Write($HeadBytes, 0, $HeadBytes.Length)
        $Stream.Write($Body, 0, $Body.Length)
      }
      $Stream.Flush()
    } catch {
      # Ignore aborted client connections
    } finally {
      $Client.Close()
    }
  }
} finally {
  $Listener.Stop()
}
