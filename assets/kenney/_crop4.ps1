Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('D:\Lomba\unj\kenney\Tilemap\tilemap_packed.png')
$TW = 18
# Tile yang dipakai proyek + tetangganya
$list = @(0,1,2,3,16,17,18,19,12,13,60,61,62,63,38,39,40,41,54,55)
$CELL = 78
$COLS = 10
$ROWS = 2
$bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]($COLS*$CELL), [int]($ROWS*$CELL))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(24,28,36))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$font = New-Object System.Drawing.Font -ArgumentList @('Consolas',[single]10,[System.Drawing.FontStyle]::Bold)
for ($i=0; $i -lt $list.Count; $i++) {
  $idx = $list[$i]
  $c = $i % $COLS; $r = [math]::Floor($i/$COLS)
  $cx = $c*$CELL; $cy = $r*$CELL
  $sx = [int](($idx % 16)*$TW); $sy = [int]([math]::Floor($idx/16)*$TW)
  $sR = New-Object System.Drawing.Rectangle -ArgumentList @($sx,$sy,[int]$TW,[int]$TW)
  $dR = New-Object System.Drawing.Rectangle -ArgumentList @([int]($cx+6),[int]($cy+4),[int]($TW*3),[int]($TW*3))
  $g.DrawImage($src,$dR,$sR,[System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString("#$idx",$font,[System.Drawing.Brushes]::White,[single]($cx+6),[single]($cy+60))
}
$g.Dispose()
$bmp.Save('D:\Lomba\unj\kenney\_z_final.png',[System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $src.Dispose()
"OK"
