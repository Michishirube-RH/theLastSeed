Add-Type -AssemblyName System.Drawing

$packed = 'D:\Lomba\unj\kenney\Tilemap\tilemap_packed.png'
$src = [System.Drawing.Bitmap]::FromFile($packed)
$TW = 18

function Crop($name, $col0, $row0, $cols, $rows, $scale) {
  $w = [int]($cols * $TW)
  $h = [int]($rows * $TW)
  $bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]($w * $scale), [int]($h * $scale))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(30, 34, 42))
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
  $sRect = New-Object System.Drawing.Rectangle -ArgumentList @([int]($col0 * $TW), [int]($row0 * $TW), $w, $h)
  $dRect = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, [int]($w * $scale), [int]($h * $scale))
  $g.DrawImage($src, $dRect, $sRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $path = "D:\Lomba\unj\kenney\_z_$name.png"
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  "$name : ${w}x${h} -> ${path}"
}

# 1. Terrain: kolom 0-3, baris 0-3 (indeks 0-3, 16-19, 32-35, 48-51)
Crop 'tanah' 0 0 4 4 10
# 2. Frame hijau: kolom 0-7, baris 4-6 (indeks 64-71, 80-87, 96-103)
Crop 'frame_hijau' 0 4 8 3 9
# 3. Props: kolom 4-15, baris 0-3
Crop 'props' 4 0 12 4 7

$src.Dispose()
