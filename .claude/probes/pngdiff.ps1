param([string]$dir, [string]$a, [string]$b)
Add-Type -AssemblyName System.Drawing
$ba = New-Object System.Drawing.Bitmap (Join-Path $dir $a)
$bb = New-Object System.Drawing.Bitmap (Join-Path $dir $b)
if ($ba.Width -ne $bb.Width -or $ba.Height -ne $bb.Height) { "$a size differs"; exit }
$rect = New-Object System.Drawing.Rectangle 0, 0, $ba.Width, $ba.Height
$fmt = [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
$da = $ba.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, $fmt)
$db = $bb.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, $fmt)
$n = $da.Stride * $ba.Height
$pa = New-Object byte[] $n; $pb = New-Object byte[] $n
[System.Runtime.InteropServices.Marshal]::Copy($da.Scan0, $pa, 0, $n)
[System.Runtime.InteropServices.Marshal]::Copy($db.Scan0, $pb, 0, $n)
$ba.UnlockBits($da); $bb.UnlockBits($db)
$count = 0; $max = 0; $minX = 99999; $minY = 99999; $maxX = -1; $maxY = -1
$w = $ba.Width; $stride = $da.Stride
for ($y = 0; $y -lt $ba.Height; $y++) {
  $row = $y * $stride
  for ($x = 0; $x -lt $w; $x++) {
    $i = $row + $x * 4
    $d0 = [Math]::Abs($pa[$i] - $pb[$i]); $d1 = [Math]::Abs($pa[$i+1] - $pb[$i+1]); $d2 = [Math]::Abs($pa[$i+2] - $pb[$i+2])
    if ($d0 -or $d1 -or $d2) {
      $count++
      $m = [Math]::Max($d0, [Math]::Max($d1, $d2)); if ($m -gt $max) { $max = $m }
      if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }; if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
    }
  }
}
"$a : $count px differ, max channel delta $max, box x $minX-$maxX y $minY-$maxY (of $w x $($ba.Height))"
