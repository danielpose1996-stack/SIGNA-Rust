!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "CurrentBuildNumber"
  ReadRegStr $1 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "InstallationType"
  ${If} $1 != "Client"
  ${OrIf} $0 < 26100
    MessageBox MB_ICONSTOP "SIGNA requiere Windows 11 24H2 o posterior."
    Abort
  ${EndIf}
  ${If} $0 < 26200
    ReadRegStr $1 HKLM "SOFTWARE\Microsoft\Windows NT\CurrentVersion" "EditionID"
    ${If} $1 != "Enterprise"
    ${AndIf} $1 != "Education"
    ${AndIf} $1 != "EnterpriseN"
    ${AndIf} $1 != "EducationN"
      MessageBox MB_ICONSTOP "SIGNA requiere Windows 11 25H2 o posterior en esta edición."
      Abort
    ${EndIf}
  ${EndIf}
!macroend
