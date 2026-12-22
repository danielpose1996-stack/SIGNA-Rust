$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$doc = [System.Xml.XmlDocument]::new()
$doc.XmlResolver = $null
$doc.LoadXml([Console]::In.ReadToEnd())
function Convert-TestElement($element) {
    $attrs = @{}
    foreach ($attr in $element.Attributes) { $attrs[$attr.Name] = $attr.Value }
    $children = @(foreach ($child in $element.ChildNodes) {
        if ($child.NodeType -eq 'Element') { Convert-TestElement $child }
    })
    @{tag=$element.LocalName; attrs=$attrs; textContent=$element.InnerText; children=$children}
}
Convert-TestElement $doc.DocumentElement | ConvertTo-Json -Compress -Depth 32
