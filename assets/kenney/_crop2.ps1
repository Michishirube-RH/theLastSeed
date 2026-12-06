Add-Type -AssemblyName System.Drawing

$packed = 'D:\Lomba\unj\kenney\Tilemap\tilemap_packed.png'
$src = [System.Drawing.Bitmap]::FromFile($packed)
$TW = 18

# Susun daftar indeks tertentu jadi satu lembar berlabel
$list = @(6,7,8,9,10,11,12,13,14,15,21,22,23,28,29,30,31,36,37,38,39,40,41,44,45,46,47,52,53,54,55,58,59,60,61,62,63,68,76,77,92,93,108,109)

$CELL = 82
$COLS = 8
$ROWS = [math]::Ceiling($list.Count / $COLS)

$bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]($COLS * $CELL), [int]($ROWS * $CELL))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(28, 32, 40))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$font = New-Object System.Drawing.Font -ArgumentList @('Consolas', [single]11, [System.Drawing.FontStyle]::Bold)
$pen = New-Object System.Drawing.Pen -ArgumentList @([System.Drawing.Color]::FromArgb(70, 255, 255, 255), [single]1)

for ($i = 0; $i -lt $list.Count; $i++) {
  $idx = $list[$i]
  $c = $i % $COLS
  $r = [math]::Floor($i / $COLS)
  $cx = $c * $CELL
  $cy = $r * $CELL

  $sx = [int](($idx % 16) * $TW)
  $sy = [int]([math]::Floor($idx / 16) * $TW)
  $sRect = New-Object System.Drawing.Rectangle -ArgumentList @($sx, $sy, [int]$TW, [int]$TW)
  $dRect = New-Object System.Drawing.Rectangle -ArgumentList @([int]($cx + 7), [int]($cy + 5), [int]($TW * 3), [int]($TW * 3))
  $g.DrawImage($src, $dRect, $sRect, [System.Drawing.GraphicsUnit]::Pixel)

  $g.DrawRectangle($pen, [int]$cx, [int]$cy, [int]($CELL - 1), [int]($CELL - 1))
  $g.DrawString("#$idx", $font, [System.Drawing.Brushes]::White, [single]($cx + 6), [single]($cy + 62))
}

$g.Dispose()
$bmp.Save('D:\Lomba\unj\kenney\_z_kandidat.png', [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$src.Dispose()
"OK _z_kandidat.png"
