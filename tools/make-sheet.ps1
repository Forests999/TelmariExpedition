# Builds the planning spreadsheet (Telmari-Planner.xlsx) from tools/_src/sheet-data.json.
# Upload the .xlsx to Google Drive and open it with Google Sheets. Ask Claude to refresh it when the game changes.
param([string]$Data = "$PSScriptRoot\_src\sheet-data.json", [string]$Out = "$PSScriptRoot\..\Telmari-Planner.xlsx")
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$j = Get-Content $Data -Raw -Encoding UTF8 | ConvertFrom-Json

function X([string]$s) { [System.Security.SecurityElement]::Escape($s) }
function ColName([int]$i) { $n = ''; $i++; while ($i -gt 0) { $m = ($i - 1) % 26; $n = [char](65 + $m) + $n; $i = [math]::Floor(($i - 1) / 26) }; $n }

# [name, rows, widths, extra sheet xml (validations)]
$readme = @(
  @('Telmari Expedition planner'),
  @(''),
  @('How this works'),
  @('Each tab is one table. Edit the cells, then download the file (File > Download > Microsoft Excel .xlsx) into the game folder and tell Claude "read the sheet". Claude compares it with the game and applies your changes.'),
  @(''),
  @('Rules for editing'),
  @('1. Do not change the id columns (event_id, id, Level). They are how Claude matches a row to the game. To add a new event, add new rows with a new id.'),
  @('2. Events tab: title, where it can happen, rarity (Common / Uncommon / Rare, see the Rarity tab), art scene and intro text. "Where" is the whole location (any difficulty; these currently all belong to the Veiled Desert Lowlands and will not apply to other locations) or "Difficulty 1 - Haven River".'),
  @('3. Options tab: every event has 3 options. 1 = Safe (default, no reward). 2 = Risky (a Risk tier of Hard / Difficult / Extreme, rewards, and what happens on failure). 3 = Special (needs what is in "Requires": tags and/or stat requirements, see the Requirement notation tab; separate several with " + "; each tag must be a different character).'),
  @('4. Odds bonuses tab: a tag or stat requirement on the team that adds to a risky option''s chance on top of its tier. Put 30 for +30%. It uses the same notation as the Requires column. The Risk tiers tab sets the base chance for each tier.'),
  @('5. Result text can use {a} = random team member, {b} = the other one, {t} = the character who meets the first requirement, {u} = the second.'),
  @('6. Failure condition is tired, poisoned, injured, cursed, missing, or blank. Failure reefs is a negative whole number, or blank.'),
  @('7. Tags, Conditions, Items and Rules tabs are mostly reference. Tags are created by giving a character a Race / Origin Location / Occupation, in the Characters tab.'),
  @('8. Lengths: trip time, conversations, and base reefs for a trip when nobody chooses. Every trip has 2 to 4 events at the end (see the Rules tab). Difficulties: name, reef multiplier, which events only appear there.'),
@('9. Requirement notation tab: how to write stat requirements. Examples: Highest Stamina 5+ (the strongest on the team), Average Charisma 3+ (the team average), Cartographer Intelligence 4+ (the stat of the character with that tag).'),
  @(''),
  @('Anything you add that the game does not understand yet (new conditions, items, tags with special rules) is noted by Claude when it reads the sheet, so write your idea in a cell and say so.')
)
$sheets = @(
  @{ n = 'Read me'; rows = $readme; w = @(120); plain = $true },
  @{ n = 'Events'; rows = $j.events; w = @(18, 26, 26, 12, 12, 80) },
  @{ n = 'Options'; rows = $j.options; w = @(18, 8, 10, 34, 24, 12, 12, 14, 70, 12, 14, 60); dv = @(@{ col = 'C'; list = 'Safe,Risky,Special' }, @{ col = 'F'; list = 'Hard,Difficult,Extreme' }, @{ col = 'K'; list = 'tired,poisoned,injured,cursed,missing' }) },
  @{ n = 'Odds bonuses'; rows = $j.mods; w = @(18, 34, 14, 50) },
  @{ n = 'Requirement notation'; rows = $j.notation; w = @(26, 40, 90, 50) },
  @{ n = 'Tags'; rows = $j.tags; w = @(18, 20, 22, 70) },
  @{ n = 'Characters'; rows = $j.chars; w = @(10, 14, 16, 16, 16, 9, 12, 9, 9, 90) },
  @{ n = 'Lengths'; rows = $j.lengths; w = @(8, 14, 10, 14, 12) },
  @{ n = 'Difficulties'; rows = $j.diffs; w = @(8, 18, 14, 36, 80) },
  @{ n = 'Locations'; rows = $j.loc; w = @(16, 26, 24, 50, 90) },
  @{ n = 'Conditions'; rows = $j.conds; w = @(14, 80, 16, 60) },
  @{ n = 'Items'; rows = $j.items; w = @(18, 50, 70, 60) },
  @{ n = 'Risk tiers'; rows = $j.tiers; w = @(14, 18) },
  @{ n = 'Rarity'; rows = $j.rar; w = @(14, 30) },
  @{ n = 'Rules'; rows = $j.rules; w = @(36, 12, 80) }
)

function SheetXml($sh) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">')
  if (-not $sh.plain) { [void]$sb.Append('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>') }
  [void]$sb.Append('<cols>')
  for ($i = 0; $i -lt $sh.w.Count; $i++) { [void]$sb.Append("<col min=""$($i+1)"" max=""$($i+1)"" width=""$($sh.w[$i])"" customWidth=""1""/>") }
  [void]$sb.Append('</cols><sheetData>')
  $r = 0
  foreach ($row in $sh.rows) {
    $r++
    [void]$sb.Append("<row r=""$r"">")
    $cells = @($row)
    for ($c = 0; $c -lt $cells.Count; $c++) {
      $v = $cells[$c]; $ref = (ColName $c) + $r
      $style = if ($sh.plain) { if ($r -eq 1 -or $r -eq 3 -or $r -eq 6) { 1 } else { 2 } } elseif ($r -eq 1) { 1 } else { 2 }
      if ($null -eq $v -or "$v" -eq '') { [void]$sb.Append("<c r=""$ref"" s=""$style""/>") }
      elseif ($v -is [int] -or $v -is [long] -or $v -is [double]) { [void]$sb.Append("<c r=""$ref"" s=""$style""><v>$v</v></c>") }
      else { [void]$sb.Append("<c r=""$ref"" s=""$style"" t=""inlineStr""><is><t xml:space=""preserve"">$(X ([string]$v))</t></is></c>") }
    }
    [void]$sb.Append('</row>')
  }
  [void]$sb.Append('</sheetData>')
  if ($sh.dv) {
    [void]$sb.Append("<dataValidations count=""$($sh.dv.Count)"">")
    foreach ($d in $sh.dv) { [void]$sb.Append("<dataValidation type=""list"" allowBlank=""1"" showErrorMessage=""1"" sqref=""$($d.col)2:$($d.col)500""><formula1>""$($d.list)""</formula1></dataValidation>") }
    [void]$sb.Append('</dataValidations>')
  }
  [void]$sb.Append('</worksheet>')
  $sb.ToString()
}

$styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3B2A55"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>'

$out = [System.IO.Path]::GetFullPath($Out)
if (Test-Path $out) { Remove-Item $out -Force }
$zip = [System.IO.Compression.ZipFile]::Open($out, 'Create')
function AddEntry($zip, $name, $text) {
  $e = $zip.CreateEntry($name); $s = $e.Open()
  $b = (New-Object System.Text.UTF8Encoding($false)).GetBytes($text); $s.Write($b, 0, $b.Length); $s.Close()
}
$ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
$wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
$rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
$sheetParts = @()
for ($i = 0; $i -lt $sheets.Count; $i++) {
  $k = $i + 1
  $ct += "<Override PartName=""/xl/worksheets/sheet$k.xml"" ContentType=""application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml""/>"
  $wb += "<sheet name=""$(X $sheets[$i].n)"" sheetId=""$k"" r:id=""rId$k""/>"
  $rels += "<Relationship Id=""rId$k"" Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"" Target=""worksheets/sheet$k.xml""/>"
  $sheetParts += ,@("xl/worksheets/sheet$k.xml", (SheetXml $sheets[$i]))
}
$sk = $sheets.Count + 1
$rels += "<Relationship Id=""rId$sk"" Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles"" Target=""styles.xml""/></Relationships>"
AddEntry $zip '[Content_Types].xml' ($ct + '</Types>')
AddEntry $zip '_rels/.rels' '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
AddEntry $zip 'xl/workbook.xml' ($wb + '</sheets></workbook>')
AddEntry $zip 'xl/_rels/workbook.xml.rels' $rels
AddEntry $zip 'xl/styles.xml' $styles
foreach ($p in $sheetParts) { AddEntry $zip $p[0] $p[1] }
$zip.Dispose()
Write-Output "Wrote $out"

