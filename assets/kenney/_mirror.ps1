Add-Type -AssemblyName System.Drawing

function Hash($p) {
  $b = [System.Drawing.Bitmap]::FromFile($p)
  $sb = New-Object System.Text.StringBuilder
  for ($y=0; $y -lt $b.Height; $y++) { for ($x=0; $x -lt $b.Width; $x++) { $c = $b.GetPixel($x,$y); [void]$sb.Append($c.ToArgb()) } }
  $b.Dispose()
  $sb.ToString()
}

# Cek apakah Kiri = mirror dari Kanan
$pairs = @(
  @('Kanan\Idle\IMG_3380.png','Kiri\Idle\IMG_3384.png'),
  @('Kanan\Jalan\IMG_3388.png','Kiri\Jalan\IMG_3392.png')
)
foreach ($p in $pairs) {
  $a = 'D:\Lomba\unj\mc\' + $p[0]
  $b = 'D:\Lomba\unj\mc\' + $p[1]
  $ia = [System.Drawing.Bitmap]::FromFile($a)
  $ib = [System.Drawing.Bitmap]::FromFile($b)

  # hitung alpha coverage per gambar
  $ca = 0; $cb = 0
  for ($y=0; $y -lt $ia.Height; $y++) { for ($x=0; $x -lt $ia.Width; $x++) {
    if ($ia.GetPixel($x,$y).A -gt 10) { $ca++ }
    if ($ib.GetPixel($x,$y).A -gt 10) { $cb++ }
  } }

  # bandingkan a[x,y] vs b[w-1-x,y]
  $same = 0; $diff = 0
  for ($y=0; $y -lt $ia.Height; $y++) { for ($x=0; $x -lt $ia.Width; $x++) {
    $pa = $ia.GetPixel($x,$y); $pb = $ib.GetPixel($ia.Width-1-$x,$y)
    if ($pa.A -lt 10 -and $pb.A -lt 10) { $same++ }
    elseif ([math]::Abs($pa.R-$pb.R) -le 12 -and [math]::Abs($pa.G-$pb.G) -le 12 -and [math]::Abs($pa.B-$pb.B) -le 12 -and [math]::Abs($pa.A-$pb.A) -le 40) { $same++ }
    else { $diff++ }
  } }
  $ia.Dispose(); $ib.Dispose()
  $pct = [math]::Round(100*$same/($same+$diff),1)
  "{0} vs {1}`n  opaque: {2} / {3}   mirror-match: {4}%" -f $p[0],$p[1],$ca,$cb,$pct
}
