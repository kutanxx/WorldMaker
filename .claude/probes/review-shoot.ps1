# Design review shots (2026-10-15). Usage: powershell -File .claude/probes/review-shoot.ps1 <list.txt>
# Each line of the list: name|w|h|dpr|mobile(0/1)|budget_ms|url   (# comments and blank lines skipped)
# Writes .claude/probes/out/review/<name>.png with headless Edge; the dev server must be up on :5173.
param([string]$list, [switch]$dump)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$outDir = "C:\projects\WorldMaker\.claude\probes\out\review"
New-Item -ItemType Directory -Force $outDir | Out-Null
$t0 = Get-Date
foreach ($line in Get-Content $list) {
  if ($line -match '^\s*(#|$)') { continue }
  $p = $line.Split('|')
  $name = $p[0]; $w = [int]$p[1]; $h = [int]$p[2]; $dpr = $p[3]; $mobile = $p[4]; $budget = $p[5]; $url = $p[6]
  $prof = Join-Path $env:TEMP "wm-review-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  $lang = "ko"; if ($url -match 'lang=en') { $lang = "en" }
  $a = @("--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=$dpr","--lang=$lang",
         "--virtual-time-budget=$budget","--user-data-dir=$prof","--no-first-run","--disable-extensions")
  if ($mobile -eq "1") { $a += @("--touch-events=enabled","--use-mobile-user-agent") }
  if ($dump) {
    $a += @("--window-size=$($w+24),$($h+92)","--dump-dom",$url)
    $dumpFile = Join-Path $outDir "$name.dom.html"
    Start-Process -FilePath $edge -ArgumentList $a -Wait -NoNewWindow -RedirectStandardOutput $dumpFile
    $m = Select-String -Path $dumpFile -Pattern 'MEASURE(.*?)END' | ForEach-Object { $_.Matches[0].Groups[1].Value }
    "$name $m"
    Remove-Item -Force $dumpFile -ErrorAction SilentlyContinue
  } else {
    $png = Join-Path $outDir "$name.png"
    $a += @("--window-size=$w,$h","--screenshot=$png",$url)
    Start-Process -FilePath $edge -ArgumentList $a -Wait -NoNewWindow
    $size = (Get-Item $png -ErrorAction SilentlyContinue).Length
    "$name $size bytes"
  }
  Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
}
"done in $([int]((Get-Date) - $t0).TotalSeconds)s"
