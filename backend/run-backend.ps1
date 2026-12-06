$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

# Load local .env file if present (without printing secret values)
$envFiles = @(
    (Join-Path (Split-Path $PSScriptRoot -Parent) ".env"),
    (Join-Path $PSScriptRoot ".env")
)
foreach ($envFile in $envFiles) {
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
                $parts = $line.Split('=', 2)
                $name = $parts[0].Trim()
                $val = $parts[1].Trim().Trim('"').Trim("'")
                if ($name) {
                    [Environment]::SetEnvironmentVariable($name, $val, "Process")
                }
            }
        }
    }
}

# Free port 8080 if a previous Java backend instance is still running
$existing = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($existing) {
    foreach ($conn in $existing) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -eq 'java') {
            Write-Host "Stopping previous backend instance (PID $($proc.Id)) on port 8080..." -ForegroundColor Yellow
            Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 1
        }
    }
}

# Prefer JDK 17 if installed, else default java
$jdk17 = "C:\Program Files\Java\jdk-17"
if (Test-Path $jdk17) {
    $env:JAVA_HOME = $jdk17
    $env:Path = "$jdk17\bin;" + $env:Path
}

$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
if ($mvnCmd) {
    & mvn spring-boot:run
    exit $LASTEXITCODE
}

$localMvn = Join-Path $PSScriptRoot ".tools\apache-maven-3.9.9\bin\mvn.cmd"
$sharedMvn = "C:\Users\aryan\.gemini\antigravity\scratch\brightpath-auth\backend\.tools\apache-maven-3.9.9\bin\mvn.cmd"

if (Test-Path $localMvn) {
    & $localMvn spring-boot:run
} elseif (Test-Path $sharedMvn) {
    & $sharedMvn spring-boot:run
} else {
    Write-Host "Maven not found. Downloading Apache Maven 3.9.9..." -ForegroundColor Yellow
    $toolsDir = Join-Path $PSScriptRoot ".tools"
    New-Item -ItemType Directory -Path $toolsDir -Force | Out-Null
    $zip = Join-Path $toolsDir "maven.zip"
    Invoke-WebRequest -Uri "https://archive.apache.org/dist/maven/maven-3/3.9.9/binaries/apache-maven-3.9.9-bin.zip" -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath $toolsDir -Force
    Remove-Item $zip -Force
    & $localMvn spring-boot:run
}
