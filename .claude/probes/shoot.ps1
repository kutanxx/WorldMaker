param([string]$page, [int]$w, [int]$h, [string]$lang = "ko", [string]$hash = "seed=1", [switch]$shot)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$tag = "$page-$w`x$h-$lang"
$prof = Join-Path $env:TEMP "wm-mock-$([guid]::NewGuid().ToString('N').Substring(0,8))"
$url = "http://localhost:5173/.claude/probes/out/$page.html#$hash"
$dump = Join-Path $env:TEMP "wm-$tag.html"
$a = @("--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=1","--lang=$lang",
       "--window-size=$($w+24),$($h+92)","--virtual-time-budget=15000","--user-data-dir=$prof","--dump-dom",$url)
Start-Process -FilePath $edge -ArgumentList $a -Wait -NoNewWindow -RedirectStandardOutput $dump
$m = Select-String -Path $dump -Pattern 'MEASURE(.*?)END' | ForEach-Object { $_.Matches[0].Groups[1].Value }
"$tag $m"
if ($shot) {
  $png = "C:\projects\WorldMaker\.claude\probes\out\$tag.png"
  $b = @("--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=1","--lang=$lang",
         "--window-size=$w,$h","--virtual-time-budget=15000","--user-data-dir=$prof","--screenshot=$png",$url)
  Start-Process -FilePath $edge -ArgumentList $b -Wait -NoNewWindow
}
Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
Remove-Item -Force $dump -ErrorAction SilentlyContinue
