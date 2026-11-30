# Reads a downloaded copy of the planning spreadsheet and prints every tab as JSON (so Claude can compare it with the game).
param([string]$File = "$PSScriptRoot\..\Telmari-Planner.xlsx", [string]$Out = "$PSScriptRoot\_src\sheet-read.json")
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path $File))
function ReadEntry($name) {
  $e = $zip.Entries | Where-Object { $_.FullName -eq $name }
  if (-not $e) { return $null }
  $sr = New-Object System.IO.StreamReader($e.Open(), [System.Text.Encoding]::UTF8); $t = $sr.ReadToEnd(); $sr.Close(); $t
}
function ColIndex($ref) { $letters = ($ref -replace '\d', ''); $n = 0; foreach ($ch in $letters.ToCharArray()) { $n = $n * 26 + ([int]$ch - 64) }; $n - 1 }
[xml]$wb = ReadEntry 'xl/workbook.xml'
[xml]$rel = ReadEntry 'xl/_rels/workbook.xml.rels'
$shared = @()
$ssx = ReadEntry 'xl/sharedStrings.xml'
if ($ssx) { [xml]$ss = $ssx; foreach ($si in $ss.sst.si) { $shared += (($si.SelectNodes('.//*[local-name()="t"]') | ForEach-Object { $_.InnerText }) -join '') } }
$result = [ordered]@{}
foreach ($s in $wb.workbook.sheets.sheet) {
  $rid = $s.GetAttribute('id', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships')
  $target = ($rel.Relationships.Relationship | Where-Object { $_.Id -eq $rid }).Target
  $target = $target -replace '^/', '' ; if ($target -notmatch '^xl/') { $target = 'xl/' + $target }
  [xml]$sx = ReadEntry $target
  $rows = @()
  foreach ($row in $sx.worksheet.sheetData.row) {
    $vals = @{}; $max = -1
    foreach ($c in $row.c) {
      $i = ColIndex $c.r; $t = $c.t
      if ($t -eq 'inlineStr') { $v = ($c.SelectNodes('.//*[local-name()="t"]') | ForEach-Object { $_.InnerText }) -join '' }
      elseif ($t -eq 's') { $v = $shared[[int]$c.v] }
      else { $v = $c.v }
      $vals[$i] = $v; if ($i -gt $max) { $max = $i }
    }
    $line = @(); for ($i = 0; $i -le $max; $i++) { $line += $(if ($vals.ContainsKey($i)) { $vals[$i] } else { '' }) }
    $rows += , $line
  }
  $result[$s.name] = $rows
}
$zip.Dispose()
$json = $result | ConvertTo-Json -Depth 6
Set-Content -Path $Out -Value $json -Encoding UTF8
Write-Output "Read $($result.Count) tabs -> $Out"
