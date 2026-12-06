Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('D:\Lomba\unj\kenney\Tilemap\tilemap_packed.png')
$TW = 18
$list = @(6,7,8,54,55,58,59,62,63,104,105,106,107,12,13,44,45,76,92)
$CELL = 96
$COLS = 6
$ROWS = [math]::Ceiling($list.Count / $COLS)
$bmp = New-Object System.Drawing.Bitmap -ArgumentList @([int]($COLS*$CELL), [int]($ROWS*$CELL))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(250,250,250))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$font = New-Object System.Drawing.Font -ArgumentList @('Consolas',[single]11,[System.Drawing.FontStyle]::Bold)
for ($i=0; $i -lt $list.Count; $i++) {
  $idx = $list[$i]
  $c = $i % $COLS; $r = [math]::Floor($i/$COLS)
  $cx = $c*$CELL; $cy = $r*$CELL
  $sx = [int](($idx % 16)*$TW); $sy = [int]([math]::Floor($idx/16)*$TW)
  $sR = New-Object System.Drawing.Rectangle -ArgumentList @($sx,$sy,[int]$TW,[int]$TW)
  $dR = New-Object System.Drawing.Rectangle -ArgumentList @([int]($cx+8),[int]($cy+6),[int]($TW*4),[int]($TW*4))
  $g.DrawImage($src,$dR,$sR,[System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString("#$idx",$font,[System.Drawing.Brushes]::Black,[single]($cx+6),[single]($cy+80))
}
$g.Dispose()
$bmp.Save('D:\Lomba\unj\kenney\_z_detail.png',[System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $src.Dispose()
"OK"
