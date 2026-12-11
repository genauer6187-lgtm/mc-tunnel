#ifndef Version
  #define Version "1.0.0"
#endif
[Setup]
AppName=MC Tunnel
AppVersion={#Version}
AppPublisher=MC Tunnel
DefaultDirName={autopf}\MC Tunnel
DefaultGroupName=MC Tunnel
OutputDir=dist
OutputBaseFilename=MC-Tunnel-Setup
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayName=MC Tunnel
[Languages]
Name: "german"; MessagesFile: "compiler:Languages\German.isl"
[Tasks]
Name: "desktopicon"; Description: "Desktop-Verknüpfung erstellen"
Name: "autostart"; Description: "MC Tunnel mit Windows starten"; Flags: unchecked
[Files]
Source: "dist\mc-tunnel.exe"; DestDir: "{app}"; Flags: ignoreversion
[Icons]
Name: "{group}\MC Tunnel"; Filename: "{app}\mc-tunnel.exe"
Name: "{autodesktop}\MC Tunnel"; Filename: "{app}\mc-tunnel.exe"; Tasks: desktopicon
Name: "{userstartup}\MC Tunnel"; Filename: "{app}\mc-tunnel.exe"; Tasks: autostart
[Run]
Filename: "{app}\mc-tunnel.exe"; Description: "MC Tunnel jetzt starten"; Flags: nowait postinstall skipifsilent
