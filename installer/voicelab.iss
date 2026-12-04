; Inno Setup script. Built by the GitHub workflow: ISCC /DAppVersion=1.0.0 installer\voicelab.iss
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
[Setup]
AppId={{6C1B7B7E-4C0B-4C57-9B52-5A3F0D6B7A11}
AppName=Voicelab
AppVersion={#AppVersion}
AppPublisher=Voicelab
DefaultDirName={autopf}\Voicelab
DefaultGroupName=Voicelab
DisableProgramGroupPage=yes
OutputBaseFilename=Voicelab-Setup-{#AppVersion}
OutputDir=Output
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
UninstallDisplayName=Voicelab
[Files]
Source: "..\dist\voicelab.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\*"; DestDir: "{app}\docs"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{group}\Voicelab"; Filename: "{app}\voicelab.exe"
Name: "{group}\Voicelab User Guide"; Filename: "{app}\docs\guide.html"
Name: "{autodesktop}\Voicelab"; Filename: "{app}\voicelab.exe"; Tasks: desktopicon
[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; Flags: unchecked
[Run]
Filename: "{app}\voicelab.exe"; Description: "Start Voicelab now"; Flags: nowait postinstall skipifsilent
; Your recordings and data are kept in %APPDATA%\Voicelab and are NOT removed on uninstall.
