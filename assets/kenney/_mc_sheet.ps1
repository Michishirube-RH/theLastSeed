Add-Type -AssemblyName System.Drawing

$files = Get-ChildItem -Recurse 'D:\Lomba\unj\mc' -File -Include *.png | Where-Object { $_.FullName -notmatch 'Visual novel' } | Sort-Object FullName
$SCALE = 4
$CW = 32 * $SCALE
$CH = 48 * $SCALE
$PAD = 8
$LABEL = 16
$COLS = 4
$ROWS = [math]::Ceiling($files.Count / $COLS)

$bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]($COLS*($CW+$PAD)+$PAD), [int]($ROWS*($CH+$LABEL+$PAD)+$PAD))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(40,44,52))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$font = New-Object System.Drawing.Font -ArgumentList @('Consolas',[single]8,[System.Drawing.FontStyle]::Regular)

for ($i=0; $i -lt $files.Count; $i++) {
  $c = $i % $COLS; $r = [math]::Floor($i/$COLS)
  $x = $PAD + $c*($CW+$PAD)
  $y = $PAD + $r*($CH+$LABEL+$PAD)
  $img = [System.Drawing.Bitmap]::FromFile($files[$i].FullName)
  $dR = New-Object System.Drawing.Rectangle -ArgumentList @([int]$x,[int]$y,[int]$CW,[int]$CH)
  $g.DrawImage($img,$dR)
  $img.Dispose()
  $name = $files[$i].FullName.Replace('D:\Lomba\unj\mc\','')
  $g.DrawString($name,$font,[System.Drawing.Brushes]::White,[single]$x,[single]($y+$CH+2))
}
$g.Dispose()
$bmp.Save('D:\Lomba\unj\kenney\_z_mc.png',[System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
"OK $($files.Count) frame"
