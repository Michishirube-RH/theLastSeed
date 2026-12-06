Add-Type -AssemblyName System.Drawing

$packed = 'D:\Lomba\unj\kenney\Tilemap\tilemap_packed.png'
$src = [System.Drawing.Bitmap]::FromFile($packed)

$TW = 18
$COLS = 16
$ROWS = 7
$SCALE = 3
$CELL_W = 64
$CELL_H = 76

$outW = $COLS * $CELL_W
$outH = $ROWS * $CELL_H

$bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]$outW, [int]$outH)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(40, 44, 52))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half

$font = New-Object System.Drawing.Font -ArgumentList @('Consolas', [single]10, [System.Drawing.FontStyle]::Bold)
$brush = [System.Drawing.Brushes]::White
$pen = New-Object System.Drawing.Pen -ArgumentList @([System.Drawing.Color]::FromArgb(60, 255, 255, 255), [single]1)

for ($r = 0; $r -lt $ROWS; $r++) {
  for ($c = 0; $c -lt $COLS; $c++) {
    $idx = $r * $COLS + $c
    $cx = $c * $CELL_W
    $cy = $r * $CELL_H

    $sx = [int]($c * $TW)
    $sy = [int]($r * $TW)
    $srcRect = New-Object System.Drawing.Rectangle -ArgumentList @($sx, $sy, [int]$TW, [int]$TW)
    $dstRect = New-Object System.Drawing.Rectangle -ArgumentList @([int]($cx + 5), [int]($cy + 5), [int]($TW * $SCALE), [int]($TW * $SCALE))
    $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

    $g.DrawRectangle($pen, [int]$cx, [int]$cy, [int]($CELL_W - 1), [int]($CELL_H - 1))
    $g.DrawString("$idx", $font, $brush, [single]($cx + 6), [single]($cy + $TW * $SCALE + 10))
  }
}

$g.Dispose()
$bmp.Save('D:\Lomba\unj\kenney\_index_sheet.png', [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$src.Dispose()
"OK: _index_sheet.png ${outW}x${outH}"
