$xml = [xml](Get-Content 'c:\Users\Madhuresh\Desktop\AI character frontend\docx_extracted\word\document.xml' -Raw)
$ns = New-Object Xml.XmlNamespaceManager($xml.NameTable)
$ns.AddNamespace('w','http://schemas.openxmlformats.org/wordprocessingml/2006/main')
$nodes = $xml.SelectNodes('//w:p', $ns)
$lines = @()
foreach ($p in $nodes) {
    $texts = $p.SelectNodes('.//w:t', $ns)
    $line = ($texts | ForEach-Object { $_.'#text' }) -join ''
    if ($line) { $lines += $line }
}
$result = $lines -join "`n"
[System.IO.File]::WriteAllText('c:\Users\Madhuresh\Desktop\AI character frontend\doc_text.txt', $result, [System.Text.Encoding]::UTF8)
Write-Host "Done - extracted $($lines.Count) lines"
