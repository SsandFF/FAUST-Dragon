$ErrorActionPreference='Stop'
$project = Split-Path -Parent $PSScriptRoot
$net=Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319'
$csc=Join-Path $net 'csc.exe'
$files=Get-ChildItem -LiteralPath "$project\native" -Filter '*.cs' | ForEach-Object FullName
$dest="$project\src\runtime\Flow.exe"
& $csc /nologo /codepage:65001 /optimize+ /target:exe /platform:x64 /r:System.Web.Extensions.dll "/r:$net\WPF\UIAutomationClient.dll" "/r:$net\WPF\UIAutomationTypes.dll" "/r:$net\WPF\WindowsBase.dll" "/out:$dest" $files
if($LASTEXITCODE -ne 0){throw 'Compilation failed'}
& $dest --self-test
if($LASTEXITCODE -ne 0){throw 'Check failed'}
