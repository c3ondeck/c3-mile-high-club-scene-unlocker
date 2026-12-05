param([string]$Mode = "install")
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
function Pause-Exit($code) { Write-Host ""; Read-Host "Press Enter to close"; exit $code }
function Fail($msg) { Write-Host ""; Write-Host "ERROR: $msg" -ForegroundColor Red; Pause-Exit 1 }

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Write-Host "Asking for administrator permission..."
  Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$($MyInvocation.MyCommand.Path)`" $Mode"
  exit
}

try {
  Write-Host "=== C3 Mile High Club: $Mode ===" -ForegroundColor Red
  if (Get-Process | Where-Object { $_.ProcessName -like "*Mile High*" }) { Fail "Mile High Club is running. Close it and run this again." }

  function Find-Game {
    $libs = @()
    foreach ($k in @("HKCU:\Software\Valve\Steam", "HKLM:\SOFTWARE\WOW6432Node\Valve\Steam", "HKLM:\SOFTWARE\Valve\Steam")) {
      try { $p = Get-ItemProperty $k -ErrorAction Stop; foreach ($n in @("SteamPath","InstallPath")) { if ($p.$n) { $libs += ($p.$n -replace "/", "\") } } } catch {}
    }
    $libs = $libs | Select-Object -Unique
    foreach ($l in @($libs)) {
      $vdf = Join-Path $l "steamapps\libraryfolders.vdf"
      if (Test-Path $vdf) { foreach ($line in Get-Content $vdf) { if ($line -match '"path"\s+"(.+)"') { $libs += ($Matches[1] -replace "\\\\", "\") } } }
    }
    foreach ($l in ($libs | Select-Object -Unique)) {
      $common = Join-Path $l "steamapps\common"
      if (-not (Test-Path $common)) { continue }
      foreach ($d in Get-ChildItem $common -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -like "*Mile*High*Club*" }) {
        $hit = Get-ChildItem $d.FullName -Recurse -Filter "game.js" -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch "node_modules" } | Select-Object -First 1
        if ($hit) { return $hit.FullName }
        $asar = Get-ChildItem $d.FullName -Recurse -Filter "app.asar" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($asar) { return $asar.FullName }
      }
    }
    return $null
  }

  $found = Find-Game
  if (-not $found) {
    Write-Host "Could not find the game automatically." -ForegroundColor Yellow
    $p = (Read-Host "Paste the full path of the folder that contains game.js").Trim('"')
    $found = Join-Path $p "game.js"
    if (-not (Test-Path $found)) { Fail "game.js not found there." }
  }
  if ($found -like "*.asar") { Fail "This copy of the game keeps its code inside app.asar, which this installer does not handle. Tell the person who gave you this." }

  $game = $found
  Write-Host "Found: $game"
  $resDir = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $game))
  if (Test-Path (Join-Path $resDir "app.asar")) { Write-Host "WARNING: app.asar exists next to the app folder; the game may load that instead and ignore this change." -ForegroundColor Yellow }

  $enc = New-Object System.Text.UTF8Encoding($false)
  $text = [IO.File]::ReadAllText($game, $enc)
  $strip = '(?s)\r?\n?/\*C3-MHC-BEGIN\*/.*?/\*C3-MHC-END\*/\r?\n?'
  $hasMod = $text -match '/\*C3-MHC-BEGIN\*/'
  $clean = [regex]::Replace($text, $strip, "`n")
  $orig = "$game.orig"

  if ($Mode -eq "uninstall") {
    if (-not $hasMod) { Write-Host "The mod is not installed." -ForegroundColor Yellow; Pause-Exit 0 }
    [IO.File]::WriteAllText($game, $clean, $enc)
    Write-Host "Mod removed." -ForegroundColor Green
    Pause-Exit 0
  }

  $modSrc = Join-Path $here "mhc-mod.js"
  if (-not (Test-Path $modSrc)) { Fail "mhc-mod.js is missing next to the installer." }
  $mod = [IO.File]::ReadAllText($modSrc, $enc)

  if (-not $hasMod) { Copy-Item $game $orig -Force; Write-Host "Backup saved: game.js.orig" }
  [IO.File]::WriteAllText($game, ($clean.TrimEnd() + "`n" + $mod + "`n"), $enc)

  if (-not ([IO.File]::ReadAllText($game, $enc) -match '/\*C3-MHC-END\*/')) { Fail "Write check failed." }
  Write-Host ""
  Write-Host "DONE. Start Mile High Club from Steam, then press F2 / Insert or click the C3 tab (bottom-left)." -ForegroundColor Green
  Write-Host "If Steam updates the game, run this installer again."
  Pause-Exit 0
} catch { Fail $_.Exception.Message }
