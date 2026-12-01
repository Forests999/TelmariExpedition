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
  @('1. Events tab: ONE ROW PER EVENT, with everything about it on that row. The row reads left to right: the event (id, where, title, rarity, art scene, intro), then the SAFE option (green), the RISKY option (red) and the SPECIAL option (purple). Headers are colored so you can see which option you are in.'),
  @('1b. The columns are formatted (colors, wrapping, dropdowns), so to add an event just type in the next empty row.'),
  @('2. Do not change the event_id (it is how Claude matches a row to the game). To add an event, add a new row with a new id. "Where" is the whole location (any difficulty; these currently all belong to the Veiled Desert Lowlands and will not apply to other locations) or "Difficulty 1 - Haven River".'),
  @('3. Safe = the default if nobody chooses: no reward, no penalty. Risky = a Risk tier (Hard / Difficult / Extreme, see the Risk tiers tab) sets the base chance, up to two odds bonuses add to it (put 30 for +30%); on success give Reefs and/or an item (Reefs can also be written as "1 per character", paid once for each character on the trip); on failure a reef loss and/or a condition. Special = needs a tag or stat requirement, shown grayed out if nobody on the team meets it.'),
  @('4. The "other effects / rewards (describe)" columns are for anything that is not just reefs or an item. Write it in plain words, as you would explain it to a person (for example "the team finds a hidden shortcut and the trip gets 20% shorter" or "Ashala becomes Cursed until the next Chronicle"; a lost item or a condition for everyone on the trip also goes here). Claude reads it and tells you how it would work in the game before building it.'),
  @('5. Requirements and odds bonuses use the notation on the Requirement notation tab: a tag (Herbalist), a character''s name (Johr), Highest Stamina 5+, Average Charisma 3+, Cartographer Intelligence 4+, or an item (Crude Map, or Crude Map (used up) to spend it).'),
  @('6. Result text can use {a} = random team member, {b} = the other one, {t} = the character who meets the first requirement, {u} = the second.'),
  @('7. Failure condition is tired, poisoned, injured, ashamed, inspired, cursed, missing, or blank (Conditions tab explains each). Conditions given by successes or specials go in the other-effects column, in words. Failure reefs is a negative whole number, or blank.'),
  @('8. Tags, Conditions, Items and Rules tabs are mostly reference. Tags are created by giving a character a Race / Origin Location / Occupation, in the Characters tab.'),
  @('9. Lengths: trip time, conversations, and base reefs for a trip when nobody chooses. Every trip has 2 to 4 events at the end (see the Rules tab). Difficulties: name, reef multiplier, which events only appear there.'),
  @('10. Use the Notes / ideas column (far right of Events) for anything else you want Claude to know about an event.'),
  @(''),
  @('Anything you add that the game does not understand yet (new conditions, items, tags with special rules) is noted by Claude when it reads the sheet, so write your idea in a cell and say so.')
)
$sheets = @(
  @{ n = 'Read me'; rows = $readme; w = @(120); plain = $true },
  @{ n = 'Events'; rows = $j.evflat; groupRow = $true; split = 3
     w = @(18, 26, 22, 10, 14, 60, 26, 50, 30, 26, 11, 20, 9, 30, 20, 9, 30, 9, 14, 50, 30, 9, 12, 50, 30, 26, 28, 9, 14, 50, 30, 40)
     groups = @(@{ from = 0; to = 5; label = 'EVENT'; g = 0 }, @{ from = 6; to = 8; label = 'SAFE OPTION (option 1: the default, no reward or penalty)'; g = 1 }, @{ from = 9; to = 24; label = 'RISKY OPTION (option 2: a Risk tier sets the base chance; odds bonuses add to it)'; g = 2 }, @{ from = 25; to = 30; label = 'SPECIAL OPTION (option 3: needs a tag or stat requirement; grayed out if nobody meets it)'; g = 3 }, @{ from = 31; to = 31; label = 'NOTES'; g = 4 })
     dv = @(@{ col = 'B'; list = 'Veiled Desert Lowlands (all difficulties),Difficulty 1 - Haven River' }, @{ col = 'D'; list = 'Common,Uncommon,Rare' }, @{ col = 'K'; list = 'Hard,Difficult,Extreme' }, @{ col = 'W'; list = 'tired,poisoned,injured,ashamed,inspired,cursed,missing' }) },
  @{ n = 'Requirement notation'; rows = $j.notation; w = @(26, 40, 90, 50) },
  @{ n = 'Tags'; rows = $j.tags; w = @(18, 20, 22, 70) },
  @{ n = 'Characters'; rows = $j.chars; w = @(10, 14, 16, 16, 16, 9, 12, 9, 9, 90) },
  @{ n = 'Lengths'; rows = $j.lengths; w = @(8, 14, 10, 14, 12, 14, 14) },
  @{ n = 'Difficulties'; rows = $j.diffs; w = @(8, 18, 14, 36, 80) },
  @{ n = 'Locations'; rows = $j.loc; w = @(16, 26, 24, 50, 90) },
  @{ n = 'Conditions'; rows = $j.conds; w = @(14, 80, 16, 60) },
  @{ n = 'Items'; rows = $j.items; w = @(20, 46, 70, 12, 50) },
  @{ n = 'Risk tiers'; rows = $j.tiers; w = @(14, 18) },
  @{ n = 'Rarity'; rows = $j.rar; w = @(14, 30) },
  @{ n = 'Rules'; rows = $j.rules; w = @(36, 12, 80) }
)

function SheetXml($sh) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">')
  if ($sh.groupRow) { [void]$sb.Append("<sheetViews><sheetView workbookViewId=""0""><pane xSplit=""$($sh.split)"" ySplit=""2"" topLeftCell=""$(ColName $sh.split)3"" activePane=""bottomRight"" state=""frozen""/></sheetView></sheetViews>") }
  elseif (-not $sh.plain) { [void]$sb.Append('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>') }
  [void]$sb.Append('<cols>')
  $gcol = @{}
  if ($sh.groups) { foreach ($g in $sh.groups) { for ($c = $g.from; $c -le $g.to; $c++) { $gcol[$c] = $g.g } } }
  for ($i = 0; $i -lt $sh.w.Count; $i++) {
    # on the Events tab each column carries its color and text wrapping, so a new row typed below the last event is formatted automatically
    $st = if ($sh.groupRow) { " style=""$(8 + $gcol[$i])""" } else { "" }
    [void]$sb.Append("<col min=""$($i+1)"" max=""$($i+1)"" width=""$($sh.w[$i])"" customWidth=""1""$st/>")
  }
  [void]$sb.Append('</cols><sheetData>')
  # which colour group each column belongs to (only for the Events tab)
  $grp = @{}
  if ($sh.groups) { foreach ($g in $sh.groups) { for ($c = $g.from; $c -le $g.to; $c++) { $grp[$c] = $g.g } } }
  $off = 0
  if ($sh.groupRow) {
    $off = 1
    [void]$sb.Append('<row r="1">')
    $nc = $sh.w.Count
    for ($c = 0; $c -lt $nc; $c++) {
      $ref = (ColName $c) + '1'; $label = ''
      foreach ($g in $sh.groups) { if ($g.from -eq $c) { $label = $g.label } }
      $st = 3 + $grp[$c]
      if ($label) { [void]$sb.Append("<c r=""$ref"" s=""$st"" t=""inlineStr""><is><t>$(X $label)</t></is></c>") } else { [void]$sb.Append("<c r=""$ref"" s=""$st""/>") }
    }
    [void]$sb.Append('</row>')
  }
  $r = $off
  foreach ($row in $sh.rows) {
    $r++
    [void]$sb.Append("<row r=""$r"">")
    $cells = @($row)
    for ($c = 0; $c -lt $cells.Count; $c++) {
      $v = $cells[$c]; $ref = (ColName $c) + $r
      if ($sh.plain) { $style = if ($r -eq 1 -or $r -eq 3 -or $r -eq 6) { 1 } else { 2 } }
      elseif ($sh.groupRow) { $style = if ($r -eq 2) { 3 + $grp[$c] } else { 8 + $grp[$c] } }
      else { $style = if ($r -eq 1) { 1 } else { 2 } }
      if ($null -eq $v -or "$v" -eq '') { [void]$sb.Append("<c r=""$ref"" s=""$style""/>") }
      elseif ($v -is [int] -or $v -is [long] -or $v -is [double]) { [void]$sb.Append("<c r=""$ref"" s=""$style""><v>$v</v></c>") }
      else { [void]$sb.Append("<c r=""$ref"" s=""$style"" t=""inlineStr""><is><t xml:space=""preserve"">$(X ([string]$v))</t></is></c>") }
    }
    [void]$sb.Append('</row>')
  }
  # empty rows below the data are already formatted, so new events can be typed straight in
  if ($sh.pad) { for ($rr = $r + 1; $rr -le $sh.pad + 2; $rr++) { [void]$sb.Append("<row r=""$rr"">"); for ($c = 0; $c -lt $sh.w.Count; $c++) { [void]$sb.Append("<c r=""$(ColName $c)$rr"" s=""$(8 + $grp[$c])""/>") }; [void]$sb.Append('</row>') } }
  [void]$sb.Append('</sheetData>')
  if ($sh.dv) {
    $first = $off + 2
    [void]$sb.Append("<dataValidations count=""$($sh.dv.Count)"">")
    foreach ($d in $sh.dv) { [void]$sb.Append("<dataValidation type=""list"" allowBlank=""1"" showErrorMessage=""1"" sqref=""$($d.col)${first}:$($d.col)500""><formula1>""$($d.list)""</formula1></dataValidation>") }
    [void]$sb.Append('</dataValidations>')
  }
  [void]$sb.Append('</worksheet>')
  $sb.ToString()
}

$fills = @('<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>')
foreach ($c in 'FF3B2A55','FF2D6A4F','FFA33B2F','FF5B3F8C','FF555555','FFE3F1E8','FFF8E3DF','FFECE6F5','FFEDEDED') { $fills += "<fill><patternFill patternType=""solid""><fgColor rgb=""$c""/></patternFill></fill>" }
$xfs = '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
foreach ($fid in 2,3,4,5,6) { $xfs += "<xf numFmtId=""0"" fontId=""1"" fillId=""$fid"" borderId=""0"" xfId=""0"" applyFont=""1"" applyFill=""1"" applyAlignment=""1""><alignment vertical=""top"" wrapText=""1""/></xf>" }
foreach ($fid in 0,7,8,9,10) { $xfs += "<xf numFmtId=""0"" fontId=""0"" fillId=""$fid"" borderId=""0"" xfId=""0"" applyFill=""1"" applyAlignment=""1""><alignment vertical=""top"" wrapText=""1""/></xf>" }
$styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
  "<fills count=""$($fills.Count)"">" + ($fills -join '') + '</fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="13">' + $xfs + '</cellXfs></styleSheet>'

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

